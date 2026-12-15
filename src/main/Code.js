import React from "react";
import Box from "@mui/joy/Box";
import Stack from "@mui/joy/Stack";
import IconButton from "@mui/joy/IconButton";
import Typography from "@mui/joy/Typography";
import EditOffOutlinedIcon from "@mui/icons-material/EditOffOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import WrapTextRoundedIcon from "@mui/icons-material/WrapTextRounded";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import { Compartment, EditorState, RangeSetBuilder } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  keymap,
  lineNumbers,
  rectangularSelection,
  scrollPastEnd
} from "@codemirror/view";
import {
  bracketMatching,
  foldKeymap,
  indentOnInput,
  indentUnit
} from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { highlightSelectionMatches } from "@codemirror/search";
import { javascript } from "@codemirror/lang-javascript";
import { codeFoldGutter, codeHighlight } from "../interface/code";
import RouteField from "../interface/RouteField";
import GlobalContext, { defaultSetting } from "../interface/constants";
import Loading from "./Loading";

const buttonStyle = {
  backgroundColor: "transparent",
  "&:hover": { backgroundColor: "transparent" },
  "&:disabled": { backgroundColor: "transparent" }
};

const initialCode = `const projects = [
  { name: "星河", progress: 86 },
  { name: "微光", progress: 64 },
  { name: "晨曦", progress: 100 }
];

function summarize(items) {
  return items.map(({ name, progress }) => ({
    name,
    progress,
    status: progress === 100 ? "已完成" : "进行中"
  }));
}

const result = summarize(projects);

console.table(result);
`;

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
    marginLeft: "16px",
    padding: "16px 24px 16px 0",
    cursor: "text",
    userSelect: "text",
    caretColor: "var(--joy-palette-text-primary)"
  },
  ".cm-line": { padding: "0 16px 0 0" },
  ".cm-gutters": {
    backgroundColor: "var(--joy-palette-background-body)",
    paddingLeft: "24px",
    color: "var(--joy-palette-text-tertiary)",
    border: "none"
  },
  ".cm-lineNumbers .cm-gutterElement": { paddingLeft: "12px" },
  ".cm-activeLine": {
    backgroundColor: "rgba(var(--joy-palette-neutral-mainChannel) / 0.06)"
  },
  "&.cm-hasSelection .cm-activeLine": {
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

const CodeEditor = ({ context }) => {
  const codeTitle = context.languagePicker("nav.utility.code");
  const { edit, wrap, feature, indent } = context.setting.code ?? defaultSetting.code;

  const containerRef = React.useRef(null);
  const editorRef = React.useRef(null);

  const [readOnly, setReadOnly] = React.useState(
    () => String(edit) === "false" || (edit === "auto" && initialCode.length > 0)
  );
  const [wrapping, setWrapping] = React.useState(wrap);
  const [cursor, setCursor] = React.useState({ line: 1, column: 1 });

  React.useEffect(() => {
    const editor = new EditorView({
      parent: containerRef.current,
      state: EditorState.create({
        doc: initialCode,
        extensions: [
          lineNumbers(),
          highlightActiveLine(),
          drawSelection(),
          selectedWhitespace,
          dropCursor(),
          rectangularSelection(),
          history(),
          codeFoldGutter,
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          highlightSelectionMatches(),
          javascript({ jsx: true }),
          codeHighlight,
          editorTheme,
          editorOptions.of([]),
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
    return () => {
      editor.destroy();
      editorRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    const editor = editorRef.current;
    const wasReadOnly = editor.state.readOnly;
    const size = Number(indent.size);
    const tabSize = Number(indent.tabSize);
    const defaults = defaultSetting.code.indent;
    editor.dispatch({
      effects: editorOptions.reconfigure([
        EditorState.readOnly.of(readOnly),
        EditorView.editable.of(!readOnly),
        EditorView.contentAttributes.of({
          spellcheck: String(feature.spellCheck),
          ...(readOnly && { tabindex: "0" })
        }),
        wrapping ? EditorView.lineWrapping : [],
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
    wrapping,
    feature.spellCheck,
    feature.scroll,
    indent.space,
    indent.size,
    indent.tabSize
  ]);

  React.useEffect(() => {
    const measure = () => editorRef.current?.requestMeasure();
    measure();
    document.fonts?.addEventListener("loadingdone", measure);
    return () => {
      document.fonts?.removeEventListener("loadingdone", measure);
    };
  }, []);

  const handleToggleReadOnly = React.useCallback(() => {
    setReadOnly((readOnly) => !readOnly);
  }, []);

  const handleToggleWrapping = React.useCallback(() => {
    setWrapping((wrapping) => !wrapping);
  }, []);

  const handleDownload = React.useCallback(() => {
    const text = editorRef.current.state.doc.toString();
    const blob = new Blob([text], { type: "text/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "demo.js";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  return (
    <RouteField
      display
      path={[
        context.languagePicker("nav.utility.title"),
        codeTitle
      ]}
      title={
        <Stack
          direction="row"
          spacing={1}
          sx={{ px: 3, pb: 1.5, alignItems: "flex-end" }}
        >
          <Typography level="h3" children={codeTitle} />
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
              color={wrapping ? "primary" : "neutral"}
              aria-pressed={wrapping}
              onClick={handleToggleWrapping}
              onMouseDown={(event) => event.preventDefault()}
              sx={buttonStyle}
            >
              <WrapTextRoundedIcon />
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
            ref={containerRef}
            sx={{ position: "absolute", inset: 0, fontSize: "var(--joy-fontSize-editor)" }}
          />
        </Box>
        {feature.stat && (
          <Stack
            direction="row"
            sx={{
              px: 2.5,
              height: "1.8rem",
              flexShrink: 0,
              alignItems: "center",
              justifyContent: "flex-end"
            }}
          >
            <Typography level="body-xs" sx={{ fontVariantNumeric: "tabular-nums" }}>
              行 {cursor.line}，列 {cursor.column}
            </Typography>
          </Stack>
        )}
      </Box>
    </RouteField>
  );
};

const Code = () => {
  const context = React.useContext(GlobalContext);
  return context.secondTick ? <CodeEditor context={context} /> : <Loading />;
};

export default Code;
