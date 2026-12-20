import React from "react";
import { useParams } from "react-router";
import { useBlocker, useNavigate } from "react-router-dom";
import Box from "@mui/joy/Box";
import Stack from "@mui/joy/Stack";
import IconButton from "@mui/joy/IconButton";
import Typography from "@mui/joy/Typography";
import EditOffOutlinedIcon from "@mui/icons-material/EditOffOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import CloudOutlinedIcon from "@mui/icons-material/CloudOutlined";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import CloudDoneOutlinedIcon from "@mui/icons-material/CloudDoneOutlined";
import { Compartment, EditorState, RangeSetBuilder } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  crosshairCursor,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  rectangularSelection,
  scrollPastEnd
} from "@codemirror/view";
import {
  bracketMatching,
  foldKeymap,
  indentOnInput,
  indentUnit,
  LanguageDescription
} from "@codemirror/language";
import { languages } from "@codemirror/language-data";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { highlightSelectionMatches } from "@codemirror/search";
import {
  confirmConversion,
  formatChanged,
  getFormat,
  lineBreak,
  savedFormat,
  textRequest,
  withBom
} from "../interface/text";
import {
  codeFoldGutter,
  codeHighlight,
  useEditorShortcuts,
  useEditorStyle
} from "../interface/code";
import RouteField, { routePaddingX, routeTitleStyle } from "../interface/RouteField";
import GlobalContext, {
  animeDuration,
  defaultSetting,
  encodePath,
  request,
  requestPage,
  Status,
  toast
} from "../interface/constants";
import Switch from "../components/Switch";
import TextFormat from "../components/TextFormat";
import Tree from "../modal/Tree";
import Loading, { PageState } from "./Loading";
import RouterError from "./RouterError";

const buttonStyle = {
  backgroundColor: "transparent",
  "&:hover": { backgroundColor: "transparent" },
  "&:disabled": { backgroundColor: "transparent" }
};

const editorTheme = EditorView.theme({
  "&": {
    height: "100%",
    color: "var(--joy-palette-text-primary)",
    backgroundColor: "transparent",
    fontSize: "var(--joy-fontSize-code)"
  },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    overflow: "auto",
    fontFamily: "var(--joy-fontFamily-code)",
    lineHeight: "var(--joy-lineHeight-code)"
  },
  ".cm-content": {
    padding: "4px 0 16px",
    cursor: "text",
    userSelect: "text",
    caretColor: "var(--joy-palette-text-primary)"
  },
  ".cm-line": { padding: "0 16px 0 0" },
  ".cm-gutters": {
    backgroundColor: "var(--joy-palette-background-body)",
    color: "var(--joy-palette-text-tertiary)",
    border: "none"
  },
  ".cm-activeLine, .cm-activeLineGutter": {
    backgroundColor: "rgba(var(--joy-palette-neutral-mainChannel) / 0.06)"
  },
  "&.cm-hasSelection .cm-activeLine, &.cm-hasSelection .cm-activeLineGutter": {
    backgroundColor: "transparent"
  },
  ".cm-selectionBackground": {
    backgroundColor: "var(--joy-palette-neutral-softActiveBg) !important"
  },
  ".cm-selectionBackground:not(:last-child)": {
    boxShadow: "0 1px 0 var(--joy-palette-neutral-softActiveBg)"
  },
  ".cm-highlightSpace": {
    backgroundImage: "radial-gradient(circle at 50% 55%, #aaa 1px, transparent 1.25px)"
  },
  ".cm-highlightTab": {
    backgroundImage: `url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12"><path d="M1 6h10M7 2l4 4-4 4" fill="none" stroke="%23888" stroke-linecap="round" stroke-linejoin="round"/></svg>')`,
    backgroundSize: "1ch 1ch",
    backgroundPosition: "left 55%",
    backgroundRepeat: "no-repeat"
  }
});

const spaceMarker = Decoration.mark({ class: "cm-highlightSpace" });
const tabMarker = Decoration.mark({ class: "cm-highlightTab" });

const selectedWhitespace = EditorView.decorations.of((view) => {
  const markers = new RangeSetBuilder();
  for (const range of view.state.selection.ranges) {
    if (range.empty || range.to <= view.viewport.from) {
      continue;
    }
    if (range.from >= view.viewport.to) {
      break;
    }
    for (const visible of view.visibleRanges) {
      const from = Math.max(range.from, visible.from);
      const to = Math.min(range.to, visible.to);
      if (from >= to) {
        continue;
      }
      const text = view.state.doc.sliceString(from, to);
      for (const match of text.matchAll(/[ \t]/g)) {
        const pos = from + match.index;
        markers.add(pos, pos + 1, match[0] === "\t" ? tabMarker : spaceMarker);
      }
    }
  }
  return markers.finish();
});

const editorOptions = new Compartment();
const editorLanguage = new Compartment();

const CodeEditor = ({
  context,
  initialFile,
  onReopen,
  type,
  folderName,
  filename,
  path,
  link,
  nextRef,
  styleType
}) => {
  const navigate = useNavigate();
  const {
    isAuthority,
    languagePicker,
    setGlobalModified,
    setModalReconfirm,
    setStyle
  } = context;
  const codeTitle = filename ?? `${languagePicker("modal.tree.untitled")}`;
  const initialCode = initialFile.text;

  const { edit, save, feature, indent, line, shortcut } = context.setting.code ?? defaultSetting.code;
  const defaultFormat = styleType
    ? defaultSetting.file.format
    : context.setting.file?.format ?? defaultSetting.file.format;
  const { number, gutter } = line ?? defaultSetting.code.line;
  const showCrepe = feature.crepe && link && filename?.toLowerCase().endsWith(".md");
  const showStatusBar = showCrepe
    || feature.encoding
    || feature.crlf
    || feature.stat;

  const containerRef = React.useRef(null);
  const editorRef = React.useRef(null);
  const buttonSaveRef = React.useRef(null);
  const fileContentRef = React.useRef(initialCode);
  const saveLockRef = React.useRef(false);
  const lastEditRef = React.useRef(0);
  const blockerActiveRef = React.useRef(false);

  const [readOnly, setReadOnly] = React.useState(
    () => initialFile.reopened
      ? initialFile.readOnly
      : String(edit) === "false" || (edit === "auto" && initialCode.length > 0)
  );
  const [wrap, setWrap] = React.useState(feature.wrap);
  const [cursor, setCursor] = React.useState({ line: 1, column: 1 });
  const [doc, setDoc] = React.useState(null);
  const [savedDoc, setSavedDoc] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [autoSaveError, setAutoSaveError] = React.useState(false);
  const [autoSaveTip, setAutoSaveTip] = React.useState(false);
  const [modalTree, setModalTree] = React.useState(null);
  const [format, setFormat] = React.useState(
    () => getFormat(defaultFormat, initialFile, initialFile.reopened)
  );
  const [reopening, setReopening] = React.useState(false);

  const edited = React.useMemo(() => !!doc && !doc.eq(savedDoc), [doc, savedDoc]);
  const modified = edited || formatChanged(format);
  const converting = format.encoding !== format.defaultEncoding;
  const autoSaveDisabled = autoSaveError || format.manual;
  const autoSaveMode = isAuthority && !!filename && save > 0 && !autoSaveDisabled;

  useEditorStyle("code");

  React.useLayoutEffect(() => {
    setGlobalModified(modified);
    return () => setGlobalModified(false);
  }, [modified, setGlobalModified]);

  React.useEffect(() => {
    const editor = new EditorView({
      parent: containerRef.current,
      state: EditorState.create({
        doc: initialCode,
        extensions: [
          editorOptions.of([]),
          highlightActiveLine(),
          drawSelection(),
          dropCursor(),
          crosshairCursor(),
          rectangularSelection(),
          history(),
          codeFoldGutter,
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          highlightSelectionMatches(),
          editorLanguage.of([]),
          codeHighlight,
          editorTheme,
          EditorState.allowMultipleSelections.of(true),
          EditorView.editorAttributes.of((view) => ({
            class: view.state.selection.ranges.some((range) => !range.empty)
              ? "cm-hasSelection"
              : ""
          })),
          keymap.of([
            { ...indentWithTab, preventDefault: true },
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...historyKeymap,
            ...foldKeymap
          ]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              lastEditRef.current = Date.now();
              setDoc(update.state.doc);
              setAutoSaveTip(false);
            }
            if (update.docChanged || update.selectionSet) {
              const head = update.state.selection.main.head;
              const line = update.state.doc.lineAt(head);
              setCursor({ line: line.number, column: head - line.from + 1 });
            }
          })
        ]
      })
    });
    editorRef.current = editor;
    setSavedDoc(editor.state.doc);
    return () => {
      editor.destroy();
      editorRef.current = null;
    };
  }, [initialCode]);

  React.useEffect(() => {
    const editor = editorRef.current;
    const language = styleType
      ? LanguageDescription.matchLanguageName(languages, "CSS", false)
      : codeTitle.toLowerCase().endsWith(".hare")
      ? LanguageDescription.matchLanguageName(languages, "JSON", false)
      : LanguageDescription.matchFilename(languages, codeTitle)
        ?? LanguageDescription.matchFilename(languages, codeTitle.toLowerCase());
    let active = true;
    const applyLanguage = (support) => {
      if (active) {
        editor.dispatch({ effects: editorLanguage.reconfigure(support) });
      }
    };
    if (!language) {
      applyLanguage([]);
      return;
    }
    language.load().then(applyLanguage, () => applyLanguage([]));
    return () => {
      active = false;
    };
  }, [styleType, codeTitle, initialCode]);

  React.useEffect(() => {
    const editor = editorRef.current;
    const wasReadOnly = editor.state.readOnly;
    const size = Number(indent.size);
    const tabSize = Number(indent.tabSize);
    const defaults = defaultSetting.code.indent;
    editor.dispatch({
      effects: editorOptions.reconfigure([
        number ? lineNumbers() : [],
        number && gutter ? highlightActiveLineGutter() : [],
        EditorState.readOnly.of(readOnly),
        EditorView.editable.of(!readOnly),
        EditorView.contentAttributes.of({
          spellcheck: String(feature.spellCheck),
          ...(readOnly && { tabindex: "0" })
        }),
        wrap ? EditorView.lineWrapping : [],
        feature.space ? selectedWhitespace : [],
        feature.scroll ? scrollPastEnd() : [],
        indentUnit.of(indent.space
          ? " ".repeat(Number.isInteger(size) && size > 0 ? size : defaults.size)
          : "\t"),
        EditorState.tabSize.of(Number.isInteger(tabSize) && tabSize > 0 ? tabSize : defaults.tabSize)
      ])
    });
    if (wasReadOnly && !readOnly) {
      editor.focus();
    }
  }, [
    readOnly,
    number,
    gutter,
    wrap,
    feature.space,
    feature.spellCheck,
    feature.scroll,
    indent.space,
    indent.size,
    indent.tabSize
  ]);

  React.useEffect(() => {
    editorRef.current.focus();
    const measure = () => editorRef.current?.requestMeasure();
    document.fonts?.addEventListener("loadingdone", measure);
    return () => {
      document.fonts?.removeEventListener("loadingdone", measure);
    };
  }, []);

  React.useEffect(() => {
    editorRef.current.requestMeasure();
  }, [context.style.code]);

  const handleToggleReadOnly = React.useCallback(() => {
    setReadOnly((readOnly) => !readOnly);
  }, []);

  const handleToggleWrap = React.useCallback(() => {
    setWrap((wrap) => !wrap);
  }, []);

  const getText = React.useCallback((snapshot) => {
    if (snapshot.eq(savedDoc) && format.ending === format.originalEnding) {
      return fileContentRef.current;
    }
    return snapshot.sliceString(0, snapshot.length, lineBreak(format));
  }, [savedDoc, format]);

  const handleDownload = React.useCallback(() => {
    const text = getText(editorRef.current.state.doc);
    const blob = new Blob([withBom(text, format)], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = styleType ? `${styleType}.css` : codeTitle;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [styleType, codeTitle, getText, format]);

  const handleCloseModalTree = React.useCallback(() => {
    if (!saveLockRef.current) {
      setModalTree(null);
    }
  }, []);

  const handleSave = React.useCallback(function saveFile(target, rewrite = false) {
    const editor = editorRef.current;
    if (!isAuthority || !editor || saveLockRef.current || reopening) {
      return;
    }

    const snapshot = editor.state.doc;
    const create = !filename;
    if (!create && !converting && snapshot.eq(savedDoc) && !formatChanged(format)) {
      return;
    }

    const origin = fileContentRef.current;
    const text = getText(snapshot);
    const params = target ?? { type, folderName, filename };
    const [query, payload] = styleType
      ? ["POST/config/style", { type: styleType, style: text }]
      : textRequest("code", params, format, origin, text, create, rewrite);

    saveLockRef.current = true;
    setSaving(true);
    const toastID = autoSaveMode
      ? undefined
      : toast.loading(languagePicker("modal.toast.plain.generalReconfirm"));

    const finish = () => {
      saveLockRef.current = false;
      setSaving(false);
      handleCloseModalTree();
    };

    const handleError = (message) => {
      finish();
      if (autoSaveMode) {
        setAutoSaveError(true);
      }
      toast.error(message, { id: toastID });
    };

    request(query, payload, undefined, handleError).then((data) => {
      if (data.invalidEncoding) {
        handleError(languagePicker("modal.toast.warning.invalidEncoding"));
        return;
      }
      finish();
      if (data.success === false) {
        if (payload.version) {
          if (autoSaveMode) setAutoSaveError(true);
          toast.error(languagePicker("modal.toast.warning.invalidText"), { id: toastID });
          return;
        }
        if (autoSaveMode) {
          setAutoSaveError(true);
          toast.error(
            languagePicker("modal.toast.warning.autoSaveFailed"),
            { duration: Infinity }
          );
        } else {
          toast.dismiss(toastID);
          if (editorRef.current !== editor) {
            return;
          }
          setModalReconfirm({
            open: true,
            caption: languagePicker("modal.reconfirm.caption.overwrite"),
            handleAction: () => saveFile(params, true)
          });
        }
        return;
      }

      fileContentRef.current = text;
      setSavedDoc(snapshot);
      setFormat(savedFormat(format, text, data));
      if (styleType) {
        setStyle((current) => ({ ...current, [styleType]: text }));
      }
      if (autoSaveMode) {
        setAutoSaveTip(editor.state.doc.eq(snapshot));
      } else {
        toast.success(languagePicker("modal.toast.success.saveText"), { id: toastID });
      }
      if (create && editorRef.current === editor) {
        const path = [params.type, params.folderName, params.filename].join("/");
        nextRef.current = `/${encodePath(path)}`;
        navigate(`/code${nextRef.current}`);
        requestAnimationFrame(() => editorRef.current?.focus());
      }
    });
  }, [
    isAuthority,
    styleType,
    setStyle,
    type,
    folderName,
    filename,
    savedDoc,
    reopening,
    converting,
    format,
    getText,
    autoSaveMode,
    languagePicker,
    handleCloseModalTree,
    setModalReconfirm,
    nextRef,
    navigate
  ]);

  const handleToggleSave = React.useCallback(() => {
    if (converting) {
      confirmConversion(context, format.defaultEncoding, () => handleSave());
      return;
    }
    if (filename) {
      handleSave();
      return;
    }
    setModalTree({
      open: true,
      initValue: `${codeTitle}.txt`,
      selectBasename: true,
      handleAction: ([folderPath, filename]) => {
        const [type, ...parts] = folderPath.split("/").filter(Boolean);
        handleSave({ type, folderName: parts.join("/"), filename });
      },
      handleCancel: () => { }
    });
  }, [filename, codeTitle, handleSave, converting, format.defaultEncoding, context]);

  React.useEffect(() => {
    if (!autoSaveMode || !modified || saving || reopening || context.modalReconfirm?.open) {
      return;
    }
    const delay = lastEditRef.current + save * 1000 - Date.now();
    const timer = setTimeout(handleSave, Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [autoSaveMode, modified, saving, doc, save, handleSave, reopening, context.modalReconfirm?.open]);

  React.useEffect(() => {
    if (autoSaveTip) {
      const timer = setTimeout(() => setAutoSaveTip(false), animeDuration);
      return () => clearTimeout(timer);
    }
  }, [autoSaveTip]);

  const blocker = useBlocker(({ nextLocation, historyAction }) =>
    (modified || saving) && !(historyAction !== "POP" && (
      nextLocation.state?.logout
        || (nextRef.current && nextLocation.pathname === `/code${nextRef.current}`)
    ))
  );

  React.useEffect(() => {
    if (!modified && !saving) {
      return;
    }
    const handler = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [modified, saving]);

  React.useEffect(() => {
    if (blocker.state !== "blocked") {
      blockerActiveRef.current = false;
      return;
    }
    if (saving || saveLockRef.current || context.modalReconfirm?.open) {
      return;
    }
    if (blockerActiveRef.current) {
      blocker.reset();
      return;
    }
    if (!modified) {
      blocker.proceed();
      return;
    }
    if (autoSaveMode) {
      handleSave();
      return;
    }
    blockerActiveRef.current = true;
    setModalReconfirm({
      open: true,
      caption: languagePicker("modal.reconfirm.caption.discardDraft"),
      handleAction: () => blocker.proceed()
    });
  }, [
    blocker,
    saving,
    modified,
    autoSaveMode,
    handleSave,
    context.modalReconfirm?.open,
    setModalReconfirm,
    languagePicker
  ]);

  useEditorShortcuts(
    shortcut ?? defaultSetting.code.shortcut,
    handleToggleReadOnly,
    handleDownload,
    buttonSaveRef,
    handleToggleWrap
  );

  return (
    <RouteField
      display
      path={path}
      link={link}
      title={
        <Stack
          direction="row"
          spacing={1}
          sx={{ ...routeTitleStyle, alignItems: "flex-end" }}
        >
          <Typography
            level="h3"
            sx={{
              maxWidth: { md: "calc(100% - 200px)" },
              overflow: "hidden",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis"
            }}
            children={codeTitle}
          />
          <Stack direction="row" sx={{ position: "relative", top: "1px" }}>
            <IconButton
              size="sm"
              variant="soft"
              onClick={handleToggleReadOnly}
              onMouseDown={(event) => event.preventDefault()}
              sx={buttonStyle}
            >
              {readOnly ? <EditOffOutlinedIcon /> : <EditOutlinedIcon />}
            </IconButton>
            <IconButton
              size="sm"
              variant="soft"
              onClick={handleDownload}
              onMouseDown={(event) => event.preventDefault()}
              sx={buttonStyle}
            >
              <FileDownloadOutlinedIcon />
            </IconButton>
            {isAuthority && (
              <IconButton
                size="sm"
                variant="soft"
                onClick={handleToggleSave}
                onMouseDown={(event) => event.preventDefault()}
                sx={buttonStyle}
                ref={buttonSaveRef}
                disabled={reopening || context.modalReconfirm?.open
                  || (!autoSaveMode && (saving || (!!filename && !modified && !converting)))}
              >
                {!autoSaveMode
                  ? <SaveRoundedIcon />
                  : saving
                  ? <CloudUploadOutlinedIcon />
                  : modified
                  ? <CloudOutlinedIcon />
                  : <CloudDoneOutlinedIcon />}
              </IconButton>
            )}
            {autoSaveMode && (
              <Typography
                level="body-sm"
                sx={{
                  display: { xs: "none", md: "block" },
                  height: "var(--joy-fontSize-sm)",
                  lineHeight: "var(--joy-fontSize-sm)",
                  alignSelf: "center",
                  ml: 0.5
                }}
              >
                {saving
                  ? languagePicker("main.crepe.sync.saving")
                  : autoSaveTip
                  ? languagePicker("main.crepe.sync.saved")
                  : ""}
              </Typography>
            )}
          </Stack>
        </Stack>
      }
      sx={{
        px: 0,
        pb: 0,
        minHeight: 0,
        flexDirection: "column",
        height: "auto"
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minWidth: 0,
          minHeight: 320,
          overflow: "hidden"
        }}
      >
        <Box sx={{ flex: 1, minHeight: 0, position: "relative" }}>
          <Box
            className="code-editor"
            ref={containerRef}
            sx={(theme) => ({
              position: "absolute",
              inset: 0,
              "& .cm-editor .cm-gutters": { pl: routePaddingX },
              "& .cm-editor .cm-content": {
                ml: { xs: "10px", sm: "16px" },
                pr: { xs: "14px", sm: "20px" }
              },
              "& .cm-gutters .cm-lineNumbers .cm-gutterElement": {
                pl: { xs: 0, sm: "6px", md: "12px" }
              },
              [theme.breakpoints.down("md")]: {
                "& .cm-content .cm-line": { pr: 0 }
              },
              [theme.breakpoints.down("sm")]: {
                "& .cm-gutters .cm-foldGutter": { display: "none !important" }
              }
            })}
          />
        </Box>
        {showStatusBar && (
          <Stack direction="row" sx={{ height: "1.8rem", flexShrink: 0 }}>
            {showCrepe && <Switch to={`/crepe${link}`} />}
            <TextFormat
              editor="code"
              feature={feature}
              file={link && { type, folderName, filename }}
              format={format}
              hasChanges={() => modified}
              saving={saving}
              reopening={reopening}
              setReopening={setReopening}
              getSnapshot={() => editorRef.current?.state.doc}
              onReopen={(data) => onReopen(data, editorRef.current.state.readOnly)}
              onChange={(nextFormat) => {
                lastEditRef.current = Date.now();
                setAutoSaveTip(false);
                setFormat(nextFormat);
              }}
            >
              {feature.stat && (
                <Typography
                  onMouseDown={(event) => event.preventDefault()}
                  sx={{
                    px: { xs: 1, md: 2.5 },
                    display: "flex",
                    alignItems: "center",
                    fontSize: "0.9rem",
                    color: "var(--joy-palette-neutral-600)",
                    fontVariantNumeric: "tabular-nums",
                    cursor: "default",
                    userSelect: "none",
                    "&:hover": {
                      backgroundColor: "var(--joy-palette-neutral-softHoverBg)"
                    }
                  }}
                >
                  {languagePicker("main.code.position").format(cursor.line, cursor.column)}
                </Typography>
              )}
            </TextFormat>
          </Stack>
        )}
      </Box>
      {modalTree && (
        <Tree
          modalTree={modalTree}
          handleCloseModalTree={handleCloseModalTree}
        />
      )}
    </RouteField>
  );
};

const CodeFile = ({ context, folderPart, styleType }) => {
  const { setStyle } = context;
  const type = folderPart[0];
  const folderName = folderPart.slice(1, -1).join("/");
  const filename = folderPart[folderPart.length - 1];
  const title = styleType ? context.languagePicker(`nav.style.${styleType}`) : filename;

  const display = type !== "private" || context.isAuthority;
  const path = styleType
    ? [context.languagePicker("nav.setting"), title]
    : filename
    ? [context.languagePicker(`nav.${type}`), ...folderPart.slice(1)]
    : [context.languagePicker("nav.utility.title"), context.languagePicker("nav.utility.code")];
  const link = folderPart.length ? `/${encodePath(folderPart.join("/"))}` : undefined;

  const nextRef = React.useRef(null);
  const [loadKey, setLoadKey] = React.useState(0);
  const [codeState, setCodeState] = React.useState(0);
  const [initialFile, setInitialFile] = React.useState({ text: "" });

  React.useLayoutEffect(() => {
    const created = nextRef.current === link;
    nextRef.current = null;
    if (created && display) {
      return;
    }
    setLoadKey((key) => key + 1);
    if (!filename && !styleType) {
      setInitialFile({ text: "" });
      setCodeState(1);
      return;
    }
    setCodeState(0);
    if (!display) {
      return;
    }
    if (styleType) {
      return requestPage(
        `GET/utility/${styleType}/style`,
        undefined,
        setCodeState,
        ({ style }) => {
          setInitialFile({ text: style });
          setStyle((current) => ({ ...current, [styleType]: style }));
        }
      );
    }
    return requestPage(
      "GET/utility/code/load",
      { type, folderName, filename },
      setCodeState,
      (data) => setInitialFile(data),
      {
        [Status.execErrCode.ResourcesUnexist]: -1,
        [Status.execErrCode.TypeCheckFailed]: -2
      }
    );
  }, [display, type, folderName, filename, link, styleType, setStyle]);

  if (!display || codeState !== 1) {
    return (
      <RouteField display={display} path={path} link={link} title={title}>
        <PageState state={codeState} />
      </RouteField>
    );
  }

  return (
    <CodeEditor
      key={loadKey}
      context={context}
      initialFile={initialFile}
      onReopen={(data, readOnly) => {
        setInitialFile({ ...data, reopened: true, readOnly });
        setLoadKey((key) => key + 1);
      }}
      styleType={styleType}
      type={type}
      folderName={folderName}
      filename={title}
      path={path}
      link={link}
      nextRef={nextRef}
    />
  );
};

const Code = ({ styleType }) => {
  const context = React.useContext(GlobalContext);
  const { "*": rawFolderName = "" } = useParams();
  const folderPart = rawFolderName.split("/").filter(Boolean);

  if (!context.secondTick) {
    return <Loading />;
  }
  if (folderPart.length && (folderPart.length < 2 || !["public", "private"].includes(folderPart[0]))) {
    return <RouterError />;
  }
  return <CodeFile key={styleType} context={context} folderPart={folderPart} styleType={styleType} />;
};

export default Code;
