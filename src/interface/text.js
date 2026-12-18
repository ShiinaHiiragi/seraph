import { createPatch } from "diff";

export const getFormat = (file = {}, reopened = false) => {
  const { text = "", encoding = "UTF-8", bom = false, version } = file;
  const first = text.match(/\r\n?|\n/)?.[0] ?? "\n";
  const mixed = first === "\r\n"
    ? /\r(?!\n)|(^|[^\r])\n/.test(text)
    : first === "\n" ? text.includes("\r") : text.includes("\n");
  const ending = mixed ? "Mixed" : first === "\r\n" ? "CRLF" : first === "\r" ? "CR" : "LF";
  return {
    encoding,
    encodings: file.encodings ?? [encoding],
    bom,
    originalBom: bom,
    version,
    ending,
    originalEnding: ending,
    first,
    manual: reopened || encoding !== "UTF-8"
  };
};

export const formatChanged = (format) =>
  format.ending !== format.originalEnding || format.bom !== format.originalBom;

export const lineBreak = (format) => {
  if (format.ending === "Mixed") return format.first;
  if (format.ending === "CR") return "\r";
  return format.ending === "CRLF" ? "\r\n" : "\n";
};

export const formatText = (text, format, edited) =>
  edited || format.ending !== format.originalEnding
    ? text.replace(/\r\n?|\n/g, lineBreak(format))
    : text;

export const withBom = (text, format) => format.bom ? "\uFEFF" + text : text;

export const savedFormat = (format, text, { version, encodings }) => {
  const saved = getFormat({
    text,
    version,
    bom: format.bom,
    encodings: encodings ?? format.encodings
  }, format.manual);
  if (!/[\r\n]/.test(text) && format.ending !== "Mixed") {
    saved.ending = saved.originalEnding = format.ending;
  }
  return saved;
};

export const textRequest = (editor, params, format, origin, text, create, rewrite) => {
  const content = withBom(text, format);
  if (create || rewrite || format.encoding !== "UTF-8" || formatChanged(format)) {
    return [`POST/utility/${editor}/save`, {
      ...params,
      create,
      text: content,
      version: create || rewrite ? undefined : format.version
    }];
  }
  return [`POST/utility/${editor}/update`, {
    ...params,
    diff: createPatch(params.filename, withBom(origin, format), content)
  }];
};

export const confirmConversion = (setModalReconfirm, encoding, handleAction) => {
  setModalReconfirm({
    open: true,
    caption: `将文件从 ${encoding} 转换为 UTF-8 并覆盖原文件？`,
    handleAction
  });
};
