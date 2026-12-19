const process = require('process');
const path = require('path');
const child = require('child_process');
const cookie = require('cookie');

const ws = require('ws');
const { spawn } = require('node-pty');
const { createOriginPolicy } = require('./origin');

const ptyLog = (event, pid = '', detail = '') => {
  const pidFormatted = pid ? ` ${pid}` : '';
  const defailFormatted = detail ? ` - ${detail}` : '';
  console.log(`PTY \x1b[36m${event}\x1b[0m${pidFormatted}${defailFormatted}`);
}

const wssAuth = (api, req) => {
  const cookies = cookie.parse(req.headers.cookie || '');
  if (api.configOperator.config.metadata.password.length === 0) {
    return false;
  }
  const { auth, full } = api.tokenOperator.validateUpdateSession(
    undefined,
    cookies[api.cookieOperator.sessionName]
  );
  return auth && full;
}

const terminalCommand = (shell) => {
  const { SUDO_USER, SUDO_UID, HOME } = process.env;
  if (process.platform === 'linux' && !shell.includes('/')) {
    const result = child.spawnSync('/usr/bin/which', ['--', shell], { encoding: 'utf-8' });
    if (result.status === 0) {
      shell = result.stdout.trim() || shell;
    }
  }
  if (
    process.platform !== 'linux' || process.geteuid() !== 0
    || (!SUDO_USER && !SUDO_UID) || (SUDO_USER === 'root' && SUDO_UID === '0')
  ) {
    return { file: shell, args: [], cwd: HOME };
  }
  if (!SUDO_USER || SUDO_USER === 'root' || !/^[1-9]\d*$/.test(SUDO_UID)) {
    throw new Error('Invalid sudo user');
  }

  return {
    file: '/usr/sbin/runuser',
    args: [
      '--login',
      '--shell', shell,
      '--whitelist-environment', 'SERAPH_PATH,SERAPH_DATA,LANG,LC_ALL,LC_CTYPE,COLORTERM',
      '--', SUDO_USER
    ],
    cwd: '/'
  };
}

const attachTerminal = (server, api) => {
  const { isAllowedOrigin } = createOriginPolicy();
  const wss = new ws.WebSocketServer({
    server,
    path: '/pty',
    verifyClient: ({ req }, done) => done(
      isAllowedOrigin(req.headers.origin),
      403,
      'untrusted origin'
    )
  });

  wss.on('connection', (ws, req) => {
    const terminalSetting = api.configOperator.config.setting.terminal;

    if (!terminalSetting.enable) {
      ptyLog('REJECT', 'disabled');
      ws.close(1008, 'feature disabled');
      return;
    }

    if (!wssAuth(api, req)) {
      ptyLog('REJECT', 'unauthorized');
      ws.close(1008, 'authentication failed');
      return;
    }

    let pty;
    try {
      const { file, args, cwd } = terminalCommand(terminalSetting.shell[process.platform]);
      pty = spawn(
        file,
        args,
        {
          name: 'xterm-color',
          cols: 80,
          rows: 24,
          cwd,
          env: {
            ...process.env,
            SERAPH_PATH: path.join(__dirname, '..'),
            SERAPH_DATA: path.join(__dirname, './data'),
          },
        }
      );
    } catch (err) {
      console.error(err);
      ws.close(1011, 'startup failed');
      return;
    }

    ptyLog('CONNECT', pty.pid);
    let pingInterval = terminalSetting.lifecycle.ping > 0
      ? setInterval(() => {
        if (ws.readyState === ws.OPEN) {
          ptyLog('PING', pty.pid);
          ws.ping();
        }
      }, terminalSetting.lifecycle.ping * 1000) : undefined;
    let idleTimer;

    const resetIdleTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        ptyLog('CLOSE', pty.pid, `timeout`);
        ws.close(1000, 'timeout');
      }, terminalSetting.lifecycle.timeout * 60 * 1000);
    };
    resetIdleTimer();

    pty.onData((data) => {
      if (ws.readyState === ws.OPEN) {
        ws.send(data);
        resetIdleTimer();
      }
    });

    ws.on('message', (msg) => {
      if (cleaned) {
        return;
      }
      try {
        const parsed = JSON.parse(msg);
        if (parsed.type === 'input') {
          pty.write(parsed.data);
          resetIdleTimer();
        }
        if (parsed.type === 'resize') {
          pty.resize(parsed.cols, parsed.rows);
          ptyLog('RESIZE', pty.pid, `${parsed.cols}x${parsed.rows}`);
        }
      } catch (err) {
        console.error(err);
        ws.close(1011, 'message error');
      }
    });

    let cleaned = false;
    const cleanup = (reason, exited = false) => {
      if (cleaned) {
        return;
      }
      cleaned = true;
      clearTimeout(idleTimer);
      clearInterval(pingInterval);
      ptyLog('CLOSE', pty.pid, `${reason}`);
      if (exited) {
        return;
      }
      try {
        pty.kill();
      } catch (err) {
        console.error(err);
      }
    };

    pty.onExit(({ exitCode, signal }) => {
      if (cleaned) {
        return;
      }
      cleanup(`exited: ${exitCode}, signal: ${signal ?? 0}`, true);
      ws.close(1000, 'normal exit');
    });
    pty.on('error', (err) => {
      if (cleaned || /EIO|EAGAIN|errno 5/.test(err.code ?? '')) {
        return;
      }
      console.error(err);
      cleanup(`error: ${err.message}`);
      ws.close(1011, 'PTY error');
    });
    ws.on('close', () => cleanup('exited'));
    ws.on('error', (err) => cleanup(`error: ${err.message}`));
  });
  return wss;
}

exports.attachTerminal = attachTerminal;
