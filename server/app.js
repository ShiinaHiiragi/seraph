let express = require('express');
let compression = require('compression');
let cookieParser = require('cookie-parser');
let accessLog = require('./log');
let cors = require('cors');
let path = require('path');

let publicRouter = require('./routes/public');
let privateRouter = require('./routes/private');

let infoRouter = require('./routes/info');
let authRouter = require('./routes/auth');
let fileRouter = require('./routes/file');
let folderRouter = require('./routes/folder');
let configRouter = require('./routes/config');

let crepeRouter = require('./routes/crepe');
let codeRouter = require('./routes/code');
let hareRouter = require('./routes/hare');
let todoRouter = require('./routes/todo');

let api = require('./api');
const { createOriginPolicy } = require('./origin');
const originPolicy = createOriginPolicy();
let app = express();

// find real IP under nginx forwarding
if (process.env.TRUST_PROXY) {
  app.set(
    'trust proxy',
    process.env.TRUST_PROXY
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)
  );
}

// init middleware
app.use(accessLog());
app.use(compression());
app.use(express.static(api.dataPath.buildDirPath, {
  setHeaders: (res) => { res.locals.accessHandler = 'static'; },
}));
app.use(cookieParser());

// reject unsafe browser requests
app.use(originPolicy.requireTrustedOrigin);
app.use(cors({
  origin: (origin, callback) => callback(null, originPolicy.isAllowedOrigin(origin)),
  methods: ["GET", "POST"],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin'],
  exposeHeaders: ['WWW-Authenticate', 'Server-Authorization'],
  credentials: true,
}));

// unified authenticator
app.use((req, res, next) => {
  const session = req.cookies[api.cookieOperator.sessionName];
  const auto = ["/info/stat"].includes(req.path);

  req.status = new api.Status();
  if (api.configOperator.config.metadata.password.length) {
    const {
      auth,
      full
    } = api.tokenOperator.validateUpdateSession(res, session, auto);
    req.status.addAuthStatus(
      auth ? undefined : api.Status.authErrCode.InvalidToken,
      !full
    );
  } else {
    req.status.addAuthStatus(api.Status.authErrCode.NotInit);
  }
  next();
});

// body size limit for paths
const bodyParsers = (limit) => [
  express.json({ limit }),
  express.urlencoded({ limit, extended: true }),
];

const requireBodyAuth = (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    next(api.errorStreamControl);
    return;
  }
  next();
};

app.post([
  '/utility/crepe/save',
  '/utility/crepe/update',
  '/file/upload'
], requireBodyAuth, ...bodyParsers('1024mb'));
app.post([
  '/utility/code/save',
  '/utility/code/update'
], requireBodyAuth, ...bodyParsers('16mb'));
app.use('/auth', ...bodyParsers('16kb'));
app.use(...bodyParsers('1mb'));

// express-router
app.use('/public', publicRouter);
app.use('/private', privateRouter);

app.use('/info', infoRouter);
app.use('/auth', authRouter);
app.use('/file', fileRouter);
app.use('/folder', folderRouter);
app.use('/config', configRouter)

let utilityRouter = express.Router();
utilityRouter.use('/crepe', crepeRouter);
utilityRouter.use('/code', codeRouter);
utilityRouter.use('/hare', hareRouter);
utilityRouter.use('/todo', todoRouter);

app.use('/utility', utilityRouter);

// redirect all other pages to react-router
app.use((req, res) => {
  if (api.isLoopback(process.env.REACT_APP_HOSTNAME)) {
    res.locals.accessHandler = 'fallback_front';
    const reactBaseURL = api.generateBaseURL(
      "http",
      process.env.REACT_APP_HOSTNAME,
      process.env.PORT
    );
    res.redirect(new URL(req.originalUrl, reactBaseURL).href);
  } else {
    res.locals.accessHandler = 'fallback_spa';
    res.sendFile(path.join(api.dataPath.buildDirPath, 'index.html'));
  }
});

// error handler must possess four parameters
// `if (!cond) { next(api.errorStreamControl); return; }` act as `assert(cond)`;
// which means we believe that `!cond` should not happen
app.use((err, req, res, _) => {
  if (err.code === 'INVALID_FILE_PATH') {
    req.status.addExecStatus(api.Status.execErrCode.TypeCheckFailed);
    res.status(400).send(req.status.generateReport());
    return;
  }

  if (!err.validity) {
    console.error(err);
    req.status.addExecStatus(api.Status.execErrCode.InternalServerError);
    res.status(500);
  }
  res.send(req.status.generateReport());
});

module.exports = app;
