const os = require('os');
const fs = require('fs');
const { isUtf8 } = require('buffer');
const path = require('path');
const dotenv = require('dotenv');
const mime = require('mime');
const child = require('child_process');
const assert = require('assert');
const crypto = require('crypto');
const sharp = require('sharp');
const checkDiskSpace = require('check-disk-space').default
const si = require('systeminformation')

const APP_NAME = "Seraph";
const SERAPH_MAGIC = Buffer.from('535250480100', 'hex');
const X25519_PKCS8_HEADER = Buffer.from('302e020100300506032b656e04220420', 'hex');
const X25519_SPKI_HEADER = Buffer.from('302a300506032b656e032100', 'hex');

exports.APP_NAME = APP_NAME;
exports.SERAPH_MAGIC = SERAPH_MAGIC;
exports.X25519_PKCS8_HEADER = X25519_PKCS8_HEADER;
exports.X25519_SPKI_HEADER = X25519_SPKI_HEADER;

String.prototype.versionGE = function (min) {
  const left = this.split('.').map(Number);
  const right = min.split('.').map(Number);
  const len = Math.max(left.length, right.length);
  for (let i = 0; i < len; i += 1) {
    const padLeft = left[i] ?? 0;
    const padRight = right[i] ?? 0;
    if (padLeft !== padRight) {
      return padLeft > padRight;
    }
  }
  return true;
};

const isDev = process.env.NODE_MODE === 'dev';
const Permission = {
  lowSecurity: isDev ? 0o777 : 0o755,
  highSecurity: isDev ? 0o777 : 0o700,
  auto: (type) => type === 'private'
    ? Permission.highSecurity
    : Permission.lowSecurity,
  chmodSyncR: (unknownPath, mode) => {
    const stat = fs.lstatSync(unknownPath);
    if (stat.isSymbolicLink()) {
      return;
    }
    fs.chmodSync(unknownPath, mode);

    if (stat.isDirectory()) {
      fs.readdirSync(unknownPath)
        .forEach((file) => Permission.chmodSyncR(
          path.join(unknownPath, file),
          mode
        ))
    }
  }
};

exports.isDev = isDev;
exports.Permission = Permission;

// try .env.production.local first under production
// use .env as fallback
fs.copyFileSync(
  !isDev && fs.existsSync(path.join(__dirname, '../.env.production.local'))
    ? path.join(__dirname, '../.env.production.local')
    : path.join(__dirname, '../.env'),
  path.join(__dirname, '/.env')
);
fs.chmodSync(path.join(__dirname, '/.env'), Permission.lowSecurity);

dotenv.config();
const isLoopback = (hostname) => {
  const h = hostname.toLowerCase();
  return h === "localhost" || h === "::1" || /^127(\.\d{1,3}){3}$/.test(h);
}
const generateBaseURL = (protocol, hostname, port) => `${protocol}://${hostname}:${port}`;

exports.isLoopback = isLoopback;
exports.generateBaseURL = generateBaseURL;

// intro __dirname
const dataPath = {
  packageFilePath: path.join(__dirname, "../package.json"),
  buildDirPath: path.join(__dirname, "../build"),
  certDirPath: path.join(__dirname, "./cert"),
  dataDirPath: path.join(__dirname, "./data"),
  publicDirPath: path.join(__dirname, "./data/public"),
  privateDirPath: path.join(__dirname, "./data/private"),
  configFilePath: path.join(__dirname, "./data/config.json"),
  tokenFilePath: path.join(__dirname, "./data/token.json"),
  secretFilePath: path.join(__dirname, "./data/secret.json"),
  taskFilePath: path.join(__dirname, "./data/task.json"),
  styleFilePath: {
    crepe: path.join(__dirname, "./data/crepe.css"),
    code: path.join(__dirname, "./data/code.css")
  },
  authFilePath: path.join(__dirname, "./401.html"),
  extensionDirPath: path.join(__dirname, "../extensions"),
  appdataDirPath: process.platform === 'win32'
    ? path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), APP_NAME)
    : path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), APP_NAME),
  appdataFilePath: (filename) => path.join(dataPath.appdataDirPath, filename),
};

const extentPath = {
  epubConverterFilePath: path.join(dataPath.extensionDirPath, "./ranobe-tools/single/epub.py")
}
exports.dataPath = dataPath;
exports.extentPath = extentPath;

// setting should be consistent with defaultSetting in react
// minutes:
//   meta.token
//   lifecycle.timeout
// seconds
//   terminal.lifecycle.ping
//   task.delay
// change GET/auth/meta if metadata changes
const defaultConfig = {
  metadata: {
    passcode: [],
    password: "",
    cipher: "",
    terminal: false
  },
  clipboard: {
    permanent: null,
    directory: null,
    path: null
  },
  setting: {
    meta: {
      language: "en",
      token: {
        full: 720,
        temp: 15
      },
      session: {
        full: false,
        temp: true
      },
      secret: 5
    },
    welcome: {
      enable: {
        panel: true,
        temp: false,
        disk: true
      },
      interval: 45,
      window: {
        cpu: 120,
        temp: 60,
        memory: 80,
        storage: 20,
        disk: 60,
        net: 60
      },
      process: {
        sortBy: "cpu",
        count: 10
      }
    },
    file: {
      uploadSize: true,
      sort: {
        field: "name",
        reverse: false
      },
      preview: {
        enable: true,
        maxWidth: 320,
        maxHeight: 240
      }
    },
    crepe: {
      show: true,
      edit: "auto",
      save: 0,
      format: {
        encoding: "UTF-8",
        crlf: "LF"
      },
      feature: {
        code: true,
        blockEdit: true,
        toolbar: true,
        toc: true,
        encoding: true,
        crlf: true,
        stat: true,
        spellCheck: false
      },
      code: {
        lineNumber: true,
        lineGutter: false
      },
      shortcut: {
        save: "Mod-s",
        edit: "Mod-e",
        download: "Mod-d",
        blockText: "Mod-Alt-0",
        blockH1: "Mod-Alt-1",
        blockH2: "Mod-Alt-2",
        blockH3: "Mod-Alt-3",
        blockH4: "Mod-Alt-4",
        blockH5: "Mod-Alt-5",
        blockH6: "Mod-Alt-6",
        blockQuote: "Mod-Alt-q",
        blockDivider: "Mod-Alt-d",
        blockBullet: "Mod-Alt-u",
        blockOrdered: "Mod-Alt-o",
        blockTask: "Mod-Alt-t",
        blockImage: "Mod-Alt-g",
        blockCode: "Mod-Alt-`",
        blockTable: "Mod-Alt-p",
        blockLatex: "Mod-Alt-m",
        inlineBold: "Mod-b",
        inlineItalic: "Mod-i",
        inlineStrike: "Mod-q",
        inlineImage: "Mod-g",
        inlineCode: "Mod-`",
        inlineLatex: "Mod-m",
        inlineLink: "Mod-l",
      }
    },
    hare: {
      show: true,
      save: {
        noDelay: false,
        time: 2,
        ops: 8,
      },
      grade: {
        a: 100,
        b: 96,
        c: 92,
        d: 84,
        e: 72
      }
    },
    terminal: {
      enable: false,
      shell: {
        linux: "bash",
        win32: "powershell.exe"
      },
      lifecycle: {
        ping: 60,
        timeout: 30,
      },
      cursor: {
        blink: false,
        reflow: false,
        active: "block",
        inactive: "outline"
      },
      font: {
        size: 14,
        family: "Noto Sans Mono",
        weight: "normal",
        weightBold: "bold"
      },
      scroll: {
        back: 1000,
        normal: 1,
        fast: 4
      },
      text: {
        space: 0,
        height: 1,
        contrast: 1,
        separator: "()[]{} ',\"`─‘’|"
      },
      theme: {
        transparency: false,
        selectionBackground: "#C8D2E6",
        background: "#F8F8F8",
        foreground: "#383838",
        cursor: "#383838",
        cursorAccent: "#F8F8F8",
        black: "#383A42",
        blue: "#4078F2",
        cyan: "#0184BC",
        green: "#50A14F",
        magenta: "#A626A4",
        red: "#E45649",
        white: "#A0A1A7",
        yellow: "#C18401",
        brightBlack: "#4F525E",
        brightBlue: "#4078F2",
        brightCyan: "#0184BC",
        brightGreen: "#50A14F",
        brightMagenta: "#A626A4",
        brightRed: "#E45649",
        brightWhite: "#383A42",
        brightYellow: "#C18401"
      },
      control: {
        esc: true,
        ctrl: {
          A: false,
          B: true,
          C: true,
          D: false,
          E: false,
          F: false,
          G: false,
          H: false,
          I: false,
          J: false,
          K: false,
          L: false,
          M: false,
          N: false,
          O: false,
          P: false,
          Q: false,
          R: false,
          S: false,
          T: false,
          U: false,
          V: false,
          W: false,
          X: false,
          Y: false,
          Z: true
        }
      }
    },
    code: {
      show: true,
      edit: "auto",
      save: 0,
      format: {
        encoding: "UTF-8",
        crlf: "LF"
      },
      feature: {
        crepe: true,
        wrap: true,
        space: true,
        encoding: true,
        crlf: true,
        stat: true,
        scroll: true,
        spellCheck: false
      },
      indent: {
        size: 2,
        space: true,
        tabSize: 2,
      },
      line: {
        number: true,
        gutter: false
      },
      shortcut: {
        save: "Mod-s",
        edit: "Mod-e",
        download: "Mod-d",
        wrap: "Alt-z"
      }
    },
    task: {
      delay: 60
    },
    extension: {
      python: {
        linux: "python3",
        win32: "python"
      },
      pandoc: {
        linux: "pandoc",
        win32: "pandoc"
      }
    },
    epub: {
      enable: false,
      page: {
        split: true,
        front: true
      },
      nav: {
        link: false,
        prev: "← 前へ",
        next: "次へ →"
      },
      fade: {
        kana: null,
        opaque: "72",
        size: "84",
        top: "-6"
      },
      image: {
        show: true,
        width: null,
        altInline: true,
        altBlock: false,
        spec: true
      },
      text: {
        clearLine: true,
        showRuby: true,
        breakLine: ""
      },
      out: {
        html: false,
        vert: false,
        keep: false
      }
    }
  }
};

const tempBlackList = [
  'meta.token.full',
  'meta.token.temp',
  'meta.secret',
  'extension.python.*',
  'extension.pandoc.*',
  'terminal.*'
];

exports.defaultConfig = defaultConfig;
exports.tempBlackList = tempBlackList;

function APIException(code) {
  const err = new Error();
  err.name = 'APIException';
  err.code = code;
  Object.setPrototypeOf(err, APIException.prototype);
  return err;
}

const fileOperator = {
  tempPrefix: 'seraph-',
  saltFilePath: dataPath.appdataFilePath("salt.json"),

  operateInTemp: (handleOperate) =>
    fs.promises.mkdtemp(path.join(os.tmpdir(), fileOperator.tempPrefix))
      .then((tempdir) =>
        Promise.resolve()
          .then(() => handleOperate(tempdir))
          .finally(() => fs.promises.rm(tempdir, { recursive: true, force: true }))
      ),

  operateInTempSync: (handleOperateSync) => {
    const tempdir = fs.mkdtempSync(path.join(
      os.tmpdir(),
      fileOperator.tempPrefix
    ));
    try {
      handleOperateSync(tempdir);
    } finally {
      fs.rmSync(tempdir, { recursive: true, force: true });
    }
  },

  pathCombinator: (type, folderName, filename) => {
    const invalid = () => Object.assign(
      new Error('Invalid file path'),
      { code: 'INVALID_FILE_PATH' }
    );

    if (
      !['public', 'private'].includes(type)
        || /[\\:\0]/.test(folderName)
        || path.isAbsolute(folderName)
    ) {
      throw invalid();
    }

    const rootPath = type === 'private' ? dataPath.privateDirPath : dataPath.publicDirPath;
    const folderPath = path.resolve(rootPath, folderName);
    const relative = path.relative(rootPath, folderPath);
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
      throw invalid();
    }

    if (filename === undefined) {
      return {
        folderPath: folderPath,
        isRoot: relative === ''
      };
    } else if (!filename || ['.', '..'].includes(filename) || /[/\\:\0]/.test(filename)) {
      throw invalid();
    } else {
      return {
        folderPath: folderPath,
        filePath: path.join(folderPath, filename),
        isRoot: relative === ''
      };
    }
  },

  probeDir: (dirPath, mode) => {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath);
      fs.chmodSync(dirPath, mode ?? Permission.lowSecurity);
    }
    return fileOperator;
  },

  readConfig: () => {
    if (!fs.existsSync(dataPath.configFilePath)) {
      fs.writeFileSync(
        dataPath.configFilePath,
        JSON.stringify(defaultConfig, null, 2)
      );
      fs.chmodSync(dataPath.configFilePath, Permission.highSecurity);
    }
    return JSON.parse(fs.readFileSync(dataPath.configFilePath).toString('utf-8'));
  },

  saveConfig: (config) => {
    fs.writeFileSync(
      dataPath.configFilePath,
      JSON.stringify(config, null, 2)
    );
  },

  readToken: () => {
    if (!fs.existsSync(dataPath.tokenFilePath)) {
      fs.writeFileSync(
        dataPath.tokenFilePath,
        JSON.stringify([ ], null, 2)
      );
      fs.chmodSync(dataPath.tokenFilePath, Permission.highSecurity);
    }
    return JSON.parse(fs.readFileSync(dataPath.tokenFilePath).toString('utf-8'))
      .map((item) => ({
        full: false,
        ...item
      }));
  },

  saveToken: (token) => {
    fs.writeFileSync(
      dataPath.tokenFilePath,
      JSON.stringify(token, null, 2)
    );
  },

  readCard: (filePath) => {
    const data = fs.readFileSync(filePath);
    if (!isUtf8(data)) throw new Error('Invalid UTF-8');
    return JSON.parse(data.toString('utf-8').replace(/^\uFEFF/, ''));
  },

  saveCard: (filePath, card) => {
    fs.writeFileSync(
      filePath,
      JSON.stringify(card, null, 2)
    );
  },

  readSecret: () => {
    if (!fs.existsSync(dataPath.secretFilePath)) {
      fs.writeFileSync(
        dataPath.secretFilePath,
        JSON.stringify([ ], null, 2)
      );
      fs.chmodSync(dataPath.secretFilePath, Permission.highSecurity);
    }
    return JSON.parse(fs.readFileSync(dataPath.secretFilePath).toString('utf-8'));
  },

  saveSecret: (secret) => {
    fs.writeFileSync(
      dataPath.secretFilePath,
      JSON.stringify(secret, null, 2)
    );
  },

  readTask: () => {
    if (!fs.existsSync(dataPath.taskFilePath)) {
      fs.writeFileSync(
        dataPath.taskFilePath,
        JSON.stringify([ ], null, 2)
      );
      fs.chmodSync(dataPath.taskFilePath, Permission.highSecurity);
    }
    return JSON.parse(fs.readFileSync(dataPath.taskFilePath).toString('utf-8'));
  },

  saveTask: (task) => {
    fs.writeFileSync(
      dataPath.taskFilePath,
      JSON.stringify(task, null, 2)
    );
  },

  readStyle: (type) => {
    const filePath = dataPath.styleFilePath[type];
    if (!fs.existsSync(filePath)) {
      fs.closeSync(fs.openSync(filePath, 'w'));
      fs.chmodSync(filePath, Permission.lowSecurity);
    }
    return fs.readFileSync(filePath).toString('utf-8');
  },

  saveStyle: (type, style) => {
    fs.writeFileSync(dataPath.styleFilePath[type], style);
  },

  readSalt: () => {
    if (!fs.existsSync(fileOperator.saltFilePath)) {
      fs.writeFileSync(
        fileOperator.saltFilePath,
        JSON.stringify([ ], null, 2)
      );
      fs.chmodSync(fileOperator.saltFilePath, Permission.lowSecurity);
    }
    return JSON.parse(fs.readFileSync(fileOperator.saltFilePath).toString('utf-8'))
      .filter((item) => item.length > 0);
  },

  saveSalt: (salt) => {
    fs.writeFileSync(
      fileOperator.saltFilePath,
      JSON.stringify(salt, null, 2)
    );
  },

  readCert: () => {
    const privateCrt = fs.readFileSync(
      path.join(
        dataPath.certDirPath,
        `${process.env.REACT_APP_HOSTNAME}.crt`
      )
    );
    const privateKey = fs.readFileSync(
      path.join(
        dataPath.certDirPath,
        `${process.env.REACT_APP_HOSTNAME}.key`
      )
    );

    return {
      key: privateKey,
      cert: privateCrt
    };
  },

  // folder means dir under public/ or private/
  readFoldersList: (dirPath) => {
    if (!fs.existsSync(dirPath)) {
      return null;
    }

    let folderInfo = fs.readdirSync(dirPath, { withFileTypes: true })
    folderInfo = folderInfo.filter((item) => item.isDirectory())
    return folderInfo.map((item) => item.name);
  },

  readFileInfo: (folderPath, filename, abstract) => {
    const filePath = path.join(folderPath, filename)
    const stat = fs.lstatSync(filePath);
    const isDir = stat.isDirectory();

    return {
      name: filename,
      size: abstract
        ? undefined
        : isDir
        ? fs.readdirSync(filePath).length
        : stat.size,
      time: stat.birthtime,
      mtime: stat.mtime,
      type: isDir
        ? "directory"
        : (mime.getType(filename) ?? "unknown"),
      link: ["url", "desktop"].includes(filename.split('.').slice(-1)[0])
        ? fileOperator.readURL(filePath)
        : null
    }
  },

  readFolderInfo: (folderPath, abstract) => {
    if (!fs.existsSync(folderPath)) {
      return null;
    }

    let folderInfo = fs.readdirSync(folderPath, { withFileTypes: true })
    return folderInfo
      .map((item) => fileOperator.readFileInfo(folderPath, item.name, abstract))
      .filter((item) => !abstract || item.type === 'directory');
  },

  readURL: (filePath) => {
    let content;
    try {
      content = fs.readFileSync(filePath).toString('utf-8');
    } catch (err) {
      return null;
    }
  
    // win32 .url: [InternetShortcut] with URL= key
    if (/\[InternetShortcut\]/i.test(content)) {
      const matched = content.match(/^URL=(.+)$/m);
      return matched ? matched[1].trim() : null;
    }
  
    // linux .desktop: [Desktop Entry] with Type=Link
    if (
      /\[Desktop Entry\]/i.test(content)
        && /^Type=Link$/m.test(content)
    ) {
      const matched = content.match(/^URL=(.+)$/m);
      return matched ? matched[1].trim() : null;
    }
    return null;
  },

  writeURL: (filePath, url) => {
    let content;
    if (process.platform === 'win32') {
      content = '[InternetShortcut]\r\nURL=' + url + '\r\n';
    } else {
      content = '[Desktop Entry]\nType=Link\nURL=' + url + '\n';
    }
    fs.writeFileSync(filePath, content, 'utf-8');
  },

  modifyLink: (filePath, url) => {
    let content;
    try {
      content = fs.readFileSync(filePath).toString('utf-8');
    } catch (err) {
      return false;
    }
  
    let found = false;
    if (/\[InternetShortcut\]/i.test(content)) {
      found = /^URL=(.+)$/m.test(content);
    } else if (
      /\[Desktop Entry\]/i.test(content)
        && /^Type=Link$/m.test(content)
    ) {
      found = /^URL=(.+)$/m.test(content);
    }
    if (!found) {
      return false;
    }
  
    fs.writeFileSync(
      filePath,
      content.replace(/^URL=.+$/m, 'URL=' + url),
      'utf-8'
    );
    return true;
  },

  encryptFile: (srcPath, dstPath) => {
    const [salt, publicKeyHex] = configOperator.config.metadata.cipher.split(':');
    const recipientPublicKey = crypto.createPublicKey({
      key: Buffer.concat([
        X25519_SPKI_HEADER,
        Buffer.from(publicKeyHex, 'hex')
      ]),
      format: 'der',
      type: 'spki'
    });

    const {
      privateKey: ephPrivate,
      publicKey: ephPublic
    } = crypto.generateKeyPairSync('x25519');
    const ephPublicBytes = ephPublic.export({
      type: 'spki',
      format: 'der'
    }).subarray(-32);

    const sharedSecret = crypto.diffieHellman({
      privateKey: ephPrivate,
      publicKey: recipientPublicKey
    });
    const aesKey = crypto.createHash('sha256')
      .update(sharedSecret)
      .update(salt)
      .digest();

    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', aesKey, iv);
    const input = fs.readFileSync(srcPath);
    const encrypted = Buffer.concat([cipher.update(input), cipher.final()]);
    const authTag = cipher.getAuthTag();

    // SERAPH_MAGIC(6) + ephPublic(32) + iv(16) + authTag(16) + ciphertext
    fs.writeFileSync(dstPath, Buffer.concat([
      SERAPH_MAGIC,
      ephPublicBytes,
      iv,
      authTag,
      encrypted
    ]));
  },

  decryptFile: (srcPath, dstPath, privateKey) => {
    const salt = configOperator.getSalt();
    const data = fs.readFileSync(srcPath);
    const offset = SERAPH_MAGIC.length;
    const magic = data.subarray(0, SERAPH_MAGIC.length);

    let ephPublicKey, iv, authTag, encrypted
    try {
      assert(magic.equals(SERAPH_MAGIC));
      ephPublicKey = crypto.createPublicKey({
        key: Buffer.concat([
          X25519_SPKI_HEADER,
          data.subarray(offset, offset + 32)
        ]),
        format: 'der',
        type: 'spki'
      });
      iv = data.subarray(offset + 32, offset + 48);
      authTag = data.subarray(offset + 48, offset + 64);
      encrypted = data.subarray(offset + 64);
    } catch (_) {
      throw new APIException("INVALID_FORMAT");
    }

    const recipientPrivateKey = crypto.createPrivateKey({
      key: Buffer.concat([
        X25519_PKCS8_HEADER,
        crypto.scryptSync(privateKey, salt, 32)
      ]),
      format: 'der',
      type: 'pkcs8'
    });

    const sharedSecret = crypto.diffieHellman({
      privateKey: recipientPrivateKey,
      publicKey: ephPublicKey
    });
    const aesKey = crypto.createHash('sha256')
      .update(sharedSecret)
      .update(salt).digest();

    const decipher = crypto.createDecipheriv('aes-256-gcm', aesKey, iv);
    decipher.setAuthTag(authTag);

    let decrypted;
    try {
      decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final()
      ]);
    } catch {
      throw new APIException("INVALID_CIPHER");
    }
    fs.writeFileSync(dstPath, decrypted);
  },

  isEncrypted: (filePath) => {
    try {
      const fd = fs.openSync(filePath, 'r');
      const buf = Buffer.alloc(SERAPH_MAGIC.length);
      fs.readSync(fd, buf, 0, SERAPH_MAGIC.length, 0);
      fs.closeSync(fd);
      return buf.equals(SERAPH_MAGIC);
    } catch {
      return false;
    }
  },

  sendThumbnail: (res, filePath) => {
    res.setHeader('Cache-Control', 'no-store');
    return Promise.resolve().then(() => {
      const { maxWidth, maxHeight } = configOperator.config.setting.file.preview;
      return sharp(filePath, { animated: false })
        .rotate()
        .resize({
          width: maxWidth,
          height: maxHeight,
          fit: 'inside',
          withoutEnlargement: true
        })
        .webp()
        .toBuffer();
    }).then((image) => {
      res.type('image/webp').send(image);
    }).catch(() => {
      res.status(422).end();
    });
  }
};
exports.fileOperator = fileOperator;

// avoid console.log error
;(function () {
  fileOperator
    .probeDir(dataPath.dataDirPath)
    .probeDir(dataPath.publicDirPath)
    .probeDir(dataPath.privateDirPath, Permission.highSecurity)
    .probeDir(dataPath.appdataDirPath);

  fileOperator.readConfig();
  fileOperator.readToken();
  fileOperator.readTask();
  fileOperator.readStyle("crepe");
  fileOperator.readStyle("code");
  fileOperator.readSalt();
})();

const configOperator = {
  getValue: (obj, key) =>
    key.split(".").reduce((current, nextKey) => current?.[nextKey], obj),

  hasKey: (obj, key) =>
    configOperator.getValue(obj, key) !== undefined,

  checkKey: (obj, key, value) =>
    typeof configOperator.getValue(obj, key) === typeof value
      || value === null
      || configOperator.getValue(obj, key) === null,

  setValue: (obj, key, value) => {
    const parts = key.split(".");
    if (parts.length > 1) {
      const outerKey = parts[0];
      const innerKeys = parts.slice(1).join(".");
      return {
        ...obj,
        [outerKey]: configOperator.setValue(obj[outerKey], innerKeys, value)
      }
    } else {
      return {
        ...obj,
        [key]: value
      }
    }
  },

  config: fileOperator.readConfig(),
  setConfig: (handle) => {
    const newConfig = handle(configOperator.config);
    fileOperator.saveConfig(newConfig);
    configOperator.config = newConfig;
  },

  setConfigMetadata: (key, value) => {
    configOperator.setConfig((config) => ({
      ...config,
      metadata: {
        ...config.metadata,
        [key]: value
      }
    }));
  },

  getMetadata: () => {
    const {
      passcode,
      password,
      cipher,
      ...metadata
    } = configOperator.config.metadata;
    return {
      ...metadata,
      salt: cipher.split(":")[0],
      appdata: dataPath.appdataDirPath,
      platform: process.platform
    };
  },

  addConfigPasscode: (code) => {
    if (code === undefined) {
      code = crypto.randomInt(0, 1000000).toString().padStart(6, '0');
    } else if (typeof code === 'number') {
      code = code.toString();
    }
    assert(typeof code === 'string' && /^[0-9]{6}$/.test(code));

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(code, salt, 64).toString('hex');
    configOperator.setConfigMetadata("passcode", [
      ...configOperator.config.metadata.passcode,
      {
        code: `${salt}:${hash}`,
        timestamp: Date.now()
          + configOperator.config.setting.meta.secret * 60 * 1000
      }
    ]);
    return code;
  },

  verifyConfigPasscode: (code) => {
    const timeNow = Date.now();
    configOperator.setConfigMetadata("passcode",
      configOperator.config.metadata.passcode.filter(
        (item) =>
          item.timestamp - timeNow > 0
      )
    );

    if (typeof code === 'number') {
      code = code.toString();
    }
    if (typeof code !== 'string' || !/^[0-9]{6}$/.test(code)) {
      return false;
    }

    const passcodeIndex = configOperator.config.metadata.passcode.findIndex((item) => {
      const [salt, hash] = item.code.split(':');
      const candidate = crypto.scryptSync(code, salt, 64).toString('hex');
      return crypto.timingSafeEqual(
        Buffer.from(candidate, 'hex'),
        Buffer.from(hash, 'hex')
      );
    });
    if (passcodeIndex >= 0) {
      configOperator.setConfigMetadata("passcode",
        configOperator.config.metadata.passcode.filter(
          (_, index) =>
            index !== passcodeIndex
        )
      );
      return true;
    } else {
      return false;
    }
  },

  setConfigClipboard: (path, permanent) => {
    const { filePath } = fileOperator.pathCombinator(...path);
    configOperator.setConfig((config) => ({
      ...config,
      clipboard: {
        permanent: permanent,
        directory: fs.lstatSync(filePath).isDirectory(),
        path: path
      }
    }));
  },

  renameClipboard: (type, folderName, filename, newFilename) => {
    const clipboard = configOperator.config.clipboard;
    if (clipboard.path === null || clipboard.path[0] !== type) {
      return;
    }

    let newClipboardPath;
    const [_, oldClipboardFolderName, newClipboardFilename] = clipboard.path;
    const oldFullPath = folderName.length ? `${folderName}/${filename}` : filename;
    const newFullPath = folderName.length ? `${folderName}/${newFilename}` : newFilename;

    if (oldClipboardFolderName === folderName && newClipboardFilename === filename) {
      newClipboardPath = [type, folderName, newFilename];
    } else if (
      oldClipboardFolderName === oldFullPath
        || oldClipboardFolderName.startsWith(`${oldFullPath}/`)
    ) {
      newClipboardPath = [
        type,
        newFullPath + oldClipboardFolderName.slice(oldFullPath.length),
        newClipboardFilename
      ];
    } else {
      return;
    }

    configOperator.setConfig((config) => ({
      ...config,
      clipboard: { ...config.clipboard, path: newClipboardPath }
    }));
  },

  deleteClipboard: () => {
    if (configOperator.config.clipboard.path !== null) {
      const { filePath } = fileOperator.pathCombinator(
        ...configOperator.config.clipboard.path
      );

      if (!fs.existsSync(filePath)) {
        configOperator.clearConfigClipboard();
        return true;
      }
    }
    return false;
  },

  clearConfigClipboard: () => {
    configOperator.setConfig((config) => ({
      ...config,
      clipboard: {
        permanent: null,
        directory: null,
        path: null
      }
    }));
  },

  setConfigSetting: (key, value) => {
    configOperator.setConfig((config) => ({
      ...config,
      setting: configOperator.setValue(config.setting, key, value)
    }));
  },

  savePassword: (password) => {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    configOperator.setConfigMetadata("password", `${salt}:${hash}`)
  },

  verifyPassword: (password) => {
    const [salt, hash] = configOperator.config.metadata.password.split(':');
    const candidate = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(candidate, 'hex'), Buffer.from(hash, 'hex'));
  },

  getSalt: () => configOperator.config.metadata.cipher.split(':')[0],
  saveCipher: (privateKey) => {
    // salt cannot be changed if set
    // because original encrypted files cannot be decrypted
    // once user changed privateKey after initialization
    let salt = configOperator.getSalt();
    if (salt.length === 0) {
      salt = crypto.randomBytes(16).toString('hex');
    }
    saltOperator.addSalt(salt);
    const privateKeyObj = crypto.createPrivateKey({
      key: Buffer.concat([
        X25519_PKCS8_HEADER,
        crypto.scryptSync(privateKey, salt, 32)
      ]),
      format: 'der',
      type: 'pkcs8'
    });
    const publicKeyHex = crypto.createPublicKey(privateKeyObj)
      .export({ type: 'spki', format: 'der' })
      .subarray(-32)
      .toString('hex');
    configOperator.setConfigMetadata("cipher", `${salt}:${publicKeyHex}`);
  }
}


const checkConfig = (config, defaultConfig) => {
  const default_config_keys = Object.keys(defaultConfig)
  const config_keys = Object.keys(config)

  default_config_keys.forEach((key) => {
    if (config[key] === undefined) {
      config[key] = defaultConfig[key]
    }
    if (Array.isArray(defaultConfig[key])) {
      if (!Array.isArray(config[key])) {
        config[key] = [...defaultConfig[key]];
      }
      return;
    }
    if (typeof defaultConfig[key] === 'object' && defaultConfig[key] !== null) {
      checkConfig(config[key], defaultConfig[key]);
    }
  });
  config_keys.forEach((key) => {
    if (!default_config_keys.includes(key)) {
      delete config[key];
    }
  });
  return config;
};
configOperator.setConfig((config) => checkConfig(config, defaultConfig));

exports.configOperator = configOperator;
exports.checkConfig = checkConfig;

const expiredPeriod = (temp = false) =>
  configOperator.config.setting.meta.token[temp ? 'temp' : 'full'] * 60 * 1000;

const cookieOperator = {
  sessionName: "seraph_auth",
  setSessionCookie: (res, session, temp = false) => res.cookie(
    cookieOperator.sessionName,
    session,
    {
      httpOnly: true,
      secure: !isDev,
      sameSite: "lax",
      ...(
        configOperator.config.setting.meta.session[temp ? 'temp' : 'full']
          ? {}
          : { maxAge: expiredPeriod(temp) }
      )
    }
  ),

  deleteSessionCookie: (res) => res.clearCookie(
    cookieOperator.sessionName
  )
};

const tokenOperator = {
  token: fileOperator.readToken(),
  setToken: (handle) => {
    const newToken = handle(tokenOperator.token);
    fileOperator.saveToken(newToken);
    tokenOperator.token = newToken;
  },

  addNewSession: (res, full = true) => {
    const session = crypto.randomBytes(32).toString('hex');
    cookieOperator.setSessionCookie(res, session, !full);
    tokenOperator.setToken((token) => [...token, {
      session: session,
      full: full,
      timestamp: Date.now() + expiredPeriod(!full)
    }]);
    return session;
  },

  deleteSession: (res, session) => {
    cookieOperator.deleteSessionCookie(res);
    tokenOperator.setToken((token) =>
      token.filter((item) => item.session !== session)
    );
  },

  validateUpdateSession: (res, session, isAuto) => {
    const __clearExpiredSessions = () => {
      const timeNow = Date.now();
      tokenOperator.setToken((token) => 
        token.filter((item) => item.timestamp - timeNow > 0 )
      );
    };
    __clearExpiredSessions();

    let sessionIndex = tokenOperator.token.findIndex(
      (item) => item.session === session
    )
    if (sessionIndex >= 0) {
      // res is undefined when wssAuth() called
      if (res !== undefined && !isAuto) {
        cookieOperator.setSessionCookie(
          res,
          session,
          !tokenOperator.token[sessionIndex].full
        );
        tokenOperator.setToken((token) => {
          token[sessionIndex].timestamp = Date.now()
            + expiredPeriod(!token[sessionIndex].full);
          return token;
        });
      }
      return {
        auth: true,
        full: tokenOperator.token[sessionIndex].full ?? false
      };
    } else {
      return {
        auth: false,
        full: false
      };
    }
  }
};

const checkerOperator = {
  pass: (miss) => {
    const notPassed = miss instanceof Array && miss.length > 0
    return {
      pass: !notPassed,
      miss: notPassed ? miss : []
    }
  },

  checkFiles: (files) => () => {
    return checkerOperator.pass(
      files
        .filter((file) => !fs.existsSync(file) || fs.lstatSync(file).isDirectory())
        .map((item) => ({ id: path.normalize(item), cat: "Files" }))
    )
  },

  checkPandoc: () => () => {
    try {
      child.execFileSync(
        configOperator.config.setting.extension.pandoc[process.platform],
        ['--version']
      );
      return checkerOperator.pass()
    } catch (_) {
      return checkerOperator.pass([{ id: "pandoc", cat: "Packages" }]);
    }
  },

  checkPython: (minVersion) => () => {
    try {
      const stdout = child.execFileSync(
        configOperator.config.setting.extension.python[process.platform],
        ['--version'],
        { encoding: 'utf8' }
      );
      const version = stdout.match(/Python ([.0-9]+)/)[1];
      assert(version.versionGE(minVersion))
      return checkerOperator.pass()
    } catch (_) {
      return checkerOperator.pass([{ id: `python (≥${minVersion})`, cat: "Packages" }]);
    }
  },

  checkPip: (packages) => () => {
    const script = `
      import json
      import importlib.util
      missing = [p for p in ${JSON.stringify(packages)} if importlib.util.find_spec(p) is None]
      print(json.dumps(missing))
    `.replaceAll("\n      ", "\n");

    try {
      const stdout = child.execFileSync(
        configOperator.config.setting.extension.python[process.platform],
        ['-c', script],
        { encoding: 'utf8' }
      );
      const miss = JSON.parse(stdout.trim());
      return checkerOperator.pass(
        miss.map((pkg) => ({ id: pkg, cat: "Pip packages" }))
      );
    } catch (_) {
      return checkerOperator.pass(
        packages.map((pkg) => ({ id: pkg, cat: "Pip packages" }))
      );
    }
  },

  check: (handles) => {
    let results = {}
    const rawMiss = handles.reduce(
      (prev, curr) => [...prev, ...curr().miss],
      []
    );
    rawMiss.forEach((item) => {
      if (results.hasOwnProperty(item.cat)) {
        results[item.cat].push(item.id)
      } else {
        results[item.cat] = [item.id]
      }
    });
    return results
  }
}

const checkerParam = {
  epubConverter: [
    checkerOperator.checkFiles([extentPath.epubConverterFilePath]),
    checkerOperator.checkPandoc(),
    checkerOperator.checkPython('3.8'),
    checkerOperator.checkPip(['numpy', 'PIL', 'bs4', 'markdown_it'])
  ]
}

const cardOperator = function (filePath) {
  this.card = fileOperator.readCard(filePath);
  this.valid = cardOperator.isValid(this.card);

  this.setCard = (handle) => {
    if (!this.valid) {
      return false;
    }

    const newCard = handle(this.card);
    fileOperator.saveCard(filePath, newCard);
    this.card = newCard;
  }

  this.addCard = (query, key) => {
    if (!this.valid) {
      return false;
    }

    let id;
    do {
      id = crypto.randomBytes(16).toString('hex');
    } while (this.card.findIndex((item) => item.id === id) !== -1);

    const newCard = {
      id: id,
      query: query,
      key: key,
      time: Date.now(),
      point: Array(this.card.length ? this.card[0].point.length : 0).fill(-1)
    };
    this.setCard((card) => [...card, newCard]);
    return newCard;
  };

  this.editCard = (index, query, key) => {
    if (!this.valid) {
      return false;
    }

    this.setCard((card) => card.map((item, card_index) => card_index === index
      ? { ...item, query: query, key: key }
      : item
    ));
  };

  this.deleteCard = (index) => {
    if (!this.valid) {
      return false;
    }

    this.setCard((card) => card.filter((_, card_index) => card_index !== index));
  };

  this.syncCard = (start, index, update) => {
    if (!this.valid) {
      return false;
    }

    if (start === true) {
      this.setCard((card) => card.map((item) => ({
        ...item,
        point: [...item.point, -1]
      })));
      return true;
    }

    if (
      start !== false
        || !Number.isInteger(index)
        || index < 0
        || this.card.length === 0
        || update === null
        || typeof update !== 'object'
        || Array.isArray(update)
        || Object.keys(update).length !== this.card.length
        || !this.card.every((item) =>
          index === item.point.length - 1
            && Object.prototype.hasOwnProperty.call(update, item.id)
            && [-1, 0, 1].includes(update[item.id])
        )
    ) {
      return false;
    }

    this.setCard((card) => card.map((item) => ({
      ...item,
      point: [...item.point.slice(0, index), update[item.id]]
    })));
    return true;
  };
}

cardOperator.isValid = (hare) => {
  if (!Array.isArray(hare)) {
    return false;
  }

  const ids = new Set();
  let pointLength;
  return hare.every((item) => {
    if (
      item === null
        || typeof item !== 'object'
        || Array.isArray(item)
        || typeof item.id !== 'string'
        || item.id.length === 0
        || ids.has(item.id)
        || typeof item.query !== 'string'
        || typeof item.key !== 'string'
        || !Number.isFinite(item.time)
        || !Array.isArray(item.point)
        || !item.point.every((point) => [-1, 0, 1].includes(point))
        || (pointLength !== undefined && item.point.length !== pointLength)
    ) {
      return false;
    }

    ids.add(item.id);
    pointLength = item.point.length;
    return true;
  });
};

const taskDelay = () => configOperator.config.setting.task.delay >= 0
  ? Date.now() + configOperator.config.setting.task.delay * 1000
  : -1;

const secretOperator = {
  secret: fileOperator.readSecret(),
  setSecret: (handle) => {
    const newSecret = handle(secretOperator.secret);
    fileOperator.saveSecret(newSecret);
    secretOperator.secret = newSecret;
  },

  isSecret: (filePath) => {
    const relative = path.relative(dataPath.privateDirPath, filePath);
    if (
      relative === ''
        || relative === '..'
        || relative.startsWith(`..${path.sep}`)
        || path.isAbsolute(relative)
    ) {
      return false;
    }
    return secretOperator.secret.includes(relative.split(path.sep)[0]);
  },

  markSecret: (folderName) => {
    secretOperator.setSecret((secret) => secret.includes(folderName)
      ? secret
      : [...secret, folderName]
    );
  },

  renameSecret: (oldFolderName, newFolderName) => {
    if (!secretOperator.secret.includes(oldFolderName)) {
      return;
    }
    secretOperator.setSecret((secret) => [...new Set(
      secret.map(
        (item) => item === oldFolderName
          ? newFolderName
          : item
      )
    )]);
  },

  removeSecret: (folderName) => {
    secretOperator.setSecret(
      (secret) =>
        secret.filter((item) => item !== folderName)
    );
  }
};

const taskOperator = {
  task: fileOperator.readTask(),
  setTask: (handle) => {
    const newTask = handle(taskOperator.task);
    fileOperator.saveTask(newTask);
    taskOperator.task = newTask;
  },

  __clearExpiredTask: () => {
    const timeNow = Date.now();
    taskOperator.setTask((task) => task.filter(
      (item) => (
        item.deleteTime === null
          || item.deleteTime === -1
          || item.deleteTime >= timeNow
      )
    ));
  },

  findTask: (id, createTime) => {
    taskOperator.__clearExpiredTask();
    return taskOperator.task.findIndex(
      (item) => item.id === id && item.createTime === createTime
    )
  },

  accessTask: () => {
    taskOperator.__clearExpiredTask();
    return taskOperator.task;
  },

  addTask: (name, description, type, dueTime) => {
    taskOperator.__clearExpiredTask();
    const id = crypto.randomBytes(16).toString('hex');

    const newTask = {
      id: id,
      createTime: Date.now(),
      name: name,
      description: description,
      type: type,
      dueTime: dueTime,
      deleteTime: null
    };
    taskOperator.setTask((task) => [ newTask, ...task ])
    return {
      id: newTask.id,
      createTime: newTask.createTime
    };
  },

  tickTask: (index) => {
    taskOperator.setTask((task) => {
      task[index].deleteTime = task[index].type === 'sync'
        ? task[index].dueTime
        : taskDelay();
      return task;
    })
    return taskOperator.task[index];
  },

  untickTask: (index) => {
    taskOperator.setTask((task) => {
      task[index].deleteTime = null;
      return task;
    })
  },

  editTask: (index, name, description, type, dueTime) => {
    taskOperator.setTask((task) => {
      if (type !== 'sync' && task[index].deleteTime !== null) {
        task[index].deleteTime = taskDelay();
      }
      if (type === 'sync' && task[index].deleteTime !== null) {
        task[index].deleteTime = dueTime;
      }
      task[index] = {
        ...task[index],
        name: name,
        description: description,
        type: type,
        dueTime: dueTime
      };
      return task;
    })
    return taskOperator.task[index];
  },

  deleteTask: (index) => {
    taskOperator.setTask((task) => task.filter(
      (_, task_index) => index !== task_index
    ));
  }
};

const styleOperator = {
  style: {
    crepe: fileOperator.readStyle("crepe"),
    code: fileOperator.readStyle("code")
  },

  setStyle: (type, handle) => {
    const newStyle = handle(styleOperator.style[type]);
    fileOperator.saveStyle(type, newStyle);
    styleOperator.style[type] = newStyle;
  },

  isValid: (css) => {
    let depth = 1, index = 0;
    while (index < css.length) {
      const ch = css[index];
      if (ch === '/' && css[index + 1] === '*') {
        const end = css.indexOf('*/', index + 2);
        if (end === -1) {
          return false;
        }
        index = end + 2;
        continue;
      }

      if (ch === '"' || ch === "'") {
        index += 1;
        const quote = ch;
        let closed = false;
        while (index < css.length) {
          if (css[index] === '\\') {
            index += 2;
            continue;
          }
          if (css[index] === quote) {
            index += 1;
            closed = true;
            break;
          }
          index += 1;
        }
        if (!closed) {
          return false;
        }
        continue;
      }

      if (ch === '{') {
        depth += 1;
      } else if (ch === '}') {
        depth--;
        if (depth <= 0) {
          return false;
        }
      }
      index += 1;
    }
    return depth === 1;
  }
};

const saltOperator = {
  salt: fileOperator.readSalt(),
  selfCheckOnStart: false,

  setSalt: (handle) => {
    const newSalt = handle(saltOperator.salt);
    fileOperator.saveSalt(newSalt);
    saltOperator.salt = newSalt;
  },

  addSalt: (salt) => {
    saltOperator.setSalt((salts) =>
      salt.length === 0 || salts.includes(salt)
        ? salts
        : [...salts, salt]
    );
  },

  cruiseEncrypted: (currentDir) => {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (saltOperator.cruiseEncrypted(fullPath)) {
          return true;
        }
      } else if (entry.isFile() && fileOperator.isEncrypted(fullPath)) {
        return true;
      }
    }
    return false;
  },

  selfCheck: () => {
    const salt = configOperator.getSalt();
    const hasSalt = saltOperator.salt.includes(salt);
    saltOperator.addSalt(salt);
    return !hasSalt && (
      saltOperator.cruiseEncrypted(dataPath.privateDirPath)
        || saltOperator.cruiseEncrypted(dataPath.publicDirPath)
    );
  },

  getSelfCheck: () => {
    const result = saltOperator.selfCheckOnStart;
    saltOperator.selfCheckOnStart = false;
    return result;
  }
};

;(function () {
  saltOperator.selfCheckOnStart = saltOperator.selfCheck();
})();

exports.expiredPeriod = expiredPeriod;
exports.cookieOperator = cookieOperator;
exports.taskDelay = taskDelay;
exports.tokenOperator = tokenOperator;
exports.checkerOperator = checkerOperator;
exports.checkerParam = checkerParam;
exports.cardOperator = cardOperator;
exports.taskOperator = taskOperator;
exports.secretOperator = secretOperator;
exports.styleOperator = styleOperator;
exports.saltOperator = saltOperator;


// seraph and server info
const infoOperator = {
  maxWindow: 200,
  recordInterval: 1000,

  history: [],
  push: ([cpu, temp, mem, disk, net]) => {
    if (infoOperator.history.length >= infoOperator.maxWindow) {
      infoOperator.history.shift();
    }
    infoOperator.history.push({
      cpu: cpu,
      temp: temp,
      mem: mem,
      disk: disk,
      net: net,
      time: Date.now()
    })
  },
  // Array.filter keeps the order
  laterThan: (timestamp = 0) =>
    infoOperator.history.filter((item) => item.time > timestamp),

  version: () => {
    const pkg = JSON.parse(fs.readFileSync(dataPath.packageFilePath).toString('utf-8'));
    return pkg.version;
  },

  osInfoAsync: () => Promise.all([
    infoOperator.diskUsage(),
    si.system(),
    si.bios(),
    si.osInfo(),
    si.cpu(),
    si.uuid()
  ]).then(([{ size }, systemInfo, biosInfo, osInfo_, cpuInfo, uuid]) => {
    const networkInterfaces = Object
      .entries(os.networkInterfaces())
      .map(([ name, interfaces ]) => [ name, interfaces.filter((item) =>
        !item.internal && item.family === 'IPv4'
      )])
      .filter(([ name, interfaces ]) =>
        !name.startsWith("veth") && interfaces.length > 0
      );

    return {
      memory: os.totalmem(),
      storage: size,
      uptime: undefined,
      userAtHostname: os.userInfo().username + '@' + os.hostname(),
      manufacturer: systemInfo.manufacturer,
      model: systemInfo.model,
      serial: systemInfo.serial,
      virtual: systemInfo.virtual ? systemInfo.virtualHost : null,
      biosVersion: biosInfo.version,
      platform: process.platform === 'linux'
        ? `${osInfo_.distro} ${osInfo_.release} (${osInfo_.codename}) ${osInfo_.arch}`
        : `${osInfo_.distro} (${osInfo_.codename}) ${osInfo_.arch}`,
      kernel: osInfo_.kernel,
      cpu: {
        model: cpuInfo.manufacturer + ' ' + cpuInfo.brand,
        speed: cpuInfo.speed,
        cores: cpuInfo.cores,
        cache: cpuInfo.cache
      },
      mac: uuid.macs[0] ?? "",
      network: Object.fromEntries(networkInterfaces)
    }
  }),

  // unrelated  to time
  cpuUsage: () => si.currentLoad()
    .then(({ currentLoad }) => currentLoad / 100),
  cpuTemp: () => si.cpuTemperature()
    .then((result) => result?.main ?? 0),
  memoryUsage: () => os.freemem(),
  diskUsage: () => Promise.all([
    checkDiskSpace(dataPath.dataDirPath),
    si.fsStats()
  ]).then(([{ free, size }, res]) => ({
    free: free,
    size: size,
    rx: res?.rx_sec ?? 0,
    wx: res?.wx_sec ?? 0
  })),

  physicalInterface: /^(eth|ens|enp|em|wlan|wlp)/,
  netUsage: () => si.networkStats()
    .then((stats) => {
      const filtered = stats.filter((iface) =>
        process.platform === 'linux'
          ? infoOperator.physicalInterface.test(iface.iface)
          : iface.operstate === 'up' && !iface.iface.startsWith('vEthernet')
      );
      return {
        rx: filtered.reduce((prev, curr) => prev + (curr.rx_sec ?? 0), 0),
        tx: filtered.reduce((prev, curr) => prev + (curr.tx_sec ?? 0), 0),
      };
    }),

  processList: (by, count) => si.processes().then(({ list }) =>
    list
      .sort((left, right) => right[by] - left[by])
      .filter(({ name }) => name !== 'System Idle Process')
      .slice(0, count)
      .map(({ name, pid, cpu, mem, priority }) => ({ name, pid, cpu, mem, priority }))
  )
};

setInterval(() => {
  Promise.resolve()
    .then(() => Promise.all([
      infoOperator.cpuUsage(),
      infoOperator.cpuTemp(),
      infoOperator.memoryUsage(),
      infoOperator.diskUsage(),
      infoOperator.netUsage()
    ]))
    .then(infoOperator.push)
    .catch(console.error);
}, infoOperator.recordInterval);

exports.infoOperator = infoOperator;
exports.cachedInfo = infoOperator.osInfoAsync();


function Status() { }
exports.Status = Status;

Status.statusCode = {
  BeforeAuth: "BA",
  AuthFailed: "AF",
  AuthSuccess: "AS",
  ExecFailed: "EF",
  ExecSuccess: "ES"
}

Status.authErrCode = {
  NotInit: "NI",
  InvalidToken: "IT"
}

Status.execErrCode = {
  PermissionDenied: "PD",
  IncorrectPassword: "IP",
  ResourcesUnexist: "RU",
  TypeCheckFailed: "TCF",
  IdentifierConflict: "IC",
  FileUnderRoot: "FUR",
  LinkNotFound: "LNF",
  FileModuleError: "FME",
  PasswordUnexist: "PU",
  InvalidEncrypt: "IE",
  InvalidDecrypt: "ID",
  MaliceDetected: "MD",
  EnvironmentMissing: "EM",
  ExtensionError: "EE",
  DuplicateRequest: "DR",
  InternalServerError: "ISE"
}

Status.prototype.status = Status.statusCode.BeforeAuth;
Status.prototype.pass = undefined;
Status.prototype.err = null;

Status.prototype.addAuthStatus = function (errorCode, pass) {
  [this.status, this.pass, this.err] = errorCode
    ? [Status.statusCode.AuthFailed, null, errorCode]
    : [Status.statusCode.AuthSuccess, pass, null];
}

Status.prototype.addExecStatus = function (errorCode) {
  [this.status, this.err] = errorCode
    ? [Status.statusCode.ExecFailed, errorCode]
    : [Status.statusCode.ExecSuccess, null];
}

Status.prototype.notAuthSuccess = function () {
  return this.status !== Status.statusCode.AuthSuccess;
}

Status.prototype.authTempPass = function () {
  return this.pass;
}

Status.prototype.generateReport = function () {
  let result = { statusCode: this.status }
  return this.err ? { ...result, errorCode: this.err } : result;
}

// next(api.errorStreamControl) indicates a controllable error
const errorStreamControl = new Error("SERAPH");
errorStreamControl.validity = true;
exports.errorStreamControl = errorStreamControl;
