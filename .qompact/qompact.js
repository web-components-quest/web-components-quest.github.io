// # qompact: preprocess + minify the sources listed in a folder's build-sources.json
//
// A tool copied by hand into every repo that uses it: keep this file, terser-small.json, README.md and
// qompact.test.js identical everywhere and put repo settings in package.json (see "Repo settings").
// Bump VERSION when you change it, so an old copy is easy to spot.
//
// ## Usage
//   node .qompact/qompact.js            from the repo root: build every folder listed in package.json "qompact".folders
//   node ../../../.qompact/qompact.js   from inside a folder with a build-sources.json: build only that folder
//   node .qompact/qompact.js customElements/define/card-games    build that folder
//   node .qompact/qompact.js customElements/define               a folder without build-sources.json builds
//                                              each direct subfolder that has one (several folders allowed)
//   node .qompact/qompact.js customElements/define/card-games/playing-card.js   a file builds the nearest
//                                              folder up that has a build-sources.json, else the package.json folders
//                                              (the VS Code build task passes the open file this way)
//   node .qompact/qompact.js --watch [folder ...]                  build, then rebuild on every save; Ctrl-C stops
//   node .qompact/qompact.js --force [folder ...]                  ignore the cache, minify every output again
//   node .qompact/qompact.js --preamble="//my text" [folder ...]   first comment line of every minified output
//   node .qompact/qompact.js --dropconsole [folder ...]            remove console.* calls from every minified output
//   node .qompact/qompact.js --no-dropconsole [folder ...]         keep them (also --dropconsole=false)
//   node .qompact/qompact.js --version                             print the version of this copy
//   const { build } = require("<path to>/.qompact/qompact.js"); await build(folder);   from another script
//   await build(folder, { preamble: "//my text", dropconsole: false, force: true });
//
// ## Repo settings: package.json next to the .qompact folder
//   "qompact": {
//     "folders": ["customElements/define"],    built when no folder is given and the current folder has
//                                               no build-sources.json; relative to the repo root
//     "preamble": "//my text",                 the base preamble for every minified output; any other
//                                               preamble setting overrules it
//     "minifyAll": true,                       a folder without build-sources.json minifies each x.js to x.min.js,
//                                               and folders are searched at every depth, not only direct subfolders
//     "exclude": ["**/old/**", "lib/x.js"]     minifyAll skips these files and folders (globs relative to the
//                                               repo root: * ? and **); dot names, node_modules and *.min.js always
//   }
//
// ## Speed
//   - Cache: an output whose preprocessed source, Terser settings and Terser version did not change, and whose
//     file was not edited, is not minified again. Stored in node_modules/.cache/qompact.json;
//     --force or deleting that file clears it.
//   - Outputs (of all folders) are minified in parallel worker threads; a single output runs on the main thread.
//   - --watch keeps Node and Terser warm and only rebuilds the folders whose source, INCLUDE files,
//     transform modules, build-sources.json or Terser options files changed.
//   - A file is only written when its contents changed.
//
// ## build-sources.json (all paths relative to the folder holding it)
//   {
//     "terser": { "compress": { "passes": 2 } },    optional Terser settings for all minified outputs; overrules
//                                                   the settings in terser-small.json next to this script.
//                                                   Only list the settings that differ: objects merge per setting,
//                                                   arrays and other values replace. A string instead of an
//                                                   object names a Terser options file, merged the same way.
//     "preamble": "//my text",                      optional first comment line for all minified outputs;
//                                                   overrules the preamble from package.json and the Terser layers,
//                                                   "" removes it
//     "dropconsole": true,                          optional: remove (true) or keep (false) console.* calls in all
//                                                   minified outputs; overrules compress.drop_console in the Terser
//                                                   options file. Can also be set per output.
//     "sources": {
//       "source.js": [                              one source, any number of outputs
//         {
//           "file": "source.min.js",                output file (required)
//           "preamble": "//other text",             optional preamble for this output only
//           "gziptarget": 9,                        optional gzip size target in kB, only reported
//           "minify": true,                         minify with Terser
//           "terser": { "mangle": false },          optional Terser settings (or options file) for this output
//                                                   only; overrules the "terser" section above
//           "include": true,                        expand // INCLUDE:file lines (nested, relative to the including file)
//           "uncomment": ["UNCOMMENT_FULL"],        turn "// UNCOMMENT_FULL: code" lines into code
//           "removemarkers": ["WITH_SHADOWDOM"],    drop every line containing one of these strings
//           "replace": [["===", "=="]],             literal text replacements, applied in order; they also
//                                                   change strings and comments
//           "replace__": true,                      rename every name starting with __ (__state, this.__render)
//                                                   to a short unique $name ($0, $1 …), in code, strings and
//                                                   comments alike; Terser does not shorten property names.
//                                                   Names ending in __ (__proto__) are kept. Warns when such a
//                                                   name sits in a template literal or an HTML string.
//           "transform": "./my.transform.js"        a module (or a list of modules, run in order) exporting
//                                                   (source, { file, output, root }) => string | Promise<string>
//         }
//       ]
//     }
//   }
//   Omitted options are off.
//   Steps run in this order: include, uncomment, removemarkers, replace, replace__, transform, minify.
//
// ## Imports and Setup
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { gzipSync } = require("node:zlib");
const { Worker, isMainThread, parentPort, workerData } = require("node:worker_threads");
// Terser is loaded only when something needs minifying (fully cached runs skip it)

const VERSION = "2026.12.27";
const MIN_NODE = 20; // recursive fs.watch on Linux, os.availableParallelism

const SOURCES_FILE = "build-sources.json";
const TERSER_FILE = path.join(__dirname, "terser-small.json");
const REPO_ROOT = path.join(__dirname, "..");
const PACKAGE_FILE = path.join(REPO_ROOT, "package.json");
const CACHE_FILE = path.join(REPO_ROOT, "node_modules", ".cache", "qompact.json");
const WORKER_FLAG = "qompact worker";

// ANSI colors are on by default. Not tested with process.stdout.isTTY: under nodemon / npx
// the output is piped, so isTTY is undefined although the terminal shows colors fine.
// Set the NO_COLOR environment variable to get plain text (for log files).
const color = !("NO_COLOR" in process.env);
const reset = color ? "\x1b[39m" : "";      // default text color
const yellow = color ? "\x1b[93m" : "";     // warning text color
const green = color ? "\x1b[92m" : "";      // success text color
const red = color ? "\x1b[91m" : "";        // error text color
const blue = color ? "\x1b[94m" : "";       // info text color
const gray = color ? "\x1b[90m" : "";       // cached output

/**
 * The "qompact" settings in the repo's package.json: { folders: absolute paths, preamble }.
 * No package.json or no "qompact" key gives { folders: [] }; an unreadable package.json stops the build.
 */
function repoSettings(packageFile = PACKAGE_FILE) {
    if (!fs.existsSync(packageFile)) return { folders: [] };
    const settings = readJSON(packageFile).qompact ?? {};
    const result = {
        folders: [settings.folders ?? []].flat().map(folder => path.resolve(path.dirname(packageFile), folder)),
        preamble: settings.preamble
    };
    if (toBoolean(settings.minifyAll)) {
        result.minifyAll = true;
        result.exclude = [settings.exclude ?? []].flat();
        result.root = path.dirname(path.resolve(packageFile));
    }
    return result;
}

// ## minifyAll: every x.js in a folder without build-sources.json becomes x.min.js
// A glob relative to the repo root: * within one path segment, ** across segments, ? one character.
function globToRegExp(glob) {
    let pattern = "";
    for (let i = 0; i < glob.length; i++) {
        const char = glob[i];
        if (char === "*" && glob[i + 1] === "*") {
            i++;
            if (glob[i + 1] === "/") {
                i++;
                pattern += "(?:.*/)?"; // **/ also matches no folder at all
            } else pattern += ".*";
        } else if (char === "*") pattern += "[^/]*";
        else if (char === "?") pattern += "[^/]";
        else pattern += char.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
    return new RegExp(`^${pattern}$`, process.platform === "win32" ? "i" : "");
}

/** True when minifyAll skips this file or folder: dot names, node_modules, *.min.js and the "exclude" globs. */
function isExcluded(file, settings) {
    const name = path.basename(file);
    if (name.startsWith(".") || name === "node_modules" || name.endsWith(".min.js")) return true;
    const relative = path.relative(settings.root ?? REPO_ROOT, path.resolve(file)).split(path.sep).join("/");
    return (settings.excludePatterns ??= (settings.exclude ?? []).map(globToRegExp)).some(re => re.test(relative));
}

/** The build-sources.json minifyAll uses for a folder without one: { sources: { "x.js": [{ file: "x.min.js", minify: true }] } }; null when it has no such files. */
function autoConfig(dir, settings) {
    if (!settings?.minifyAll || isExcluded(dir, settings)) return null;
    const sources = {};
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }))
        if (entry.isFile() && entry.name.endsWith(".js") && !isExcluded(path.join(dir, entry.name), settings))
            sources[entry.name] = [{ file: entry.name.slice(0, -".js".length) + ".min.js", minify: true }];
    return Object.keys(sources).length ? { sources } : null;
}

// The build-sources.json of a folder (in the folder itself or its .vscode subfolder); null when there is none
function findConfigFile(dir) {
    const root = path.resolve(dir);
    for (const file of [path.join(root, SOURCES_FILE), path.join(root, ".vscode", SOURCES_FILE)])
        if (fs.existsSync(file)) return file;
    return null;
}

/**
 * The folder to build for a file argument (the VS Code build task passes ${file}): the nearest folder up
 * from the file that has a build-sources.json; with minifyAll the file's own folder when minifyAll builds it.
 * null when there is none.
 */
function folderForFile(file, settings = repoSettings()) {
    const own = path.dirname(path.resolve(file));
    if (!findConfigFile(own) && autoConfig(own, settings)?.sources[path.basename(file)]) return own;
    for (let dir = own; ; dir = path.dirname(dir)) {
        if (findConfigFile(dir)) return dir;
        if (path.dirname(dir) === dir) return null;
    }
}

/**
 * The folders to build for dir: dir itself when it has a build-sources.json, else its direct subfolders that have one.
 * With minifyAll: every folder under dir (dir included) that has a build-sources.json or .js files to minify;
 * a folder with a build-sources.json decides for itself, its subfolders are not searched.
 */
function findBuildFolders(dir, settings = repoSettings()) {
    const root = path.resolve(dir);
    if (!fs.existsSync(root)) throw new Error(`Folder not found: ${root}`);
    if (findConfigFile(root)) return [root];
    if (settings.minifyAll) {
        const found = [];
        const walk = folder => {
            if (findConfigFile(folder)) return void found.push(folder);
            if (isExcluded(folder, settings)) return;
            if (autoConfig(folder, settings)) found.push(folder);
            for (const entry of fs.readdirSync(folder, { withFileTypes: true }))
                if (entry.isDirectory()) walk(path.join(folder, entry.name));
        };
        walk(root);
        if (!found.length) throw new Error(`No ${SOURCES_FILE} and no .js files to minify in ${root} or its subfolders`);
        return found.sort();
    }
    const folders = fs.readdirSync(root, { withFileTypes: true })
        .filter(entry => entry.isDirectory())
        .map(entry => path.join(root, entry.name))
        .filter(folder => findConfigFile(folder))
        .sort();
    if (!folders.length) throw new Error(`No ${SOURCES_FILE} in ${root} or its subfolders`);
    return folders;
}

// Marker strings match literally (including suffixed variants). Empty lists remove nothing.
function removeMarkedLines(source, markers = []) {
    if (!markers.length) return source;
    return source.split(/\r?\n/).filter(line => !markers.some(marker => line.includes(marker))).join("\n");
}

// "// MARKER: statement" lines stay comments in the original source and become code in this output.
function uncommentMarker(source, marker) {
    const escaped = marker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return source.replace(new RegExp(`^(\\s*)// ${escaped}: ?`, "gm"), "$1");
}

// A whole name starting with __: court_pip__size does not count
const DUNDER = /(?<![\w$])__[\w$]+/g;

// "replace__": every name that starts with __ (code, strings and comments alike, so obj["__x"] stays in step)
// becomes one short unique name: $0, $1 … $z, $10 …, skipping names already in the source.
// Only a whole name counts: court_pip__size is kept, and so are __proto__-style names ending in __.
function replaceDunderNames(source) {
    const names = [...new Set(source.match(DUNDER) || [])].filter(name => !name.endsWith("__"));
    if (!names.length) return source;
    const used = new Set(source.match(/[\w$]+/g)), short = new Map();
    for (let i = 0; short.size < names.length; i++) {
        const name = "$" + i.toString(36);
        if (!used.has(name)) short.set(names[short.size], name);
    }
    return source.replace(DUNDER, name => short.get(name) ?? name);
}

/**
 * The string literals in source: [{ quote, text }], quote is ", ' or `. The text of a template literal
 * leaves out its ${ } expressions (a template inside one is a segment of its own). Comments are skipped.
 * A quick scanner for warnings, not a parser: a regex literal holding a quote can confuse it.
 */
function stringSegments(source) {
    const segments = [];
    const templates = []; // open template literals: { text, inText, braces }
    let braces = 0;       // { } depth in code
    for (let i = 0; i < source.length; i++) {
        const c = source[i], next = source[i + 1];
        const template = templates.at(-1);
        if (template?.inText) {
            if (c === "\\") template.text += c + (next ?? ""), i++;
            else if (c === "`") segments.push({ quote: "`", text: template.text }), templates.pop();
            else if (c === "$" && next === "{") template.inText = false, template.braces = braces++, i++;
            else template.text += c;
            continue;
        }
        if (c === "/" && next === "/") {
            i = source.indexOf("\n", i);
            if (i < 0) break;
        } else if (c === "/" && next === "*") {
            i = source.indexOf("*/", i + 2) + 1;
            if (i <= 0) break;
        } else if (c === '"' || c === "'") {
            let j = i + 1, text = "";
            while (j < source.length && source[j] !== c && source[j] !== "\n") {
                if (source[j] === "\\") text += source[j++];
                text += source[j++] ?? "";
            }
            segments.push({ quote: c, text });
            i = j;
        } else if (c === "`") templates.push({ text: "", inText: true });
        else if (c === "{") braces++;
        else if (c === "}") {
            braces--;
            if (template && braces === template.braces) template.inText = true; // end of ${ }
        }
    }
    return segments;
}

// The __names that replace__ would rename inside a template literal or an HTML string ("<" in it):
// markup, attributes and event names there usually meet code outside this output, which keeps the long name.
function dunderNamesInMarkup(source) {
    const found = new Set();
    for (const { quote, text } of stringSegments(source))
        if (quote === "`" || text.includes("<"))
            for (const name of text.match(DUNDER) || []) if (!name.endsWith("__")) found.add(name);
    return [...found];
}

// Resolve nested includes relative to their containing file; preserve source documentation.
// files: optional Set that collects every file read (also a missing one), for --watch
function expandIncludes(filename, ancestors = [], files) {
    filename = path.resolve(filename);
    files?.add(filename);
    if (ancestors.includes(filename))
        throw new Error(`Circular INCLUDE: ${[...ancestors, filename].join(" -> ")}`);
    if (!fs.existsSync(filename)) throw new Error(`INCLUDE file not found: ${filename}`);
    return fs.readFileSync(filename, "utf8").replace(
        /^[\t ]*\/\/ INCLUDE:([^\r\n]+)[\t ]*\r?$/gm,
        (_, included) => expandIncludes(path.resolve(path.dirname(filename), included.trim()), [...ancestors, filename], files)
    );
}

/**
 * "transform": run each module on the source, in order. A module exports a function (or { default })
 * (source, { file, output, root }) => string | Promise<string>; file is the source file, root the folder.
 * The module is loaded fresh on every build, so --watch picks up edits (modules it requires are not reloaded).
 * files: optional Set that collects every transform module, for --watch
 */
async function applyTransforms(source, transforms, context, files) {
    for (const name of [transforms ?? []].flat()) {
        const file = path.resolve(context.root, name);
        files?.add(file);
        if (!fs.existsSync(file)) throw new Error(`Transform not found: ${file}`);
        delete require.cache[require.resolve(file)];
        const loaded = require(file);
        const transform = typeof loaded === "function" ? loaded : loaded?.default;
        if (typeof transform !== "function") throw new Error(`Transform ${file} does not export a function`);
        const result = await transform(source, context);
        if (typeof result !== "string") throw new Error(`Transform ${file} did not return a string`);
        source = result;
    }
    return source;
}

function readJSON(filename) {
    try {
        return JSON.parse(fs.readFileSync(filename, "utf8"));
    } catch (error) {
        throw new Error(`Cannot read ${filename}: ${error.message}`);
    }
}

// Terser options: settings in override overrule those in base. Objects merge per setting,
// so { "compress": { "passes": 2 } } changes one setting; arrays and other values replace.
function mergeOptions(base, override) {
    const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
    if (!isObject(base) || !isObject(override)) return override;
    const merged = { ...base };
    for (let [key, value] of Object.entries(override)) {
        // "output" and "format" are the same Terser setting and Terser rejects having both:
        // use the key the base already has
        if (key === "format" && !("format" in merged) && "output" in merged) key = "output";
        else if (key === "output" && !("output" in merged) && "format" in merged) key = "format";
        merged[key] = mergeOptions(merged[key], value);
    }
    return merged;
}

// true/false from a JSON value or a command line string ("", "1", "true", "0", "false"); null when not set
function toBoolean(value) {
    if (value == null) return null;
    return !["false", "0", "no", "off"].includes(String(value).trim().toLowerCase());
}

const sha1 = data => crypto.createHash("sha1").update(data).digest("hex");

function readFileOrNull(filename) {
    try {
        return fs.readFileSync(filename);
    } catch {
        return null;
    }
}

// ## Cache: output file -> { key, outputHash, bytes, gzip }
let cache = null;
function loadCache() {
    if (!cache) {
        try {
            cache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
        } catch {
            cache = {}; // missing or corrupt: start empty
        }
    }
    return cache;
}
function saveCache() {
    try {
        fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
        fs.writeFileSync(CACHE_FILE, JSON.stringify(cache));
    } catch (error) {
        console.warn(`${yellow}Cannot write ${CACHE_FILE}: ${error.message}${reset}`);
    }
}

let terser = null, terserVersion = null;
const getTerser = () => (terser ??= require("terser"));
const getTerserVersion = () => (terserVersion ??= require("terser/package.json").version);

// Terser parse errors carry the position separately from the message
function terserError(error) {
    if (error?.line == null) return error instanceof Error ? error : new Error(String(error?.message ?? error));
    return new Error(`${error.message} (${error.filename} line ${error.line}, col ${error.col})`);
}

async function minifyNow(name, source, options) {
    try {
        const result = await getTerser().minify({ [name]: source }, options);
        if (typeof result.code !== "string") throw new Error(`No minified output for ${name}`);
        return result.code;
    } catch (error) {
        throw terserError(error);
    }
}

// ## Worker pool: minify outputs in parallel
// Jobs queued in the same tick (all folders of one run) are dispatched together. A single job, with no
// workers running yet, runs on the main thread to avoid the worker startup. Idle workers are unref'ed so
// they never keep the process alive; in --watch they stay warm for the next build.
const MAX_WORKERS = Math.max(0, require("node:os").availableParallelism() - 1);
const workers = []; // { worker, job }
const queue = [];   // { name, source, options, resolve, reject }
let flushScheduled = false;

function minifyJob(name, source, options) {
    return new Promise((resolve, reject) => {
        queue.push({ name, source, options, resolve, reject });
        if (!flushScheduled) {
            flushScheduled = true;
            setImmediate(flushQueue);
        }
    });
}

function flushQueue() {
    flushScheduled = false;
    if (!workers.length && (queue.length === 1 || MAX_WORKERS === 0)) {
        const jobs = queue.splice(0);
        (async () => {
            for (const job of jobs) await minifyNow(job.name, job.source, job.options).then(job.resolve, job.reject);
        })();
        return;
    }
    const busy = workers.filter(entry => entry.job).length;
    while (workers.length < MAX_WORKERS && workers.length < busy + queue.length) spawnWorker();
    dispatchJobs();
}

function spawnWorker() {
    const entry = { worker: new Worker(__filename, { workerData: { [WORKER_FLAG]: true } }), job: null };
    let failure = null;
    entry.worker.on("message", message => {
        // only minify replies count: Node --watch (WATCH_REPORT_DEPENDENCIES) makes workers post
        // 'watch:require' messages on the same port, which must not settle (or crash on) a job
        if (!entry.job || !message || !("code" in message || "error" in message)) return;
        const { code, error } = message;
        const job = entry.job;
        entry.job = null;
        entry.worker.unref();
        if (error != null) job.reject(new Error(error));
        else if (typeof code != "string") job.reject(new Error(`No minified output for ${job.name}`));
        else job.resolve(code);
        dispatchJobs();
    });
    entry.worker.on("error", error => (failure = error));
    entry.worker.on("exit", () => {
        workers.splice(workers.indexOf(entry), 1);
        entry.job?.reject(failure ?? new Error("Minify worker stopped"));
        if (queue.length) flushQueue();
    });
    entry.worker.unref();
    workers.push(entry);
}

function dispatchJobs() {
    for (const entry of workers) {
        if (entry.job || !queue.length) continue;
        entry.job = queue.shift();
        entry.worker.ref(); // keep the process alive while this job runs
        const { name, source, options } = entry.job;
        entry.worker.postMessage({ name, source, options });
    }
}

function workerMain() {
    parentPort.on("message", ({ name, source, options }) => {
        minifyNow(name, source, options).then(
            code => parentPort.postMessage({ code }),
            error => parentPort.postMessage({ error: error.message })
        );
    });
}

// ## Build Function
/**
 * Build every output listed in <dir>/build-sources.json; returns [{ source, file, bytes, gzip, gziptarget, cached }].
 * All or nothing: when one output fails, no output of the folder is written.
 * options.preamble: comment line for the top of every minified output, overrules build-sources.json and the Terser file.
 * options.dropconsole: true/false, remove console.* calls from every minified output, same precedence.
 * options.force: ignore the cache and minify every output.
 * options.settings: the package.json "qompact" settings (repoSettings()), for tests and other scripts.
 * options.dependencies: optional Set that collects every file the build reads (used by --watch).
 */
async function build(dir = process.cwd(), options = {}) {
    const startedAt = Date.now();
    const root = path.resolve(dir);
    const dependencies = options.dependencies;
    dependencies?.add(path.join(root, SOURCES_FILE)); // creating it later triggers a --watch build
    const settings = options.settings ?? repoSettings();
    let configFile = findConfigFile(root), config;
    if (configFile) {
        dependencies?.add(configFile);
        config = readJSON(configFile);
    } else {
        // minifyAll: a folder without build-sources.json minifies each of its x.js files to x.min.js
        config = autoConfig(root, settings);
        if (!config) throw new Error(`${SOURCES_FILE} not found in ${root}`);
        configFile = path.join(root, SOURCES_FILE) + " (minifyAll)";
    }
    if (!config.sources || typeof config.sources !== "object")
        throw new Error(`${configFile} has no "sources" object`);

    // Terser options files, read once per build
    const optionFiles = new Map();
    const readOptionsFile = filename => {
        dependencies?.add(filename);
        if (!optionFiles.has(filename)) optionFiles.set(filename, readJSON(filename));
        return optionFiles.get(filename);
    };
    const resultsCache = loadCache();

    // ==================================================================== preprocess every output
    const jobs = [];
    for (const [filename, outputs] of Object.entries(config.sources)) {
        const sourceFile = path.join(root, filename);
        dependencies?.add(sourceFile);
        if (!fs.existsSync(sourceFile)) throw new Error(`Source file not found: ${sourceFile}`);
        let raw, expanded; // read and expanded once per source, shared by its outputs

        for (const output of [outputs].flat()) {
            if (!output.file) throw new Error(`An output of ${filename} has no "file" in ${configFile}`);
            const outFile = path.resolve(root, output.file);
            if (outFile === sourceFile)
                throw new Error(`Output "${output.file}" would overwrite its own source`);

            // Includes are expanded first, so their lines get the same marker handling.
            // Keep commas/brackets on unmarked lines when editing marked array entries.
            let source = output.include
                ? (expanded ??= expandIncludes(sourceFile, [], dependencies))
                : (raw ??= fs.readFileSync(sourceFile, "utf8"));
            for (const marker of output.uncomment || []) source = uncommentMarker(source, marker);
            source = removeMarkedLines(source, output.removemarkers);
            for (const [search, replacement] of output.replace || []) source = source.replaceAll(search, replacement);
            const warnings = [];
            if (output.replace__) {
                const risky = dunderNamesInMarkup(source);
                if (risky.length) warnings.push(`replace__ renames names in template literals or HTML strings: ${risky.join(", ")}`);
                source = replaceDunderNames(source);
            }
            jobs.push({ filename, output, outFile, source, warnings });
        }
    }
    // transforms (possibly async) run after the synchronous steps of every output
    await Promise.all(jobs.filter(job => job.output.transform).map(async job => {
        const context = { file: path.join(root, job.filename), output: job.output, root };
        job.source = await applyTransforms(job.source, job.output.transform, context, dependencies);
    }));

    // ==================================================================== start the minify jobs, all in one tick
    for (const job of jobs) {
        const { output, outFile, source } = job;
        if (output.minify) {
            job.terserOptions = terserOptionsFor(config, output, root, options, readOptionsFile, settings);
            job.key = sha1(`${getTerserVersion()}\0${JSON.stringify(job.terserOptions)}\0${source}`);
            const entry = resultsCache[outFile];
            const current = !options.force && entry?.key === job.key && readFileOrNull(outFile);
            if (current && sha1(current) === entry.outputHash) job.cached = entry;
            else {
                job.code = minifyJob(job.filename, source, job.terserOptions);
                job.code.catch(() => { }); // awaited below; avoids an unhandled rejection when an earlier output fails
            }
        } else job.code = Promise.resolve(source);
    }

    // ==================================================================== write and report, in config order
    const format = number => number.toLocaleString("en-US");
    const lines = [], results = [];
    let cacheChanged = false, failed = true;
    try {
        // all or nothing: every output must be ready before the first one is written
        const codes = await Promise.all(jobs.map(job => job.code));
        jobs.forEach((job, index) => {
            let entry = job.cached;
            if (!entry) {
                const contents = Buffer.from(codes[index], "utf8");
                // only write when the contents changed: keeps mtimes stable, so watchers do not fire
                const existing = readFileOrNull(job.outFile);
                if (!existing || !existing.equals(contents)) fs.writeFileSync(job.outFile, contents);
                entry = { key: job.key, outputHash: sha1(contents), bytes: contents.length, gzip: gzipSync(contents).length };
                if (job.key) {
                    resultsCache[job.outFile] = entry;
                    cacheChanged = true;
                }
            }
            // report size against the optional gzip target (kB)
            const { output } = job;
            let line = `${output.file.padEnd(24)} :` +
                ` ${format(entry.bytes).padStart(7)} bytes` +
                ` ${blue}gzip: ${format(entry.gzip).padStart(6)} bytes${reset}`;
            if (output.gziptarget != null) {
                const size = output.gziptarget * 1024 - entry.gzip; // bytes left under the target
                line += ` ${String(output.gziptarget).padStart(3)} kB :` +
                    ` ${size < 0 ? red : size > 1024 ? green : yellow}${format(size).padStart(5)}${reset}`;
            }
            if (job.cached) line += ` ${gray}unchanged${reset}`;
            lines.push(line); // colored with the ANSI codes above; "%c" CSS styling only works in browser consoles
            for (const warning of job.warnings) lines.push(`  ${yellow}warning: ${warning}${reset}`);
            results.push({
                source: job.filename, file: output.file,
                bytes: entry.bytes, gzip: entry.gzip, gziptarget: output.gziptarget ?? null, cached: !!job.cached
            });
        });
        failed = false;
    } finally {
        if (cacheChanged) saveCache();
        // one block per folder, so parallel folder builds do not interleave their lines
        const d = new Date(startedAt), two = (n) => String(n).padStart(2, "0");
        const timeStamp = `${two(d.getFullYear() % 100)}-${two(d.getMonth() + 1)}-${two(d.getDate())}` +
            ` ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; // YY-MM-DD HH:MM:SS, local time
        const status = failed ? `${red}nothing written` : `${gray}(${Date.now() - startedAt} ms, qompact ${VERSION})`;
        console.log([`${green}${timeStamp} Building JavaScript files in ${root} ${status}${reset}`, ...lines].join("\n"));
    }
    return results;
}

// Put a preamble into Terser options; "output" and "format" are the same Terser setting, use the key it already has
function setPreamble(terserOptions, preamble) {
    preamble = String(preamble).trim();
    // Terser prints the preamble as-is, so it must be a comment
    if (preamble && !/^\/[/*]/.test(preamble)) preamble = "//" + preamble;
    const key = terserOptions.format ? "format" : "output";
    terserOptions[key] = { ...terserOptions[key], preamble: preamble || undefined };
    return terserOptions;
}

// Terser options in layers, each overruling the previous one: terser-small.json next to this script
// with the package.json preamble, the folder's "terser" section, this output's "terser" section;
// then preamble and dropconsole.
function terserOptionsFor(config, output, root, options, readOptionsFile, settings = {}) {
    let terserOptions = structuredClone(readOptionsFile(TERSER_FILE));
    if (settings.preamble != null) setPreamble(terserOptions, settings.preamble);
    for (const section of [config.terser, output.terser]) {
        if (section == null) continue;
        // a string is the name of a Terser options file, relative to the folder
        terserOptions = mergeOptions(terserOptions,
            typeof section === "string" ? readOptionsFile(path.resolve(root, section)) : section);
    }
    // Preamble parameter (first comment line of the output) overrules the Terser layers:
    // build() option / --preamble, else this output's "preamble", else the folder's "preamble".
    const preamble = options.preamble ?? output.preamble ?? config.preamble;
    if (preamble != null) setPreamble(terserOptions, preamble);
    // dropconsole parameter (remove console.* calls) overrules compress.drop_console in the Terser
    // options file: build() option / --dropconsole, else this output's, else the folder's "dropconsole".
    const dropconsole = toBoolean(options.dropconsole ?? output.dropconsole ?? config.dropconsole);
    // compress:false in the options file switches compression off; only dropconsole:true turns it on again
    if (dropconsole != null && (dropconsole || terserOptions.compress !== false))
        terserOptions.compress = {
            ...(typeof terserOptions.compress === "object" ? terserOptions.compress : {}),
            drop_console: dropconsole
        };
    return terserOptions;
}

// ## Watch: rebuild the folders whose dependencies changed
/**
 * Build dirs, then rebuild on every change until Ctrl-C. Each dir is a build folder or a parent of build folders.
 * The dirs are watched recursively; every other folder that holds a dependency (an INCLUDE, a Terser options
 * file or a transform module outside them, and this .qompact folder) is watched on its own.
 */
async function watch(dirs, options = {}) {
    // Windows paths are case insensitive
    const keyOf = file => (process.platform === "win32" ? path.resolve(file).toLowerCase() : path.resolve(file));
    const settings = repoSettings();
    const roots = dirs.map(dir => path.resolve(dir)).filter(root => fs.existsSync(root) || fail(new Error(`Folder not found: ${root}`)));
    const rootKeys = roots.map(keyOf);
    const isUnder = (file, dir) => {
        const relative = path.relative(dir, file);
        return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
    };
    const dependencies = new Map(); // build folder -> Set of file keys
    const watched = new Map();      // folder key -> fs.FSWatcher, for folders outside the roots
    const watchFolder = folder => {
        if (watched.has(folder)) return;
        try {
            watched.set(folder, fs.watch(folder, (_, filename) => onChange(folder, filename)));
        } catch {
            // the folder does not exist (yet): a missing INCLUDE is reported by the build
        }
    };
    const watchOutsideRoots = () => {
        for (const files of dependencies.values())
            for (const file of files)
                if (!rootKeys.some(root => isUnder(file, root))) watchFolder(path.dirname(file));
    };
    const discover = () => {
        const found = new Set();
        for (const root of roots) {
            try {
                for (const folder of findBuildFolders(root)) found.add(folder);
            } catch (error) {
                fail(error);
            }
        }
        return [...found];
    };
    const buildFolders = async list => {
        await Promise.all(list.map(async folder => {
            const files = new Set();
            try {
                await build(folder, { ...options, dependencies: files });
            } catch (error) {
                fail(error);
            }
            dependencies.set(folder, new Set([...files].map(keyOf)));
        }));
        watchOutsideRoots();
    };

    const terserKey = keyOf(TERSER_FILE);
    const changed = new Set();
    let everything = false, building = false, timer = null;
    function onChange(base, filename) {
        if (filename == null) everything = true; // the platform did not say which file
        else changed.add(keyOf(path.join(base, filename.toString())));
        clearTimeout(timer);
        timer = setTimeout(rebuild, 50); // editors fire several events per save
    }
    async function rebuild() {
        if (building) return void (timer = setTimeout(rebuild, 50)); // one build at a time
        building = true;
        const files = [...changed], all = everything || changed.has(terserKey);
        changed.clear();
        everything = false;
        try {
            const previous = new Set(folders);
            // minifyAll: a .js file no build has read yet (a new file) is a source of its folder
            const known = new Set([...dependencies.values()].flatMap(set => [...set]));
            const newSources = settings.minifyAll
                ? files.filter(file => file.endsWith(".js") && !file.endsWith(".min.js") && !known.has(file)) : [];
            if (all || newSources.length || files.some(file => path.basename(file) === SOURCES_FILE)) folders = discover();
            for (const folder of dependencies.keys()) if (!folders.includes(folder)) dependencies.delete(folder);
            const todo = folders.filter(folder => all || !previous.has(folder) ||
                files.some(file => dependencies.get(folder)?.has(file)) ||
                newSources.some(file => path.dirname(file) === keyOf(folder)));
            if (todo.length) await buildFolders(todo);
        } finally {
            building = false;
        }
    }

    let folders = discover();
    watchFolder(keyOf(__dirname)); // terser-small.json
    await buildFolders(folders);
    for (const root of roots) fs.watch(root, { recursive: true }, (_, filename) => onChange(root, filename));
    console.log(`${green}Watching ${roots.join(", ")} - stop with Ctrl-C${reset}`);
}

// ## Command line: [--watch] [--force] [--version] [--preamble="//text"] [--dropconsole | --no-dropconsole | --dropconsole=false] [folder ...]
/**
 * Run a build from command line arguments. Without folders: defaultDir when given, else the current
 * folder when it has a build-sources.json, else the package.json "qompact".folders.
 */
function run(argv = process.argv.slice(2), defaultDir) {
    const options = {}, dirs = [];
    let watching = false, useRepoFolders = false;
    for (const arg of argv) {
        if (arg.startsWith("--preamble=")) options.preamble = arg.slice("--preamble=".length);
        else if (arg === "--dropconsole") options.dropconsole = true;
        else if (arg === "--no-dropconsole") options.dropconsole = false;
        else if (arg.startsWith("--dropconsole=")) options.dropconsole = arg.slice("--dropconsole=".length);
        else if (arg === "--force") options.force = true;
        else if (arg === "--watch") watching = true;
        else if (arg === "--version") return void console.log(`qompact ${VERSION}`);
        else if (arg.startsWith("--")) return fail(new Error(`Unknown option: ${arg}`));
        else if (fs.statSync(arg, { throwIfNoEntry: false })?.isFile()) {
            const folder = folderForFile(arg);
            if (folder) dirs.push(folder);
            else useRepoFolders = true;
        } else dirs.push(arg);
    }
    if (!dirs.length && !useRepoFolders && (defaultDir || findConfigFile("."))) dirs.push(defaultDir ?? ".");
    if (!dirs.length) {
        try {
            dirs.push(...repoSettings().folders);
        } catch (error) {
            return fail(error);
        }
        if (!dirs.length) return fail(new Error(`No ${SOURCES_FILE} found, and ${PACKAGE_FILE} has no "qompact": { "folders": [...] }`));
    }
    if (watching) return watch(dirs, options);
    const folders = [];
    for (const dir of dirs) {
        try {
            folders.push(...findBuildFolders(dir));
        } catch (error) {
            fail(error);
        }
    }
    // all folders at once: their outputs share the worker pool; one failing folder does not stop the others
    return Promise.all([...new Set(folders)].map(folder => build(folder, options).catch(fail)));
}

function fail(error) {
    console.error(`${red}Build failed:${reset}`, error.message);
    process.exitCode = 1;
}

// The preprocess helpers are exported too, for tests and other build scripts.
module.exports = {
    VERSION, build, run, watch, findBuildFolders, repoSettings, autoConfig, isExcluded, globToRegExp,
    removeMarkedLines, uncommentMarker, replaceDunderNames, expandIncludes, applyTransforms,
    stringSegments, dunderNamesInMarkup, mergeOptions, terserOptionsFor
};

if (!isMainThread && workerData?.[WORKER_FLAG]) workerMain();
else if (isMainThread && require.main === module) {
    if (Number(process.versions.node.split(".")[0]) < MIN_NODE) {
        console.error(`${red}qompact needs Node.js ${MIN_NODE} or later, this is ${process.version}${reset}`);
        process.exitCode = 1;
    } else run();
}
