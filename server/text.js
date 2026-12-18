const fs = require('fs');
const { isUtf8 } = require('buffer');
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

const decode = (data, encoding) => {
  if (nativeEncodings.has(encoding)) {
    return new TextDecoder(encoding, { fatal: true }).decode(data);
  }
  const text = iconv.decode(data, encoding === 'Big5' ? 'cp950' : encoding);
  if (text.includes('\uFFFD')) throw new Error('Invalid encoded text');
  return text;
};

const versionOf = (data) => createHash('sha256').update(data).digest('hex');

const detectEncoding = (data) => {
  if (data[0] === 0xff && data[1] === 0xfe) return 'UTF-16LE';
  if (data[0] === 0xfe && data[1] === 0xff) return 'UTF-16BE';
  if (isUtf8(data)) {
    if (data.includes(0x1b) && data.every((byte) => byte < 0x80)
        && (data.includes('\x1b$B') || data.includes('\x1b$@'))) {
      return 'ISO-2022-JP';
    }
    return 'UTF-8';
  }

  const { encoding } = jschardet.detect(data.subarray(0, 65536));
  if (encoding === 'GB2312' || encoding === 'GBK') return 'GB18030';
  return encodings.find((item) => item.toLowerCase() === encoding?.toLowerCase())
    ?? 'Windows-1252';
};

const readText = (filePath, requested) => {
  const data = fs.readFileSync(filePath);
  let encoding = requested ?? detectEncoding(data);
  if (!encodings.includes(encoding)) return { invalidEncoding: true };

  let text;
  try {
    text = decode(data, encoding);
  } catch (_) {
    if (requested) return { invalidEncoding: true };
    encoding = isUtf8(data) ? 'UTF-8' : 'Windows-1252';
    text = new TextDecoder(encoding).decode(data);
  }
  const bom = encoding === 'UTF-8' && data[0] === 0xef && data[1] === 0xbb && data[2] === 0xbf;
  return { text, encoding, encodings, bom, version: versionOf(data) };
};

const saveText = (filePath, text, version) => {
  if (version !== undefined && versionOf(fs.readFileSync(filePath)) !== version) {
    return { success: false };
  }
  fs.writeFileSync(filePath, text, 'utf-8');
  return { success: true, version: versionOf(text) };
};

const updateText = (filePath, diff) => {
  const data = fs.readFileSync(filePath);
  if (!isUtf8(data)) return { success: false };
  const origin = data.toString('utf-8');
  const text = applyPatch(origin, diff, { fuzzFactor: 0, autoConvertLineEndings: false });
  return text === false ? { success: false } : saveText(filePath, text);
};

module.exports = { encodings, readText, saveText, updateText };
