import { createPatch } from "diff";

export const getFormat = (defaults, file = {}, reopened = false) => {
  const defaultEncoding = file.encodings?.length === 1 ? file.encodings[0] : defaults.encoding;
  const { text = "", encoding = defaultEncoding, bom = false, version } = file;
  const first = text.match(/\r\n?|\n/)?.[0] ?? (defaults.crlf === "CRLF" ? "\r\n" : "\n");
  const mixed = first === "\r\n"
    ? /\r(?!\n)|(^|[^\r])\n/.test(text)
    : first === "\n" ? text.includes("\r") : text.includes("\n");
  const ending = mixed ? "Mixed" : first === "\r\n" ? "CRLF" : first === "\r" ? "CR" : "LF";
  return {
    encoding,
    defaultEncoding,
    encodings: file.encodings ?? [encoding],
    bom,
    originalBom: bom,
    version,
    ending,
    originalEnding: ending,
    first,
    manual: reopened || encoding !== defaultEncoding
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
  const saved = getFormat({ encoding: format.defaultEncoding, crlf: format.ending }, {
    text,
    version,
    bom: format.defaultEncoding === "UTF-8" && format.bom,
    encodings: encodings ?? format.encodings
  }, format.manual);
  if (!/[\r\n]/.test(text) && format.ending !== "Mixed") {
    saved.ending = saved.originalEnding = format.ending;
  }
  return saved;
};

export const textRequest = (editor, params, format, origin, text, create, rewrite) => {
  const encoding = format.defaultEncoding;
  const content = encoding === "UTF-8" ? withBom(text, format) : text;
  if (create || rewrite || format.encoding !== encoding || formatChanged(format)) {
    return [`POST/utility/${editor}/save`, {
      ...params,
      create,
      encoding,
      text: content,
      version: create || rewrite ? undefined : format.version
    }];
  }
  return [`POST/utility/${editor}/update`, {
    ...params,
    encoding,
    diff: createPatch(params.filename, withBom(origin, format), content)
  }];
};

export const confirmConversion = (context, encoding, handleAction) => {
  context.setModalReconfirm({
    open: true,
    caption: context.languagePicker("modal.reconfirm.caption.overwriteEncoding").format(encoding),
    handleAction
  });
};
