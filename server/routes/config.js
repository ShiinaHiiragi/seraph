let express = require('express');
let api = require('../api');
let router = express.Router();

router.post('/set', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { key, value } = req.body;

  if (
    req.status.authTempPass() && api.tempBlackList.some((pattern) =>
      pattern.endsWith('.*')
        ? key.startsWith(pattern.slice(0, -1))
        : key === pattern
    )
  ) {
    // -> EF_PD: temporary authorization cannot change blacklisted keys
    req.status.addExecStatus(api.Status.execErrCode.PermissionDenied);
    res.send(req.status.generateReport());
    return;
  }

  const currentValue = api.configOperator.getValue(api.configOperator.config.setting, key);
  const defaultValue = api.configOperator.getValue(api.defaultConfig.setting, key);
  if ([currentValue, defaultValue].some((item) =>
    item !== null && typeof item === 'object'
  )) {
    // -> EF_TCF: only leaf keys are allowed
    req.status.addExecStatus(api.Status.execErrCode.TypeCheckFailed);
    res.send(req.status.generateReport());
    return;
  }

  if (!api.configOperator.hasKey(api.configOperator.config.setting, key)) {
    // -> EF_RU: key doesn't exist
    req.status.addExecStatus(api.Status.execErrCode.ResourcesUnexist);
    res.send(req.status.generateReport());
    return;
  }

  if (!api.configOperator.checkKey(api.configOperator.config.setting, key, value)) {
    // -> EF_TC: type check failed
    req.status.addExecStatus(api.Status.execErrCode.TypeCheckFailed);
    res.send(req.status.generateReport());
    return;
  }

  api.configOperator.setConfigSetting(key, value);

  // terminal hint only show once
  if (key == "terminal.enable") {
    api.configOperator.setConfigMetadata("terminal", true);
  }

  // -> ES: no extra info
  req.status.addExecStatus();
  res.send(req.status.generateReport());
  return;
});

router.post('/style', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  const { type, style } = req.body;
  if (!["crepe", "code"].includes(type) || typeof style !== "string") {
    // -> EF_TCF: invalid editor type or style
    req.status.addExecStatus(api.Status.execErrCode.TypeCheckFailed);
    res.send(req.status.generateReport());
    return;
  }

  if (api.styleOperator.isValid(style)) {
    api.styleOperator.setStyle(type, () => style);
  } else {
    // -> EF_MD: escaping scope
    req.status.addExecStatus(api.Status.execErrCode.MaliceDetected);
    res.send(req.status.generateReport());
    return;
  }

  // -> ES: no extra info
  req.status.addExecStatus();
  res.send(req.status.generateReport());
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

  // deep copy for setting
  api.configOperator.setConfig((config) => ({
    ...config,
    setting: JSON.parse(JSON.stringify(api.defaultConfig.setting))
  }));
  api.styleOperator.setStyle("crepe", () => "");
  api.styleOperator.setStyle("code", () => "");

  // -> ES: no extra info
  req.status.addExecStatus();
  res.send(req.status.generateReport());
  return;
});

router.get('/copy', (req, res, next) => {
  if (req.status.notAuthSuccess()) {
    // -> AF_IT or abnormal request
    next(api.errorStreamControl);
    return;
  }

  // -> ES: no extra info
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    setting: api.configOperator.config.setting
  });
  return;
});

router.post('/file', (req, res, next) => {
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

  let settingPairs = [];
  const { setting } = req.body;
  const cruiseSetting = (obj, prefix = '') => {
    Object.entries(obj)
      .forEach(([keyPart, value]) => {
        const key = prefix + (prefix.length > 0 ? '.' : '') + keyPart;
        if (typeof value === 'object' && value !== null) {
          cruiseSetting(value, key);
        } else if (
          api.configOperator.hasKey(api.configOperator.config.setting, key)
            && api.configOperator.checkKey(api.configOperator.config.setting, key, value)
        ) {
          settingPairs.push({ key, value });
        }
      })
  }
  cruiseSetting(setting);
  const validSettingPairs = settingPairs.filter(({ key, value }) => 
    api.configOperator.getValue(api.configOperator.config.setting, key) !== value
  );
  validSettingPairs.forEach(({ key, value }) => {
    api.configOperator.setConfigSetting(key, value);
  });

  // -> ES: no extra info
  req.status.addExecStatus();
  res.send({
    ...req.status.generateReport(),
    counter: {
      valid: validSettingPairs.length,
      total: settingPairs.length
    },
    setting: api.configOperator.config.setting
  });
  return;
});

module.exports = router;
