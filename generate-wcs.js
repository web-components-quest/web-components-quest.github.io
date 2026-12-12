/**
 * Generates `wcs.html`, a searchable inventory of JavaScript files and the
 * Web Components they register. Detection is static and intentionally avoids
 * executing repository code.
 *
 * Run from the repository root with `npm run generate:wcs`.
 */
const fs = require("fs");
const path = require("path");

const root = process.cwd();
const output = path.join(root, "wcs.html");
const ignoredDirectories = new Set([".git", "node_modules"]);

/**
 * Recursively collects JavaScript files below a directory.
 *
 * @param {string} directory Absolute directory to scan.
 * @param {string[]} [files=[]] Accumulator used during recursion.
 * @returns {string[]} Absolute paths of discovered JavaScript files.
 */
function walk(directory, files = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && !ignoredDirectories.has(entry.name)) {
      walk(path.join(directory, entry.name), files);
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      files.push(path.join(directory, entry.name));
    }
  }
  return files;
}

/**
 * Converts an absolute file path to a slash-separated repository path.
 *
 * @param {string} file Absolute file path.
 * @returns {string} Repository-relative path.
 */
function relative(file) {
  return path.relative(root, file).replace(/\\/g, "/");
}

/**
 * Finds the one-based source line containing a character offset.
 *
 * @param {string} source Complete source text.
 * @param {number} offset Zero-based character offset.
 * @returns {number} One-based line number.
 */
function lineAt(source, offset) {
  return source.slice(0, offset).split("\n").length;
}

/**
 * Finds the closing parenthesis paired with an opening parenthesis while
 * ignoring parentheses inside strings and comments.
 *
 * @param {string} source Complete JavaScript source.
 * @param {number} opening Offset of the opening parenthesis.
 * @returns {number} Closing-parenthesis offset, or `-1` when unmatched.
 */
function matchingParen(source, opening) {
  let depth = 0;
  let quote = "";
  let comment = "";
  for (let index = opening; index < source.length; index++) {
    const char = source[index];
    const next = source[index + 1];
    if (comment === "line") {
      if (char === "\n") comment = "";
      continue;
    }
    if (comment === "block") {
      if (char === "*" && next === "/") { comment = ""; index++; }
      continue;
    }
    if (quote) {
      if (char === "\\") { index++; continue; }
      if (char === quote) quote = "";
      continue;
    }
    if (char === "/" && next === "/") { comment = "line"; index++; continue; }
    if (char === "/" && next === "*") { comment = "block"; index++; continue; }
    if (char === '"' || char === "'" || char === "`") { quote = char; continue; }
    if (char === "(") depth++;
    if (char === ")" && --depth === 0) return index;
  }
  return -1;
}

/**
 * Extracts the first top-level argument from a JavaScript argument list.
 *
 * @param {string} text Text between a call's parentheses.
 * @returns {string} Trimmed first argument expression.
 */
function firstArgument(text) {
  let quote = "";
  let depth = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quote) {
      if (char === "\\") index++;
      else if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    else if ("({[".includes(char)) depth++;
    else if (")}]".includes(char)) depth--;
    else if (char === "," && depth === 0) return text.slice(0, index).trim();
  }
  return text.trim();
}

/**
 * Collects simple string-valued variable declarations for resolving element
 * names passed indirectly to `customElements.define()`.
 *
 * @param {string} source Complete JavaScript source.
 * @returns {Map<string, string>} Variable names mapped to literal values.
 */
function stringConstants(source) {
  const values = new Map();
  const expression = /\b(?:const|let|var)\s+([\w$]+)\s*=\s*(["'`])([^\n]*?)\2/g;
  for (const match of source.matchAll(expression)) {
    if (!match[3].includes("${")) values.set(match[1], match[3]);
  }
  return values;
}

/**
 * Resolves a registration-name expression to a static name when possible.
 *
 * @param {string} expression First `customElements.define()` argument.
 * @param {Map<string, string>} constants Known string constants.
 * @returns {{name: string, dynamic: boolean}} Resolution result.
 */
function resolveName(expression, constants) {
  const quoted = expression.match(/^(["'`])([^]*?)\1$/);
  if (quoted && !quoted[2].includes("${")) return { name: quoted[2], dynamic: false };
  if (constants.has(expression)) return { name: constants.get(expression), dynamic: false };
  return { name: expression || "unknown expression", dynamic: true };
}

/**
 * Returns sorted, unique capture values for every regular-expression match.
 *
 * @param {string} source Text to search.
 * @param {RegExp} expression Global regular expression.
 * @param {number} [group=1] Capture-group index to collect.
 * @returns {string[]} Sorted unique values.
 */
function uniqueMatches(source, expression, group = 1) {
  return [...new Set([...source.matchAll(expression)].map((match) => match[group]).filter(Boolean))].sort();
}

/**
 * Statically inspects one JavaScript file for registrations and common Web
 * Component API features.
 *
 * @param {string} file Absolute JavaScript file path.
 * @returns {{path: string, bytes: number, kind: string, definitions: Array, baseClasses: string[], lifecycle: string[], attributes: string[], events: string[], shadowDom: boolean}} File metadata used by the report.
 */
function inspect(file) {
  const source = fs.readFileSync(file, "utf8");
  const kind = file.endsWith(".min.js") ? "minified" : /\b(?:copy|decoy)\b/i.test(path.basename(file)) ? "copy/decoy" : /^(?:generate-|build-)/.test(path.basename(file)) ? "tooling" : "source";
  const constants = stringConstants(source);
  const definitions = [];
  const token = "customElements.define";
  let cursor = 0;
  while (kind !== "tooling" && (cursor = source.indexOf(token, cursor)) !== -1) {
    const opening = source.indexOf("(", cursor + token.length);
    if (opening === -1) break;
    const closing = matchingParen(source, opening);
    if (closing === -1) break;
    const expression = firstArgument(source.slice(opening + 1, closing));
    definitions.push({ ...resolveName(expression, constants), expression, line: lineAt(source, cursor) });
    cursor = closing + 1;
  }
  return {
    path: relative(file),
    bytes: Buffer.byteLength(source),
    kind,
    definitions,
    baseClasses: uniqueMatches(source, /\bclass\s+[\w$]*\s*extends\s+([\w$.]+)/g),
    lifecycle: uniqueMatches(source, /\b(connectedCallback|disconnectedCallback|adoptedCallback|attributeChangedCallback)\s*\(/g),
    attributes: uniqueMatches(source, /\b(?:getAttribute|hasAttribute|setAttribute|removeAttribute|toggleAttribute)\s*\(\s*["']([^"']+)["']/g),
    events: uniqueMatches(source, /(?:new\s+CustomEvent|dispatchEvent\s*\(\s*new\s+CustomEvent)\s*\(\s*["']([^"']+)["']/g),
    shadowDom: /\battachShadow\s*\(|\bshadowRoot\b|\badoptedStyleSheets\b/.test(source),
  };
}

/**
 * Escapes text for safe insertion into generated HTML.
 *
 * @param {*} value Value to escape.
 * @returns {string} HTML-safe text.
 */
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

/**
 * Renders detected values as an HTML list or an empty-state message.
 *
 * @param {string[]} values Values to render.
 * @param {string} [empty="None detected"] Empty-state label.
 * @returns {string} HTML fragment.
 */
function list(values, empty = "None detected") {
  return values.length ? `<ul>${values.map((value) => `<li><code>${escapeHtml(value)}</code></li>`).join("")}</ul>` : `<span class="muted">${empty}</span>`;
}

/**
 * Builds the complete searchable inventory document.
 *
 * @param {Array} files Inspected file metadata.
 * @returns {string} Complete HTML document.
 */
function render(files) {
  const definitions = files.flatMap((file) => file.definitions.map((definition) => ({ ...definition, file: file.path })));
  const staticDefinitions = definitions.filter((item) => !item.dynamic);
  const unique = new Set(staticDefinitions.map((item) => item.name));
  const cards = files.map((file, index) => {
    const definitionsHtml = file.definitions.length
      ? `<table><thead><tr><th>Element or expression</th><th>Line</th><th>Status</th></tr></thead><tbody>${file.definitions.map((item) => `<tr><td><code>${escapeHtml(item.dynamic ? item.expression : `<${item.name}>`)}</code></td><td>${item.line}</td><td>${item.dynamic ? "Dynamic/unresolved" : "Static"}</td></tr>`).join("")}</tbody></table>`
      : `<p class="muted">No <code>customElements.define()</code> calls detected.</p>`;
    const search = [file.path, ...file.definitions.flatMap((item) => [item.name, item.expression]), ...file.baseClasses, ...file.attributes, ...file.events].join(" ").toLowerCase();
    return `<article data-search="${escapeHtml(search)}" data-kind="${file.kind}" id="file-${index}"><h3><a href="./${encodeURI(file.path)}">${escapeHtml(file.path)}</a></h3><p class="meta"><span>${file.kind}</span><span>${file.bytes.toLocaleString()} bytes</span><span>${file.definitions.length} definition${file.definitions.length === 1 ? "" : "s"}</span><span>${file.shadowDom ? "Shadow DOM" : "No Shadow DOM detected"}</span></p><h4>Registrations</h4>${definitionsHtml}<details><summary>Detected API details</summary><div class="details"><section><h4>Base classes</h4>${list(file.baseClasses)}</section><section><h4>Lifecycle callbacks</h4>${list(file.lifecycle)}</section><section><h4>Literal attributes</h4>${list(file.attributes)}</section><section><h4>Custom events</h4>${list(file.events)}</section></div></details></article>`;
  }).join("\n");
  const elementRows = definitions.sort((a, b) => a.name.localeCompare(b.name)).map((item) => `<tr><td><code>${escapeHtml(item.dynamic ? item.expression : `<${item.name}>`)}</code></td><td><a href="#file-${files.findIndex((file) => file.path === item.file)}">${escapeHtml(item.file)}:${item.line}</a></td><td>${item.dynamic ? "Dynamic/unresolved" : "Static"}</td></tr>`).join("");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Web Components inventory</title>
<style>:root{color-scheme:dark;--bg:#101418;--panel:#182027;--line:#34434d;--text:#edf4f7;--muted:#a9b8bf;--accent:#68d6b4}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 system-ui,sans-serif}main{width:min(1120px,calc(100% - 2rem));margin:auto;padding:2rem 0 5rem}h1{font-size:clamp(2rem,5vw,4rem);margin:.2em 0}h2{margin-top:2.5rem}h3{overflow-wrap:anywhere}a{color:var(--accent)}code{font-family:ui-monospace,monospace;color:#baf5e3}.lede,.muted{color:var(--muted)}.summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.75rem}.summary div,article{background:var(--panel);border:1px solid var(--line);border-radius:.65rem}.summary div{padding:1rem}.summary strong{display:block;font-size:1.8rem}.controls{position:sticky;top:0;z-index:2;display:flex;gap:.75rem;padding:.75rem 0;background:var(--bg)}input,select{width:100%;padding:.7rem;border:1px solid var(--line);border-radius:.35rem;background:var(--panel);color:var(--text)}select{max-width:200px}article{padding:1rem 1.25rem;margin:1rem 0}.meta{display:flex;flex-wrap:wrap;gap:.45rem}.meta span{background:#243039;padding:.2rem .5rem;border-radius:1rem;font-size:.85rem}.details{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1rem}table{width:100%;border-collapse:collapse;display:block;overflow-x:auto}th,td{text-align:left;padding:.55rem;border-bottom:1px solid var(--line)}th{color:var(--muted)}[hidden]{display:none!important}</style></head>
<body><main><header><p class="lede">Generated repository documentation</p><h1>Web Components inventory</h1><p class="lede">Every JavaScript file is included, including tooling, minified bundles, copies, and files with no detected registrations. Detection is static; computed names are shown as unresolved expressions.</p></header>
<section class="summary" aria-label="Summary"><div><strong>${files.length}</strong>JS files</div><div><strong>${definitions.length}</strong>registrations</div><div><strong>${unique.size}</strong>unique static tags</div><div><strong>${definitions.filter((item) => item.dynamic).length}</strong>dynamic names</div></section>
<section><h2>Element index</h2><table><thead><tr><th>Element or expression</th><th>Source</th><th>Status</th></tr></thead><tbody>${elementRows || `<tr><td colspan="3">No registrations detected</td></tr>`}</tbody></table></section>
<section><h2>JavaScript file inventory</h2><div class="controls"><input id="search" type="search" placeholder="Filter by file, tag, attribute, event…" aria-label="Filter inventory"><select id="kind" aria-label="Filter by file type"><option value="">All file types</option><option>source</option><option>minified</option><option>copy/decoy</option><option>tooling</option></select></div><p id="result-count" class="muted"></p>${cards}</section>
</main><script>const articles=[...document.querySelectorAll("article")],search=document.querySelector("#search"),kind=document.querySelector("#kind"),count=document.querySelector("#result-count");function filter(){const term=search.value.trim().toLowerCase();let visible=0;for(const article of articles){const show=(!term||article.dataset.search.includes(term))&&(!kind.value||article.dataset.kind===kind.value);article.hidden=!show;if(show)visible++}count.textContent=visible+" of "+articles.length+" files shown"}search.addEventListener("input",filter);kind.addEventListener("change",filter);filter();</script></body></html>`;
}

/**
 * Scans the repository and writes the generated inventory to `wcs.html`.
 *
 * @returns {void}
 */
function run() {
  const files = walk(root).sort((a, b) => relative(a).localeCompare(relative(b))).map(inspect);
  fs.writeFileSync(output, render(files), "utf8");
  console.log(`Generated wcs.html from ${files.length} JavaScript files.`);
}

run();
