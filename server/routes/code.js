let fs = require('fs');
let express = require('express');
let { encodings, readText, saveText, updateText } = require('../text');
let api = require('../api');
let router = express.Router();

router.get('/style', (req, res, next) => {
  // -> ES: return Code CSS
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    style: api.styleOperator.style.code
  });
  return;
});

router.get('/load', (req, res, next) => {
  const { type, folderName, filename } = req.query;
  if (type === 'private' && req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { filePath } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (
    type === 'private'
      && req.status.authTempPass()
      && api.secretOperator.isSecret(filePath)
  ) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (!fs.existsSync(filePath) || fs.lstatSync(filePath).isDirectory()) {
    // -> EF_RU: file does not exist or is a directory
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  let result;
  try {
    result = readText(filePath, req.query.encoding, api.configOperator.config.setting.file.format.encoding);
  } catch (_) {
    // -> EF_FME: fs.readFileSync error
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  if (result.invalidEncoding && req.query.encoding === undefined) {
    // -> EF_TCF: invalid UTF-8 in a hare file
    req.status.addExecStatus(api.Status.execErrCode.TypeCheckFailed);
    res.send(req.status.generateReport());
    return;
  }

  // -> ES: return code text
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    ...result
  });
  return;
});

router.post('/update', (req, res, next) => {
  const { type, folderName, filename, diff } = req.body;
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { filePath } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (
    type === 'private'
      && req.status.authTempPass()
      && api.secretOperator.isSecret(filePath)
  ) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (!fs.existsSync(filePath)) {
    // -> EF_RU: file does not exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  let result;
  try {
    result = updateText(filePath, diff, req.body.encoding);
  } catch (_) {
    // -> EF_FME: read or write error
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  // -> ES: report whether the patch was applied
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    ...result
  });
  return;
});

router.post('/save', (req, res, next) => {
  const { type, folderName, filename, create, text } = req.body;
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { folderPath, filePath, isRoot } = api.fileOperator.pathCombinator(type, folderName, filename);

  if (
    type === 'private'
      && req.status.authTempPass()
      && api.secretOperator.isSecret(folderPath)
  ) {
    // -> EF_RU: hide secret paths from temporary authorization
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (isRoot && create) {
    // -> EF_FUR: try to create file under root
    req.status.addExecStatus(api.Status.execErrCode.FileUnderRoot);
    res.send(req.status.generateReport());
    return;
  }

  const fileExists = fs.existsSync(filePath);

  if (!fs.existsSync(folderPath)) {
    // -> EF_RU: folder does not exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (fileExists && create) {
    // -> EF_IC: file already exists
    req.status.addExecStatus(api.Status.execErrCode.IdentifierConflict);
    res.send({...req.status.generateReport(), 0: filename});
    return;
  } else if (!fileExists && !create) {
    // -> EF_RU: file does not exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  let result;
  try {
    result = saveText(filePath, text, create ? undefined : req.body.version, req.body.encoding);
  } catch (_) {
    // -> EF_FME: fs.writeFileSync error
    req.status.addExecStatus(api.Status.execErrCode.FileModuleError);
    res.send(req.status.generateReport());
    return;
  }

  // -> ES: report whether the file was saved
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    encodings: create ? encodings : undefined,
    ...result
  });
  return;
});

module.exports = router;
