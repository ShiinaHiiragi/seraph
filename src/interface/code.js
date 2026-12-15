import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { foldGutter, HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";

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
