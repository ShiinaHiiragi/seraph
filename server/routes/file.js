let express = require('express');
let path = require('path');
let fs = require('fs');
let fse = require('fs-extra')
let assert = require('assert');
let { isDeepStrictEqual } = require('util');
let child = require('child_process');
let AdmZip = require('adm-zip');
let iconv = require('iconv-lite');
let jschardet = require('jschardet');
let api = require('../api');
let router = express.Router();

router.post('/new', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  // directory file is a special kind of file
  const { type, folderName, filename } = req.body;
  const { folderPath, filePath } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (req.status.authTempPass() && api.secretOperator.isSecret(folderPath)) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (req.status.authTempPass() && api.secretOperator.isSecret(filePath)) {
    // -> EF_FME: conceal conflicts with hidden secret folders
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  if (!fs.existsSync(folderPath)) {
    // -> EF_RU: folder don't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (fs.existsSync(filePath)) {
    // -> EF_IC: new filename already exists
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send({...req.status.generateReport(), 0: filename});
    return;
  }

  try {
    fs.mkdirSync(filePath);
    fs.chmodSync(filePath, api.Permission.auto(type));
  } catch (_) {
    // -> EF_FME: fs.writeFileSync error
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  // -> ES: no extra info
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    ...api.fileOperator.readFileInfo(folderPath, filename)
  });
  return;
});

router.post('/link', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  // directory file is a special kind of file
  const { type, folderName, filename: rawFilename, url } = req.body;
  const suffix = process.platform === 'win32'
    ? '.url'
    : '.desktop';
  const filename = rawFilename + suffix;
  const { folderPath, filePath, isRoot } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (req.status.authTempPass() && api.secretOperator.isSecret(folderPath)) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (isRoot) {
    // -> EF_FUR: try to create file under root
    req.status.addExecStatus(api.Status.execErrCode.FileUnderRoot);
    res.send(req.status.generateReport());
    return;
  }

  if (!fs.existsSync(folderPath)) {
    // -> EF_RU: folder don't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (fs.existsSync(filePath)) {
    // -> EF_IC: new filename already exists
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send({...req.status.generateReport(), 0: filename});
    return;
  }

  try {
    api.fileOperator.writeURL(filePath, url);
    fs.chmodSync(filePath, api.Permission.auto(type));
  } catch (_) {
    // -> EF_FME: fs.writeFileSync error
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  // -> ES: no extra info
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    ...api.fileOperator.readFileInfo(folderPath, filename)
  });
  return;
});

router.post('/upload', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { type, folderName, filename, base } = req.body;
  const { folderPath, filePath, isRoot } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (req.status.authTempPass() && api.secretOperator.isSecret(folderPath)) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (isRoot) {
    // -> EF_FUR: try to upload file under root
    req.status.addExecStatus(api.Status.execErrCode.FileUnderRoot);
    res.send(req.status.generateReport());
    return;
  }

  if (!fs.existsSync(folderPath)) {
    // -> EF_RU: folder don't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (fs.existsSync(filePath)) {
    // -> EF_IC: new filename already exists
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send({...req.status.generateReport(), 0: filename});
    return;
  }

  try {
    const fileBuffer = Buffer.from(base, 'base64');
    fs.writeFileSync(filePath, fileBuffer);
    fs.chmodSync(filePath, api.Permission.auto(type));
  } catch (_) {
    // -> EF_FME: fs.writeFileSync error
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  // -> ES: return new file info
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    ...api.fileOperator.readFileInfo(folderPath, filename)
  });
  return;
});

const getClipboard = (req) => {
  const clipboard = api.configOperator.config.clipboard;
  if (req.status.authTempPass() && clipboard.items.some((item) => {
    const { filePath } = api.fileOperator.pathCombinator(
      clipboard.type, clipboard.folderName, item.name
    );
    return api.secretOperator.isSecret(filePath);
  })) {
    return api.defaultConfig.clipboard;
  }
  return clipboard;
};

const sendFileResult = (req, res, items, failed, total) => {
  const succeeded = total - failed.length;
  if (!failed.length) {
    // -> ES: return completed items and clipboard
    req.status.addExecStatus();
  } else if (succeeded) {
    // -> EF_PF: report successful and failed item counts
    req.status.addExecStatus(api.Status.execErrCode.PartialFailure);
  } else {
    // -> EF_FME: all file operations failed
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
  }
  res.send({
    ...req.status.generateReport(),
    ...(failed.length && succeeded ? { 0: succeeded, 1: failed.length } : {}),
    items,
    failed,
    clipboard: getClipboard(req)
  });
};

router.post('/paste', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const clipboard = getClipboard(req);
  const { permanent, type, folderName, items } = clipboard;
  if (!items.length || !isDeepStrictEqual(req.body.clipboard, clipboard)) {
    // -> EF_RU: clipboard has been cleared or changed
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send({ ...req.status.generateReport(), clipboard });
    return;
  }

  const { type: newType, folderName: newFolderName } = req.body;
  const {
    folderPath: newFolderPath,
    isRoot: newFolderIsRoot
  } = api.fileOperator.pathCombinator(newType, newFolderName);
  if (
    (req.status.authTempPass() && api.secretOperator.isSecret(newFolderPath))
      || !fs.existsSync(newFolderPath)
      || !fs.statSync(newFolderPath).isDirectory()
  ) {
    // -> EF_RU: target folder is unavailable
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  const files = [];
  for (const { name } of items) {
    const { filePath, isRoot } = api.fileOperator.pathCombinator(type, folderName, name);
    const { filePath: newFilePath } = api.fileOperator.pathCombinator(newType, newFolderName, name);
    if (!fs.existsSync(filePath)) {
      api.configOperator.deleteClipboard();
      // -> EF_RU: remove missing sources from the clipboard
      req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
      res.send({ ...req.status.generateReport(), clipboard: getClipboard(req) });
      return;
    }
    if (req.status.authTempPass() && api.secretOperator.isSecret(newFilePath)) {
      // -> EF_FME: conceal conflicts with hidden secret folders
      req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
      res.send(req.status.generateReport());
      return;
    }

    const directory = fs.lstatSync(filePath).isDirectory();
    if (newFolderIsRoot && !directory) {
      // -> EF_FUR: only directories can be pasted under root
      req.status.addExecStatus(api.Status.execErrCode.FileUnderRoot);
      res.send(req.status.generateReport());
      return;
    }
    if (fs.lstatSync(newFilePath, { throwIfNoEntry: false })) {
      // -> EF_IC: new filename already exists
      req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
      res.send({ ...req.status.generateReport(), 0: name });
      return;
    }
    if (directory && (newFolderPath === filePath || newFolderPath.startsWith(filePath + path.sep))) {
      // -> EF_FME: cannot paste a directory inside itself
      req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
      res.send(req.status.generateReport());
      return;
    }
    files.push({ name, filePath, newFilePath, isRoot, secret: api.secretOperator.isSecret(filePath) });
  }

  const pasted = [];
  const failed = [];
  for (const { name, filePath, newFilePath, isRoot, secret } of files) {
    try {
      if (permanent) {
        fs.cpSync(filePath, newFilePath, { recursive: true, force: false, errorOnExist: true });
      } else {
        fse.moveSync(filePath, newFilePath);
      }
      if (!permanent && type === 'private' && isRoot && secret) {
        api.secretOperator.removeSecret(name);
      }
      if (newType === 'private' && newFolderIsRoot && secret) {
        api.secretOperator.markSecret(name);
      }
      api.Permission.chmodSyncR(newFilePath, api.Permission.auto(newType));
      pasted.push({
        ...api.fileOperator.readFileInfo(newFolderPath, name),
        secret: api.secretOperator.isSecret(newFilePath)
      });
    } catch (_) {
      failed.push(name);
    }
  }

  if (!permanent) {
    api.configOperator.deleteClipboard();
  }
  sendFileResult(req, res, pasted, failed, files.length);
});

router.post('/rename', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { type, folderName, filename, newFilename } = req.body;
  const {
    folderPath,
    filePath,
    isRoot
  } = api.fileOperator.pathCombinator(type, folderName, filename);
  const {
    filePath: newFilePath
  } = api.fileOperator.pathCombinator(type, folderName, newFilename);

  if (req.status.authTempPass() && api.secretOperator.isSecret(filePath)) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (req.status.authTempPass() && api.secretOperator.isSecret(newFilePath)) {
    // -> EF_FME: conceal conflicts with hidden secret folders
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  if (!fs.existsSync(filePath)) {
    // -> EF_RU: folder don't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (fs.existsSync(newFilePath)) {
    // -> EF_IC: new filename already exists
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send({...req.status.generateReport(), 0: newFilename});
    return;
  }

  try {
    fs.renameSync(filePath, newFilePath);
  } catch (_) {
    // -> EF_FME: fs.renameSync error
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  if (type === 'private' && isRoot) {
    api.secretOperator.renameSecret(filename, newFilename);
  }

  api.configOperator.renameClipboard(
    type,
    folderName,
    filename,
    newFilename
  );

  // -> ES: return file and clipboard info
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    clipboard: getClipboard(req),
    secret: api.secretOperator.isSecret(newFilePath),
    ...api.fileOperator.readFileInfo(folderPath, newFilename)
  });
  return;
});

router.post('/relink', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  // directory file is a special kind of file
  const { type, folderName, filename, url } = req.body;
  const { folderPath, filePath } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (req.status.authTempPass() && api.secretOperator.isSecret(filePath)) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (!fs.existsSync(filePath)) {
    // -> EF_RU: file don't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  try {
    if (!api.fileOperator.modifyLink(filePath, url)) {
      // -> EF_LNK: no link detected in target file
      req.status.addExecStatus(api.Status.execErrCode.LinkNotFound);
      res.send(req.status.generateReport());
      return;
    }
  } catch (_) {
    // -> EF_FME: fs.writeFileSync error
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  // -> ES: no extra info
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    ...api.fileOperator.readFileInfo(folderPath, filename)
  });
  return;
});

const checkFiles = (req, res, next) => {
  const { type, folderName, filenames } = req.body ?? {};
  if (
    req.status.notAuthSuccess()
      || !Array.isArray(filenames)
      || !filenames.length
      || filenames.some((name) => typeof name !== 'string' || !name)
      || new Set(filenames).size !== filenames.length
  ) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  req.files = [];
  for (const name of filenames) {
    const { filePath, isRoot } = api.fileOperator.pathCombinator(type, folderName, name);
    if (
      (req.status.authTempPass() && api.secretOperator.isSecret(filePath))
        || !fs.existsSync(filePath)
    ) {
      // -> EF_RU: one or more sources are unavailable
      req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
      res.send(req.status.generateReport());
      return;
    }
    req.files.push({ name, filePath, isRoot });
  }
  next();
};

const setClipboard = (permanent) => (req, res) => {
  const { type, folderName } = req.body;
  const items = req.files.map(({ name, filePath }) => ({
    name,
    directory: fs.lstatSync(filePath).isDirectory()
  }));
  const clipboard = { permanent, type, folderName, items };
  api.configOperator.setConfigClipboard(clipboard);

  // -> ES: return the entire clipboard
  req.status.addExecStatus();
  res.send({ ...req.status.generateReport(), clipboard });
};

router.post('/copy', checkFiles, setClipboard(true));
router.post('/cut', checkFiles, setClipboard(false));

router.post('/delete', checkFiles, (req, res) => {
  const deleted = [];
  const failed = [];
  for (const { name, filePath, isRoot } of req.files) {
    try {
      fs.rmSync(filePath, { recursive: true, force: true });
      if (req.body.type === 'private' && isRoot && api.secretOperator.secret.includes(name)) {
        api.secretOperator.removeSecret(name);
      }
      deleted.push({ name });
    } catch (_) {
      failed.push(name);
    }
  }

  api.configOperator.deleteClipboard();
  sendFileResult(req, res, deleted, failed, req.files.length);
});

router.post('/zip', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { type, folderName, filename } = req.body;
  const { folderPath, filePath, isRoot } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (req.status.authTempPass() && api.secretOperator.isSecret(filePath)) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (isRoot) {
    // -> EF_FUR: try to create zip file under root
    req.status.addExecStatus(api.Status.execErrCode.FileUnderRoot);
    res.send(req.status.generateReport());
    return;
  }

  const newFilename = filename + ".zip"
  const { filePath: newFilePath } = api.fileOperator.pathCombinator(type, folderName, newFilename);

  if (!fs.existsSync(filePath)) {
    // -> EF_RU: folder don't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (fs.existsSync(newFilePath)) {
    // -> EF_IC: filename already exists
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send({...req.status.generateReport(), 0: newFilename});
    return;
  }

  const zip = new AdmZip();
  try {
    zip.addLocalFolder(filePath);
    zip.writeZip(newFilePath);
    fs.chmodSync(newFilePath, api.Permission.auto(type));
  } catch (_) {
    // -> EF_FME: zip error
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  // -> ES: info of new file
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    ...api.fileOperator.readFileInfo(folderPath, newFilename)
  });
  return;
});

router.post('/unzip', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { type, folderName, filename } = req.body;
  const { folderPath, filePath, isRoot } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (req.status.authTempPass() && api.secretOperator.isSecret(filePath)) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (isRoot) {
    // -> EF_FUR: try to extract archive under root
    req.status.addExecStatus(api.Status.execErrCode.FileUnderRoot);
    res.send(req.status.generateReport());
    return;
  }

  if (!fs.existsSync(filePath)) {
    // -> EF_RU: folder don't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  const zip = new AdmZip(filePath);
  const entries = zip.getEntries();
  const nonUnicodeEntries = entries.filter((item) => !(item.header.flags & 0x800));
  if (nonUnicodeEntries.length > 0) {
    const sample = Buffer.concat(nonUnicodeEntries.map((item) => item.rawEntryName));
    const { encoding, confidence } = jschardet.detect(sample);
    const enc = confidence > 0.5 && encoding ? encoding : 'gbk';
    nonUnicodeEntries.forEach((item) => {
      item.entryName = iconv.decode(item.rawEntryName, enc);
    });
  }

  const zipEntries = entries
    .map((item) => item.entryName)
    .filter((item) => /^[^/]*\/?$/.test(item))

  const pureFilename = filename.split(".").slice(0, -1).join(".");
  const extractName = zipEntries.length === 1 ? "." : pureFilename;
  const newDirName = zipEntries.length === 1 ? zipEntries[0].replace("/", "") : pureFilename;
  const { filePath: newDirPath } = api.fileOperator.pathCombinator(type, folderName, newDirName);

  if (fs.existsSync(newDirPath)) {
    // -> EF_IC: filename already exists
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send({...req.status.generateReport(), 0: newDirName});
    return;
  }

  try {
    zip.extractAllTo(extractName === '.' ? folderPath : newDirPath);
    api.Permission.chmodSyncR(newDirPath, api.Permission.auto(type));
  } catch (_) {
    // -> EF_FME: unzip error
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  // -> ES: info of new folder/file
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    ...api.fileOperator.readFileInfo(folderPath, newDirName)
  });
  return;
});

router.post('/epub', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { type, folderName, filename } = req.body;
  const { folderPath, filePath, isRoot } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (req.status.authTempPass() && api.secretOperator.isSecret(filePath)) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (isRoot) {
    // -> EF_FUR: try to convert epub under root
    req.status.addExecStatus(api.Status.execErrCode.FileUnderRoot);
    res.send(req.status.generateReport());
    return;
  }

  if (!fs.existsSync(filePath)) {
    // -> EF_RU: folder don't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  const newDirName = filename.split(".").slice(0, -1).join(".");
  const { filePath: newDirPath } = api.fileOperator.pathCombinator(type, folderName, newDirName);
  if (fs.existsSync(newDirPath)) {
    // -> EF_IC: filename already exists
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send({...req.status.generateReport(), 0: newDirName});
    return;
  }

  const missing = api.checkerOperator.check(api.checkerParam.epubConverter);
  if (Object.keys(missing).length > 0) {
    req.status.addExecStatus(api.Status.execErrCode.EnvironmentMissing);
    res.send({
      ...req.status.generateReport(),
      0: Object.keys(missing)
        .map((key) => `${key}: ${missing[key].join(", ")}`)
        .join("\n")
        .trim()
    });
    return;
  }

  // use async function to avoid blocking
  api.fileOperator.operateInTemp((tempdir) => new Promise((resolve) => {
    const epubSetting = api.configOperator.config.setting.epub;
    child.execFile(api.configOperator.config.setting.extension.python[process.platform], [
      api.extentPath.epubConverterFilePath,
      '-c',
      JSON.stringify({
        "path.src": filePath,
        "path.dst": tempdir,
        "page.split": epubSetting.page.split,
        "page.front": epubSetting.page.front,
        "nav.link": epubSetting.nav.link,
        "nav.prev": epubSetting.nav.prev,
        "nav.next": epubSetting.nav.next,
        "fade.kana": epubSetting.fade.kana,
        "fade.opaque": `0.${epubSetting.fade.opaque}`,
        "fade.size": `0.${epubSetting.fade.size}em`,
        "fade.top": `${epubSetting.fade.top}px`,
        "image.show": epubSetting.image.show,
        "image.width": epubSetting.image.width,
        "image.ialt": epubSetting.image.altInline,
        "image.balt": epubSetting.image.altBlock,
        "image.spec": epubSetting.image.spec,
        "page.clear": epubSetting.text.clearLine,
        "ruby.show": epubSetting.text.showRuby,
        "break.text": epubSetting.text.breakLine,
        "out.html": epubSetting.out.html,
        "out.keep": epubSetting.out.keep,
        "out.vert": epubSetting.out.vert
      })
    ], { env: { ...process.env, PYTHONUTF8: '1' } }, (err, stdout, stderr) => {
      if (err) {
        // -> EF_EE: fail to execute epub.py
        req.status.addExecStatus(api.Status.execErrCode.ExtensionError);
        res.send({
          ...req.status.generateReport(),
          code: err.code,
          stdout: stdout,
          stderr: stderr
        });
        resolve();
        return;
      } else {
        let fileInfo;
        try {
          const tempDirPath = path.join(tempdir, fs.readdirSync(tempdir)[0]);
          fse.moveSync(tempDirPath, newDirPath);
          api.Permission.chmodSyncR(newDirPath, api.Permission.auto(type))
          fileInfo = api.fileOperator.readFileInfo(folderPath, newDirName);
        } catch (_) {
          // -> EF_FME: fse.moveSync error
          req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
          res.send(req.status.generateReport());
          resolve();
          return;
        }

        // -> ES: info of new folder
        req.status.addExecStatus();
        res.send({
          ...req.status.generateReport(),
          ...fileInfo
        });
        resolve();
        return;
      }
    });
  })).catch((err) => {
    if (res.headersSent) {
      console.error(err);
    } else {
      next(err);
    }
  });
});

router.post('/encrypt', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { type, folderName, filename } = req.body;
  const { folderPath, filePath, isRoot } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (req.status.authTempPass() && api.secretOperator.isSecret(filePath)) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (isRoot) {
    // -> EF_FUR: try to encrypt file under root
    req.status.addExecStatus(api.Status.execErrCode.FileUnderRoot);
    res.send(req.status.generateReport());
    return;
  }

  const newFilename = filename + ".srph"
  const { filePath: newFilePath } = api.fileOperator.pathCombinator(type, folderName, newFilename);

  if (api.configOperator.config.metadata.cipher.length === 0) {
    // -> EF_PU: password has not been set
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send(req.status.generateReport());
    return;
  }

  if (!fs.existsSync(filePath)) {
    // -> EF_RU: folder don't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (fs.existsSync(newFilePath)) {
    // -> EF_IC: filename already exists
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send({...req.status.generateReport(), 0: newFilename});
    return;
  }

  try {
    api.fileOperator.encryptFile(filePath, newFilePath);
  } catch {
    // -> EF_FME: unknown error
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  // -> ES: info of new file
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    ...api.fileOperator.readFileInfo(folderPath, newFilename)
  });
  return;
});

router.post('/decrypt', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { type, folderName, filename, privateKey } = req.body;
  const { folderPath, filePath, isRoot } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (req.status.authTempPass() && api.secretOperator.isSecret(filePath)) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (isRoot) {
    // -> EF_FUR: try to decrypt file under root
    req.status.addExecStatus(api.Status.execErrCode.FileUnderRoot);
    res.send(req.status.generateReport());
    return;
  }

  if (api.configOperator.config.metadata.cipher.length === 0) {
    // -> EF_PU: password has not been set
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send(req.status.generateReport());
    return;
  }

  if (!fs.existsSync(filePath)) {
    // -> EF_RU: folder don't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  const newFilename = filename.split(".").slice(0, -1).join(".");
  const { filePath: newFilePath } = api.fileOperator.pathCombinator(type, folderName, newFilename);
  if (fs.existsSync(newFilePath)) {
    // -> EF_IC: filename already exists
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send({...req.status.generateReport(), 0: newFilename});
    return;
  }

  try {
    api.fileOperator.decryptFile(filePath, newFilePath, privateKey);
  } catch (err) {
    if (err.code === 'INVALID_FORMAT') {
      // -> EF_IE: file format error
      req.status.addExecStatus(api.Status.execErrCode.InvalidEncrypt);
      res.send(req.status.generateReport());
      return;
    } else if (err.code === 'INVALID_CIPHER') {
      // -> EF_ID: incorrect password
      req.status.addExecStatus(api.Status.execErrCode.InvalidDecrypt);
      res.send(req.status.generateReport());
      return;
    } else {
      // -> EF_FME: unknown error
      req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
      res.send(req.status.generateReport());
      return;
    }
  }

  // -> ES: info of new file
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    ...api.fileOperator.readFileInfo(folderPath, newFilename)
  });
  return;
});

router.post('/reset', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  if (req.status.authTempPass()) {
    // -> EF_PD: temporary authorization is not allowed
    req.status.addExecStatus(api.Status.execErrCode.PermissionDenied);
    res.send(req.status.generateReport());
    return;
  }

  const { password: privateKey } = req.body;
  assert(privateKey.length > 0);
  api.configOperator.saveCipher(privateKey);

  // -> ES: no extra info
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    salt: api.configOperator.getSalt()
  });
  return;
});

router.post('/secret', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  if (req.status.authTempPass()) {
    // -> EF_PD: temporary authorization is not allowed
    req.status.addExecStatus(api.Status.execErrCode.PermissionDenied);
    res.send(req.status.generateReport());
    return;
  }

  const { folderName, secret } = req.body;
  const { filePath } = api.fileOperator.pathCombinator('private', '', folderName);
  if (!fs.existsSync(filePath) || !fs.lstatSync(filePath).isDirectory()) {
    // -> EF_RU: private folder doesn't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (secret) {
    api.secretOperator.markSecret(folderName);
  } else {
    api.secretOperator.removeSecret(folderName);
  }

  // -> ES: return updated secret flag
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    secret: secret
  });
  return;
});

module.exports = router;
