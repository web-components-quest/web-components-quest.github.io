/**
 * Generates `customElements/define/index.html`, a table of every
 * `index.html` in the subfolders of `customElements/define`, with the
 * number of files in that folder (subfolders included) and the date the
 * newest of them was last modified.
 *
 * A static host cannot list folders, so the page is generated: run it
 * again after adding or changing a demo, from the repository root, with
 * `npm run generate:define-index`.
 */
const fs = require("fs");
const path = require("path");

const root = path.join(process.cwd(), "customElements", "define");
const output = path.join(root, "index.html");
const ignored = (name) => name.startsWith(".") || name === "node_modules";

/**
 * Collects every file below a folder, skipping dot names and node_modules.
 *
 * @param {string} directory Absolute folder to scan.
 * @param {string[]} [files=[]] Accumulator used during recursion.
 * @returns {string[]} Absolute file paths.
 */
function walk(directory, files = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (ignored(entry.name)) continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

/**
 * Escapes text for use in HTML content and attribute values.
 *
 * @param {string} text Raw text.
 * @returns {string} Escaped text.
 */
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const allFiles = walk(root);
const pages = allFiles
  .filter((file) => path.basename(file) === "index.html" && path.dirname(file) !== root)
  .map((file) => {
    const folder = path.dirname(file);
    const files = allFiles.filter((f) => f.startsWith(folder + path.sep));
    const updated = new Date(Math.max(...files.map((f) => fs.statSync(f).mtimeMs)));
    return {
      href: path.relative(root, file).replace(/\\/g, "/"),
      count: files.length,
      updated: updated.toISOString().slice(0, 10),
    };
  })
  .sort((a, b) => a.href.localeCompare(b.href, "en", { sensitivity: "base" }));

const rows = pages
  .map(
    ({ href, count, updated }) =>
      `<tr><td><a href="${escapeHtml(href)}">${escapeHtml(href)}</a></td><td data-value="${count}">${count}</td><td>${updated}</td></tr>`
  )
  .join("\n");

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>customElements/define demos</title>
<style>:root{color-scheme:dark;--bg:#101418;--panel:#182027;--line:#34434d;--text:#edf4f7;--muted:#a9b8bf;--accent:#68d6b4}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 system-ui,sans-serif}main{width:min(900px,calc(100% - 2rem));margin:auto;padding:2rem 0 5rem}h1{font-size:clamp(1.8rem,4vw,3rem);margin:.2em 0}a{color:var(--accent)}.lede{color:var(--muted)}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:.55rem;border-bottom:1px solid var(--line)}th{color:var(--muted);cursor:pointer;user-select:none;white-space:nowrap}th[aria-sort=ascending]::after{content:" ▲"}th[aria-sort=descending]::after{content:" ▼"}td:nth-child(2),th:nth-child(2){text-align:right}tbody tr:hover{background:var(--panel)}</style></head>
<body><main><header><h1>customElements/define demos</h1><p class="lede">Every <code>index.html</code> in a subfolder: ${pages.length} pages. Files counts the folder and its subfolders; Last updated is the newest file in it. Click a column heading to sort. Generated ${new Date().toISOString().slice(0, 10)} by <code>npm run generate:define-index</code>.</p></header>
<table><thead><tr><th scope="col" aria-sort="ascending">Page</th><th scope="col">Files</th><th scope="col">Last updated</th></tr></thead><tbody>
${rows}
</tbody></table></main>
<script>const tbody=document.querySelector("tbody");document.querySelectorAll("th").forEach((th,column)=>th.addEventListener("click",()=>{const current=th.getAttribute("aria-sort"),ascending=current?current!=="ascending":column===0;document.querySelectorAll("th").forEach(other=>other.removeAttribute("aria-sort"));th.setAttribute("aria-sort",ascending?"ascending":"descending");const value=row=>{const cell=row.cells[column];return cell.dataset.value?Number(cell.dataset.value):cell.textContent.toLowerCase()};tbody.append(...[...tbody.rows].sort((a,b)=>(value(a)>value(b)?1:value(a)<value(b)?-1:0)*(ascending?1:-1)))}));</script></body></html>
`;

fs.writeFileSync(output, html);
console.log(`Wrote ${path.relative(process.cwd(), output)} with ${pages.length} pages`);
