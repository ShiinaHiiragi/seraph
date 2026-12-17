import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { foldGutter, HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import GlobalContext, { editorSelector, request } from "./constants";

const editorHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "var(--joy-palette-primary-500)" },
  { tag: [tags.string, tags.regexp], color: "var(--joy-palette-success-500)" },
  { tag: [tags.number, tags.bool, tags.null], color: "var(--joy-palette-warning-500)" },
  { tag: tags.comment, color: "var(--joy-palette-text-tertiary)" },
  { tag: tags.function(tags.variableName), color: "var(--joy-palette-primary-softColor)" },
  { tag: [tags.operator, tags.punctuation], color: "var(--joy-palette-text-secondary)" }
]);

export const codeHighlight = syntaxHighlighting(editorHighlight);
export const toSVG = (Icon) => renderToStaticMarkup(React.createElement(Icon));

const foldIcon = toSVG(ExpandMoreRoundedIcon);
const unfoldIcon = toSVG(ChevronRightRoundedIcon);

export const codeFoldGutter = foldGutter({
  markerDOM: (open) => {
    const marker = document.createElement("span");
    marker.innerHTML = open ? foldIcon : unfoldIcon;
    return marker;
  }
});

export const useEditorStyle = (type) => {
  const { style, setStyle } = React.useContext(GlobalContext);
  const css = style[type];

  React.useEffect(() => {
    if (css === null) {
      request(`GET/utility/${type}/style`).then(({ style }) => {
        setStyle((current) => current[type] === null
          ? { ...current, [type]: style }
          : current
        );
      });
    } else if (css) {
      const element = document.createElement("style");
      element.textContent = `${editorSelector[type]} {\n${css}\n}`;
      document.head.appendChild(element);
      return () => element.remove();
    }
  }, [type, css, setStyle]);
};

const matchShortcut = (shortcut, event) => {
  if (!shortcut) {
    return false;
  }
  const parts = shortcut.split("-");
  const key = parts[parts.length - 1];
  const modifiers = parts.slice(0, -1);
  return (
    modifiers.includes("Mod") === (event.ctrlKey || event.metaKey) &&
    modifiers.includes("Alt") === event.altKey &&
    modifiers.includes("Shift") === event.shiftKey &&
    event.key.toLowerCase() === key.toLowerCase()
  );
};

export const useEditorShortcuts = (
  shortcut,
  handleToggleReadOnly,
  handleDownload,
  buttonSaveRef,
  handleToggleWrap
) => {
  React.useEffect(() => {
    const handler = (event) => {
      if (matchShortcut(shortcut.edit, event)) {
        event.preventDefault();
        handleToggleReadOnly();
      }
      if (matchShortcut(shortcut.download, event)) {
        event.preventDefault();
        handleDownload();
      }
      if (matchShortcut(shortcut.save, event)) {
        event.preventDefault();
        buttonSaveRef.current?.click();
      }
      if (handleToggleWrap && matchShortcut(shortcut.wrap, event)) {
        event.preventDefault();
        if (!event.repeat) {
          handleToggleWrap();
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [
    shortcut.save,
    shortcut.edit,
    shortcut.download,
    shortcut.wrap,
    handleDownload,
    handleToggleReadOnly,
    handleToggleWrap,
    buttonSaveRef
  ]);
};
