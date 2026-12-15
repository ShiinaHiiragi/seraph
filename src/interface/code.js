import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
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
