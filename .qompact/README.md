# .qompact build process

`qompact.js` turns one JavaScript source into one or more output files.
For each output it can preprocess the source (include files, switch marked lines on or off,
replace text, run your own transform) and minify the result with [Terser](https://terser.org/).

What to build is listed per folder in a `build-sources.json` file.
The default Terser settings are in `terser-small.json` in this folder.

| File | Purpose |
| --- | --- |
| `.qompact/qompact.js` | the build script |
| `.qompact/terser-small.json` | default Terser settings, the base for every minified output |
| `.qompact/qompact.test.js` | tests: `node --test .qompact/qompact.test.js` |
| `.qompact/README.md` | this file |
| `<folder>/build-sources.json` | what to build in that folder |
| `package.json` → `"qompact"` | the settings of this repo, see [Repo settings](#repo-settings) |

Requirements: Node.js 20 or later (checked at startup) and the `terser` package (`npm install -D terser`).

## Using qompact in a repo

qompact is copied by hand: copy the whole `.qompact` folder into the root of the repo, next to its
`package.json`. The four files above stay **identical in every repo**: put everything that belongs to one
repo in its `package.json` and its `build-sources.json` files, never in the copied files. Then a newer copy
can replace an older one without losing anything.

`qompact.js` has a `VERSION` (a date, `2026.12.12`), printed on every build line and by `--version`.
Bump it whenever you change the script, so you can see which repo has an older copy.

### Repo settings

```json
"qompact": {
  "folders": ["customElements/define"],
  "preamble": "//https://web.components.quest - COPYRIGHT Danny Engelman"
}
```

| Key | Meaning |
| --- | --- |
| `folders` | built when no folder is given and the current folder has no `build-sources.json`; relative to the repo root |
| `preamble` | the base first comment line of every minified output; any other preamble setting overrules it |
| `minifyAll` | `true`: a folder without `build-sources.json` minifies each of its `x.js` files to `x.min.js`, see [minifyAll](#minifyall) |
| `exclude` | with `minifyAll`: files and folders to skip, as globs relative to the repo root |

All are optional. Without `folders`, running the script without a folder argument outside a build
folder stops with an error.

### minifyAll

```json
"qompact": {
  "folders": ["customElements/define", "qcode"],
  "minifyAll": true,
  "exclude": ["**/old/**", "lib/3rdparty/**", "src/bundle.js"]
}
```

With `minifyAll`, a folder is searched at every depth, not only its direct subfolders:

- A folder with a `build-sources.json` is built as before, and its subfolders are not searched:
  the `build-sources.json` decides for its whole tree.
- Any other folder builds each `x.js` it holds to `x.min.js` with the default settings (Terser,
  `terser-small.json`, the package.json `preamble`), as if its `build-sources.json` listed
  `{ "file": "x.min.js", "minify": true }` for every file.
- Always skipped: names starting with a dot, `node_modules`, and `*.min.js` files, which are never a source.
- `exclude` globs: `*` and `?` stay within one folder name, `**` crosses folders, and `**/` also matches
  no folder at all (`**/old/**` matches `old/x.js`). A folder that matches is skipped with everything in it.
  On Windows the match ignores case.
- A file argument (the VS Code build task) builds the file's own folder when `minifyAll` covers that file.
- `--watch` also builds a folder when a new `.js` file appears in it.

Exclude a file whose `x.min.js` another tool writes, or that is not plain JavaScript: Terser stops
the folder's build on a syntax error (nothing of that folder is written), and can run out of memory
on TypeScript or JSX saved as `.js`.

Suggested scripts:

```json
"build": "node .qompact/qompact.js",
"build:watch": "node .qompact/qompact.js --watch",
"test:qompact": "node --test .qompact/qompact.test.js"
```

## Running a build

```sh
node .qompact/qompact.js                                     # from the repo root: every folder of package.json "qompact".folders
node ../../../.qompact/qompact.js                            # from inside a folder with a build-sources.json: only that folder
node .qompact/qompact.js customElements/define/card-games    # that folder (several folders allowed)
node .qompact/qompact.js customElements/define               # each direct subfolder that has a build-sources.json
node .qompact/qompact.js customElements/define/card-games/playing-card.js   # a file: the nearest folder up with a build-sources.json
```

A folder that has a `build-sources.json` is built. A folder that has none is treated as a parent:
each direct subfolder that has one is built, in alphabetical order. Without a folder argument the script
builds the current folder when it has a `build-sources.json`, and otherwise the `folders` from `package.json`.
A file argument (the VS Code build task passes the open file) builds the nearest folder up that has a
`build-sources.json`, and otherwise the `folders` from `package.json`.

| Option | Effect |
| --- | --- |
| `--watch` | build, then rebuild on every save, see [Build on every save](#build-on-every-save) |
| `--force` | ignore the cache: minify every output again |
| `--preamble="//my text"` | first comment line of every minified output |
| `--dropconsole` | remove `console.*` calls from every minified output |
| `--no-dropconsole` or `--dropconsole=false` | keep `console.*` calls |
| `--version` | print the version of this copy |

An unknown `--option` stops the build with an error.

### Build on every save

```sh
node .qompact/qompact.js --watch                 # from the repository root: every folder of package.json "qompact".folders
node ../../../.qompact/qompact.js --watch        # inside one folder: only that folder
```

Stop with Ctrl-C. The script builds once, then keeps Node and Terser running and rebuilds only the folders
whose sources, `INCLUDE` files, transform modules, `build-sources.json` or Terser options files changed.
Saving a CSS, HTML or Markdown file rebuilds nothing, and the cache skips the outputs whose preprocessed
source did not change: editing `playing-card-svg.js` only minifies `playing-card.full.js` again.
A build error is reported and the watch goes on. A new `build-sources.json` in a subfolder is picked up
without a restart. nodemon is not needed.

The folders given are watched with all their subfolders. A dependency outside them (an `INCLUDE:../../shared/x.js`,
a Terser options file, a transform module) is watched too: its folder is added after each build.
A module that a transform module itself `require`s is not reloaded: restart the watch after editing one.

### Speed

- **Cache**: an output is not minified again when its preprocessed source, its Terser settings and the Terser
  version are unchanged and the output file was not edited or deleted. Its report line ends with `unchanged`.
  The cache is `node_modules/.cache/qompact.json`; `--force` or deleting that file clears it.
- **Parallel**: all outputs of all folders are minified in parallel worker threads. A single output is
  minified on the main thread, which avoids the worker startup.
- Files are only written when their contents changed, so their modification time stays the same.
- Terser is only loaded when something needs minifying.
- Transforms are not cached: they run on every build, before the cache is checked.

Measured on card-games (two outputs): about 125 ms for a run where nothing changed (25–45 ms in a warm
process), about 360 ms with `--force`, and 100–200 ms for a rebuild in `--watch`.

### From another script

```js
const { build } = require("<path to>/.qompact/qompact.js");
const results = await build(folder, { preamble: "//my text", dropconsole: false, force: false });
// results: [{ source, file, bytes, gzip, gziptarget, cached }]
```

Also exported, mostly for the tests: `findBuildFolders(dir)` (the folders the command line would build
for `dir`), `watch(dirs, options)`, `repoSettings()`, the steps `removeMarkedLines`, `uncommentMarker`,
`expandIncludes`, `replaceDunderNames`, `applyTransforms`, the helpers `stringSegments`,
`dunderNamesInMarkup`, `mergeOptions`, `terserOptionsFor`, and `VERSION`.

## build-sources.json

The script reads `<folder>/build-sources.json`; when that does not exist, `<folder>/.vscode/build-sources.json`.
All paths in the file are relative to the folder being built.

```json
{
  "terser": { "enclose": true, "mangle": { "reserved": [] } },
  "preamble": "//my text",
  "dropconsole": true,
  "sources": {
    "source.js": [
      {
        "file": "source.min.js",
        "gziptarget": 9,
        "minify": true,
        "removemarkers": ["WITH_SHADOWDOM"],
        "replace": [["===", "=="]],
        "replace__": true
      },
      {
        "file": "source.full.js",
        "minify": true,
        "terser": { "format": { "beautify": true } },
        "include": true,
        "uncomment": ["UNCOMMENT_FULL"],
        "transform": "./inline-constants.transform.js"
      }
    ]
  }
}
```

### Settings for the whole folder

| Key | Meaning |
| --- | --- |
| `sources` | required: each source file with its list of outputs |
| `terser` | optional Terser settings for all minified outputs, see [Terser settings](#terser-settings) |
| `preamble` | optional first comment line for all minified outputs; `""` removes the preamble |
| `dropconsole` | optional: `true` removes, `false` keeps `console.*` calls in all minified outputs |

### Settings per output

One source can have any number of outputs. Omitted options are off.

| Key | Meaning |
| --- | --- |
| `file` | required: the output file. It can not be the source file itself |
| `minify` | `true`: minify with Terser |
| `terser` | optional Terser settings for this output only |
| `preamble` | optional preamble for this output only |
| `dropconsole` | optional `console.*` removal for this output only |
| `include` | `true`: expand `// INCLUDE:file` lines |
| `uncomment` | list of markers: `// MARKER: code` lines become code |
| `removemarkers` | list of strings: every line containing one of them is dropped |
| `replace` | list of `[search, replacement]` pairs: literal text replacements, applied in order |
| `replace__` | `true`: rename every `__name` to a short `$name` |
| `transform` | a module, or a list of modules run in order, that changes the source |
| `gziptarget` | gzip size target in kB; only reported, never enforced |

## Steps for each output

The steps always run in this order:

1. **include**: every line of the form `// INCLUDE:other.js` is replaced by the content of that file.
   The path is relative to the file holding the line. Includes can be nested; a circular
   include or a missing file stops the build.
2. **uncomment**: for each marker, the prefix `// MARKER: ` is removed from the start of a line,
   so the rest of the line becomes code in this output and stays a comment in the source.
3. **removemarkers**: every line that contains one of the strings is removed. The match is literal,
   so `NOTDETAIL` also removes lines marked `NOTDETAIL0`.
4. **replace**: each `[search, replacement]` pair replaces all literal occurrences.
5. **replace__**: every name that starts with `__` becomes a short unique name, see below.
6. **transform**: each transform module gets the source and returns the new source, see below.
7. **minify**: Terser, with the settings described below.
8. **write** the output files and **report** their sizes. A folder is all or nothing: when one output fails
   (a transform or Terser error), no output of that folder is written.

Included files are expanded first, so their lines get the same marker handling as the main source.
When a marked line is one entry of an array or object, keep the commas and brackets on unmarked
lines, so the code is still valid after the line is removed.

Example source:

```js
// INCLUDE:playing-card-svg.js
// UNCOMMENT_FULL: registerExtraCourtCards();
const useShadow = true; // WITH_SHADOWDOM
```

### replace and replace__ change text, not code

Both work on the plain text of the source: **code, strings and comments alike**. That is on purpose,
and it is the source author's job to keep it safe.

- `replace` replaces every occurrence. `["===", "=="]` also changes a `"==="` inside a string, and it changes
  what a comparison does where the types can differ (`null == undefined` is `true`, `0 == ""` is `true`).
  Use it only on code written with that in mind.
- `replace__` renames every whole name that starts with `__` (`__state`, `this.__render`, `obj["__state"]`)
  to `$0`, `$1` …, skipping names that already occur in the source. Renaming inside strings keeps
  `obj["__x"]` in step with `obj.__x`. Names ending in `__` (`__proto__`) and names with `__` inside
  (`court_pip__size`) are kept. Terser does not shorten property names, so this saves bytes.

  **Rule: a `__name` is private to its output file.** Never use one for anything that code outside the file
  sees: an HTML attribute, a CSS part or class, an event name, a `localStorage` key, or a property set by a
  page. The other side keeps the long name and the link breaks without an error.
  The build warns when a `__name` sits in a template literal or in a string containing `<`, the usual
  places where markup meets the outside:

  ```
  playing-card.min.js      :  17,395 bytes gzip:  8,863 bytes   9 kB :   353
    warning: replace__ renames names in template literals or HTML strings: __part
  ```

  The check is a quick scan, not a parser: it can miss a case, and a quote in a regex literal can confuse it.

### transform

A transform is a CommonJS module, relative to the folder, that exports one function
(as `module.exports` or `exports.default`):

```js
// inline-constants.transform.js
module.exports = (source, { file, output, root }) => source.replaceAll("_DEBUG_", "false");
```

- `source` is the text after the steps above; `file` is the source file, `output` its entry in
  `build-sources.json`, `root` the folder. The function returns the new source, or a promise of it.
- A list (`"transform": ["./a.js", "./b.js"]`) runs in order, each getting the result of the one before.
- The module is loaded fresh on every build, so `--watch` picks up its edits.
- Transforms run on every build; only the Terser step is cached, keyed on the transformed source.
  So a transform must be **deterministic**: the same input must give the same output. A random one
  (an obfuscator without a fixed `seed`) rewrites its output on every build.
- Packages a transform needs (an obfuscator, a parser) are dev dependencies of the repo, not of qompact.

## Terser settings

The settings for one output are built from three layers. Each layer overrules the previous one:

1. `.qompact/terser-small.json`, always the base, with the `preamble` of `package.json` put in
2. the `"terser"` section at the top of `build-sources.json`
3. the `"terser"` section of the output

Both sections are optional and only need the settings that differ from the layer below:

- `terser-small.json` uses `"passes": 1`. More passes made no difference for card-games and doubled the
  Terser time; a folder can set `"terser": { "compress": { "passes": 3 } }` when it does gain from them.
- Objects merge per setting: `{ "compress": { "passes": 2 } }` changes `passes` and keeps
  every other `compress` setting.
- Arrays and all other values replace: `"mangle": { "reserved": [] }` empties the reserved list,
  `"mangle": false` switches mangling off.
- `output` and `format` are the same Terser setting; either name can be used in any layer.
- A string instead of an object names a Terser options file, relative to the folder.
  It is merged over the layer below in the same way; a file that does not exist stops the build.

After the three layers, `preamble` and `dropconsole` are applied on top.
For both, the first one that is set wins:

1. the command line option, or the `options` argument of `build()`
2. the output's setting
3. the folder's setting
4. the value from the Terser layers (`format.preamble`, `compress.drop_console`), for the preamble
   including the `package.json` preamble

Notes:

- Terser prints the preamble as-is, so a preamble that does not start with `//` or `/*` gets `//` in front.
- When the Terser settings have `"compress": false`, `dropconsole: false` leaves compression off;
  `dropconsole: true` switches compression on, with only `drop_console` set.

## Build report

Each output gets one line: file name, size in bytes, gzip size and, with a `gziptarget`,
the number of bytes left under the target:

```
playing-card.min.js      :  17,395 bytes gzip:  8,863 bytes   9 kB :   353
```

| Color of the last number | Meaning |
| --- | --- |
| green | more than 1 kB under the target |
| yellow | under the target, with less than 1 kB left |
| red | over the target (negative number) |

Being over the target does not fail the build.
Set the `NO_COLOR` environment variable for output without color codes, for example in log files.

## Errors

The build of a folder stops with `Build failed: <message>` in the cases below; its heading line ends
with `nothing written`. The other folders still build, and the script ends with exit code 1.

- `build-sources.json` is not found (in the folder or its direct subfolders), can not be parsed or has no `sources` object
- a source file, an included file, a named Terser options file or a transform module does not exist
- an output has no `file`, or would overwrite its own source
- includes are circular
- a transform throws, exports no function or returns no string
- Terser reports an error in the code or in the settings
- `package.json` can not be parsed, or no folder is given and there is neither a `build-sources.json`
  nor a `"qompact".folders` setting
- Node.js is older than 20

## Design decisions

Decided December 2026, after a review of the script (then `DE_buildScript.js`).

- **A tool copied by hand, not a package.** Each repo has its own copy of `.qompact`. To keep copies
  interchangeable, the copied files hold nothing repo-specific (that moved to `package.json`), and
  `VERSION` shows which copy is older.
- **Kept: worker pool, cache and incremental watch,** in view of more component folders getting a
  `build-sources.json`. They are the largest part of the script; drop the worker pool first if that never happens.
- **`replace` and `replace__` stay text replacements,** because renaming inside strings is what keeps
  `obj["__x"]` working. The cost is the "a `__name` is private to its file" rule, backed by a warning.
  The alternative, Terser's `mangle.properties`, is safer but does not rename inside strings.
- **Project-specific steps go in transform modules,** never in this script: qompact knows nothing about
  any one component or obfuscator.
- **All or nothing per folder,** so a failed build never leaves a mix of old and new outputs.
- **Watch follows dependencies outside its folders,** so an INCLUDE from a shared folder can not go stale.
