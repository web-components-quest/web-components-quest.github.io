# Load Markdown once and display selected sections

`<mark-down>` renders an entire Markdown document by default. Add `section`
to render one heading and its content instead. Load the component through your
normal WCQ setup; it uses the existing `WCQ.createElement` helper.

```html
<mark-down src="guide.md" section="Installation"></mark-down>
<mark-down src="guide.md" section="Usage"></mark-down>
```

Both instances share a single load of `guide.md`, including when they begin
rendering simultaneously. Each instance selects and renders its own section
from the shared source text. No framework or additional dependency is needed.

## Load the rendering and optional layers

Use the production rendering file as a classic synchronous head script, after
the page's stylesheets. Do not add `async`, `defer`, or `type="module"`:

```html
<link rel="stylesheet" href="/wcq-global-color-styles.css">
<link rel="stylesheet" href="/wcq-global-styles.css">
<link rel="stylesheet" href="/wcq-global-styles-markdown.css">
<script src="/customElements/define/mark-down/mark-down.min.js"></script>
```

The documented source remains `mark-down.js`. Its minified distribution loads
`mark-down-interactive.min.js`; the source distribution loads the source
interaction file. Keep each pair together in the same directory. There is no
need to add a script tag for the optional file.

The rendering layer contains the parser, ordinary code/table/shell fences,
scoped styles, cache hydration, component registrations and initial state
restoration. It can render without the site loader. Code viewers additionally
need `WCQ.createElement`, `qcode-font.js` and `qcode-view.js`, as demonstrated by
`card-games.html`.

The optional layer loads once on user intent, or when a `load`, SVG or custom
component fence requires it. Older `mark-down-img`, `mark-down-img2` and
`md-block` names stay registered; their implementations load on use. Optional
handlers do not register components a second time. Cloned custom elements use
native upgrading, and cache/template shadow hydration shares one helper.

Specialized fences display source text while loading. A failed optional load
leaves that fallback visible; ordinary content, links and native disclosures
remain usable. The current render waits for its optional fence jobs before its
own `mark-down-ready` event. Rendered snapshots contain completed optional
fences, never loading fallbacks. Source requests retain their shared cache.

See [the standalone loading example](mark-down-loading.html). Both minified
files are checked-in distributions; no build step is required to use them.

## Select a heading

The `section` value matches a Markdown heading's title or its anchor, ignoring
case. The renderer supports headings written with one to six `#` characters:

```markdown
# Guide

## Installation #setup
Install the component.

### Requirements
Use a browser with Custom Elements support.

## Usage
Create an instance of the component.
```

Any of these selects the Installation section:

```html
<mark-down src="guide.md" section="Installation"></mark-down>
<mark-down src="guide.md" section="setup"></mark-down>
<mark-down src="guide.md" section="#setup"></mark-down>
```

The selected heading is included, along with its paragraphs and lower-level
subsections. In this example, Requirements is included; Usage is excluded
because its heading has the same level as Installation. A higher-level heading
also ends the selection. The last section continues to the end of the file.

If a heading has no explicit `#anchor`, its generated anchor uses the
renderer's existing convention: lowercase the title, replace whitespace with
hyphens, then remove characters other than word characters and hyphens.
The existing `+closed` flag does not become part of the matched title.
If several headings match, the first is selected.

Heading-like lines inside backtick code fences or HTML comments are ignored.
Selection happens after YAML front matter is parsed and before the chosen
Markdown is rendered. Front-matter header declarations keep their existing
behavior. Underlined/Setext headings are not section selectors.

A missing heading displays `Could not load markdown: Markdown section not
found: …` rather than silently displaying the whole document.

## Change the selection

Both `src` and `section` are observed attributes. Changing either re-renders
the instance. The `section` property reflects its attribute:

```js
// Keep this reference when creating the component; no selector lookup is needed.
const excerpt = WCQ.createElement("mark-down", {
  attrs: { src: "guide.md", section: "Installation" },
});
document.body.append(excerpt);

excerpt.section = "Usage"; // Re-render from the same cached Markdown source.
excerpt.section = null;    // Remove the attribute and display the whole document.
```

An absent, empty, or whitespace-only `section` displays the entire document.
Inline Markdown also supports changing/removing `section`; the component saves
its original inline source before rendering replaces its children.

## How source caching works

A shared `Map` inside the component file associates each resolved source URL
with a `Promise<string>`. The promise is inserted before its fetch completes.
This shares both in-flight requests and successfully loaded text across
instances, reconnections, and subsequent selection changes.

- Relative URLs resolve against `document.baseURI`.
- URL fragments do not create separate cache entries or select sections. Use
  the `section` attribute for selection.
- Query strings remain part of the cache key: `guide.md?v=2` is a different
  resource from `guide.md?v=1`.
- HTTP errors, network errors, and failures reading the response remove the
  rejected promise. A later render can retry that URL.
- A missing section does not discard a successfully loaded source file.
- Successful text stays cached for this page's lifetime. Reload the page or
  change the source/version query to load an updated file.

The initial request retains `fetch(..., { cache: "no-cache" })`. The new Map
prevents subsequent component renders from issuing that fetch again. It does
not provide persistent storage across page reloads or browser tabs.

## Existing IndexedDB caching

An optional `<indexed-db>` child continues to cache **rendered HTML** for
full-document views, including existing freshness, stale, and offline options.
That cache is separate from the shared Markdown **source text** cache.

When `section` is nonempty, the component bypasses the rendered HTML cache:
a full-document snapshot cannot stand in for a selected section. The section
view uses the shared source cache and leaves the full-document snapshot
untouched. Removing `section` makes that existing snapshot eligible again.

Section views therefore need an available source: a whole-document HTML
snapshot alone cannot supply an offline section whose Markdown was never
loaded in this page session.

## Tables from space-separated text

`mark-down.js` also registers `<mark-down-table>`. Put one row on each line.
Separate columns with **two or more spaces**, or tabs; a single space remains
part of a cell's text. Blank lines and outer indentation are ignored.

If the second nonblank line is exactly `---`, the first row supplies column
names. Otherwise every line is a data row and no header is generated.

```html
<mark-down-table aria-label="Card values">
Rank   Suit        Points
---
Ace    Hearts      1
Queen  Spades      13
King   Red Hearts  0
</mark-down-table>
```

You can use the same format in a Markdown `table` fence:

````markdown
```table
File                   Description
---
card-games.js          Shared card-game components
find-the-lady.js       Three-card Monte game
```
````

For a table without column names, omit the separator:

````markdown
```table
card-games.js          Shared card-game components
find-the-lady.js       Three-card Monte game
```
````

The widest row determines the column count. Shorter rows receive empty cells,
so no extra values are silently dropped. Cell values are plain text, not HTML.
Existing pipe-separated Markdown tables and `table layout=screenshots` fences
continue to preserve their Markdown formatting and images.

To turn text selected elsewhere on the page into a table, pass that text to
the component's `value` property:

```js
const table = WCQ.createElement("mark-down-table", {
  value: window.getSelection()?.toString() || "",
  attrs: { "aria-label": "Selected text" },
});
document.body.append(table);

// Assign value again to replace its content; the getter retains the original text.
table.value = "Name  Role\n---\nAda Lovelace  Programmer";
```

The component creates a native `<table>` in light DOM using `createElement`.
Header cells use `<th scope="col">`. It inherits the goldenrod
`--markdown-table-*` theme and provides a focusable scroll region for wide
tables. Reconnecting the component preserves its rendered table; prebuilt
native table children are preserved as well. Supply `aria-label` or
`aria-labelledby` to name the table region for its content.

## Shell commands: `<mark-down-sh>`, `<mark-down-shell>` and `<mark-down-cmd>`

All three aliases display a shell command in a read-only `<qcode-view>` child in
the component's light DOM (`innerHTML`). Commands are displayed, never executed.
The normal WCQ loader supplies `qcode-view` and its font.

```html
<mark-down-sh>npm install</mark-down-sh>
<mark-down-shell rows="2">npm test &amp;&amp; npm run build</mark-down-shell>
<mark-down-cmd>dir</mark-down-cmd>
```

Use `sh`, `shell` or `cmd` for a Markdown fence:

````markdown
```shell
npm test && npm run build
```
````

The optional `rows` and `marklines` attributes are forwarded to `qcode-view`.
Assign the component's `value` property to replace the command; its `view`
property exposes the child viewer. Reconnecting reuses that viewer.

## Themed lists: the `list` fence

A `list` fence renders its body as ordinary Markdown inside `<mark-down-list>`
and themes it. It only changes colours and bullets; the list itself is unchanged.

````markdown
```list bgcolor=navy color=gold sub=red li-1=🟢 li-2=🟩
* name is a valid element local name  
This ensures the custom element can be created with createElement().
  * a nested item
```
````

| Attribute | Becomes | Effect |
| --- | --- | --- |
| `li-1`, `li-2`, `li-3` | `--li-1` … `--li-3` | bullet text for nesting level 1, 2, and 3 and deeper; a space is added, `li-1=""` hides the bullet |
| `bgcolor` | `--list-bgcolor` | background of the fence; the fence then also gets inner padding |
| `color` | `--list-color` | colour of the list items, gold by default |
| `sub` | `--list-sub` | colour of the continuation text under a bullet |

- Only these attributes are used. Each one becomes an inline custom property and is
  removed from `<mark-down-list>`. The colours must be valid CSS colours.
- Prefix an attribute with `x` to switch it off without deleting it (`xbgcolor=navy`):
  it is ignored and removed, without a warning.
- Unknown attributes and invalid colours give one `console.warn` per fence (source
  build only: the minified build drops console calls). The list still renders.
- Bullets apply to `ul` items only, so numbered lists (`1.`) keep their numbers.
- Lists outside a `list` fence take the page text colour.

The styles are in `wcq-global-styles-markdown.css`.

## Explanations for live consoles: `jsconsole explain`

Add `explain` to a `jsconsole` fence and put an `explain` fence directly after it.
When the reader changes the code, each settled run is checked against the rules,
and the explanation of every matching rule appears under the console.

````markdown
```jsconsole explain
customElements.define("my-tag", class extends HTMLElement {});
```

```explain
when output-has=/not a valid custom element name/
The name breaks a naming rule, so `define` throws a `SyntaxError`.

when source-has=/class\s+\w+\s+extends/
A named class sets `constructor.name`.
```
````

Each rule starts with a `when` line. Everything after it, up to the next `when` line,
is the explanation in Markdown. All conditions on a `when` line must hold:

| Condition | Holds when |
| --- | --- |
| `output-has=…` / `output-lacks=…` | the console output contains / does not contain the value |
| `source-has=…` / `source-lacks=…` | the edited code contains / does not contain the value |
| `error` | the run logged a `console.error` or threw an uncaught error |

A value is text (`"quoted"` when it has spaces) or a `/regex/flags`. The output is the
raw logged text: `true` and `false`, not the ✅️ and ❌ the console displays.

- Only the reader's changes count: nothing is checked while the code equals the
  original (whitespace ignored), and a run counts once the code has not changed for 800 ms.
- An explanation stays once unlocked, and the newest one is highlighted. The panel
  is `aria-live="polite"`. Nothing shows until the first explanation or change.
- The recording (the last 50 settled runs: code, output, error) and the unlocked
  explanations stay in `localStorage` on the reader's device and are never sent anywhere.
  They are keyed by page path and the fence's `id=`, or else a hash of the original code,
  so editing the example starts a fresh recording. **Reset example** clears both and
  restores the original code.
- The rules are kept in a `<template>` inside `<mark-down-explain>`. They are not shown,
  but they are in the page source.
- A console with `explain` but no `explain` fence after it, unknown conditions and
  invalid regexes give a `console.warn`.

The code is in `qcode/markdown-explain.js`, which `qcode/markdown-console.js` loads only for
a console with `explain`.

## Browser checks

With the repository's Playwright dependencies and Chromium installed:

```sh
node customElements/define/mark-down/verify-mark-down.cjs
node customElements/define/mark-down/verify-mark-down-shell.cjs
node customElements/define/mark-down/verify-mark-down-split.cjs
node customElements/define/mark-down/verify-mark-down-specialized.cjs
```

The checks run against source and minified builds. They cover simultaneous
and later loads, normalized URLs, query-string separation, section boundaries,
anchors, nested headings, code fences, comments, missing headings, changing
selections, inline source preservation, retries, pending-render races, and
compatibility with real IndexedDB snapshots.
