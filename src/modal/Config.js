import React from "react";
import { useNavigate } from "react-router-dom";
import Box from "@mui/joy/Box";
import Chip from "@mui/joy/Chip";
import Divider from "@mui/joy/Divider";
import IconButton from "@mui/joy/IconButton";
import Switch from "@mui/joy/Switch";
import Modal from "@mui/joy/Modal";
import ModalDialog from "@mui/joy/ModalDialog";
import Option from "@mui/joy/Option";
import Select from "@mui/joy/Select";
import Tooltip from '@mui/joy/Tooltip';
import ListDivider from '@mui/joy/ListDivider';
import Stack from "@mui/joy/Stack";
import FormControl from "@mui/joy/FormControl";
import FormLabel from "@mui/joy/FormLabel";
import Checkbox from "@mui/joy/Checkbox";
import Radio from "@mui/joy/Radio";
import RadioGroup from "@mui/joy/RadioGroup";
import Button from "@mui/joy/Button";
import Input from "@mui/joy/Input";
import Typography from "@mui/joy/Typography";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import HelpOutlineOutlinedIcon from "@mui/icons-material/HelpOutlineOutlined";
import KeyboardArrowLeftOutlinedIcon from "@mui/icons-material/KeyboardArrowLeftOutlined";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import Passcode from "./Passcode";
import GlobalContext, {
  HiddenInput,
  animeDuration,
  editorSelector,
  settingField,
  settingDenyFields,
  settingDenyKeys,
  reactionInterval,
  alphabet,
  monospaceFonts,
  toast,
  request
} from "../interface/constants";
import { languageMap } from "../interface/languagePicker";

const Literal = (
  value,
  itemsMap,
  field,
  handleApply,
  disabled,
  maxWidth,
  fallback
) => (
  <Select size="sm" value={value} sx={{ maxWidth: maxWidth ?? 240 }} disabled={disabled}>
    {!itemsMap.some((item) => item.value === value) && (
      <Option value={value} disabled sx={{ '&.Mui-selected': { bgcolor: 'transparent' } }}>
        {fallback ? fallback(value) : value}
      </Option>
    )}
    {itemsMap.map(({value, label}) => (
      <Option
        key={value}
        value={value}
        onClick={() => handleApply(field, value)}
      >
        {label}
      </Option>
    ))}
  </Select>
);

const LabeledLiteral = (
  caption,
  value,
  itemsMap,
  field,
  handleApply,
  disabled,
  maxWidth,
  fallback
) => (
  <FormControl sx={{ maxWidth: (maxWidth ?? 240) + 20, flexGrow: 1 }}>
    <FormLabel sx={{ mb: 0, color: "neutral.500" }}>
      {caption}
    </FormLabel>
    <Select
      size="sm"
      value={value}
      disabled={disabled}
      sx={{ maxWidth: (maxWidth ?? 240) }}
    >
      {!itemsMap.some((item) => item.value === value) && (
        <Option value={value} disabled sx={{ '&.Mui-selected': { bgcolor: 'transparent' } }}>
          {fallback ? fallback(value) : value}
        </Option>
      )}
      {itemsMap.map(({value, label}) => (
        <Option
          key={value}
          value={value}
          onClick={() => handleApply(field, value)}
        >
          {label}
        </Option>
      ))}
    </Select>
  </FormControl>
);

const Bool = (label, checked, field, handleApply, disabled) => (
  <Checkbox
    size="sm"
    label={label}
    checked={checked}
    onChange={(event) => handleApply(field, event.target.checked)}
    disabled={disabled}
  />
);

const InstantBool = (label, checked, field, handleApply, disabled) => (
  <Switch
    size="sm"
    variant="outlined"
    label={label}
    checked={checked}
    onChange={(event) => handleApply(field, event.target.checked)}
    disabled={disabled}
  />
)

// Turkey -> Istanbul -> InstantBool
const Turkey = (checked, field, handleApply, disabled) =>
  InstantBool(undefined, checked, field, handleApply, disabled);

const StringInput = (props) => {
  const {
    disabled,
    caption,
    value,
    width,
    type,
    field,
    handleCheck,
    handleApply,
    start,
    end,
    translate,
    code,
    startStyle,
    handleDraft,
    error
  } = props;

  const [localValue, setLocalValue] = React.useState(value);
  const [localLastValid, setLocalLastValid] = React.useState(value);
  const [localError, setLocalError] = React.useState(false);

  const isMounted = React.useRef(false);
  const pendingApply = React.useRef(false);

  React.useEffect(() => {
    if (pendingApply.current) {
      pendingApply.current = false;
      return;
    }
    setLocalValue(value);
    setLocalLastValid(value);
  }, [value]);

  React.useEffect(() => {
    if (handleDraft) {
      return;
    }
    if (!isMounted.current) {
      isMounted.current = true;
      return;
    }
    const id = setTimeout(() => {
      const checkError = handleCheck(localValue)
      setLocalError(!checkError)
      if (checkError && localValue !== localLastValid) {
        const sendValue = typeof translate === "function"
          ? translate(localValue)
          : localValue;
        pendingApply.current = true;
        handleApply(field, sendValue);
        setLocalLastValid(localValue);
      }
    }, reactionInterval.slow);
    return () => clearTimeout(id);
  }, [
    localValue,
    localLastValid,
    field,
    handleApply,
    handleCheck,
    handleDraft,
    translate
  ]);

  return (
    <FormControl>
      <FormLabel sx={{ mb: 0, color: "neutral.500" }}>
        {caption}
      </FormLabel>
      <Input
        disabled={disabled}
        size="sm"
        type={type}
        sx={{ maxWidth: width, fontFamily: code ? "var(--joy-fontFamily-code)" : undefined }}
        value={handleDraft ? value : localValue}
        startDecorator={start}
        endDecorator={end}
        onChange={(event) => handleDraft
          ? handleDraft(field, event.target.value)
          : setLocalValue(event.target.value)}
        error={error ?? localError}
        slotProps={{ startDecorator: { sx: startStyle ?? { mr: 0.25 } } }}
      />
    </FormControl>
  );
};

const Password = (props) => {
  const { context, query, reconfirmCaption, callback, disabled } = props;

  const [password, setPassword] = React.useState("");
  const [inputType, setInputType] = React.useState("password");
  const [loading, setLoading] = React.useState(false);

  const handleChangePassword = React.useCallback(() => {
    setLoading(true)
    toast.promise(new Promise((resolve, reject) => {
      request(
        query,
        { password: password },
        { "": () => setLoading(false) },
        reject
      )
        .then((data) => {
          setPassword("");
          setLoading(false);
          callback?.(data);
          resolve();
        })
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: () => context.languagePicker("modal.toast.success.setting"),
      error: (data) => data
    })
  }, [context, query, password, callback])

  return (
    <form>
      <Input type="text" autoComplete="username" sx={{ display: "none" }} />
      <Stack spacing={1} direction="row">
        <Input
          size="sm"
          type={inputType}
          autoComplete="new-password"
          placeholder={context.languagePicker("header.config.appendix.password")}
          sx={{ maxWidth: 240, flexGrow: 1 }}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          endDecorator={
            <IconButton
              onClick={() => {
                setInputType((inputType) => 
                  inputType === "password" ? "text" : "password"
                );
              }}
            >
              {inputType === "password"
                ? <VisibilityIcon />
                : <VisibilityOffIcon />}
            </IconButton>
          }
          disabled={disabled}
        />
        {password.length > 0
          && <IconButton
            loading={loading}
            variant="plain"
            size="sm"
            onClick={reconfirmCaption ? () => context.setModalReconfirm({
              open: true,
              caption: reconfirmCaption,
              handleAction: handleChangePassword
            }) : handleChangePassword}
          >
            <SaveOutlinedIcon />
          </IconButton>}
      </Stack>
    </form>
  );
};

const Shortcut = (props) => {
  const { caption, shortcutNull, value, field, pool, handleApply } = props;
  const prevValueRef = React.useRef(value);
  const buttonRef = React.useRef(null);

  const [capturing, setCapturing] = React.useState(false);
  const [displayValue, setDisplayValue] = React.useState(value);

  // I HATE APPLE
  const isApple = /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
  const isConflict = pool.filter((item) => item === displayValue).length > 1;

  const formatDisplay = (val) => {
    if (!val) {
      return shortcutNull;
    } else {
      return val.split("-").map((part) =>
        part === "Mod" ? (isApple ? "Cmd" : "Ctrl")
          : part === "Alt" ? (isApple ? "Option" : "Alt")
          : part === "`" ? "~"
          : part.length === 1 ? part.toUpperCase()
          : part
      ).join(" + ");
    }
  };

  const handleKeyDown = React.useCallback((event) => {
    const noModifier = !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
    const onlyModifier = ["Control", "Alt", "Shift", "Meta"].includes(event.key);

    if (noModifier || onlyModifier) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    const parts = [];
    if (event.ctrlKey || event.metaKey) {
      parts.push("Mod");
    }
    if (event.altKey) {
      parts.push("Alt");
    }
    if (event.shiftKey) {
      parts.push("Shift");
    }
    parts.push(
      event.key === "~" ? "`"
        : event.key.toLowerCase()
    );

    const newCombo = parts.join("-");
    const oldValue = prevValueRef.current;
    setDisplayValue(newCombo);

    Promise
      .resolve(handleApply(field, newCombo))
      .catch(() => setDisplayValue(oldValue));
    setCapturing(false);
  }, [field, handleApply]);

  React.useEffect(() => {
    setDisplayValue(value);
    prevValueRef.current = value;
  }, [value]);

  React.useEffect(() => {
    if (!capturing) return;
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [capturing, handleKeyDown]);

  React.useEffect(() => {
    if (!capturing) return;
    const handleMouseDown = (e) => {
      if (buttonRef.current && !buttonRef.current.contains(e.target)) {
        setCapturing(false);
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [capturing]);

  return (
    <FormControl>
      <FormLabel sx={{ mb: 0, color: "neutral.500" }}>
        {caption}
      </FormLabel>
      <Button
        ref={buttonRef}
        size="sm"
        variant="outlined"
        color={isConflict ? "danger" : "neutral"}
        sx={{
          width: 180,
          fontWeight: "var(--joy-fontWeight-md)"
        }}
        onClick={() => setCapturing(true)}
      >
        {capturing ? "···" : formatDisplay(displayValue)}
      </Button>
    </FormControl>
  );
};

const SECTIONS = (
  context,
  handleEditStyle,
  setMetadata,
  showSalt,
  setShowSalt,
  resetButtonLoading,
  handleApply,
  handleReset,
  handleUpload,
  handleDownload,
  handleUploadStyle,
  handleDownloadStyle,
  gradeDraft,
  gradeErrors,
  handleGradeDraft
) => {
  const escList = context.setting.terminal.control.esc ? ["esc"] : [];
  const controlLists = escList.concat(
    Object
      .keys(context.setting.terminal.control.ctrl)
      .filter((item) => context.setting.terminal.control.ctrl[item])
  )
  const crepeShortcutPool = Object.values(context.setting.crepe.shortcut);
  const codeShortcutPool = Object.values(context.setting.code.shortcut);
  const styleItems = (type) => [
    {
      key: context.languagePicker("header.config.share.edit"),
      value: (
        <Button
          size="sm"
          color="neutral"
          variant="outlined"
          onClick={() => handleEditStyle(type)}
          sx={{ minWidth: context.languagePicker("header.config.attrs.width") }}
          startDecorator={<EditOutlinedIcon />}
        >
          {context.languagePicker("header.config.share.editButton")}
        </Button>
      )
    },
    {
      key: context.languagePicker("header.config.share.upload"),
      tip: context.languagePicker("header.config.share.uploadTip")
        .format(`${editorSelector[type]} { }`),
      value: (
        <Button
          size="sm"
          color="neutral"
          variant="outlined"
          component="label"
          sx={{ minWidth: context.languagePicker("header.config.attrs.width") }}
          startDecorator={<FileUploadOutlinedIcon />}
        >
          {context.languagePicker("header.config.share.uploadButton")}
          <HiddenInput type="file" onChange={(event) => handleUploadStyle(type, event)} />
        </Button>
      )
    },
    {
      key: context.languagePicker("header.config.share.download"),
      value: (
        <Button
          size="sm"
          color="neutral"
          variant="outlined"
          disabled={context.style[type] === null}
          sx={{ minWidth: context.languagePicker("header.config.attrs.width") }}
          onClick={() => handleDownloadStyle(type)}
          startDecorator={<FileDownloadOutlinedIcon />}
        >
          {context.languagePicker("header.config.share.downloadButton")}
        </Button>
      )
    }
  ];

  return [
    {
      id: settingField.general,
      label: context.languagePicker("header.config.general.title"),
      items: [
        {
          key: context.languagePicker("header.config.general.language"),
          value: Literal(
            context.setting.meta.language,
            Object.entries(languageMap).map((item) => ({
              value: item[0],
              label: item[1].displayName
            })),
            "meta.language",
            handleApply
          ),
        },
        {
          key: context.languagePicker("header.config.general.reset"),
          value: (
            <Button
              size="sm"
              color="neutral"
              variant="outlined"
              sx={{ minWidth: context.languagePicker("header.config.attrs.width") }}
              onClick={handleReset}
              loading={resetButtonLoading}
              startDecorator={<RestartAltOutlinedIcon />}
              disabled={context.isTempPass}
            >
              {context.languagePicker("header.config.general.resetButton")}
            </Button>
          )
        },
        {
          key: context.languagePicker("header.config.general.upload"),
          value: (
            <Button
              size="sm"
              color="neutral"
              variant="outlined"
              component="label"
              sx={{ minWidth: context.languagePicker("header.config.attrs.width") }}
              startDecorator={<FileUploadOutlinedIcon />}
              disabled={context.isTempPass}
            >
              {context.languagePicker("header.config.general.uploadButton")}
              <HiddenInput type="file" onChange={handleUpload} />
            </Button>
          )
        },
        {
          key: context.languagePicker("header.config.general.download"),
          value: (
            <Button
              size="sm"
              color="neutral"
              variant="outlined"
              sx={{ minWidth: context.languagePicker("header.config.attrs.width") }}
              onClick={handleDownload}
              startDecorator={<FileDownloadOutlinedIcon />}
            >
              {context.languagePicker("header.config.general.downloadButton")}
            </Button>
          )
        }
      ]
    },
    {
      id: settingField.account,
      label: context.languagePicker("header.config.account.title"),
      items: [
        {
          key: context.languagePicker("header.config.account.password"),
          value: (
            <Password
              context={context}
              query="POST/auth/reset"
              disabled={context.isTempPass}
            />
          )
        },
        {
          key: context.languagePicker("header.config.account.passcode"),
          value: (
            <Stack spacing={2}>
              <Passcode />
              <Stack spacing={1}>
                {LabeledLiteral(
                  context.languagePicker("header.config.account.codeCaption"),
                  context.setting.meta.secret,
                  [
                    { value: 1, label: context.languagePicker("header.config.account.codeOption.1") },
                    { value: 5, label: context.languagePicker("header.config.account.codeOption.5") },
                    { value: 10, label: context.languagePicker("header.config.account.codeOption.10") },
                    { value: 15, label: context.languagePicker("header.config.account.codeOption.15") },
                    { value: 30, label: context.languagePicker("header.config.account.codeOption.30") },
                  ],
                  "meta.secret",
                  handleApply,
                  context.isTempPass,
                  undefined,
                  (value) => context.languagePicker("header.config.fallback.minutes").format(value)
                )}
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.account.token"),
          tip: context.languagePicker("header.config.account.tokenTip"),
          value:
          <Stack spacing={2}>
            <Stack spacing={1}>
              {LabeledLiteral(
                context.languagePicker("header.config.account.fullCaption"),
                context.setting.meta.token.full,
                [
                  { value: 15, label: context.languagePicker("header.config.account.fullOption.15") },
                  { value: 60, label: context.languagePicker("header.config.account.fullOption.60") },
                  { value: 360, label: context.languagePicker("header.config.account.fullOption.360") },
                  { value: 720, label: context.languagePicker("header.config.account.fullOption.720") },
                  { value: 1440, label: context.languagePicker("header.config.account.fullOption.1440") },
                  { value: 2880, label: context.languagePicker("header.config.account.fullOption.2880") }
                ],
                "meta.token.full",
                handleApply,
                context.isTempPass,
                undefined,
                (value) => context.languagePicker("header.config.fallback.minutes").format(value)
              )}
              {LabeledLiteral(
                context.languagePicker("header.config.account.tempCaption"),
                context.setting.meta.token.temp,
                [
                  { value: 5, label: context.languagePicker("header.config.account.tempOption.5") },
                  { value: 15, label: context.languagePicker("header.config.account.tempOption.15") },
                  { value: 30, label: context.languagePicker("header.config.account.tempOption.30") },
                  { value: 45, label: context.languagePicker("header.config.account.tempOption.45") },
                  { value: 60, label: context.languagePicker("header.config.account.tempOption.60") },
                  { value: 360, label: context.languagePicker("header.config.account.tempOption.360") },
                ],
                "meta.token.temp",
                handleApply,
                context.isTempPass,
                undefined,
                (value) => context.languagePicker("header.config.fallback.minutes").format(value)
              )}
            </Stack>
            <Stack spacing={1}>
              {Bool(
                context.languagePicker("header.config.account.fullSession"),
                context.setting.meta.session.full,
                "meta.session.full",
                handleApply,
                context.isTempPass
              )}
              {Bool(
                context.languagePicker("header.config.account.tempSession"),
                context.setting.meta.session.temp,
                "meta.session.temp",
                handleApply,
                context.isTempPass
              )}
            </Stack>
          </Stack>
        }
      ]
    },
    {
      id: settingField.welcome,
      label: context.languagePicker("header.config.welcome.title"),
      items: [
        {
          key: context.languagePicker("header.config.welcome.enable"),
          tip: context.languagePicker("header.config.welcome.enableTip"),
          value: (
            <Stack spacing={2}>
              <Box>
                {Turkey(
                  context.setting.welcome.enable.panel,
                  "welcome.enable.panel",
                  handleApply
                )}
              </Box>
              <Stack spacing={1}>
                {Bool(
                  context.languagePicker("header.config.welcome.enableTemp"),
                  context.setting.welcome.enable.temp,
                  "welcome.enable.temp",
                  handleApply,
                  !context.setting.welcome.enable.panel
                )}
                {Bool(
                  context.languagePicker("header.config.welcome.enableDisk"),
                  context.setting.welcome.enable.disk,
                  "welcome.enable.disk",
                  handleApply,
                  !context.setting.welcome.enable.panel
                )}
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.welcome.interval"),
          tip: context.languagePicker("header.config.welcome.intervalTip"),
          value: Literal(
            context.setting.welcome.interval,
            [
              { value: 1, label: context.languagePicker("header.config.welcome.intervalOption.1") },
              { value: 2, label: context.languagePicker("header.config.welcome.intervalOption.2") },
              { value: 3, label: context.languagePicker("header.config.welcome.intervalOption.3") },
              { value: 4, label: context.languagePicker("header.config.welcome.intervalOption.4") },
              { value: 5, label: context.languagePicker("header.config.welcome.intervalOption.5") },
              { value: 10, label: context.languagePicker("header.config.welcome.intervalOption.10") },
              { value: 15, label: context.languagePicker("header.config.welcome.intervalOption.15") },
              { value: 30, label: context.languagePicker("header.config.welcome.intervalOption.30") },
              { value: 45, label: context.languagePicker("header.config.welcome.intervalOption.45") },
              { value: 60, label: context.languagePicker("header.config.welcome.intervalOption.60") }
            ],
            "welcome.interval",
            handleApply,
            !context.setting.welcome.enable.panel,
            undefined,
            (value) => context.languagePicker("header.config.fallback.seconds").format(value)
          )
        },
        {
          key: context.languagePicker("header.config.welcome.window"),
          value: (
            <Stack spacing={1}>
              <Stack spacing={{ xs: 1, lg: 4 }} direction={{ xs: "column", lg: "row" }}>
                {LabeledLiteral(
                  context.languagePicker("header.config.welcome.windowCpu"),
                  context.setting.welcome.window.cpu,
                  [20, 40, 60, 80, 100, 120].map((num) => ({ value: num, label: num })),
                  "welcome.window.cpu",
                  handleApply,
                  !context.setting.welcome.enable.panel,
                  120
                )}
                {LabeledLiteral(
                  context.languagePicker("header.config.welcome.windowTemp"),
                  context.setting.welcome.window.temp,
                  [20, 40, 60, 80, 100, 120].map((num) => ({ value: num, label: num })),
                  "welcome.window.temp",
                  handleApply,
                  !context.setting.welcome.enable.panel,
                  120
                )}
              </Stack>
              <Stack spacing={{ xs: 1, lg: 4 }} direction={{ xs: "column", lg: "row" }}>
                {LabeledLiteral(
                  context.languagePicker("header.config.welcome.windowMemory"),
                  context.setting.welcome.window.memory,
                  [20, 40, 60, 80, 100, 120].map((num) => ({ value: num, label: num })),
                  "welcome.window.memory",
                  handleApply,
                  !context.setting.welcome.enable.panel,
                  120
                )}
                {LabeledLiteral(
                  context.languagePicker("header.config.welcome.windowStorage"),
                  context.setting.welcome.window.storage,
                  [20, 40, 60, 80, 100, 120].map((num) => ({ value: num, label: num })),
                  "welcome.window.storage",
                  handleApply,
                  !context.setting.welcome.enable.panel,
                  120
                )}
              </Stack>
              <Stack spacing={{ xs: 1, lg: 4 }} direction={{ xs: "column", lg: "row" }}>
                {LabeledLiteral(
                  context.languagePicker("header.config.welcome.windowDisk"),
                  context.setting.welcome.window.disk,
                  [20, 40, 60, 80, 100, 120].map((num) => ({ value: num, label: num })),
                  "welcome.window.disk",
                  handleApply,
                  !context.setting.welcome.enable.panel,
                  120
                )}
                {LabeledLiteral(
                  context.languagePicker("header.config.welcome.windowNet"),
                  context.setting.welcome.window.net,
                  [20, 40, 60, 80, 100, 120].map((num) => ({ value: num, label: num })),
                  "welcome.window.net",
                  handleApply,
                  !context.setting.welcome.enable.panel,
                  120
                )}
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.welcome.process"),
          hint: context.languagePicker("header.config.welcome.processHint"),
          value: (
            <Stack spacing={1}>
              <FormControl>
                <FormLabel sx={{ mb: 0, color: "neutral.500" }}>
                  {context.languagePicker("header.config.welcome.processSort")}
                </FormLabel>
                <RadioGroup
                  size="sm"
                  value={context.setting.welcome.process.sortBy}
                  onChange={(event) => handleApply("welcome.process.sortBy", event.target.value)}
                >
                  <Radio
                    value="cpu"
                    label={context.languagePicker("header.config.welcome.processSortBy.cpu")}
                    disabled={!context.setting.welcome.enable.panel}
                  />
                  <Radio
                    value="mem"
                    label={context.languagePicker("header.config.welcome.processSortBy.mem")}
                    disabled={!context.setting.welcome.enable.panel}
                  />
                  <Radio
                    value="priority"
                    label={context.languagePicker("header.config.welcome.processSortBy.priority")}
                    disabled={!context.setting.welcome.enable.panel}
                  />
                </RadioGroup>
              </FormControl>
              {LabeledLiteral(
                context.languagePicker("header.config.welcome.processCount"),
                context.setting.welcome.process.count,
                [5, 10, 15, 20, 25].map((num) => ({ value: num, label: num })),
                "welcome.process.count",
                handleApply,
                !context.setting.welcome.enable.panel,
                140
              )}
            </Stack>
          )
        }
      ]
    },
    {
      id: settingField.file,
      label: context.languagePicker("header.config.file.title"),
      items: [
        {
          key: context.languagePicker("header.config.file.format"),
          tip: context.languagePicker("header.config.file.formatTip"),
          value: (
            <Stack spacing={1}>
              {LabeledLiteral(
                context.languagePicker("header.config.file.formatEncoding"),
                context.setting.file.format.encoding,
                [{ value: context.setting.file.format.encoding, label: context.setting.file.format.encoding }],
                "file.format.encoding",
                handleApply,
                true
              )}
              {LabeledLiteral(
                context.languagePicker("header.config.file.formatEOL"),
                context.setting.file.format.crlf,
                [
                  { value: "LF", label: "LF" },
                  { value: "CRLF", label: "CRLF" }
                ],
                "file.format.crlf",
                handleApply
              )}
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.file.sort"),
          value: (
            <Stack spacing={2}>
              {Literal(
                context.setting.file.sort.field,
                [
                  { value: "name", label: context.languagePicker("header.config.file.sortBy.name") },
                  { value: "size", label: context.languagePicker("header.config.file.sortBy.size") },
                  { value: "type", label: context.languagePicker("header.config.file.sortBy.type") },
                  { value: "time", label: context.languagePicker("header.config.file.sortBy.time") }
                ],
                "file.sort.field",
                handleApply
              )}
              <FormControl>
                <FormLabel sx={{ mb: 0, color: "neutral.500" }}>
                  {context.languagePicker("header.config.file.sortOrder")}
                </FormLabel>
                <RadioGroup
                  size="sm"
                  orientation="horizontal"
                  sx={{ gap: 1.5 }}
                  value={String(context.setting.file.sort.reverse)}
                  onChange={(event) => handleApply("file.sort.reverse", event.target.value === "true")}
                >
                  <Radio
                    value="false"
                    label={context.languagePicker("header.config.file.sortOrderOption.asc")}
                  />
                  <Radio
                    value="true"
                    label={context.languagePicker("header.config.file.sortOrderOption.desc")}
                  />
                </RadioGroup>
              </FormControl>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.file.upload"),
          value: (
            <RadioGroup
              size="sm"
              orientation="horizontal"
              sx={{ gap: 1.5 }}
              value={String(context.setting.file.uploadSize)}
              onChange={(event) => handleApply("file.uploadSize", event.target.value === "true")}
            >
              <Radio
                value="true"
                label={context.languagePicker("header.config.file.uploadSize")}
              />
              <Radio
                value="false"
                label={context.languagePicker("header.config.file.uploadCount")}
              />
            </RadioGroup>
          )
        },
        {
          key: context.languagePicker("header.config.file.preview"),
          value: (
            <Stack spacing={2}>
              <Box>
                {Turkey(
                  context.setting.file.preview.enable,
                  "file.preview.enable",
                  handleApply
                )}
              </Box>
              <Stack spacing={1}>
                <StringInput
                  disabled={!context.setting.file.preview.enable}
                  caption={context.languagePicker("header.config.file.previewMaxWidth")}
                  value={context.setting.file.preview.maxWidth}
                  width={160}
                  type="number"
                  field="file.preview.maxWidth"
                  handleCheck={(value) => !isNaN(value) && Number(value) > 0}
                  handleApply={handleApply}
                  end="px"
                  translate={(value) => Number(value)}
                />
                <StringInput
                  disabled={!context.setting.file.preview.enable}
                  caption={context.languagePicker("header.config.file.previewMaxHeight")}
                  value={context.setting.file.preview.maxHeight}
                  width={160}
                  type="number"
                  field="file.preview.maxHeight"
                  handleCheck={(value) => !isNaN(value) && Number(value) > 0}
                  handleApply={handleApply}
                  end="px"
                  translate={(value) => Number(value)}
                />
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.file.salt"),
          tip: context.metadata.salt.length > 0
            ? context.languagePicker("header.config.file.saltTip")
            : undefined,
          value: (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                flexDirection: "row"
              }}
            >
              <Typography
                level="body-sm"
                color="neutral.500"
                sx={{
                  fontSize: "0.8rem",
                  maxWidth: 248,
                  flexGrow: 1,
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis"
                }}
              >
                {context.metadata.salt.length > 0
                  ? showSalt
                  ? context.metadata.salt
                  : "•".repeat(context.metadata.salt.length)
                  : context.languagePicker("header.config.file.saltUnexist")}
              </Typography>
              {context.metadata.salt.length > 0 && (
                <React.Fragment>
                  <IconButton
                    size="sm"
                    variant="soft"
                    onClick={() => setShowSalt((showSalt) => !showSalt)}
                    sx={{
                      backgroundColor: "transparent",
                      "&:hover": { backgroundColor: "transparent" }
                    }}
                  >
                    {showSalt
                      ? <VisibilityOffIcon sx={{ width: 16, height: 16 }} />
                      : <VisibilityIcon sx={{ width: 16, height: 16 }} />}
                  </IconButton>
                  <IconButton
                    size="sm"
                    variant="soft"
                    onClick={() => {
                      navigator.clipboard.writeText(context.metadata.salt)
                        .then(() => toast.success(context.languagePicker("modal.toast.success.salt")));
                    }}
                    sx={{
                      backgroundColor: "transparent",
                      "&:hover": { backgroundColor: "transparent" }
                    }}
                  >
                    <ContentCopyOutlinedIcon sx={{ width: 16, height: 16 }} />
                  </IconButton>
                </React.Fragment>
              )}
            </Box>
          )
        },
        {
          key: context.languagePicker("header.config.file.cipher"),
          value: (
            <Password
              context={context}
              query="POST/file/reset"
              reconfirmCaption={
                context.metadata.salt.length > 0
                  ? context.languagePicker("modal.reconfirm.caption.changeCipher")
                  : undefined
              }
              callback={(data) => setMetadata((metadata) => ({
                ...metadata,
                salt: data.salt
              }))}
              disabled={context.isTempPass}
            />
          )
        }
      ]
    },
    {
      id: settingField.crepe,
      label: context.languagePicker("header.config.crepe.title"),
      items: [
        {
          key: context.languagePicker("header.config.crepe.show"),
          tip: context.languagePicker("header.config.crepe.showTip"),
          value: Turkey(context.setting.crepe.show, "crepe.show", handleApply)
        },
        {
          key: context.languagePicker("header.config.crepe.save"),
          value: Literal(
            context.setting.crepe.save,
            [
              { value: 1, label: context.languagePicker("header.config.crepe.saveOption.1") },
              { value: 2, label: context.languagePicker("header.config.crepe.saveOption.2") },
              { value: 3, label: context.languagePicker("header.config.crepe.saveOption.3") },
              { value: 4, label: context.languagePicker("header.config.crepe.saveOption.4") },
              { value: 5, label: context.languagePicker("header.config.crepe.saveOption.5") },
              { value: 0, label: context.languagePicker("header.config.crepe.saveOption.0") }
            ],
            "crepe.save",
            handleApply,
            undefined,
            undefined,
            (value) => context.languagePicker("header.config.fallback.seconds").format(value)
          )
        },
        {
          key: context.languagePicker("header.config.crepe.edit"),
          value: (
            <RadioGroup
              size="sm"
              value={context.setting.crepe.edit}
              onChange={(event) => handleApply("crepe.edit", event.target.value)}
            >
              <Radio
                value="true"
                label={context.languagePicker("header.config.crepe.editOption.true")}
              />
              <Radio
                value="false"
                label={context.languagePicker("header.config.crepe.editOption.false")}
              />
              <Radio
                value="auto"
                label={context.languagePicker("header.config.crepe.editOption.auto")}
              />
            </RadioGroup>
          )
        },
        {
          key: context.languagePicker("header.config.crepe.feature"),
          value: (
            <Stack spacing={1}>
              {Bool(
                context.languagePicker("header.config.crepe.featureBlockEdit"),
                context.setting.crepe.feature.blockEdit,
                "crepe.feature.blockEdit",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.crepe.featureToolbar"),
                context.setting.crepe.feature.toolbar,
                "crepe.feature.toolbar",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.crepe.featureSpellCheck"),
                context.setting.crepe.feature.spellCheck,
                "crepe.feature.spellCheck",
                handleApply
              )}
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.crepe.statusBar"),
          value: (
            <Stack spacing={1}>
              {Bool(
                context.languagePicker("header.config.crepe.statusCode"),
                context.setting.crepe.feature.code,
                "crepe.feature.code",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.crepe.statusTOC"),
                context.setting.crepe.feature.toc,
                "crepe.feature.toc",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.crepe.statusEncoding"),
                context.setting.crepe.feature.encoding,
                "crepe.feature.encoding",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.crepe.statusCRLF"),
                context.setting.crepe.feature.crlf,
                "crepe.feature.crlf",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.crepe.statusStat"),
                context.setting.crepe.feature.stat,
                "crepe.feature.stat",
                handleApply
              )}
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.crepe.code"),
          value: (
            <Stack spacing={1}>
              {Bool(
                context.languagePicker("header.config.crepe.codeLineNumber"),
                context.setting.crepe.code.lineNumber,
                "crepe.code.lineNumber",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.crepe.codeLineGutter"),
                context.setting.crepe.code.lineGutter,
                "crepe.code.lineGutter",
                handleApply,
                !context.setting.crepe.code.lineNumber
              )}
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.crepe.shortcut"),
          value: (
            <Stack spacing={1}>
              {[
                ["save", "edit"],
                ["download", "blockText"],
                ["blockH1", "blockH2"],
                ["blockH3", "blockH4"],
                ["blockH5", "blockH6"],
                ["blockQuote", "blockDivider"],
                ["blockBullet", "blockOrdered"],
                ["blockTask", "blockImage"],
                ["blockCode", "blockTable"],
                ["blockLatex", "inlineBold"],
                ["inlineItalic", "inlineStrike"],
                ["inlineImage", "inlineCode"],
                ["inlineLatex", "inlineLink"]
              ].map(([keyLeft, keyRight]) => (
                <Stack key={keyLeft} spacing={{ xs: 1, lg: 2, xl: 4 }} direction={{ xs: "column", lg: "row" }}>
                  <Shortcut
                    caption={context.languagePicker(`header.config.crepe.shortcutList.${keyLeft}`)}
                    shortcutNull={context.languagePicker("header.config.crepe.shortcutNull")}
                    value={context.setting.crepe.shortcut[keyLeft]}
                    field={`crepe.shortcut.${keyLeft}`}
                    pool={crepeShortcutPool}
                    handleApply={handleApply}
                  />
                  <Shortcut
                    caption={context.languagePicker(`header.config.crepe.shortcutList.${keyRight}`)}
                    shortcutNull={context.languagePicker("header.config.crepe.shortcutNull")}
                    value={context.setting.crepe.shortcut[keyRight]}
                    field={`crepe.shortcut.${keyRight}`}
                    pool={crepeShortcutPool}
                    handleApply={handleApply}
                  />
                </Stack>
              ))}
            </Stack>
          )
        },
        ...styleItems("crepe")
      ]
    },
    {
      id: settingField.code,
      label: context.languagePicker("header.config.code.title"),
      items: [
        {
          key: context.languagePicker("header.config.code.show"),
          tip: context.languagePicker("header.config.code.showTip"),
          value: Turkey(context.setting.code.show, "code.show", handleApply)
        },
        {
          key: context.languagePicker("header.config.code.save"),
          value: Literal(
            context.setting.code.save,
            [
              { value: 1, label: context.languagePicker("header.config.code.saveOption.1") },
              { value: 2, label: context.languagePicker("header.config.code.saveOption.2") },
              { value: 3, label: context.languagePicker("header.config.code.saveOption.3") },
              { value: 4, label: context.languagePicker("header.config.code.saveOption.4") },
              { value: 5, label: context.languagePicker("header.config.code.saveOption.5") },
              { value: 0, label: context.languagePicker("header.config.code.saveOption.0") }
            ],
            "code.save",
            handleApply,
            undefined,
            undefined,
            (value) => context.languagePicker("header.config.fallback.seconds").format(value)
          )
        },
        {
          key: context.languagePicker("header.config.code.edit"),
          value: (
            <RadioGroup
              size="sm"
              value={context.setting.code.edit}
              onChange={(event) => handleApply("code.edit", event.target.value)}
            >
              <Radio
                value="true"
                label={context.languagePicker("header.config.code.editOption.true")}
              />
              <Radio
                value="false"
                label={context.languagePicker("header.config.code.editOption.false")}
              />
              <Radio
                value="auto"
                label={context.languagePicker("header.config.code.editOption.auto")}
              />
            </RadioGroup>
          )
        },
        {
          key: context.languagePicker("header.config.code.feature"),
          value: (
            <Stack spacing={1}>
              {Bool(
                context.languagePicker("header.config.code.featureWrap"),
                context.setting.code.feature.wrap,
                "code.feature.wrap",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.code.featureSpace"),
                context.setting.code.feature.space,
                "code.feature.space",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.code.featureScroll"),
                context.setting.code.feature.scroll,
                "code.feature.scroll",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.code.featureSpellCheck"),
                context.setting.code.feature.spellCheck,
                "code.feature.spellCheck",
                handleApply
              )}
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.code.statusBar"),
          value: (
            <Stack spacing={1}>
              {Bool(
                context.languagePicker("header.config.code.statusCrepe"),
                context.setting.code.feature.crepe,
                "code.feature.crepe",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.code.statusEncoding"),
                context.setting.code.feature.encoding,
                "code.feature.encoding",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.code.statusCRLF"),
                context.setting.code.feature.crlf,
                "code.feature.crlf",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.code.statusStat"),
                context.setting.code.feature.stat,
                "code.feature.stat",
                handleApply
              )}
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.code.indent"),
          value: (
            <Stack spacing={2}>
              {Bool(
                context.languagePicker("header.config.code.indentSpace"),
                context.setting.code.indent.space,
                "code.indent.space",
                handleApply
              )}
              <Stack spacing={1}>
                <StringInput
                  disabled={!context.setting.code.indent.space}
                  caption={context.languagePicker("header.config.code.indentSize")}
                  value={context.setting.code.indent.size}
                  width={100}
                  type="number"
                  field="code.indent.size"
                  handleCheck={(value) => Number.isSafeInteger(Number(value)) && Number(value) > 0}
                  handleApply={handleApply}
                  translate={(value) => Number(value)}
                />
                <StringInput
                  caption={context.languagePicker("header.config.code.indentTabSize")}
                  value={context.setting.code.indent.tabSize}
                  width={100}
                  type="number"
                  field="code.indent.tabSize"
                  handleCheck={(value) => Number.isSafeInteger(Number(value)) && Number(value) > 0}
                  handleApply={handleApply}
                  translate={(value) => Number(value)}
                />
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.code.line"),
          value: (
            <Stack spacing={1}>
              {Bool(
                context.languagePicker("header.config.code.lineNumber"),
                context.setting.code.line.number,
                "code.line.number",
                handleApply
              )}
              {Bool(
                context.languagePicker("header.config.code.lineGutter"),
                context.setting.code.line.gutter,
                "code.line.gutter",
                handleApply,
                !context.setting.code.line.number
              )}
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.code.shortcut"),
          value: (
            <Stack spacing={1}>
              {[
                ["save", "edit"],
                ["download", "wrap"]
              ].map((keys) => (
                <Stack key={keys[0]} spacing={{ xs: 1, lg: 2, xl: 4 }} direction={{ xs: "column", lg: "row" }}>
                  {keys.map((key) => (
                    <Shortcut
                      key={key}
                      caption={context.languagePicker(`header.config.code.shortcutList.${key}`)}
                      shortcutNull={context.languagePicker("header.config.code.shortcutNull")}
                      value={context.setting.code.shortcut[key]}
                      field={`code.shortcut.${key}`}
                      pool={codeShortcutPool}
                      handleApply={handleApply}
                    />
                  ))}
                </Stack>
              ))}
            </Stack>
          )
        },
        ...styleItems("code")
      ]
    },
    {
      id: settingField.hare,
      label: context.languagePicker("header.config.hare.title"),
      items: [
        {
          key: context.languagePicker("header.config.hare.show"),
          tip: context.languagePicker("header.config.hare.showTip"),
          value: Turkey(context.setting.hare.show, "hare.show", handleApply)
        },
        {
          key: context.languagePicker("header.config.hare.autoSave"),
          tip: context.languagePicker("header.config.hare.autoSaveTip"),
          value: (
            <Stack spacing={2}>
              {Bool(
                context.languagePicker("header.config.hare.autoSaveNoDelay"),
                context.setting.hare.save.noDelay,
                "hare.save.noDelay",
                handleApply
              )}
              <Stack spacing={1}>
                {LabeledLiteral(
                  context.languagePicker("header.config.hare.autoSaveTime"),
                  context.setting.hare.save.time,
                  [
                    { value: 1, label: context.languagePicker("header.config.hare.autoSaveTimeOption.1") },
                    { value: 2, label: context.languagePicker("header.config.hare.autoSaveTimeOption.2") },
                    { value: 3, label: context.languagePicker("header.config.hare.autoSaveTimeOption.3") },
                    { value: 4, label: context.languagePicker("header.config.hare.autoSaveTimeOption.4") },
                    { value: 5, label: context.languagePicker("header.config.hare.autoSaveTimeOption.5") },
                  ],
                  "hare.save.time",
                  handleApply,
                  context.setting.hare.save.noDelay,
                  undefined,
                  (value) => context.languagePicker("header.config.fallback.seconds").format(value)
                )}
                {LabeledLiteral(
                  context.languagePicker("header.config.hare.autoSaveOps"),
                  context.setting.hare.save.ops,
                  [4, 8, 12, 16, 20, 24].map((num) => ({ value: num, label: num })),
                  "hare.save.ops",
                  handleApply,
                  context.setting.hare.save.noDelay
                )}
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.hare.grade"),
          value: (
            <Stack spacing={1}>
              {["a", "b", "c", "d", "e"].map((grade) => (
                <StringInput
                  key={grade}
                  caption={context.languagePicker(`header.config.hare.grades.${grade}`)}
                  value={gradeDraft[grade]}
                  width={160}
                  type="number"
                  field={`hare.grade.${grade}`}
                  handleDraft={handleGradeDraft}
                  error={gradeErrors[grade]}
                  end="%"
                />
              ))}
            </Stack>
          )
        }
      ]
    },
    {
      id: settingField.terminal,
      label: context.languagePicker("header.config.terminal.title"),
      items: [
        {
          key: context.languagePicker("header.config.terminal.enable"),
          value: (
            Turkey(
              context.setting.terminal.enable,
              "terminal.enable",
              (field, value) => {
                if (!context.metadata.terminal && value) {
                  context.setModalReconfirm({
                    open: true,
                    caption: context
                      .languagePicker("modal.reconfirm.caption.enableTerminal"),
                    handleAction: () => {
                      handleApply(field, value);
                      setMetadata((metadata) => ({
                        ...metadata,
                        terminal: true
                      }));
                    }
                  });
                } else {
                  handleApply(field, value);
                }
              }
            )
          )
        },
        {
          key: context.languagePicker("header.config.terminal.shell"),
          value: (
            <Stack spacing={1}>
              <StringInput
                disabled={!context.setting.terminal.enable}
                caption={context.languagePicker("header.config.terminal.shellLinux")}
                value={context.setting.terminal.shell.linux}
                width={240}
                type="text"
                field="terminal.shell.linux"
                handleCheck={(value) => value.length > 0}
                handleApply={handleApply}
                code={true}
              />
              <StringInput
                disabled={!context.setting.terminal.enable}
                caption={context.languagePicker("header.config.terminal.shellWin32")}
                value={context.setting.terminal.shell.win32}
                width={240}
                type="text"
                field="terminal.shell.win32"
                handleCheck={(value) => value.length > 0}
                handleApply={handleApply}
                code={true}
              />
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.terminal.lifecycle"),
          value: (
            <Stack spacing={1}>
              {LabeledLiteral(
                context.languagePicker("header.config.terminal.lifecycleTimeout"),
                context.setting.terminal.lifecycle.timeout,
                [
                  { value: 15, label: context.languagePicker("header.config.terminal.lifecycleTimeoutOption.15") },
                  { value: 30, label: context.languagePicker("header.config.terminal.lifecycleTimeoutOption.30") },
                  { value: 60, label: context.languagePicker("header.config.terminal.lifecycleTimeoutOption.60") },
                  { value: 120, label: context.languagePicker("header.config.terminal.lifecycleTimeoutOption.120") },
                  { value: 240, label: context.languagePicker("header.config.terminal.lifecycleTimeoutOption.240") },
                  { value: 360, label: context.languagePicker("header.config.terminal.lifecycleTimeoutOption.360") }
                ],
                "terminal.lifecycle.timeout",
                handleApply,
                !context.setting.terminal.enable,
                undefined,
                (value) => context.languagePicker("header.config.fallback.minutes").format(value)
              )}
              {LabeledLiteral(
                context.languagePicker("header.config.terminal.lifecyclePing")
                  + context.languagePicker("header.config.appendix.reload"),
                context.setting.terminal.lifecycle.ping,
                [
                  { value: 15, label: context.languagePicker("header.config.terminal.lifecyclePingOption.15") },
                  { value: 30, label: context.languagePicker("header.config.terminal.lifecyclePingOption.30") },
                  { value: 45, label: context.languagePicker("header.config.terminal.lifecyclePingOption.45") },
                  { value: 60, label: context.languagePicker("header.config.terminal.lifecyclePingOption.60") },
                  { value: 120, label: context.languagePicker("header.config.terminal.lifecyclePingOption.120") },
                  { value: 180, label: context.languagePicker("header.config.terminal.lifecyclePingOption.180") },
                  { value: 240, label: context.languagePicker("header.config.terminal.lifecyclePingOption.240") },
                  { value: 300, label: context.languagePicker("header.config.terminal.lifecyclePingOption.300") },
                  { value: 0, label: context.languagePicker("header.config.terminal.lifecyclePingOption.0") }
                ],
                "terminal.lifecycle.ping",
                handleApply,
                !context.setting.terminal.enable,
                undefined,
                (value) => context.languagePicker("header.config.fallback.seconds").format(value)
              )}
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.terminal.cursor"),
          value: (
            <Stack spacing={2}>
              <Stack spacing={1}>
                {Bool(
                  context.languagePicker("header.config.terminal.cursorBlink"),
                  context.setting.terminal.cursor.blink,
                  "terminal.cursor.blink",
                  handleApply,
                  !context.setting.terminal.enable
                )}
                {Bool(
                  context.languagePicker("header.config.terminal.reflowCursorLine"),
                  context.setting.terminal.cursor.reflow,
                  "terminal.cursor.reflow",
                  handleApply,
                  !context.setting.terminal.enable
                )}
              </Stack>
              <Stack spacing={1}>
                {LabeledLiteral(
                  context.languagePicker("header.config.terminal.cursorStyle"),
                  context.setting.terminal.cursor.active,
                  [
                    { value: "block", label: context.languagePicker("header.config.terminal.activeStyleOption.block") },
                    { value: "underline", label: context.languagePicker("header.config.terminal.activeStyleOption.underline") },
                    { value: "bar", label: context.languagePicker("header.config.terminal.activeStyleOption.bar") },
                  ],
                  "terminal.cursor.active",
                  handleApply,
                  !context.setting.terminal.enable
                )}
                {LabeledLiteral(
                  context.languagePicker("header.config.terminal.cursorInactiveStyle"),
                  context.setting.terminal.cursor.inactive,
                  [
                    { value: "outline", label: context.languagePicker("header.config.terminal.inactiveStyleOption.outline") },
                    { value: "block", label: context.languagePicker("header.config.terminal.inactiveStyleOption.block") },
                    { value: "underline", label: context.languagePicker("header.config.terminal.inactiveStyleOption.underline") },
                    { value: "bar", label: context.languagePicker("header.config.terminal.inactiveStyleOption.bar") },
                    { value: "none", label: context.languagePicker("header.config.terminal.inactiveStyleOption.none") },
                  ],
                  "terminal.cursor.inactive",
                  handleApply,
                  !context.setting.terminal.enable
                )}
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.terminal.font"),
          value: (
            <Stack spacing={2}>
              {LabeledLiteral(
                context.languagePicker("header.config.terminal.fontFamily"),
                context.setting.terminal.font.family,
                monospaceFonts.map(({ name }) => ({ value: name, label: name })),
                "terminal.font.family",
                handleApply,
                !context.setting.terminal.enable
              )}
              <Stack spacing={1}>
                <StringInput
                  disabled={!context.setting.terminal.enable}
                  caption={context.languagePicker("header.config.terminal.fontSize")}
                  value={context.setting.terminal.font.size}
                  width={100}
                  type="number"
                  field="terminal.font.size"
                  handleCheck={(value) => !isNaN(value) && Number(value) > 0}
                  handleApply={handleApply}
                  end="px"
                  translate={(value) => Number(value)}
                />
                <StringInput
                  disabled={!context.setting.terminal.enable}
                  caption={context.languagePicker("header.config.terminal.fontWeight")}
                  value={context.setting.terminal.font.weight}
                  width={160}
                  type="text"
                  field="terminal.font.weight"
                  handleCheck={(_) => true}
                  handleApply={handleApply}
                  code={true}
                />
                <StringInput
                  disabled={!context.setting.terminal.enable}
                  caption={context.languagePicker("header.config.terminal.fontWeightBold")}
                  value={context.setting.terminal.font.weightBold}
                  width={160}
                  type="text"
                  field="terminal.font.weightBold"
                  handleCheck={(_) => true}
                  handleApply={handleApply}
                  code={true}
                />
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.terminal.text"),
          value: (
            <Stack spacing={2}>
              <Stack spacing={1}>
                <StringInput
                  disabled={!context.setting.terminal.enable}
                  caption={context.languagePicker("header.config.terminal.letterSpacing")}
                  value={context.setting.terminal.text.space}
                  width={100}
                  type="number"
                  field="terminal.text.space"
                  handleCheck={(value) => !isNaN(value) && Number(value) >= 0}
                  handleApply={handleApply}
                  translate={(value) => Number(value)}
                />
                <StringInput
                  disabled={!context.setting.terminal.enable}
                  caption={context.languagePicker("header.config.terminal.lineHeight")}
                  value={context.setting.terminal.text.height}
                  width={100}
                  type="number"
                  field="terminal.text.height"
                  handleCheck={(value) => !isNaN(value) && Number(value) >= 0}
                  handleApply={handleApply}
                  translate={(value) => Number(value)}
                />
                <StringInput
                  disabled={!context.setting.terminal.enable}
                  caption={context.languagePicker("header.config.terminal.contrastRatio")}
                  value={context.setting.terminal.text.contrast}
                  width={100}
                  type="number"
                  field="terminal.text.contrast"
                  handleCheck={(value) => !isNaN(value) && Number(value) >= 0}
                  handleApply={handleApply}
                  translate={(value) => Number(value)}
                />
              </Stack>
              <StringInput
                disabled={!context.setting.terminal.enable}
                caption={context.languagePicker("header.config.terminal.wordSeparator")}
                value={context.setting.terminal.text.separator}
                width={240}
                type="text"
                field="terminal.text.separator"
                handleCheck={(_) => true}
                handleApply={handleApply}
                code={true}
              />
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.terminal.scroll"),
          value: (
            <Stack spacing={2}>
              {LabeledLiteral(
                context.languagePicker("header.config.terminal.scrollback"),
                context.setting.terminal.scroll.back,
                [
                  { value: 1000, label: "1000" },
                  { value: 2500, label: "2500" },
                  { value: 5000, label: "5000" },
                  { value: 7500, label: "7500" },
                  { value: 10000, label: "10000" },
                ],
                "terminal.scroll.back",
                handleApply,
                !context.setting.terminal.enable
              )}
              <Stack spacing={1}>
                <StringInput
                  disabled={!context.setting.terminal.enable}
                  caption={context.languagePicker("header.config.terminal.scrollNormal")}
                  value={context.setting.terminal.scroll.normal}
                  width={100}
                  type="number"
                  field="terminal.scroll.normal"
                  handleCheck={(value) => !isNaN(value) && Number(value) > 0}
                  handleApply={handleApply}
                  translate={(value) => Number(value)}
                />
                <StringInput
                  disabled={!context.setting.terminal.enable}
                  caption={context.languagePicker("header.config.terminal.scrollFast")}
                  value={context.setting.terminal.scroll.fast}
                  width={100}
                  type="number"
                  field="terminal.scroll.fast"
                  handleCheck={(value) => !isNaN(value) && Number(value) > 0}
                  handleApply={handleApply}
                  translate={(value) => Number(value)}
                />
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.terminal.theme"),
          value: (
            <Stack spacing={2}>
              {Bool(
                context.languagePicker("header.config.terminal.themeTransparency")
                  + context.languagePicker("header.config.appendix.reload"),
                context.setting.terminal.theme.transparency,
                "terminal.theme.transparency",
                handleApply,
                !context.setting.terminal.enable
              )}
              <Stack spacing={1}>
                <StringInput
                  disabled={!context.setting.terminal.enable}
                  caption={context.languagePicker("header.config.terminal.themeOption.selectionBackground")}
                  value={context.setting.terminal.theme.selectionBackground}
                  width={160}
                  type="text"
                  field="terminal.theme.selectionBackground"
                  start={<Typography sx={{ color: context.setting.terminal.theme.selectionBackground}}>ꔷ</Typography>}
                  handleCheck={(value) => value.trim() !== '' && CSS.supports("color", value.trim())}
                  handleApply={handleApply}
                  code={true}
                  startStyle={{ mr: 0.75, position: "relative", top: "0.5px" }}
                />
                {[
                  ["background", "foreground"],
                  ["cursor", "cursorAccent"],
                  ["black", "brightBlack"],
                  ["blue", "brightBlue"],
                  ["cyan", "brightCyan"],
                  ["green", "brightGreen"],
                  ["magenta", "brightMagenta"],
                  ["red", "brightRed"],
                  ["white", "brightWhite"],
                  ["yellow", "brightYellow"]
                ].map(([color, brightColor]) =>
                  <Stack key={color} spacing={{ xs: 1, lg: 4 }} direction={{ xs: "column", lg: "row" }}>
                    <StringInput
                      disabled={!context.setting.terminal.enable}
                      caption={context.languagePicker(`header.config.terminal.themeOption.${color}`)}
                      value={context.setting.terminal.theme[color]}
                      width={160}
                      type="text"
                      field={`terminal.theme.${color}`}
                      start={<Typography sx={{ color: context.setting.terminal.theme[color]}}>ꔷ</Typography>}
                      handleCheck={(value) => value.trim() !== '' && CSS.supports("color", value.trim())}
                      handleApply={handleApply}
                      code={true}
                      startStyle={{ mr: 0.75, position: "relative", top: "0.5px" }}
                    />
                    <StringInput
                      disabled={!context.setting.terminal.enable}
                      caption={context.languagePicker(`header.config.terminal.themeOption.${brightColor}`)}
                      value={context.setting.terminal.theme[brightColor]}
                      width={160}
                      type="text"
                      field={`terminal.theme.${brightColor}`}
                      start={<Typography sx={{ color: context.setting.terminal.theme[brightColor]}}>ꔷ</Typography>}
                      handleCheck={(value) => value.trim() !== '' && CSS.supports("color", value.trim())}
                      handleApply={handleApply}
                      code={true}
                      startStyle={{ mr: 0.75, position: "relative", top: "0.5px" }}
                    />
                  </Stack>
                )}
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.terminal.control"),
          value: (
            <Select
              multiple
              size="sm"
              value={controlLists}
              disabled={!context.setting.terminal.enable}
              renderValue={(selected) => (
                <Box sx={{ display: 'flex', gap: '0.25rem' }}>
                  {selected.map((selectedOption, index) => (
                    <Chip key={index} variant="outlined" color="neutral">
                      {selectedOption.label}
                    </Chip>
                  ))}
                </Box>
              )}
              onChange={(_, newValue) => {
                // shaole -> false
                const setFalse = controlLists
                  .filter((item) => !newValue.includes(item))
                  .map((item) => ({ key: item, value: false }));

                const setTrue = newValue
                  .filter((item) => !controlLists.includes(item))
                  .map((item) => ({ key: item, value: true }));

                const setKey = setFalse
                  .concat(setTrue)
                  .map((item) => ({
                    field: item.key === "esc"
                      ? "terminal.control.esc"
                      : `terminal.control.ctrl.${item.key}`,
                    value: item.value
                  }));

                setKey.forEach(({ field, value }) => handleApply(field, value))
              }}
              sx={{ maxWidth: "320px" }}
              slotProps={{
                listbox: {
                  sx: {
                    width: '100%',
                  }
                }
              }}
            >
              <Option value="esc">Esc</Option>
              <ListDivider />
              {alphabet.map((item) =>
                <Option key={item} value={item}>Ctrl + {item}</Option>
              )}
            </Select>
          )
        }
      ]
    },
    {
      id: settingField.todo,
      label: context.languagePicker("header.config.todo.title"),
      items: [
        {
          key: context.languagePicker("header.config.todo.deleteTime"),
          hint: context.languagePicker("header.config.todo.deleteTimeHint"),
          value: Literal(
            context.setting.task.delay,
            [
              { value: 0, label: context.languagePicker("header.config.todo.deleteTimeOption.0") },
              { value: 60, label: context.languagePicker("header.config.todo.deleteTimeOption.60") },
              { value: 3600, label: context.languagePicker("header.config.todo.deleteTimeOption.3600") },
              { value: 86400, label: context.languagePicker("header.config.todo.deleteTimeOption.86400") },
              { value: -1, label: context.languagePicker("header.config.todo.deleteTimeOption.never") },
            ],
            "task.delay",
            handleApply,
            undefined,
            undefined,
            (value) => context.languagePicker("header.config.fallback.seconds").format(value)
          ),
        }
      ]
    },
    {
      id: settingField.extension,
      label: context.languagePicker("header.config.extension.title"),
      items: [
        {
          key: context.languagePicker("header.config.extension.python"),
          value: (
            <Stack spacing={1}>
              <StringInput
                caption={context.languagePicker("header.config.extension.pythonLinux")}
                value={context.setting.extension.python.linux}
                width={240}
                type="text"
                field="extension.python.linux"
                handleCheck={(value) => value.length > 0}
                handleApply={handleApply}
                code={true}
                disabled={context.isTempPass}
              />
              <StringInput
                caption={context.languagePicker("header.config.extension.pythonWin32")}
                value={context.setting.extension.python.win32}
                width={240}
                type="text"
                field="extension.python.win32"
                handleCheck={(value) => value.length > 0}
                handleApply={handleApply}
                code={true}
                disabled={context.isTempPass}
              />
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.extension.pandoc"),
          value: (
            <Stack spacing={1}>
              <StringInput
                caption={context.languagePicker("header.config.extension.pandocLinux")}
                value={context.setting.extension.pandoc.linux}
                width={240}
                type="text"
                field="extension.pandoc.linux"
                handleCheck={(value) => value.length > 0}
                handleApply={handleApply}
                code={true}
                disabled={context.isTempPass}
              />
              <StringInput
                caption={context.languagePicker("header.config.extension.pandocWin32")}
                value={context.setting.extension.pandoc.win32}
                width={240}
                type="text"
                field="extension.pandoc.win32"
                handleCheck={(value) => value.length > 0}
                handleApply={handleApply}
                code={true}
                disabled={context.isTempPass}
              />
            </Stack>
          )
        }
      ]
    },
    {
      id: settingField.epub,
      label: context.languagePicker("header.config.epub.title"),
      items: [
        {
          key: context.languagePicker("header.config.epub.enable"),
          value: (
            Turkey(
              context.setting.epub.enable,
              "epub.enable",
              handleApply
            )
          )
        },
        {
          key: context.languagePicker("header.config.epub.page"),
          value: (
            <Stack spacing={1}>
              {Bool(
                context.languagePicker("header.config.epub.pageSplit"),
                context.setting.epub.page.split,
                "epub.page.split",
                handleApply,
                !context.setting.epub.enable
              )}
              {Bool(
                context.languagePicker("header.config.epub.pageFront"),
                context.setting.epub.page.front,
                "epub.page.front",
                handleApply,
                !context.setting.epub.enable
              )}
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.epub.nav"),
          value: (
            <Stack spacing={2}>
              {Bool(
                context.languagePicker("header.config.epub.navLink"),
                context.setting.epub.nav.link,
                "epub.nav.link",
                handleApply,
                !context.setting.epub.enable
              )}
              <Stack spacing={1}>
                <StringInput
                  disabled={!context.setting.epub.enable || !context.setting.epub.nav.link}
                  caption={context.languagePicker("header.config.epub.navPrev")}
                  value={context.setting.epub.nav.prev}
                  width={160}
                  type="text"
                  field="epub.nav.prev"
                  handleCheck={(value) => value.length > 0}
                  handleApply={handleApply}
                />
                <StringInput
                  disabled={!context.setting.epub.enable || !context.setting.epub.nav.link}
                  caption={context.languagePicker("header.config.epub.navNext")}
                  value={context.setting.epub.nav.next}
                  width={160}
                  type="text"
                  field="epub.nav.next"
                  handleCheck={(value) => value.length > 0}
                  handleApply={handleApply}
                />
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.epub.image"),
          value: (
            <Stack spacing={2}>
              <Stack spacing={1}>
                {Bool(
                  context.languagePicker("header.config.epub.imageSpec"),
                  context.setting.epub.image.spec,
                  "epub.image.spec",
                  handleApply,
                  !context.setting.epub.enable
                )}
                {Bool(
                  context.languagePicker("header.config.epub.imageAltInline"),
                  context.setting.epub.image.altInline,
                  "epub.image.altInline",
                  handleApply,
                  !context.setting.epub.enable
                )}
                {Bool(
                  context.languagePicker("header.config.epub.imageAltBlock"),
                  context.setting.epub.image.altBlock,
                  "epub.image.altBlock",
                  handleApply,
                  !context.setting.epub.enable
                )}
                {Bool(
                  context.languagePicker("header.config.epub.imageShow"),
                  context.setting.epub.image.show,
                  "epub.image.show",
                  handleApply,
                  !context.setting.epub.enable
                )}
              </Stack>
              <StringInput
                disabled={!context.setting.epub.enable || !context.setting.epub.image.show}
                caption={context.languagePicker("header.config.epub.imageWidth")}
                value={context.setting.epub.image.width ?? ""}
                width={100}
                type="number"
                field="epub.image.width"
                handleCheck={(value) => value === null || /^\d{0,3}$/.test(value)}
                handleApply={handleApply}
                end="%"
                translate={(value) => value === "" ? null : value}
              />
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.epub.text"),
          value: (
            <Stack spacing={2}>
              <Stack spacing={1}>
                {Bool(
                  context.languagePicker("header.config.epub.textClearLine"),
                  context.setting.epub.text.clearLine,
                  "epub.text.clearLine",
                  handleApply,
                  !context.setting.epub.enable
                )}
                {Bool(
                  context.languagePicker("header.config.epub.textShowRuby"),
                  context.setting.epub.text.showRuby,
                  "epub.text.showRuby",
                  handleApply,
                  !context.setting.epub.enable
                )}
              </Stack>
              <StringInput
                disabled={!context.setting.epub.enable}
                caption={context.languagePicker("header.config.epub.textBreakLine")}
                value={JSON.stringify(context.setting.epub.text.breakLine).slice(1, -1)}
                width={160}
                type="text"
                field="epub.text.breakLine"
                handleCheck={(_) => true}
                handleApply={handleApply}
                translate={(value) => JSON.parse('"' + value.replace(/"/g, '\\"') + '"')}
                code={true}
              />
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.epub.fade"),
          value: (
            <Stack spacing={2}>
              <RadioGroup
                size="sm"
                value={context.setting.epub.fade.kana}
                onChange={(event) => handleApply(
                  "epub.fade.kana",
                  event.target.value === "true"
                    ? true
                    : event.target.value === "false"
                    ? false
                    : null
                )}
              >
                <Radio
                  value="null"
                  label={context.languagePicker("header.config.epub.fadeNull")}
                  disabled={!context.setting.epub.enable}
                />
                <Radio
                  value="true"
                  label={context.languagePicker("header.config.epub.fadeTrue")}
                  disabled={!context.setting.epub.enable}
                />
                <Radio
                  value="false"
                  label={context.languagePicker("header.config.epub.fadeFalse")}
                  disabled={!context.setting.epub.enable}
                />
              </RadioGroup>
              <Stack spacing={1}>
                <StringInput
                  disabled={!context.setting.epub.enable || context.setting.epub.fade.kana === null}
                  caption={context.languagePicker("header.config.epub.fadeOpaque")}
                  value={context.setting.epub.fade.opaque}
                  width={100}
                  type="number"
                  field="epub.fade.opaque"
                  handleCheck={(value) => /^\d{1,3}$/.test(value)}
                  handleApply={handleApply}
                  start="0."
                />
                <StringInput
                  disabled={!context.setting.epub.enable || context.setting.epub.fade.kana === null}
                  caption={context.languagePicker("header.config.epub.fadeSize")}
                  value={context.setting.epub.fade.size}
                  width={100}
                  type="number"
                  field="epub.fade.size"
                  handleCheck={(value) => /^\d{1,3}$/.test(value)}
                  handleApply={handleApply}
                  start="0."
                  end="em"
                />
                <StringInput
                  disabled={!context.setting.epub.enable || context.setting.epub.fade.kana === null}
                  caption={context.languagePicker("header.config.epub.fadeTop")}
                  value={context.setting.epub.fade.top}
                  width={100}
                  type="number"
                  field="epub.fade.top"
                  handleCheck={(value) => /^-?\d+$/.test(value)}
                  handleApply={handleApply}
                  end="px"
                />
              </Stack>
            </Stack>
          )
        },
        {
          key: context.languagePicker("header.config.epub.out"),
          tip: context.languagePicker("header.config.epub.outTip"),
          value: (
            <Stack spacing={1}>
              {Bool(
                context.languagePicker("header.config.epub.outHTML"),
                context.setting.epub.out.html,
                "epub.out.html",
                handleApply,
                !context.setting.epub.enable
              )}
              {Bool(
                context.languagePicker("header.config.epub.outVert"),
                context.setting.epub.out.vert,
                "epub.out.vert",
                handleApply,
                !context.setting.epub.enable || !context.setting.epub.out.html
              )}
              {Bool(
                context.languagePicker("header.config.epub.outKeep"),
                context.setting.epub.out.keep,
                "epub.out.keep",
                handleApply,
                !context.setting.epub.enable || !context.setting.epub.out.html
              )}
            </Stack>
          )
        }
      ]
    }
  ]
};

export default function Config(props) {
  const {
    open,
    handleClose,
    handleApplySetting,
    handleResetSetting,
    handleUpload,
    handleDownload,
    handleUploadStyle,
    handleDownloadStyle,
    mobileNavOpen,
    setMetadata,
    setMobileNavOpen,
    activeSection,
    setActiveSection,
    resetButtonLoading
  } = props;
  const context = React.useContext(GlobalContext);
  const navigate = useNavigate();

  const handleEditStyle = React.useCallback((type) => {
    handleClose();
    navigate(`/code/style/${type}`);
  }, [handleClose, navigate]);

  const [showSalt, setShowSalt] = React.useState(false);
  const [containerElement, setContainerElement] = React.useState(null);
  const [gradeDraft, setGradeDraft] = React.useState(context.setting.hare.grade);
  const [gradeSaving, setGradeSaving] = React.useState(false);
  const gradePendingRef = React.useRef(null);
  const gradeAttemptRef = React.useRef(null);
  const [gradeErrors, setGradeErrors] = React.useState({});
  const gradeValidation = React.useMemo(() => {
    const keys = ["a", "b", "c", "d", "e"];
    const valid = Object.fromEntries(keys.map((key) => [key,
      String(gradeDraft[key]).trim() !== ""
        && Number.isFinite(Number(gradeDraft[key]))
        && Number(gradeDraft[key]) >= 0
        && Number(gradeDraft[key]) <= 100
    ]));
    return Object.fromEntries(keys.map((key, index) => [key,
      !valid[key] || keys.some((other, otherIndex) => valid[other]
        && (otherIndex < index
          ? Number(gradeDraft[other]) <= Number(gradeDraft[key])
          : otherIndex > index && Number(gradeDraft[other]) >= Number(gradeDraft[key])))
    ]));
  }, [gradeDraft]);
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setGradeErrors(gradeValidation);
    }, reactionInterval.slow);
    return () => clearTimeout(timer);
  }, [gradeValidation]);
  const handleGradeDraft = React.useCallback((field, value) => {
    gradeAttemptRef.current = null;
    setGradeDraft((draft) => ({ ...draft, [field.split(".").pop()]: value }));
  }, []);

  React.useEffect(() => {
    if (gradeSaving) return;
    const grade = context.setting.hare.grade;
    if (gradePendingRef.current && Object.keys(grade).every(
      (key) => grade[key] === gradePendingRef.current[key]
    )) return;
    setGradeDraft(grade);
    gradeAttemptRef.current = null;
  }, [context.setting.hare.grade, gradeSaving]);

  React.useEffect(() => {
    if (!open || gradeSaving || Object.values(gradeValidation).some(Boolean)) return;
    const grade = Object.fromEntries(Object.entries(gradeDraft).map(
      ([key, value]) => [key, Number(value)]
    ));
    const signature = JSON.stringify(grade);
    if (signature === gradeAttemptRef.current || Object.keys(grade).every(
      (key) => grade[key] === context.setting.hare.grade[key]
    )) return;
    const timer = setTimeout(() => {
      gradeAttemptRef.current = signature;
      gradePendingRef.current = grade;
      setGradeSaving(true);
      const changes = Object.entries(grade).filter(
        ([key, value]) => value !== context.setting.hare.grade[key]
      );
      const promise = Promise.allSettled(changes.map(([key, value]) =>
        handleApplySetting(`hare.grade.${key}`, value, true)
      )).then((results) => {
        const failed = results.find((result) => result.status === 'rejected');
        if (failed) throw failed.reason;
      });
      toast.promise(promise, {
        loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
        success: () => context.languagePicker("modal.toast.success.setting"),
        error: (data) => data
      });
      promise
        .catch(() => {})
        .finally(() => {
          setGradeSaving(false);
        });
    }, reactionInterval.slow);
    return () => clearTimeout(timer);
  }, [
    context,
    open,
    gradeDraft,
    gradeValidation,
    gradeSaving,
    handleApplySetting
  ]);

  const sectionRefs = React.useRef({});
  const isSystemScrolling = React.useRef(false);
  const sectionUncurry = React.useMemo(() => {
    const sections = SECTIONS(
      context,
      handleEditStyle,
      setMetadata,
      showSalt,
      setShowSalt,
      resetButtonLoading,
      handleApplySetting,
      handleResetSetting,
      handleUpload,
      handleDownload,
      handleUploadStyle,
      handleDownloadStyle,
      gradeDraft,
      gradeErrors,
      handleGradeDraft
    );
    if (context.isTempPass) {
      return sections
        .filter((section) => !settingDenyFields.includes(section.id))
        .map((section) => {
          const denyKeys = settingDenyKeys[section.id];
          if (denyKeys) {
            return {
              ...section,
              items: section.items.filter((item) => !denyKeys.some((key) =>
                item.key === context.languagePicker(`header.config.${key}`)
              ))
            };
          }
          return section;
        });
    } else {
      return sections;
    }
  }, [
    context,
    handleEditStyle,
    setMetadata,
    showSalt,
    resetButtonLoading,
    handleApplySetting,
    handleResetSetting,
    handleUpload,
    handleDownload,
    handleUploadStyle,
    handleDownloadStyle,
    gradeDraft,
    gradeErrors,
    handleGradeDraft
  ])

  const scrollToSection = React.useCallback((id) => {
    setActiveSection(id);
    setMobileNavOpen(false);
    const el = sectionRefs.current[id];
    if (el) {
      isSystemScrolling.current = true;
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => {
        isSystemScrolling.current = false;
      }, animeDuration);
    }
  }, [setActiveSection, setMobileNavOpen]);

  React.useEffect(() => {
    if (!containerElement) {
      return;
    }
    const handleScroll = () => {
      if (isSystemScrolling.current) return;
      const containerTop = containerElement.getBoundingClientRect().top;
      let current = sectionUncurry[0].id;
      for (const section of sectionUncurry) {
        const el = sectionRefs.current[section.id];
        if (el && el.getBoundingClientRect().top - containerTop < 25) {
          current = section.id;
        }
      }
      setActiveSection(current);
    };
    containerElement.addEventListener("scroll", handleScroll, { passive: true });
    return () => containerElement.removeEventListener("scroll", handleScroll);
  }, [containerElement, setActiveSection, sectionUncurry]);

  return (
    <Modal
      open={open}
      onClose={handleClose}
      sx={{
        userSelect: "none",
        "& ::selection": { background: "var(--joy-palette-neutral-softActiveBg)" },
        "& ::-webkit-scrollbar": { width: "6px", height: "6px" },
        "& ::-webkit-scrollbar-track": { backgroundColor: "var(--joy-palette-background-surface)" },
        "& ::-webkit-scrollbar-thumb": { backgroundColor: "var(--joy-palette-scrollbarThumb)" },
      }}
    >
      <ModalDialog
        variant="outlined"
        role="dialog"
        aria-labelledby="config-modal-title"
        sx={{
          p: 0,
          width: { xs: "95vw", md: "82vw" },
          maxWidth: 900,
          height: { xs: "90vh", md: "78vh" },
          maxHeight: 700,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Box
          sx={{
            px: 2.5,
            pt: 2.5,
            pb: 1.5,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid",
            borderColor: "neutral.outlinedBorder",
            flexShrink: 0,
            minHeight: 48,
          }}
        >
          <Typography
            sx={{mb: 0}}
            id="config-modal-title"
            level="h2"
          >
            {context.languagePicker("header.config.title")}
          </Typography>
          <Box sx={{ display: { md: "none" } }}>
            <IconButton
              variant="plain"
              color="neutral"
              size="sm"
              onClick={() => setMobileNavOpen((v) => !v)}
            >
              {mobileNavOpen ? <KeyboardArrowLeftOutlinedIcon /> : <MenuRoundedIcon />}
            </IconButton>
            <IconButton
              variant="plain"
              color="neutral"
              size="sm"
              onClick={handleClose}
              sx={{ ml: 1 }}
            >
              <CloseRoundedIcon />
            </IconButton>
          </Box>
        </Box>
        <Box sx={{ display: "flex", flex: 1, overflow: "hidden", position: "relative" }}>
          <Box
            sx={{
              width: 170,
              flexShrink: 0,
              borderRight: "1px solid",
              borderColor: "neutral.outlinedBorder",
              overflowY: "auto",
              pt: 2,
              pb: 1,
              display: { xs: "none", md: "block" },
            }}
          >
            {sectionUncurry.map((s) => (
              <Box
                key={s.id}
                onClick={() => scrollToSection(s.id)}
                sx={{
                  px: 2.5,
                  py: 1,
                  cursor: "pointer",
                  bgcolor: activeSection === s.id ? "neutral.100" : "transparent",
                  "&:hover": {
                    bgcolor: activeSection === s.id ? "neutral.100" : "neutral.50",
                  },
                  transition: "background-color 0.1s",
                }}
              >
                <Typography
                  level="title-sm"
                  sx={{ fontWeight: activeSection === s.id ? 600 : 400 }}
                >
                  {s.label}
                </Typography>
              </Box>
            ))}
          </Box>
          {mobileNavOpen && (
            <Box
              sx={{
                position: "absolute",
                top: 0, left: 0, right: 0, bottom: 0,
                bgcolor: "background.surface",
                zIndex: 10,
                overflowY: "auto",
                display: { md: "none" },
              }}
            >
              {sectionUncurry.map((s) => (
                <Box
                  key={s.id}
                  onClick={() => scrollToSection(s.id)}
                  sx={{
                    px: 2.5,
                    py: 1.5,
                    cursor: "pointer",
                    borderBottom: "1px solid",
                    borderColor: "neutral.outlinedBorder",
                    "&:hover": { bgcolor: "neutral.50" },
                  }}
                >
                  <Typography level="title-md" sx={{ fontWeight: 400 }}>
                    {s.label}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}
          <Box
            ref={setContainerElement}
            sx={{
              flex: 1,
              overflowY: "auto",
              px: { xs: 2.5, md: 4 },
              pt: 3,
              pb: 0,
            }}
          >
            {sectionUncurry.map((section) => (
              <Box
                key={section.id}
                ref={(el) => { sectionRefs.current[section.id] = el; }}
                sx={{ mb: 2 }}
              >
                <Typography
                  level="title-lg"
                  sx={{ mb: 1, fontWeight: 500 }}
                >
                  {section.label}
                </Typography>
                <Stack>
                  {section.items.map((item, index) => (
                    <React.Fragment key={index}>
                      {index > 0 && <Divider />}
                      <Box
                        sx={{
                          display: { xs: "flex", md: "grid" },
                          flexDirection: "column",
                          gridTemplateColumns: { md: "200px 1fr" },
                          py: 2,
                          gap: { xs: 1, md: 2 },
                          alignItems: "start",
                        }}
                      >
                        <Box>
                          <Typography
                            level="body-sm"
                            sx={{
                              fontWeight: 600,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 0.5
                            }}
                          >
                            {item.key}
                            {item.tip &&
                              <Tooltip
                                size="sm"
                                variant="outlined"
                                color="neutral"
                                title={item.tip}
                                placement="right"
                                sx={{
                                  maxWidth: 320,
                                  py: 0.5,
                                  px: 0.75,
                                  cursor: "default"
                                }}
                              >
                                <HelpOutlineOutlinedIcon
                                  sx={{
                                    fontSize: 16,
                                    ":hover": {
                                      color: "var(--joy-palette-neutral-400)"
                                    }
                                  }}
                                />
                              </Tooltip>}
                          </Typography>
                          {item.hint && (
                            <Typography level="body-xs" textColor="text.tertiary">
                              {item.hint}
                            </Typography>
                          )}
                        </Box>
                        <Box sx={{ width: "100%" }}>
                          {item.value}
                        </Box>
                      </Box>
                    </React.Fragment>
                  ))}
                </Stack>
              </Box>
            ))}
          </Box>
        </Box>
      </ModalDialog>
    </Modal>
  );
}
