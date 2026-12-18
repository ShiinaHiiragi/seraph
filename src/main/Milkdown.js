import React from "react";
import { useParams } from "react-router";
import { useNavigate, useBlocker } from "react-router-dom";
import { styled } from "@mui/joy/styles";
import Box from "@mui/joy/Box";
import Stack from "@mui/joy/Stack";
import IconButton from "@mui/joy/IconButton";
import Typography from "@mui/joy/Typography";
import { Popper } from "@mui/base/Popper";
import { ClickAwayListener } from "@mui/base/ClickAwayListener";
import { Milkdown, MilkdownProvider, useEditor } from "@milkdown/react";
import { Crepe, CrepeFeature } from "@milkdown/crepe";
import {
  EditorStatus,
  editorViewCtx,
  editorViewOptionsCtx,
  commandsCtx
} from "@milkdown/kit/core";
import {
  paragraphSchema,
  headingSchema,
  listItemSchema,
  codeBlockSchema,
  addBlockTypeCommand,
  setBlockTypeCommand,
  wrapInBlockTypeCommand,
  wrapInBlockquoteCommand,
  wrapInBulletListCommand,
  wrapInOrderedListCommand,
  insertHrCommand,
  insertImageCommand,
  toggleStrongCommand,
  toggleEmphasisCommand,
  toggleInlineCodeCommand,
  createCodeBlockCommand,
  selectTextNearPosCommand
} from "@milkdown/kit/preset/commonmark";
import { createTable, toggleStrikethroughCommand } from "@milkdown/kit/preset/gfm";
import { getMarkdown, replaceAll, $prose } from "@milkdown/kit/utils";
import { listenerCtx } from "@milkdown/kit/plugin/listener";
import { imageBlockSchema } from "@milkdown/kit/component/image-block";
import { toggleLinkCommand } from "@milkdown/kit/component/link-tooltip";
import { keymap } from "@milkdown/kit/prose/keymap";
import { TextSelection, Plugin } from "@milkdown/kit/prose/state";
import {
  EditorView,
  lineNumbers,
  dropCursor,
  rectangularSelection,
  crosshairCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap as codeMirrorKeymap
} from "@codemirror/view";
import {
  indentOnInput,
  bracketMatching,
  foldKeymap
} from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, historyKeymap } from "@codemirror/commands";
import { highlightSelectionMatches } from "@codemirror/search";
import EditOffOutlinedIcon from "@mui/icons-material/EditOffOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import DoneIcon from "@mui/icons-material/Done";
import NotesOutlinedIcon from "@mui/icons-material/NotesOutlined";
import LooksOneOutlinedIcon from "@mui/icons-material/LooksOneOutlined";
import LooksTwoOutlinedIcon from "@mui/icons-material/LooksTwoOutlined";
import Looks3OutlinedIcon from "@mui/icons-material/Looks3Outlined";
import Looks4OutlinedIcon from "@mui/icons-material/Looks4Outlined";
import Looks5OutlinedIcon from "@mui/icons-material/Looks5Outlined";
import Looks6OutlinedIcon from "@mui/icons-material/Looks6Outlined";
import FormatQuoteIcon from "@mui/icons-material/FormatQuote";
import HorizontalRuleOutlinedIcon from "@mui/icons-material/HorizontalRuleOutlined";
import FormatListBulletedOutlinedIcon from "@mui/icons-material/FormatListBulletedOutlined";
import FormatListNumberedOutlinedIcon from "@mui/icons-material/FormatListNumberedOutlined";
import ChecklistOutlinedIcon from "@mui/icons-material/ChecklistOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import CodeOutlinedIcon from "@mui/icons-material/CodeOutlined";
import CalendarViewMonthOutlinedIcon from "@mui/icons-material/CalendarViewMonthOutlined";
import FunctionsOutlinedIcon from "@mui/icons-material/FunctionsOutlined";
import InsertLinkOutlinedIcon from "@mui/icons-material/InsertLinkOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import UnfoldMoreOutlinedIcon from "@mui/icons-material/UnfoldMoreOutlined";
import TocOutlinedIcon from "@mui/icons-material/TocOutlined";
import CloudOutlinedIcon from "@mui/icons-material/CloudOutlined";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import CloudDoneOutlinedIcon from "@mui/icons-material/CloudDoneOutlined";
import { countWords, countLines } from "alfaaz";
import {
  confirmConversion,
  formatChanged,
  formatText,
  getFormat,
  savedFormat,
  textRequest,
  withBom
} from "../interface/text";
import { PageState } from "./Loading";
import Switch from "../components/Switch";
import TextFormat, { popupOptions } from "../components/TextFormat";
import Tree from "../modal/Tree";
import {
  codeFoldGutter,
  codeHighlight,
  toSVG,
  useEditorShortcuts,
  useEditorStyle
} from "../interface/code";
import RouteField from "../interface/RouteField";
import GlobalContext, {
  toast,
  request,
  requestPage,
  Status,
  defaultSetting,
  encodePath,
  handleDragIcon,
  animeDuration
} from "../interface/constants";
import {
  createImageObserver,
  imageRemark,
  imageBracketInputRule,
  imageHTMLInputRule,
  imagePasteHandler
} from "../interface/image";
import {
  rubyRemark,
  rubyNode,
  rubyBracketInputRule,
  rubyHTMLInputRule,
  rubyPasteHandler
} from "../interface/ruby";

import "@milkdown/crepe/theme/common/style.css";
import "../interface/milk.css";

const buttonStyle = {
  backgroundColor: "transparent",
  "&:hover": { backgroundColor: "transparent" },
  "&:disabled": { backgroundColor: "transparent" }
};

const blockHandleIcons = {
  paragraph: toSVG(NotesOutlinedIcon),
  heading: [
    LooksOneOutlinedIcon,
    LooksTwoOutlinedIcon,
    Looks3OutlinedIcon,
    Looks4OutlinedIcon,
    Looks5OutlinedIcon,
    Looks6OutlinedIcon
  ].map(toSVG),
  blockquote: toSVG(FormatQuoteIcon),
  hr: toSVG(HorizontalRuleOutlinedIcon),
  bullet_list: toSVG(FormatListBulletedOutlinedIcon),
  ordered_list: toSVG(FormatListNumberedOutlinedIcon),
  task: toSVG(ChecklistOutlinedIcon),
  image: toSVG(ImageOutlinedIcon),
  image_block: toSVG(ImageOutlinedIcon),
  code_block: toSVG(CodeOutlinedIcon),
  table: toSVG(CalendarViewMonthOutlinedIcon),
  math: toSVG(FunctionsOutlinedIcon)
};

const getBlockHandleIcon = ({ node, $pos }) => {
  const type = node.type.name;
  if (type === "heading") {
    return blockHandleIcons.heading[node.attrs.level - 1];
  }
  if (type === "code_block" && node.attrs.language?.toLowerCase() === "latex") {
    return blockHandleIcons.math;
  }
  if (["bullet_list", "ordered_list"].includes(type)) {
    return node.firstChild?.attrs.checked != null
      ? blockHandleIcons.task
      : blockHandleIcons[type];
  }
  if (["paragraph", "list_item"].includes(type)) {
    if (node.attrs.checked != null) return blockHandleIcons.task;
    for (let depth = $pos.depth; depth > 0; depth--) {
      const parent = $pos.node(depth);
      if (parent.type.name === "list_item" && parent.attrs.checked != null) {
        return blockHandleIcons.task;
      }
      if (["bullet_list", "ordered_list"].includes(parent.type.name)) {
        return blockHandleIcons[parent.type.name];
      }
    }
    if (node.childCount === 1 && node.firstChild.type.name === "image") {
      return blockHandleIcons.image;
    }
  }
  return blockHandleIcons[type] || blockHandleIcons.paragraph;
};

const count = (markdown) => ({
  lines: countLines(markdown),
  words: countWords(markdown),
  chars: [...new Intl.Segmenter(
    "und",
    { granularity: "grapheme" }
  ).segment(markdown)]
    .filter(({ segment }) => segment.trim())
    .length
});

const MilkdownField = styled(Box)(({ theme }) => ({
  flex: 1,
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
  minHeight: 0,
  "& [data-milkdown-root]": {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    minHeight: 0
  },
  "& .milkdown": {
    flex: 1,
    overflowX: "hidden",
    overflowY: "auto",
    minWidth: 0,
    minHeight: 0,
    [theme.breakpoints.down("md")]: {
      padding: theme.spacing(0, 2.5)
    },
    [theme.breakpoints.up("md")]: {
      padding: theme.spacing(0, 3)
    }
  },
  "& .milkdown >.ProseMirror": {
    wordBreak: "normal",
    overflowWrap: "anywhere",
    [theme.breakpoints.down("md")]: {
      padding: theme.spacing(0, 1, 8)
    },
    [theme.breakpoints.up("md")]: {
      padding: theme.spacing(0, 5, 8)
    }
  }
}));

const CrepeEditorInner = (props) => {
  const {
    basePath,
    editableKey,
    readOnly,
    setModified,
    setCounter,
    setOutline,
    handleToggleTree,
    handleToggleAutoSave,
    handleCloseModalTree,
    fileContentRef,
    normalizedRef
  } = props;
  const context = React.useContext(GlobalContext);

  const observerRef = React.useRef(null);
  const milkdownRef = React.useRef(null);

  const handleProcessImage = React.useCallback((file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        resolve(event.target.result);
      };
      reader.onerror = (event) => {
        const error = event.target.error;
        toast.error(
          context.languagePicker("modal.toast.error.browserError")
            .format(error.name, error.message)
        );
        reject();
      }
    }),
    [context]
  );

  const handleUploadImage = React.useCallback((file) =>
    new Promise((resolve, reject) => {
      Promise.all([
        context.isAuthority
          ? handleToggleTree(file.name)
          : Promise.resolve([]),
        handleProcessImage(file),
      ])
        .then(([[folderPath, filename], filebase]) => {
          if (!context.isAuthority || !folderPath) {
            resolve(filebase);
            return;
          }

          const path = folderPath?.split("/")?.filter(Boolean)
          const type = path[0];
          const folderName = path.slice(1).join("/");

          toast.promise(() => new Promise((innerResolve, innerReject) => {
            request(
              "POST/file/upload",
              {
                type: type,
                folderName: folderName,
                filename: filename,
                base: filebase.split(",")[1]
              },
              { "": () => {
                handleCloseModalTree();
                reject(new Error("canceled"));
              } },
              innerReject
            )
              .then(() => {
                innerResolve();
                resolve(["", ...path, filename].join("/"));
                handleCloseModalTree();
              });
          }), {
            loading: context.languagePicker("modal.toast.plain.uploading"),
            success: context.languagePicker("modal.toast.success.upload")
              .format(filename, folderName),
            error: (data) => data
          })
        })
        .catch(() => {
          reject(new Error("canceled"));
        })
    }),
    [context, handleToggleTree, handleCloseModalTree, handleProcessImage]
  );

  useEditor((root) => {
    const isLoadedFromFile = context.crepeRef.snapshot.current === null;
    const crepe = new Crepe({
      root,
      defaultValue: context.crepeRef.snapshot.current ?? fileContentRef.current,
      features: {
        [CrepeFeature.BlockEdit]: context.setting.crepe.feature.blockEdit,
        [CrepeFeature.Toolbar]: context.setting.crepe.feature.toolbar
      },
      featureConfigs: {
        [CrepeFeature.Cursor]: {
          width: 2
        },
        [CrepeFeature.LinkTooltip]: {
          editButton: toSVG(EditOutlinedIcon),
          removeButton: toSVG(DeleteOutlineOutlinedIcon),
          confirmButton: toSVG(DoneIcon),
          inputPlaceholder: context.languagePicker("main.crepe.popup.url"),
        },
        [CrepeFeature.ImageBlock]: {
          inlineUploadButton: context.languagePicker("main.crepe.image.upload"),
          inlineUploadPlaceholderText: context.languagePicker("main.crepe.image.link"),
          inlineImageIcon: toSVG(ImageOutlinedIcon),
          inlineConfirmButton: toSVG(DoneIcon),
          blockUploadButton: context.languagePicker("main.crepe.image.upload"),
          blockUploadPlaceholderText: context.languagePicker("main.crepe.image.link"),
          blockConfirmButton: toSVG(DoneIcon),
          blockCaptionIcon: toSVG(EditOutlinedIcon),
          blockCaptionPlaceholderText: context.languagePicker("main.crepe.image.caption"),
          blockImageIcon: toSVG(ImageOutlinedIcon),
          onUpload: handleUploadImage,
        },
        [CrepeFeature.BlockEdit]: {
          handleDragIcon: `<span class="block-type-icon">${blockHandleIcons.paragraph}</span>${handleDragIcon}`,
          blockHandle: {
            getOffset: ({ active, blockDom }) => {
              const icon = blockDom.querySelector(".block-type-icon");
              const markup = getBlockHandleIcon(active);
              if (icon && icon.innerHTML !== markup) {
                icon.innerHTML = markup;
              }
              return 8;
            }
          },
          textGroup: {
            label: context.languagePicker("main.crepe.popup.slash.text.title"),
            text: {
              label: context.languagePicker("main.crepe.popup.slash.text.text"),
              icon: toSVG(NotesOutlinedIcon)
            },
            h1: {
              label: context.languagePicker("main.crepe.popup.slash.text.h1"),
              icon: toSVG(LooksOneOutlinedIcon)
            },
            h2: {
              label: context.languagePicker("main.crepe.popup.slash.text.h2"),
              icon: toSVG(LooksTwoOutlinedIcon)
            },
            h3: {
              label: context.languagePicker("main.crepe.popup.slash.text.h3"),
              icon: toSVG(Looks3OutlinedIcon)
            },
            h4: {
              label: context.languagePicker("main.crepe.popup.slash.text.h4"),
              icon: toSVG(Looks4OutlinedIcon)
            },
            h5: {
              label: context.languagePicker("main.crepe.popup.slash.text.h5"),
              icon: toSVG(Looks5OutlinedIcon)
            },
            h6: {
              label: context.languagePicker("main.crepe.popup.slash.text.h6"),
              icon: toSVG(Looks6OutlinedIcon)
            },
            quote: {
              label: context.languagePicker("main.crepe.popup.slash.text.quote"),
              icon: toSVG(FormatQuoteIcon)
            },
            divider: {
              label: context.languagePicker("main.crepe.popup.slash.text.divider"),
              icon: toSVG(HorizontalRuleOutlinedIcon)
            }
          },
          listGroup: {
            label: context.languagePicker("main.crepe.popup.slash.list.title"),
            bulletList: {
              label: context.languagePicker("main.crepe.popup.slash.list.bulletList"),
              icon: toSVG(FormatListBulletedOutlinedIcon)
            },
            orderedList: {
              label: context.languagePicker("main.crepe.popup.slash.list.orderedList"),
              icon: toSVG(FormatListNumberedOutlinedIcon)
            },
            taskList: {
              label: context.languagePicker("main.crepe.popup.slash.list.taskList"),
              icon: toSVG(ChecklistOutlinedIcon)
            }
          },
          advancedGroup: {
            label: context.languagePicker("main.crepe.popup.slash.advanced.title"),
            image: {
              label: context.languagePicker("main.crepe.popup.slash.advanced.image"),
              icon: toSVG(ImageOutlinedIcon)
            },
            codeBlock: {
              label: context.languagePicker("main.crepe.popup.slash.advanced.codeBlock"),
              icon: toSVG(CodeOutlinedIcon)
            },
            table: {
              label: context.languagePicker("main.crepe.popup.slash.advanced.table"),
              icon: toSVG(CalendarViewMonthOutlinedIcon)
            },
            math: {
              label: context.languagePicker("main.crepe.popup.slash.advanced.math"),
              icon: toSVG(FunctionsOutlinedIcon)
            }
          },
        },
        [CrepeFeature.Placeholder]: {
          text: context.languagePicker("main.crepe.placeholder")
        },
        [CrepeFeature.Toolbar]: {
          codeIcon: toSVG(CodeOutlinedIcon),
          linkIcon: toSVG(InsertLinkOutlinedIcon)
        },
        [CrepeFeature.CodeMirror]: {
          theme: null,
          extensions: [
            codeHighlight,
            EditorView.lineWrapping,
            ...(context.setting.crepe.code.lineNumber ? [lineNumbers()] : []),
            ...(context.setting.crepe.code.lineGutter ? [highlightActiveLineGutter()] : []),
            highlightActiveLine(),
            codeFoldGutter,
            indentOnInput(),
            closeBrackets(),
            bracketMatching(),
            dropCursor(),
            crosshairCursor(),
            rectangularSelection(),
            highlightSelectionMatches(),
            EditorState.allowMultipleSelections.of(true),
            codeMirrorKeymap.of([
              ...closeBracketsKeymap,
              ...defaultKeymap,
              ...historyKeymap,
              ...foldKeymap
            ])
          ],
          searchPlaceholder: context.languagePicker("main.crepe.code.search"),
          noResultText: context.languagePicker("main.crepe.code.noResult"),
          copyIcon: toSVG(ContentCopyOutlinedIcon),
          copyText: context.languagePicker("main.crepe.code.copy"),
          onCopy: () => toast.success(context.languagePicker("modal.toast.success.code")),
          previewToggleText: (previewOnlyMode) => previewOnlyMode
            ? context.languagePicker("main.crepe.code.edit")
            : context.languagePicker("main.crepe.code.hide"),
          previewLabel: context.languagePicker("main.crepe.code.preview")
        },
        [CrepeFeature.Table]: {
          deleteRowIcon: toSVG(DeleteOutlineOutlinedIcon),
          deleteColIcon: toSVG(DeleteOutlineOutlinedIcon)
        },
        [CrepeFeature.Latex]: {
          katexOptions: {
            throwOnError: false
          },
          inlineEditConfirm: toSVG(DoneIcon)
        }
      },
    });

    crepe.setReadonly(readOnly);
    crepe.editor
      .onStatusChange((status) => {
        if (status === EditorStatus.Created) {
          // recover caret selection after rebuilt
          // triggers after saving / config changing
          // fallback to autofocus for remaining situations
          context.crepeRef.setSelect(context.crepeRef.select.current);
          context.crepeRef.select.current = null;
          context.crepeRef.snapshot.current = null;
        }
      })
      .config((ctx) => {
        // preserve some space for scrolling
        ctx.update(editorViewOptionsCtx, (prev) => ({
          ...prev,
          attributes: { spellcheck: String(context.setting.crepe.feature.spellCheck) },
          scrollThreshold: { top: 0, right: 0, bottom: 64, left: 0 },
          scrollMargin: { top: 0, right: 0, bottom: 64, left: 0 }
        }));
        // listener itself prevents jittering
        ctx.get(listenerCtx)
          .mounted(() => {
            if (isLoadedFromFile) {
              const markdown = getMarkdown()(ctx);
              if (context.setting.crepe.feature.stat) {
                setCounter(count(markdown));
              }
              normalizedRef.current = markdown.trimEnd();
            }
            observerRef.current?.disconnect();
            observerRef.current = createImageObserver(root, basePath);
            milkdownRef.current = root.querySelector(".milkdown");
            context.crepeRef.setScroll(context.crepeRef.scroll, milkdownRef);
          })
          .markdownUpdated((_, markdown) => {
            setModified(markdown.trimEnd() !== normalizedRef.current);
            if (context.setting.crepe.feature.stat) {
              setCounter(count(markdown));
            }
            handleToggleAutoSave(context.setting.crepe.save * 1000);
          });
      })
      .use($prose((ctx) => keymap({
        // Mod-Alt-0 -> block text (default)
        "Mod-Alt-0": () => false,
        [context.setting.crepe.shortcut.blockText]: () => {
          ctx.get(commandsCtx)
            .call(setBlockTypeCommand.key, {
              nodeType: paragraphSchema.type(ctx)
            });
          return true;
        },
        // Mod-Alt-1 -> block h1 (default)
        "Mod-Alt-1": () => false,
        [context.setting.crepe.shortcut.blockH1]: () => {
          ctx.get(commandsCtx)
            .call(setBlockTypeCommand.key, {
              nodeType: headingSchema.type(ctx),
              attrs: { level: 1 }
            });
          return true;
        },
        // Mod-Alt-2 -> block h2 (default)
        "Mod-Alt-2": () => false,
        [context.setting.crepe.shortcut.blockH2]: () => {
          ctx.get(commandsCtx)
            .call(setBlockTypeCommand.key, {
              nodeType: headingSchema.type(ctx),
              attrs: { level: 2 }
            });
          return true;
        },
        // Mod-Alt-3 -> block h3 (default)
        "Mod-Alt-3": () => false,
        [context.setting.crepe.shortcut.blockH3]: () => {
          ctx.get(commandsCtx)
            .call(setBlockTypeCommand.key, {
              nodeType: headingSchema.type(ctx),
              attrs: { level: 3 }
            });
          return true;
        },
        // Mod-Alt-4 -> block h4 (default)
        "Mod-Alt-4": () => false,
        [context.setting.crepe.shortcut.blockH4]: () => {
          ctx.get(commandsCtx)
            .call(setBlockTypeCommand.key, {
              nodeType: headingSchema.type(ctx),
              attrs: { level: 4 }
            });
          return true;
        },
        // Mod-Alt-5 -> block h5 (default)
        "Mod-Alt-5": () => false,
        [context.setting.crepe.shortcut.blockH5]: () => {
          ctx.get(commandsCtx)
            .call(setBlockTypeCommand.key, {
              nodeType: headingSchema.type(ctx),
              attrs: { level: 5 }
            });
          return true;
        },
        // Mod-Alt-6 -> block h6 (default)
        "Mod-Alt-6": () => false,
        [context.setting.crepe.shortcut.blockH6]: () => {
          ctx.get(commandsCtx)
            .call(setBlockTypeCommand.key, {
              nodeType: headingSchema.type(ctx),
              attrs: { level: 6 }
            });
          return true;
        },
        // Mod-Alt-q -> block quote
        "Mod-Shift-b": () => false,
        [context.setting.crepe.shortcut.blockQuote]: () => {
          ctx.get(commandsCtx)
            .call(wrapInBlockquoteCommand.key);
          return true;
        },
        // Mod-Alt-d -> block divider
        [context.setting.crepe.shortcut.blockDivider]: () => {
          ctx.get(commandsCtx)
            .call(insertHrCommand.key);
          return true;
        },
        // Mod-Alt-u -> block unordered list
        "Mod-Alt-8": () => false,
        [context.setting.crepe.shortcut.blockBullet]: () => {
          ctx.get(commandsCtx)
            .call(wrapInBulletListCommand.key);
          return true;
        },
        // Mod-Alt-o -> block ordered list
        "Mod-Alt-7": () => false,
        [context.setting.crepe.shortcut.blockOrdered]: () => {
          ctx.get(commandsCtx)
            .call(wrapInOrderedListCommand.key);
          return true;
        },
        // Mod-Alt-t -> block task list
        [context.setting.crepe.shortcut.blockTask]: () => {
          ctx.get(commandsCtx)
            .call(wrapInBlockTypeCommand.key, {
              nodeType: listItemSchema.type(ctx),
              attrs: { checked: false },
            });
          return true;
        },
        // Mod-Alt-g -> block images
        [context.setting.crepe.shortcut.blockImage]: () => {
          ctx.get(commandsCtx)
            .call(addBlockTypeCommand.key, {
              nodeType: imageBlockSchema.type(ctx)
            });
          return true;
        },
        // Mod-Alt-` -> block code
        "Mod-Alt-c": () => false,
        [context.setting.crepe.shortcut.blockCode]: () => {
          ctx.get(commandsCtx)
            .call(createCodeBlockCommand.key);
          return true;
        },
        // Mod-Alt-p -> block tables
        [context.setting.crepe.shortcut.blockTable]: () => {
          ctx.get(commandsCtx)
            .call(addBlockTypeCommand.key, {
              nodeType: createTable(ctx, 3, 3),
            });
          ctx.get(commandsCtx)
            .call(selectTextNearPosCommand.key, {
              pos: ctx.get(editorViewCtx).state.selection.from
            });
          return true;
        },
        // Mod-Alt-m -> block latex
        [context.setting.crepe.shortcut.blockLatex]: () => {
          ctx.get(commandsCtx)
            .call(addBlockTypeCommand.key, {
              nodeType: codeBlockSchema.type(ctx),
              attrs: { language: "LaTeX" },
            });
          return true;
        },
        // Mod-b     -> inline bold text (default)
        "Mod-b": () => false,
        [context.setting.crepe.shortcut.inlineBold]: () => {
          ctx.get(commandsCtx)
            .call(toggleStrongCommand.key);
          return true;
        },
        // Mod-i     -> inline italic text (default)
        "Mod-i": () => false,
        [context.setting.crepe.shortcut.inlineItalic]: () => {
          ctx.get(commandsCtx)
            .call(toggleEmphasisCommand.key);
          return true;
        },
        // Mod-q     -> inline strike through
        "Mod-Alt-x": () => false,
        [context.setting.crepe.shortcut.inlineStrike]: () => {
          ctx.get(commandsCtx)
            .call(toggleStrikethroughCommand.key);
          return true;
        },
        // Mod-g     -> inline image (inaccessible via neither toolbar or slash)
        [context.setting.crepe.shortcut.inlineImage]: () => {
          ctx.get(commandsCtx)
            .call(insertImageCommand.key);
          return true;
        },
        // Mod-`     -> inline code (Mod-e was used for editable/read-only)
        [context.setting.crepe.shortcut.inlineCode]: () => {
          ctx.get(commandsCtx)
            .call(toggleInlineCodeCommand.key);
          return true;
        },
        // Mod-m     -> inline math
        [context.setting.crepe.shortcut.inlineLatex]: () => {
          // @milkdown/crepe/src/feature/latex/constants.ts
          //   const toggleLatexCommandName = "ToggleLatex"
          const { from, to } = ctx.get(editorViewCtx).state.selection;
          if (from === to) {
            return false;
          }
          ctx.get(commandsCtx)
            .call("ToggleLatex");
          return true;
        },
        // Mod-l     -> inline link
        [context.setting.crepe.shortcut.inlineLink]: () => {
          ctx.get(commandsCtx)
            .call(toggleLinkCommand.key);
          return true;
        }
      })))
      .use($prose(() => new Plugin({
        view: (view) => {
          const container = view.dom.closest(".milkdown");
          let headings = [];
          let frame = null;
          let dirty = true;
          const update = () => {
            frame = null;
            const changed = dirty;
            if (dirty) {
              headings = [];
              view.state.doc.descendants((node, pos) => {
                if (node.type.name === "heading" && node.textContent.trim()) {
                  headings.push({
                    pos,
                    level: node.attrs.level,
                    text: node.textContent,
                    element: view.nodeDOM(pos)
                  });
                }
              });
              dirty = false;
            }
            const top = container.getBoundingClientRect().top + container.clientTop;
            let current = null;
            for (const heading of headings) {
              if (heading.element?.getBoundingClientRect().top <= top + 4) {
                current = heading.pos;
              }
            }
            setOutline((previous) => changed || previous.current !== current
              ? { headings, current }
              : previous);
          };
          const schedule = () => {
            if (frame === null) frame = requestAnimationFrame(update);
          };
          const observer = new ResizeObserver(schedule);
          observer.observe(container);
          observer.observe(view.dom);
          container.addEventListener("scroll", schedule, { passive: true });
          container.addEventListener("load", schedule, true);
          schedule();
          return {
            update: (nextView, previousState) => {
              view = nextView;
              if (previousState.doc !== view.state.doc) dirty = true;
              schedule();
            },
            destroy: () => {
              if (frame !== null) cancelAnimationFrame(frame);
              observer.disconnect();
              container.removeEventListener("scroll", schedule);
              container.removeEventListener("load", schedule, true);
            }
          };
        },
        props: {
          handleDOMEvents: {
            click(view, event) {
              const anchor = event.target.closest("a[href]");
              if (!view.editable && anchor) {
                event.preventDefault();
                window.open(anchor.href, "_blank", "noopener,noreferrer");
                return true
              }
              return false
            },
            paste(view) {
              requestAnimationFrame(() => {
                view.dispatch(view.state.tr.scrollIntoView());
              });
              return false;
            }
          }
        }
      })))
      .use(imageRemark)
      .use(imageBracketInputRule)
      .use(imageHTMLInputRule)
      .use(imagePasteHandler)
      .use(rubyRemark)
      .use(rubyNode)
      .use(rubyBracketInputRule)
      .use(rubyHTMLInputRule)
      .use(rubyPasteHandler);

    context.crepeRef.load(crepe.editor, {
      getMarkdown,
      replaceAll,
      actionCaret: () => (ctx) => ctx.get(editorViewCtx).state.selection,
      actionFocus: (select) => (ctx) => {
        const editorView = ctx.get(editorViewCtx);
        if (select) {
          const transact = editorView.state.tr;
          const docSize = transact.doc.content.size;
          const from = Math.min(select.from, docSize);
          const to = Math.min(select.to, docSize);
          transact.setSelection(TextSelection.create(transact.doc, from, to));
          editorView.dispatch(transact);
        }
        editorView.focus();
      },
      getScroll: () => milkdownRef.current?.scrollTop ?? 0,
      setScroll: (scrollRef, milkdownRef) => {
        if (scrollRef.current !== null) {
          milkdownRef.current.scrollTop = scrollRef.current;
          scrollRef.current = null;
        }
      },
      setReadOnly: crepe.setReadonly.bind(crepe)
    });
    return crepe;
  }, [
    // save text & select & scroll when loging in
    // context.isAuthority,
    // save select & scroll when creating new markdown
    basePath,
    // save text & select when switch readonly -> editable
    editableKey,
    // save text & select & scroll when setting changes
    // languagePicker -> context.setting.meta.language
    context.languagePicker,
    context.setting.crepe.save,
    context.setting.crepe.feature.blockEdit,
    context.setting.crepe.feature.toolbar,
    context.setting.crepe.feature.stat,
    context.setting.crepe.feature.spellCheck,
    context.setting.crepe.code.lineNumber,
    context.setting.crepe.code.lineGutter,
    context.setting.crepe.shortcut.blockText,
    context.setting.crepe.shortcut.blockH1,
    context.setting.crepe.shortcut.blockH2,
    context.setting.crepe.shortcut.blockH3,
    context.setting.crepe.shortcut.blockH4,
    context.setting.crepe.shortcut.blockH5,
    context.setting.crepe.shortcut.blockH6,
    context.setting.crepe.shortcut.blockQuote,
    context.setting.crepe.shortcut.blockDivider,
    context.setting.crepe.shortcut.blockBullet,
    context.setting.crepe.shortcut.blockOrdered,
    context.setting.crepe.shortcut.blockTask,
    context.setting.crepe.shortcut.blockImage,
    context.setting.crepe.shortcut.blockCode,
    context.setting.crepe.shortcut.blockTable,
    context.setting.crepe.shortcut.blockLatex,
    context.setting.crepe.shortcut.inlineBold,
    context.setting.crepe.shortcut.inlineItalic,
    context.setting.crepe.shortcut.inlineStrike,
    context.setting.crepe.shortcut.inlineImage,
    context.setting.crepe.shortcut.inlineCode,
    context.setting.crepe.shortcut.inlineLatex,
    context.setting.crepe.shortcut.inlineLink
  ]);

  React.useEffect(() => {
    return () => {
      observerRef.current?.disconnect();
      context.crepeRef.unload();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <Milkdown />;
};

const CrepeEditor = () => {
  const navigate = useNavigate();
  const context = React.useContext(GlobalContext);
  const { setGlobalModified } = context;

  // § url path analysis
  const { "*": rawFolderName } = useParams();
  const folderName = React.useMemo(
    () => rawFolderName
      .replace(/\/+/g, "/")
      .replace(/^\//, "")
      .replace(/\/$/, ""),
    [rawFolderName]
  );

  const folderPart = React.useMemo(() => folderName.split("/"), [folderName]);
  const crepeType = React.useMemo(() => folderPart[0], [folderPart]);
  const crepePath = React.useMemo(() => folderPart.slice(1, -1), [folderPart]);
  const crepeTitle = React.useMemo(
    () => folderName.length
      ? folderPart.slice(-1)[0]
      : `${context.languagePicker("modal.tree.untitled")}`,
    [folderName, folderPart, context]
  );

  const basePath = React.useMemo(
    () => folderName.length
      ? `/${[crepeType, ...crepePath].join("/")}/`
      : null,
    [folderName, crepeType, crepePath]
  );

  const breadcrumb = React.useMemo(() => folderName.length
    ? [
      context.languagePicker(`nav.${crepeType}`),
      ...crepePath,
      crepeTitle
    ] : [
      context.languagePicker("nav.utility.title"),
      context.languagePicker("nav.utility.milkdown")
    ], [context, folderName, crepeType, crepePath, crepeTitle]);

  const breadLink = React.useMemo(
    () => folderName.length ? `/${encodePath(folderName)}` : undefined,
    [folderName]
  );
  const feature = context.setting.crepe.feature;
  const defaultFormat = context.setting.file?.format ?? defaultSetting.file.format;
  const showCode = feature.code && breadLink;
  const showStatusBar = showCode
    || feature.toc
    || feature.encoding
    || feature.crlf
    || feature.stat;

  const display = React.useMemo(() => {
    return crepeType !== "private" || context.isAuthority;
  }, [crepeType, context.isAuthority]);

  // § core states & initialization
  const [crepeState, setCrepeState] = React.useState(0);
  const [loadKey, setLoadKey] = React.useState(0);
  const [editableKey, setEditableKey] = React.useState(0);
  const [readOnly, setReadOnly] = React.useState(false);
  const [edited, setEdited] = React.useState(false);
  const [format, setFormat] = React.useState(() => getFormat(defaultFormat));
  const [reopening, setReopening] = React.useState(false);
  const modified = edited || formatChanged(format);
  const converting = format.encoding !== format.defaultEncoding;

  React.useLayoutEffect(() => {
    setGlobalModified(modified);
    return () => setGlobalModified(false);
  }, [modified, setGlobalModified]);
  const [savedPath, setSavedPath] = React.useState(null);

  const fileContentRef = React.useRef(null);
  const normalizedRef = React.useRef(null);
  const nextRef = React.useRef(null);

  /**
   * Milkdown Crepe 页面的主入口，useEffect 与 useEditor 的依赖必须相互配合
   *   - 页面的重建条件有且仅有三项：初次进入、登录、切换文件
   *     - 三者的共同点是都需要重新请求文件内容
   *     - 登出不考虑，因为会自动切换到主页
   *     - useEffect 重建一定会卸载并重装 Editor，因为开头有 setCrepeState(0)
   *   - useEditor 的重建虽然项目繁多，但实际上只有三类：保存新文件、切换只读、更新设置
   *     - 切换 path 中，保存新文件会设置 nextRef 导致 useEffect 立即退出，因此不会重建页面
   *     - 另外两项的重建不会导致页面重建
   *   - 请注意，两者的依赖项事实上是不重合的
   *     - 因为部分 Editor 重建前会利用 crepeRef 保存状态（文本、光标等）并在重建后恢复
   *     - 重建时若对应的 crepeRef 有值，则会使用保存的值，此时 Editor 能得知自己本次启动是重建
   *     - 随后保存的值被立即使用，因此如果 Editor 在短期内被重建两次，则保存的值会丢失
   *     - 用户做的每个改变要么重建整个页面，要么只重建 Editor
   *     - 如果更新竞态导致重建 Editor 后又重建页面，那么保存的快照一定会丢失
   *     - 保存已有文件不需要两者任意一个的重建
   *       - 保存即更新 fileContentRef、normalizedRef 以及 modified 的值
   *       - fileContentRef 只在页面重建时 / 保存时读取最新值
   *       - normalizedRef 只在编辑器非重建的初始化时 / 保存时读取值
   *   - 对 useEditor 重建的逐项解释
   *     - 更新设置时，handleApply 在请求前会保存文本、光标、滚动条
   *       - handleApply 结束后，如果 Editor 被重建，则保存的快照被消费
   *       - 如果 Editor 没有重建，关闭设置面板时，快照将被清空
   *     - 切换只读 / 可编辑模式时
   *       - 可编辑 -> 只读只需使用正常接口即可；只读 -> 可编辑的接口实现有误，代码块会无法编辑
   *       - 仅在从只读 -> 可编辑切换前的瞬间保存文本、光标
   *     - 保存新文件时，保存光标与滚动条位置
   *       - savedPath 在 modified 从 true 变为 false 时触发跳转
   *       - nextRef 在下面的 useEffect 中触发 early return，页面不重建
   *       - 编辑器重建，fileContent 使用刚保存的最新版，使用保存的光标与滚动条快照
   *   - 对 useEffect 重建的逐项解释
   *     - 每次进入先设置 state=0，只有 secondTick && display 时才读取文件或初始化空白页
   *       - state=0  等待初始化、没有访问权限或正在读取内容，此时没有挂载 Editor
   *       - state=-1 没有文件：未认证失败但未找到文件，此时没有挂载 Editor
   *       - state=1  返回内容：未认证失败且找到文件
   *     - 登录导致页面重建包括三种情况
   *       - Editor 未挂载 -> 未挂载，没有权限/资源不可用 -> 资源不可用
   *       - Editor 未挂载 -> 已挂载，没有权限 -> 返回内容，用于访问私有文件
   *       - Editor 已挂载 -> 已挂载，内容可能有修改 -> 保存内容快照并在重建时恢复
   *         - 由于 useEffect 使用了 loadKey，因此将强制卸载 Editor
   *         - handleLogin 会先保存之前的内容、光标、快照，并在重建后用于恢复
   *         - 如果 Editor 未挂载，则 isCreated 为 false，不会保存快照
   *         - autoSaveError 与 autoSaveTimerRef 在登陆前本就不可用，即使初始化也不影响
   *     - 切换页面导致页面重建：来到完全不同的文档，一切将从头初始化
   *     - 关于 modified
   *       - 初次进入时，snapshot 为空，normalizedRef 为空 -> setModified(false)
   *       - 切换页面时，snapshot 为空，normalizedRef 是前一篇内容 -> setModified(false)
   *       - 登录时，snapshot 为当前内容，normalizedRef 为最后一次保存的内容，根据两者关系设置
   *     - readonly 不会在 useEffect 中初始化
   *       - 初次进入时，readonly 默认为 true，然后根据用户设置的偏好选择性改为 false
   *       - useEffect 重建时不会重设 readonly，因此只读/可编辑状态保持原状
   *       - 根据 snapshot 的有无确定是否是重建，上述的 readonly 改变仅在初次进入时设置
   */
  React.useEffect(() => {
    // eatly return when a new file is saved
    // cannot be replaced by location.state
    // because useBlocker prevents navigate() with replace: true
    const nextRefActivated = nextRef.current !== null;
    nextRef.current = null;
    if (nextRefActivated) {
      return;
    }

    const snapshot = context.crepeRef.snapshot.current;
    const isRebuilt = snapshot !== null;
    setEdited(
      snapshot === null
        ? false
        : snapshot.trimEnd() !== normalizedRef.current
    );
    if (!isRebuilt) {
      setAutoSaveError(false);
      setFormat(getFormat(defaultFormat));
    }
    setReopening(false);
    clearTimeout(autoSaveTimerRef.current);

    // React will re-mount components forcibly when key attr changes
    // because components with different key value will not be viewed as the one mounted before
    setLoadKey((loadKey) => loadKey + 1);
    setCrepeState(0);
    // after second tick, the globalSwitch were set properly
    if (context.secondTick && display) {
      if (folderName.length > 0) {
        return requestPage(
          "GET/utility/crepe/load",
          {
            type: crepeType,
            folderName: crepePath.join("/"),
            filename: crepeTitle,
            encoding: isRebuilt ? format.encoding : undefined
          },
          setCrepeState,
          (data) => {
            if (data.invalidEncoding) {
              toast.error(context.languagePicker("modal.toast.warning.invalidEncoding"));
              return;
            }
            if (!isRebuilt) {
              setReadOnly(context.setting.crepe.edit === "false"
                || (context.setting.crepe.edit === "auto" && data.text.length > 0));
              setFormat(getFormat(defaultFormat, data));
            }
            fileContentRef.current = data.text;
          },
          {
            [Status.execErrCode.ResourcesUnexist]: -1,
            [Status.execErrCode.TypeCheckFailed]: -2
          }
        );
      } else {
        if (!isRebuilt && context.setting.crepe.edit === "false") {
          context.crepeRef.setReadOnly(true);
          setReadOnly((readOnly) => !readOnly);
        }
        fileContentRef.current = "";
        setCrepeState(1);
        setReadOnly(false);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    // check if
    // load with auth naturally
    context.secondTick,
    // login in same page
    context.isAuthority,
    // url is changed directly
    rawFolderName
  ]);
  useEditorStyle("crepe");

  const handleToggleReadOnly = React.useCallback(() => {
    if (readOnly) {
      context.crepeRef.snapshot.current = context.crepeRef.getText();
      context.crepeRef.select.current = context.crepeRef.getSelect();
      context.crepeRef.scroll.current = context.crepeRef.getScroll();
      setEditableKey((editableKey) => editableKey + 1);
    } else {
      context.crepeRef.setReadOnly(true);
    }
    // React 18 will make sure that
    // editableKey & readOnly update at the same time
    setReadOnly((readOnly) => !readOnly);
  }, [context, readOnly]);

  // § blocker
  const autoSaveLockRef = React.useRef(false);
  const blocker = useBlocker(({ nextLocation, historyAction }) =>
    (modified || autoSaveLockRef.current) && !(historyAction !== 'POP' && (
      nextLocation.state?.logout
        || (savedPath && nextLocation.pathname === savedPath)
    ))
  );
  const blockerActiveRef = React.useRef(false);

  React.useEffect(() => {
    // unblock the router when modal is cancelled
    if (
      blockerActiveRef.current
        && !context.modalReconfirm?.open
        && blocker.state === "blocked"
    ) {
      blocker.reset();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context.modalReconfirm?.open]);

  React.useEffect(() => {
    if (modified) {
      const handler = (event) => event.preventDefault();
      window.addEventListener("beforeunload", handler);
      return () => window.removeEventListener("beforeunload", handler);
    }
  }, [modified]);

  React.useEffect(() => {
    if (savedPath) {
      navigate(savedPath);
      setSavedPath(null);
    }
  }, [savedPath, navigate]);

  // § tree for saving file & image
  const [modalTree, setModalTree] = React.useState({
    open: false,
    handleAction: () => { },
    handleCancel: () => { }
  });

  const handleToggleTree = React.useCallback(
    (filename) => new Promise((resolve, reject) => {
      setModalTree({
        open: true,
        initValue: filename,
        endDecorator: undefined,
        handleAction: resolve,
        handleCancel: reject
      });
    }),
    []
  );

  const handleCloseModalTree = React.useCallback(() => {
    setModalTree((modalTree) => ({ ...modalTree, open: false }));
  }, [setModalTree]);

  // § saving and auto saving
  // autoSaveLockRef is a more instant version of autoSaveLock
  const [autoSaveLock, setAutoSaveLock] = React.useState(false);
  const [autoSaveError, setAutoSaveError] = React.useState(false);
  const autoSaveDisabled = autoSaveError || format.manual;
  const [autoSaveTip, setAutoSaveTip] = React.useState(false);

  const buttonSaveRef = React.useRef(null);
  const buttonAutoSaveRef = React.useRef(null);

  // a markdown is savable when
  // - user has logged in
  // - text content is ready
  // - text is modified for non-temp file
  const savable = React.useMemo(
    () => context.isAuthority && crepeState === 1 && !reopening
      && (!folderName.length || modified || converting),
    [context.isAuthority, crepeState, reopening, folderName, modified, converting]
  );

  // auto save mode is used when
  // - auto save setting is toggled
  // - file is loaded from server
  // - auto save doesn't encounter error
  const autoSavableRef = React.useRef(false);
  const autoSaveMode = React.useMemo(
    () => context.setting.crepe.save > 0
      && folderName.length > 0
      && !autoSaveDisabled,
    [context, folderName, autoSaveDisabled]
  );

  // a markdown is auto savable when
  // - markdown is savable
  // - auto save mode is switched on when
  React.useEffect(() => {
    autoSavableRef.current = savable && autoSaveMode && !context.modalReconfirm?.open;
  }, [savable, autoSaveMode, context.modalReconfirm?.open]);

  const getText = React.useCallback((markdown) => {
    const changed = markdown != null && markdown.trimEnd() !== normalizedRef.current;
    return formatText(changed ? markdown : fileContentRef.current, format, changed);
  }, [format]);

  const handleSave = React.useCallback(function saveFile(params, create, automatic = false, rewrite = false) {
    if (autoSaveLockRef.current || reopening || !context.crepeRef.isCreated()) {
      return;
    }
    const markdown = context.crepeRef.getText();
    const text = getText(markdown);
    const [query, payload] = textRequest(
      "crepe", params, format, fileContentRef.current, text, create, rewrite
    );
    autoSaveLockRef.current = true;
    setAutoSaveLock(true);
    const toastID = automatic
      ? undefined
      : toast.loading(context.languagePicker("modal.toast.plain.generalReconfirm"));

    const finish = () => {
      autoSaveLockRef.current = false;
      setAutoSaveLock(false);
      if (create) handleCloseModalTree();
    };

    request(query, payload, undefined, (message) => {
      finish();
      if (automatic) setAutoSaveError(true);
      toast.error(message, { id: toastID });
    }).then((data) => {
      finish();
      if (data.success === false) {
        if (automatic) setAutoSaveError(true);
        if (data.invalidEncoding) {
          toast.error(context.languagePicker("modal.toast.warning.invalidEncoding"), { id: toastID });
        } else if (payload.version) {
          toast.error(context.languagePicker("modal.toast.warning.invalidText"), { id: toastID });
        } else if (automatic) {
          toast.error(
            context.languagePicker("modal.toast.warning.autoSaveFailed"),
            { duration: Infinity }
          );
        } else {
          toast.dismiss(toastID);
          context.setModalReconfirm({
            open: true,
            caption: context.languagePicker("modal.reconfirm.caption.overwrite"),
            handleAction: () => saveFile(params, false, false, true)
          });
        }
        return;
      }
      if (create) {
        context.crepeRef.snapshot.current = context.crepeRef.getText();
        context.crepeRef.select.current = context.crepeRef.getSelect();
        context.crepeRef.scroll.current = context.crepeRef.getScroll();
        nextRef.current = `/crepe/${params.type}/${params.folderName}/${params.filename}`;
        setSavedPath(nextRef.current);
      }
      fileContentRef.current = text;
      normalizedRef.current = markdown.trimEnd();
      setEdited(context.crepeRef.getText()?.trimEnd() !== normalizedRef.current);
      setFormat(savedFormat(format, text, data));
      if (!automatic) {
        toast.success(context.languagePicker("modal.toast.success.saveText"), { id: toastID });
      }
    });
  }, [context, handleCloseModalTree, format, getText, reopening]);

  const handleToggleSave = React.useCallback(() => {
    if (folderName.length === 0) {
      setModalTree({
        open: true,
        initValue: crepeTitle,
        endDecorator: ".md",
        handleAction: ([folderPath, filename]) => {
          const path = folderPath?.split("/")?.filter(Boolean)
          const type = path[0];
          const folderName = path.slice(1).join("/");
          handleSave({ type, folderName, filename: filename + ".md" }, true);
        },
        handleCancel: () => { }
      });
      return;
    }
    const save = () => handleSave({
      type: crepeType, folderName: crepePath.join("/"), filename: crepeTitle
    }, false);
    if (converting) {
      confirmConversion(context, format.defaultEncoding, save);
    } else {
      save();
    }
  }, [handleSave, folderName, crepeType, crepePath, crepeTitle, converting, context, format.defaultEncoding]);

  // autoSave will be executed in useEditor
  // so its deps array should be empty to avoid any remounting
  const autoSaveTimerRef = React.useRef(null);
  const handleToggleAutoSave = React.useCallback((interval) => {
    clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      if (autoSavableRef.current) {
        buttonAutoSaveRef.current?.click();
      }
    }, interval);
  }, []);

  const handleAutoSave = React.useCallback(() => {
    // double-check for user's manually clicking
    if (autoSaveLockRef.current || !autoSavableRef.current) {
      return;
    }
    handleSave({ type: crepeType, folderName: crepePath.join("/"), filename: crepeTitle }, false, true);
  }, [handleSave, crepeType, crepePath, crepeTitle]);

  React.useEffect(() => {
    if (context.modalReconfirm?.open || reopening) {
      clearTimeout(autoSaveTimerRef.current);
    } else if (autoSaveMode && modified && !autoSaveLock) {
      handleToggleAutoSave(context.setting.crepe.save * 1000);
    }
  }, [
    context.modalReconfirm?.open,
    context.setting.crepe.save,
    autoSaveMode,
    modified,
    autoSaveLock,
    reopening,
    handleToggleAutoSave
  ]);

  React.useEffect(() => {
    if (blocker.state !== "blocked") {
      blockerActiveRef.current = false;
      return;
    }
    if (blockerActiveRef.current || autoSaveLockRef.current || autoSaveLock) {
      return;
    }
    if (!modified) {
      blocker.proceed();
      return;
    }
    if (savable && autoSaveMode) {
      clearTimeout(autoSaveTimerRef.current);
      handleAutoSave();
      return;
    }
    blockerActiveRef.current = true;
    context.setModalReconfirm({
      open: true,
      caption: context.languagePicker("modal.reconfirm.caption.discardDraft"),
      handleAction: () => {
        setEdited(false);
        blocker.proceed();
      }
    });
  }, [
    context,
    blocker,
    modified,
    savable,
    autoSaveMode,
    autoSaveLock,
    handleAutoSave
  ]);

  const firstTimeRef = React.useRef(true);
  React.useEffect(() => {
    if (firstTimeRef.current) {
      firstTimeRef.current = false;
      return;
    }

    if (!modified && autoSaveMode) {
      setAutoSaveTip(true);
      const timeoutID = setTimeout(
        () => setAutoSaveTip(false),
        animeDuration
      );
      return () => {
        clearTimeout(timeoutID);
        setAutoSaveTip(false);
      }
    }
  }, [modified, autoSaveMode]);

  // § other features
  const [counter, setCounter] = React.useState({ lines: 0, words: 0, chars: 0 });
  const [wordCountOpen, setWordCountOpen] = React.useState(false);
  const wordCountAnchorRef = React.useRef(null);

  const [outline, setOutline] = React.useState({ headings: [], current: null });
  const [outlineOpen, setOutlineOpen] = React.useState(false);
  const outlineAnchorRef = React.useRef(null);
  const currentHeading = outline.headings.find(({ pos }) => pos === outline.current);
  const outlineBaseLevel = outline.headings.reduce((level, heading) => Math.min(level, heading.level), 6);

  const handleOutlineMount = React.useCallback((container) => {
    const selected = container?.querySelector('[aria-current="location"]');
    if (!selected) return;
    const rect = selected.getBoundingClientRect();
    container.scrollTop += rect.top - container.getBoundingClientRect().top
      - container.clientTop + rect.height / 2 - container.clientHeight / 2;
  }, []);

  React.useEffect(() => {
    setOutlineOpen(false);
    setOutline({ headings: [], current: null });
  }, [loadKey]);

  const handleHeadingClick = (heading) => {
    const container = heading.element?.closest(".milkdown");
    if (container) {
      container.scrollTo({
        behavior: "smooth",
        top: container.scrollTop + heading.element.getBoundingClientRect().top
          - container.getBoundingClientRect().top - container.clientTop
      });
    }
    setOutlineOpen(false);
  };

  const handleDownload = React.useCallback(() => {
    // getText() != fileContentRef.current even if not modified
    // because crepe will normalize markdown on load
    const text = getText(context.crepeRef.getText());
    const blob = new Blob([withBom(text, format)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = crepeTitle;
    a.click();
    URL.revokeObjectURL(url);
  }, [context, getText, format, crepeTitle]);

  useEditorShortcuts(
    context.setting.crepe.shortcut,
    handleToggleReadOnly,
    handleDownload,
    autoSaveMode ? buttonAutoSaveRef : buttonSaveRef
  );

  return (
    <RouteField
      display={display}
      path={breadcrumb}
      link={breadLink}
      title={
        <Stack
          direction="row"
          spacing={1}
          sx={{ px: 3, pb: 1.5, alignItems: "flex-end" }}
        >
          <Typography
            level="h3"
            sx={{
              maxWidth: { md: "calc(100% - 200px)" },
              overflow: "hidden",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis"
            }}
            children={crepeTitle}
          />
          {crepeState === 1 && (
            <Stack direction="row" sx={{ position: "relative", top: "1px" }}>
              <IconButton
                size="sm"
                variant="soft"
                onClick={handleToggleReadOnly}
                onMouseDown={(event) => event.preventDefault()}
                sx={buttonStyle}
              >
                {readOnly ? <EditOffOutlinedIcon /> : <EditOutlinedIcon/>}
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
              {context.isAuthority && crepeState === 1 && !autoSaveMode && (
                <IconButton
                  size="sm"
                  variant="soft"
                  onClick={handleToggleSave}
                  onMouseDown={(event) => event.preventDefault()}
                  sx={buttonStyle}
                  ref={buttonSaveRef}
                  disabled={!savable || autoSaveLock || context.modalReconfirm?.open}
                >
                  <SaveRoundedIcon />
                </IconButton>
              )}
              {context.isAuthority && crepeState === 1 && autoSaveMode && (
                <React.Fragment>
                  <IconButton
                    size="sm"
                    variant="soft"
                    onClick={handleAutoSave}
                    onMouseDown={(event) => event.preventDefault()}
                    sx={buttonStyle}
                    ref={buttonAutoSaveRef}
                  >
                    {autoSaveLock
                      ? <CloudUploadOutlinedIcon />
                      : modified
                      ? <CloudOutlinedIcon />
                      : <CloudDoneOutlinedIcon />}
                  </IconButton>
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
                    {autoSaveLock
                      ? context.languagePicker("main.crepe.sync.saving")
                      : autoSaveTip
                      ? context.languagePicker("main.crepe.sync.saved")
                      : ""}
                  </Typography>
                </React.Fragment>
              )}
            </Stack>
          )}
        </Stack>
      }
      sx={{
        px: 0,
        pb: 0,
        minHeight: 0,
        flexGrow: 1,
        flexDirection: "column",
        height: "auto"
      }}
    >
      <PageState state={crepeState} />
      {crepeState === 1 &&
        <MilkdownField key={loadKey}>
          <MilkdownProvider>
            <CrepeEditorInner
              basePath={basePath}
              editableKey={editableKey}
              readOnly={readOnly}
              setModified={setEdited}
              setCounter={setCounter}
              setOutline={setOutline}
              handleToggleTree={handleToggleTree}
              handleToggleAutoSave={handleToggleAutoSave}
              handleCloseModalTree={handleCloseModalTree}
              fileContentRef={fileContentRef}
              normalizedRef={normalizedRef}
            />
          </MilkdownProvider>
        </MilkdownField>}
      {crepeState === 1 && showStatusBar && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
            minWidth: 0,
            height: "1.8rem"
          }}
        >
          {showCode && (
            <Switch to={`/code${breadLink}`} />
          )}
          {feature.toc && (
          <ClickAwayListener onClickAway={() => setOutlineOpen(false)}>
            <Box sx={{ height: "100%", minWidth: 0, maxWidth: "max(25%, 200px)", mr: "auto" }}>
              <Box
                component="button"
                type="button"
                ref={outlineAnchorRef}
                disabled={!outline.headings.length}
                onClick={() => setOutlineOpen((open) => !open)}
                sx={{
                  px: { xs: 1, sm: 1.5, md: 2.5 },
                  py: 0,
                  border: 0,
                  bgcolor: "transparent",
                  color: "var(--joy-palette-neutral-600)",
                  height: "100%",
                  maxWidth: "100%",
                  textAlign: "left",
                  display: "flex",
                  alignItems: "center",
                  "&:hover:not(:disabled)": {
                    cursor: "pointer",
                    backgroundColor: "var(--joy-palette-neutral-softHoverBg)"
                  }
                }}
              >
                <TocOutlinedIcon sx={{ mr: 0.75, fontSize: "1rem", flexShrink: 0, transform: "translateY(1px)" }} />
                <Typography
                  sx={{
                    fontSize: "0.9rem",
                    color: "inherit",
                    minWidth: 0,
                    textAlign: "left",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis"
                  }}
                >
                  {currentHeading?.text || crepeTitle}
                </Typography>
              </Box>
              <Popper
                open={outlineOpen && outline.headings.length > 0}
                popperOptions={popupOptions}
                anchorEl={outlineAnchorRef.current}
                placement="top-start"
                style={{ zIndex: 1300 }}
              >
                <Box
                  ref={handleOutlineMount}
                  sx={{
                    py: 1,
                    width: 320,
                    maxWidth: "calc(100vw - 32px)",
                    maxHeight: "min(360px, 60vh)",
                    overflowY: "auto",
                    "&::-webkit-scrollbar": {
                      width: "6px",
                      height: "6px"
                    },
                    "&::-webkit-scrollbar-track": {
                      borderRadius: 0,
                      backgroundColor: "var(--joy-palette-background-body)"
                    },
                    "&::-webkit-scrollbar-thumb": {
                      borderRadius: 0,
                      backgroundColor: "var(--joy-palette-scrollbarThumb)"
                    },
                    "@supports not selector(::-webkit-scrollbar)": {
                      scrollbarWidth: "thin",
                      scrollbarColor: "var(--joy-palette-scrollbarThumb) var(--joy-palette-background-body)"
                    },
                    bgcolor: "var(--joy-palette-background-popup)",
                    border: "1px solid var(--joy-palette-neutral-outlinedBorder)",
                    borderRadius: "sm",
                    boxShadow: "xs"
                  }}
                >
                  {outline.headings.map((heading) => (
                    <Box
                      component="button"
                      type="button"
                      key={heading.pos}
                      aria-current={heading.pos === outline.current ? "location" : undefined}
                      onClick={() => handleHeadingClick(heading)}
                      sx={{
                        display: "block",
                        width: "100%",
                        pl: 2 + (heading.level - outlineBaseLevel) * 1.5,
                        pr: 2,
                        py: 0.75,
                        border: 0,
                        textAlign: "left",
                        fontFamily: "inherit",
                        fontSize: "0.85rem",
                        overflowWrap: "anywhere",
                        color: heading.pos === outline.current ? "primary.plainColor" : "text.secondary",
                        bgcolor: heading.pos === outline.current ? "neutral.softBg" : "transparent",
                        "&:hover": {
                          cursor: "pointer",
                          bgcolor: "neutral.softHoverBg"
                        }
                      }}
                    >
                      {heading.text}
                    </Box>
                  ))}
                </Box>
              </Popper>
            </Box>
          </ClickAwayListener>)}
          <TextFormat
            key={loadKey}
            editor="crepe"
            feature={feature}
            file={breadLink && { type: crepeType, folderName: crepePath.join("/"), filename: crepeTitle }}
            format={format}
            hasChanges={(markdown) => modified || markdown?.trimEnd() !== normalizedRef.current}
            saving={autoSaveLock}
            reopening={reopening}
            setReopening={setReopening}
            getSnapshot={context.crepeRef.getText}
            onReopen={(data) => {
              clearTimeout(autoSaveTimerRef.current);
              context.crepeRef.snapshot.current = null;
              context.crepeRef.select.current = null;
              context.crepeRef.scroll.current = null;
              fileContentRef.current = data.text;
              setEdited(false);
              setFormat(getFormat(defaultFormat, data, true));
              setLoadKey((key) => key + 1);
            }}
            onChange={(nextFormat) => {
              setFormat(nextFormat);
              handleToggleAutoSave(context.setting.crepe.save * 1000);
            }}
          />
          {feature.stat && (
          <ClickAwayListener onClickAway={() => setWordCountOpen(false)}>
            <Box sx={{ height: "100%", flexShrink: 0 }}>
              <Box
                ref={wordCountAnchorRef}
                onClick={() => setWordCountOpen((wordCountOpen) => !wordCountOpen)}
                sx={{
                  px: { xs: 1, md: 2.5 },
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  "&:hover": {
                    cursor: "pointer",
                    backgroundColor: "var(--joy-palette-neutral-softHoverBg)"
                  }
                }}
              >
                <Typography
                  sx={{
                    fontSize: "0.9rem",
                    color: "var(--joy-palette-neutral-600)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {counter.words} {context.languagePicker("main.crepe.stat.words")}
                </Typography>
                <UnfoldMoreOutlinedIcon sx={{ ml: 0.5, fontSize: "0.9rem" }} />
              </Box>
              <Popper
                open={wordCountOpen}
                popperOptions={popupOptions}
                anchorEl={wordCountAnchorRef.current}
                placement="top-end"
                style={{ zIndex: 1300 }}
              >
                <Box
                  sx={{
                    pt: 1.5,
                    pb: 1,
                    minWidth: 160,
                    bgcolor: "var(--joy-palette-background-popup)",
                    border: "1px solid var(--joy-palette-neutral-outlinedBorder)",
                    borderRadius: "sm",
                    boxShadow: "xs"
                  }}
                >
                  <Typography
                    level="body-xs"
                    sx={{
                      pl: 2,
                      pr: 2,
                      mb: 0.5,
                      fontSize: "0.85rem",
                      color: "text.secondary"
                    }}
                  >
                    {context.languagePicker("main.crepe.stat.title")}
                  </Typography>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: "2fr 3fr",
                      columnGap: 1.5,
                    }}
                  >
                    {["lines", "words", "chars"].map((key) => (
                      <React.Fragment key={key}>
                        <Typography
                          sx={{
                            pl: 2.5,
                            py: 0.25,
                            fontSize: "0.8rem",
                            color: "text.secondary",
                            fontVariantNumeric: "tabular-nums",
                            textAlign: "right"
                          }}
                        >
                          {counter[key]}
                        </Typography>
                        <Typography
                          sx={{
                            pr: 1.5,
                            py: 0.25,
                            fontSize: "0.8rem",
                            color: "text.secondary",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {context.languagePicker(`main.crepe.stat.${key}`)}
                        </Typography>
                      </React.Fragment>
                    ))}
                  </Box>
                </Box>
              </Popper>
            </Box>
          </ClickAwayListener>
          )}
        </Box>
      )}
      {modalTree.open && (
        <Tree
          modalTree={modalTree}
          handleCloseModalTree={handleCloseModalTree}
        />
      )}
    </RouteField>
  );
}

export default CrepeEditor;
