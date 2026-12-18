import { encodePath } from "./constants";

const codeExtensions = new Set(`
  c h ino cpp c++ cc cxx hpp h++ hh hxx cql css go handlebars hbs java
  js mjs cjs j2 jinja jinja2 json jsonc json5 jsonl map jsx less liquid php php3
  php4 php5 php7 phtml pls bzl py pyw pyi rs sass scss sql tsx ts mts cts wat
  wast xml xsl xsd svg yaml yml dyalog apl asc asn asn1 b bf cob cpy cs clj cljc
  cljx cljs gss cmake coffee cl lisp el cyp cypher pyx pxd pxi cr d dart diff
  patch dtd dylan dyl intr ecl edn e elm erl factor forth fth 4th f for f77 f90
  f95 fs s feature groovy gradle hs hx hxml pro jsonld jl kt kts ls lua mrc m
  nb wl wls mo mps mbox nsh nsi nt nq mm ml mli mll mly oz p pas pl pm pig ps1
  psd1 psm1 properties ini in proto pug jade pp q r spec rb sas scala scm ss sh
  ksh bash zsh fish siv sieve st sml fun smackspec rq sparql nut styl swift text
  ltx tex v sv svh tcl textile toml ttcn ttcn3 ttcnpp cfg ttl webidl vb vbs vtl
  vhd vhdl xy xquery xq xqm xqy ys z80 mscgen mscin msc xu msgenny vue svelte
  astro bat cmd conf env gitignore gitattributes editorconfig
  lean hlean thy coq agda lagda agda-lib idr lidr ipkg fst fsti dfy bpl why mlw
  pvs miz tla smt smt2 z3 tptp tstp ax fof tff thf cnf dimacs
`.trim().split(/\s+/));

const codeFilenames = new Set([
  "README", "Dockerfile", "Makefile", "CMakeLists.txt", "Jenkinsfile", "Gemfile",
  "Rakefile", "PKGBUILD", "BUCK", "BUILD", ".bashrc", ".zshrc", ".profile",
  "lean-toolchain", "ROOT", "ROOTS", "_CoqProject", "_RocqProject"
]);

const binaryTypes = new Set([
  "application/octet-stream", "application/pdf", "application/wasm",
  "application/zip", "application/gzip", "application/x-gzip", "application/x-tar",
  "application/x-7z-compressed", "application/vnd.rar", "application/x-rar-compressed",
  "application/x-bzip", "application/x-bzip2", "application/x-xz", "application/zstd",
  "application/java-archive", "application/java-vm", "application/vnd.android.package-archive",
  "application/x-msdownload", "application/x-executable", "application/x-shockwave-flash",
  "application/msword", "application/vnd.ms-excel", "application/vnd.ms-powerpoint",
  "application/vnd.ms-fontobject", "application/vnd.sqlite3", "application/x-sqlite3"
]);

export const filePath = (type, folderName, filename) =>
  `/${type}/${folderName ? encodePath(folderName) + "/" : ""}${encodeURIComponent(filename)}`;

export const fileRoute = (item, path) => {
  if (item.type === "directory") {
    return path;
  }
  const name = item.name.toLowerCase();
  if (/\.(html|htm|shtml|xhtml|xht)$/.test(name)) {
    return null;
  }
  if (name.endsWith(".hare")) {
    return `/card${path}`;
  }
  if (name.endsWith(".md") || item.type === "text/markdown") {
    return `/crepe${path}`;
  }
  if (
    item.type.startsWith("text/")
      || codeFilenames.has(item.name)
      || (name.includes(".") && codeExtensions.has(name.slice(name.lastIndexOf(".") + 1)))
  ) {
    return `/code${path}`;
  }
  return null;
};

export const canOpenWithCode = (item) => {
  const { type, size, name } = item;
  if (type === "directory" || size > 16 * 1024 * 1024) {
    return false;
  }
  if (
    (type === "video/mp2t" && /\.ts$/i.test(name))
      || (type === "image/svg+xml" && !/\.svgz$/i.test(name))
      || type === "audio/x-mpegurl"
  ) {
    return true;
  }
  return !binaryTypes.has(type)
    && !/^(image|audio|video|font)\//.test(type)
    && !type.endsWith("+zip")
    && !/^application\/vnd\.(openxmlformats-officedocument|oasis\.opendocument|ms-(word|excel|powerpoint))\./.test(type);
};
