const fs = require('fs');
const { isAscii, isUtf8 } = require('buffer');
const { createHash } = require('crypto');
const { applyPatch } = require('diff');
const iconv = require('iconv-lite');
const jschardet = require('jschardet');

const encodings = [
  'UTF-8', 'UTF-16LE', 'UTF-16BE',
  'GB18030', 'GBK', 'GB2312', 'Big5', 'Big5-HKSCS',
  'Shift_JIS', 'EUC-JP', 'ISO-2022-JP', 'EUC-KR',
  'ASCII', 'Windows-1252', 'ISO-8859-1', 'Mac Roman',
  'Windows-874', 'Windows-1250', 'Windows-1251', 'Windows-1253',
  'Windows-1254', 'Windows-1255', 'Windows-1256', 'Windows-1257', 'Windows-1258',
  'ISO-8859-2', 'ISO-8859-3', 'ISO-8859-4', 'ISO-8859-5', 'ISO-8859-6',
  'ISO-8859-7', 'ISO-8859-8', 'ISO-8859-9', 'ISO-8859-10', 'ISO-8859-11',
  'ISO-8859-13', 'ISO-8859-14', 'ISO-8859-15', 'ISO-8859-16',
  'KOI8-R', 'KOI8-U', 'KOI8-RU', 'KOI8-T',
  'CP437', 'CP737', 'CP775', 'CP850', 'CP852', 'CP855', 'CP857', 'CP858',
  'CP860', 'CP861', 'CP862', 'CP863', 'CP864', 'CP865', 'CP866', 'CP869', 'CP1125',
  'Mac Cyrillic', 'Mac Greek', 'Mac Turkish', 'Mac Iceland', 'Mac Croatian',
  'TIS-620', 'VISCII', 'TCVN', 'ARMSCII-8'
];

const nativeEncodings = new Set([
  'UTF-8', 'UTF-16LE', 'UTF-16BE', 'GB18030', 'Shift_JIS', 'EUC-JP',
  'ISO-2022-JP', 'EUC-KR', 'Windows-1252'
]);

const codec = (encoding) => encoding === 'Big5' ? 'cp950' : encoding;

const decode = (data, encoding, ignoreBOM = false) => {
  if (nativeEncodings.has(encoding)) {
    return new TextDecoder(encoding, { fatal: true, ignoreBOM }).decode(data);
  }
  const text = iconv.decode(data, codec(encoding));
  if (text.includes('\uFFFD')) throw new Error('Invalid encoded text');
  return text;
};

const versionOf = (data) => createHash('sha256').update(data).digest('hex');

const detectEncoding = (data, preferred) => {
  if (!data.length) return preferred;
  if (data[0] === 0xff && data[1] === 0xfe) return 'UTF-16LE';
  if (data[0] === 0xfe && data[1] === 0xff) return 'UTF-16BE';
  if (isUtf8(data)) {
    if (data.includes(0x1b) && isAscii(data)
        && (data.includes('\x1b$B') || data.includes('\x1b$@'))) {
      return 'ISO-2022-JP';
    }
    if (preferred !== 'UTF-8' && !preferred.startsWith('UTF-16') && isAscii(data)) {
      return preferred;
    }
    return 'UTF-8';
  }

  const { encoding } = jschardet.detect(data.subarray(0, 65536));
  if (encoding === 'GB2312' || encoding === 'GBK') {
    return preferred === 'GB2312' || preferred === 'GBK' ? preferred : 'GB18030';
  }
  return encodings.find((item) => item.toLowerCase() === encoding?.toLowerCase())
    ?? (preferred.startsWith('UTF-') ? 'Windows-1252' : preferred);
};

const readText = (filePath, requested, preferred) => {
  const data = fs.readFileSync(filePath);
  const hare = /\.hare$/i.test(filePath);
  const choices = hare ? ['UTF-8'] : encodings;
  if (hare) requested ??= 'UTF-8';
  let encoding = requested ?? detectEncoding(data, encodings.includes(preferred) ? preferred : 'UTF-8');
  if (!choices.includes(encoding)) return { invalidEncoding: true };

  let text;
  try {
    text = decode(data, encoding);
  } catch (_) {
    if (requested) return { invalidEncoding: true };
    encoding = isUtf8(data) ? 'UTF-8' : 'Windows-1252';
    text = new TextDecoder(encoding).decode(data);
  }
  const bom = encoding === 'UTF-8' && data[0] === 0xef && data[1] === 0xbb && data[2] === 0xbf;
  return { text, encoding, encodings: choices, bom, version: versionOf(data) };
};

const saveText = (filePath, text, version, encoding = 'UTF-8') => {
  if (version !== undefined && versionOf(fs.readFileSync(filePath)) !== version) {
    return { success: false };
  }
  if (!encodings.includes(encoding) || typeof text !== 'string') {
    return { success: false, invalidEncoding: true };
  }
  let data;
  try {
    data = iconv.encode(text, codec(encoding), { addBOM: encoding.startsWith('UTF-16') });
    if (decode(data, encoding, encoding === 'UTF-8') !== text) {
      return { success: false, invalidEncoding: true };
    }
  } catch (_) {
    return { success: false, invalidEncoding: true };
  }
  fs.writeFileSync(filePath, data);
  return { success: true, version: versionOf(data) };
};

const updateText = (filePath, diff, encoding = 'UTF-8') => {
  const data = fs.readFileSync(filePath);
  if (!encodings.includes(encoding)) return { success: false, invalidEncoding: true };
  let origin;
  try {
    origin = decode(data, encoding, encoding === 'UTF-8');
  } catch (_) {
    return { success: false };
  }
  const text = applyPatch(origin, diff, { fuzzFactor: 0, autoConvertLineEndings: false });
  return text === false ? { success: false } : saveText(filePath, text, undefined, encoding);
};

module.exports = { encodings, readText, saveText, updateText };
