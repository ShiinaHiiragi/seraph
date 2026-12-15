import React from "react";
import Box from "@mui/joy/Box";
import Stack from "@mui/joy/Stack";
import IconButton from "@mui/joy/IconButton";
import Typography from "@mui/joy/Typography";
import WrapTextRoundedIcon from "@mui/icons-material/WrapTextRounded";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import { Compartment, EditorState } from "@codemirror/state";
import {
  EditorView,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  keymap,
  lineNumbers,
  rectangularSelection
} from "@codemirror/view";
import {
  bracketMatching,
  foldKeymap,
  indentOnInput,
  indentUnit
} from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { highlightSelectionMatches } from "@codemirror/search";
import { javascript } from "@codemirror/lang-javascript";
import { codeFoldGutter, codeHighlight } from "../interface/code";
import RouteField from "../interface/RouteField";
import GlobalContext from "../interface/constants";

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
  }
});

const Code = () => {
  const context = React.useContext(GlobalContext);
  const codeTitle = context.languagePicker("nav.utility.code");

  const containerRef = React.useRef(null);
  const editorRef = React.useRef(null);
  const wrappingRef = React.useRef(new Compartment());

  const [wrapping, setWrapping] = React.useState(true);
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
          dropCursor(),
          rectangularSelection(),
          history(),
          codeFoldGutter,
          indentOnInput(),
          indentUnit.of("  "),
          bracketMatching(),
          closeBrackets(),
          highlightSelectionMatches(),
          javascript({ jsx: true }),
          codeHighlight,
          editorTheme,
          wrappingRef.current.of(EditorView.lineWrapping),
          EditorState.allowMultipleSelections.of(true),
          EditorView.editorAttributes.of((view) => ({
            class: view.state.selection.ranges.some((range) => !range.empty)
              ? "cm-hasSelection"
              : ""
          })),
          EditorView.contentAttributes.of({ spellcheck: "false" }),
          keymap.of([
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
    const measure = () => editorRef.current?.requestMeasure();
    measure();
    document.fonts?.addEventListener("loadingdone", measure);
    return () => {
      document.fonts?.removeEventListener("loadingdone", measure);
    };
  }, []);

  const handleToggleWrapping = React.useCallback(() => {
    const next = !wrapping;
    editorRef.current.dispatch({
      effects: wrappingRef.current.reconfigure(next ? EditorView.lineWrapping : [])
    });
    setWrapping(next);
  }, [wrapping]);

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
        <Stack
          direction="row"
          spacing={2}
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
      </Box>
    </RouteField>
  );
};

export default Code;
