// Run: node customElements/define/mark-down/verify-mark-down-specialized.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "../../..");
// The site loader's WCQ helpers, which load qcode-view for code fences (as in verify-mark-down-shell.cjs).
const loader = fs.readFileSync(path.join(root, "customElements/define/wcq-load.js"), "utf8");
const bootstrap = loader.slice(0, loader.indexOf("    if (banner_delay > 0)")) + "\n})();";

/** Exercise optional fence handlers against source and production distributions.
 * @param {object} options - Browser, distribution, and dependency failure mode.
 * @returns {Promise<void>} Resolves after all assertions.
 */
async function verify({ browser, minified, blocked }) {
    const page = await browser.newPage();
    const errors = [];
    let lazyRequests = 0;
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (url.pathname === "/fixture.html") return route.fulfill({ contentType: "text/html", body:
            `<!doctype html><script src="/customElements/define/mark-down/mark-down${minified ? ".min" : ""}.js"></script>` +
            '<template id="snippet"><article><b>Cloned template</b><late-fence-demo></late-fence-demo></article></template><section id="shadow-source"></section>' });
        if (/mark-down-interactive(?:\.min)?\.js$/.test(url.pathname)) {
            lazyRequests++;
            await new Promise(resolve => setTimeout(resolve, 60));
            if (blocked) return route.abort();
        }
        if (url.pathname === "/race-old.md") return route.fulfill({ body: '```load from="#snippet"\n```' });
        if (url.pathname === "/race-new.md") return route.fulfill({ body: "# Latest render\n\nFresh content" });
        if (url.pathname === "/nested.md") return route.fulfill({ body: "# Nested document\n\nExternal Markdown" });
        if (url.pathname === "/customElements/define/fence-demo/fence-demo.js") return route.fulfill({ contentType: "text/javascript", body:
            'customElements.define("fence-demo", class extends HTMLElement { connectedCallback() { this.dataset.ready = "yes"; } });' });
        const file = path.join(root, url.pathname);
        if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: "Missing asset" });
        return route.fulfill({ contentType: url.pathname.endsWith(".js") ? "text/javascript" : "text/css", body: fs.readFileSync(file) });
    });
    await page.goto("http://specialized.test/fixture.html");
    assert.equal(lazyRequests, 0);
    await page.evaluate(() => {
        const race = document.createElement("mark-down");
        race.id = "race";
        race.setAttribute("src", "/race-old.md");
        window.raceEvents = 0;
        race.addEventListener("mark-down-ready", evt => { if (evt.target === race) window.raceEvents++; });
        document.body.append(race);
    });
    await page.waitForFunction(() => document.querySelector("#race [data-mark-down-fallback]"));
    await page.evaluate(async () => {
        const race = document.querySelector("#race");
        const ready = new Promise(resolve => race.addEventListener("mark-down-ready", resolve, { once: true }));
        race.setAttribute("src", "/race-new.md");
        await ready;
    });
    await page.evaluate(async () => {
        document.querySelector("#shadow-source").attachShadow({ mode: "open" }).textContent = "Preserved shadow";
        const md = document.createElement("mark-down");
        md.id = "subject";
        md.textContent = [
            "# Specialized content",
            '```load from="#snippet"', "```",
            '```load from="#shadow-source"', "```",
            "```load /nested.md", "```",
            "```logo.svg", "```",
            "```/customElements/define/fence-demo", "Component payload", "```",
        ].join("\n");
        const ready = new Promise(resolve => md.addEventListener("mark-down-ready", evt => {
            if (evt.target === md) resolve();
        }));
        document.body.append(md);
        await ready;
    });
    assert.equal(lazyRequests, 1, "Specialized fences share one optional request");
    assert((await page.locator("#race").textContent()).includes("Fresh content"));
    assert.equal(await page.evaluate(() => window.raceEvents), 1, "An older optional job cannot finish the current render");
    const cached = await page.evaluate(async () => {
        // Isolate the snapshot boundary; the main verifier exercises real IndexedDB separately.
        customElements.define("indexed-db", class extends HTMLElement {
            writes = [];
            async read() { return null; }
            write(html) { this.writes.push(html); }
            __dispatch() {}
        });
        const md = document.createElement("mark-down");
        md.textContent = '```load from="#snippet"\n```';
        const cache = document.createElement("indexed-db");
        md.append(cache);
        const ready = new Promise(resolve => md.addEventListener("mark-down-ready", resolve, { once: true }));
        document.body.append(md);
        await ready;
        return cache.writes;
    });
    if (blocked) assert.equal(cached.length, 0, "Loading fallbacks are never persisted as completed snapshots");
    else assert(cached[0].includes("Cloned template") && !cached[0].includes("data-mark-down-fallback"));
    if (blocked) {
        assert(await page.locator("#subject mark-down-load pre").first().isVisible());
        assert((await page.locator("#subject").textContent()).includes("Specialized content"));
    } else {
        assert.equal(await page.locator("#subject mark-down-load article b").textContent(), "Cloned template");
        assert.equal(await page.locator("#subject mark-down-load #shadow-source").evaluate(node => node.shadowRoot.textContent), "Preserved shadow");
        await page.waitForFunction(() => document.querySelector('#subject mark-down[src="/nested.md"]')?.textContent.includes("External Markdown"));
        assert.equal(await page.locator("#subject load-file").getAttribute("src"), "/svg/logo.svg");
        await page.waitForFunction(() => document.querySelector("fence-demo")?.dataset.ready === "yes");
        assert.equal(await page.locator("fence-demo").textContent(), "Component payload");
        await page.evaluate(() => customElements.define("late-fence-demo", class extends HTMLElement {
            connectedCallback() { this.textContent = "Upgraded natively"; }
        }));
        assert.equal(await page.locator("#subject late-fence-demo").textContent(), "Upgraded natively");
        await page.evaluate(() => {
            const legacy = document.createElement("mark-down-img2");
            legacy.id = "legacy";
            legacy.setAttribute("src", "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>");
            document.body.append(legacy);
        });
        await page.waitForFunction(() => document.querySelector("#legacy")?.shadowRoot?.querySelector("img"));
        const stable = await page.evaluate(async () => {
            const legacy = document.querySelector("#legacy");
            const image = legacy.shadowRoot.querySelector("img");
            legacy.remove(); document.body.append(legacy);
            await Promise.resolve();
            return image === legacy.shadowRoot.querySelector("img");
        });
        assert(stable, "Deferred older APIs retain their DOM on reconnect");
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`${minified ? "Minified" : "Source"}, ${blocked ? "blocked" : "loaded"}: specialized fences, fallback and retained APIs passed.`);
}

/** Exercise the ```list theming fence with the real global Markdown stylesheet.
 * @param {object} options - Browser and distribution.
 * @returns {Promise<void>} Resolves after all assertions.
 */
async function verifyListFence({ browser, minified }) {
    const page = await browser.newPage();
    const errors = [];
    const warnings = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "warning") warnings.push(message.text()); });
    await page.route("**/*", route => {
        const url = new URL(route.request().url());
        if (url.pathname === "/fixture.html") return route.fulfill({ contentType: "text/html", body:
            '<!doctype html><link rel="stylesheet" href="/wcq-global-styles-markdown.css">' +
            `<script src="/customElements/define/mark-down/mark-down${minified ? ".min" : ""}.js"></script>` });
        const file = path.join(root, url.pathname);
        if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: "Missing asset" });
        return route.fulfill({ contentType: url.pathname.endsWith(".js") ? "text/javascript" : "text/css", body: fs.readFileSync(file) });
    });
    await page.goto("http://list.test/fixture.html");
    const result = await page.evaluate(async () => {
        const md = document.createElement("mark-down");
        md.textContent = [
            "```list bgcolor=navy color=gold sub=red li-1=🟢 li-2=🟩 li-3=🔸 sxub=red xbgcolor=red xli-2=X",
            "* one", "  * two", "    * three", "      * four",
            "```",
            "```list li-1=\"\" color=notacolor",
            "* hidden",
            "```",
            "```list li-1=🟢 li-2=🟩",
            "1. first", "   * nested",
            "```",
            "* plain",
        ].join("\n");
        const ready = new Promise(resolve => md.addEventListener("mark-down-ready", evt => {
            if (evt.target === md) resolve();
        }));
        document.body.append(md);
        await ready;
        const [themed, hidden, ordered] = md.querySelectorAll("mark-down-list");
        const marker = li => li && getComputedStyle(li, "::marker").content;
        const items = themed.querySelectorAll("li");
        const plain = [...md.querySelectorAll("li")].find(li => !li.closest("mark-down-list"));
        return {
            attributes: themed.getAttributeNames().sort(),
            properties: ["--li-1", "--li-2", "--li-3", "--list-bgcolor", "--list-color", "--list-sub"].map(name => themed.style.getPropertyValue(name)),
            padding: getComputedStyle(themed).paddingLeft,
            hiddenPadding: getComputedStyle(hidden).paddingLeft,
            markers: [...items].map(marker),
            depth: [...items].map(li => { let n = 0; for (let e = li; e && e !== themed; e = e.parentElement) if (e.localName === "li") n++; return n; }),
            hiddenMarker: marker(hidden.querySelector("li")),
            hiddenColor: hidden.style.getPropertyValue("--list-color"),
            orderedMarker: marker(ordered.querySelector("ol > li")),
            orderedNestedMarker: marker(ordered.querySelector("ol > li > ul > li")),
            themedColor: getComputedStyle(items[0]).color,
            plainColor: getComputedStyle(plain).color,
            pageColor: getComputedStyle(md).color,
        };
    });
    assert.deepEqual(result.attributes, ["language", "style"], "Consumed attributes are removed from <mark-down-list>");
    assert.deepEqual(result.properties, ['"🟢 "', '"🟩 "', '"🔸 "', "navy", "gold", "red"]);
    assert.equal(result.padding, "16px", "A background brings inner padding");
    assert.equal(result.hiddenPadding, "0px", "Fences without a background stay flush");
    assert.deepEqual(result.depth, [1, 2, 3, 4], "Fixture nests four levels deep");
    assert.deepEqual(result.markers, ['"🟢 "', '"🟩 "', '"🔸 "', '"🔸 "'], "li-3 covers level 3 and deeper");
    assert.equal(result.hiddenMarker, '""', 'li-1="" hides the marker');
    assert.equal(result.hiddenColor, "", "Invalid colours are not applied");
    assert.notEqual(result.orderedMarker, '"🟢 "', "Ordered items keep their numbers");
    assert.equal(result.orderedNestedMarker, '"🟩 "', "ul items under an ol still get their marker");
    assert.equal(result.themedColor, "rgb(255, 215, 0)", "Fenced lists are gold");
    assert.equal(result.plainColor, result.pageColor, "Plain lists inherit the page colour");
    const listWarnings = warnings.filter(text => text.includes("```list fence"));
    if (minified) assert.equal(listWarnings.length, 0, "Terser drop_console strips authoring warnings");
    else {
        assert.equal(listWarnings.length, 2, "One warning per fence with problems");
        assert(listWarnings[0].includes('unknown attribute "sxub"'));
        assert(!/xbgcolor|xli-2/.test(listWarnings[0]), "x-prefixed attributes are switched off silently");
        assert(listWarnings[1].includes('color="notacolor" is not a CSS color'));
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`${minified ? "Minified" : "Source"}: list fence passed.`);
}

/** Exercise ```jsconsole explain: recording, rules, unlocking, persistence and reset, with the real qcode editor.
 * @param {object} options - Browser and distribution.
 * @returns {Promise<void>} Resolves after all assertions.
 */
async function verifyExplain({ browser, minified }) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = [];
    const warnings = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "warning") warnings.push(message.text()); });
    await page.route("**/*", route => {
        const url = new URL(route.request().url());
        if (url.pathname === "/fixture.html") return route.fulfill({ contentType: "text/html", body:
            '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/wcq-global-styles-markdown.css">' +
            '<script src="/helper.js"></script><script src="/qcode/qcode-font.js"></script>' +
            `<script src="/customElements/define/mark-down/mark-down${minified ? ".min" : ""}.js"></script>` });
        if (url.pathname === "/helper.js") return route.fulfill({ contentType: "text/javascript", body: bootstrap });
        const file = path.join(root, decodeURIComponent(url.pathname));
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: "Missing asset" });
        const contentType = { ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" }[path.extname(file)];
        return route.fulfill({ contentType: contentType || "text/plain", body: fs.readFileSync(file) });
    });
    const markdown = [
        "```jsconsole explain",
        'console.log("name", "my-tag", false);',
        "```",
        "```explain",
        'when output-has="your-tag" output-has="true"',
        "You **renamed** it.",
        "",
        "when error",
        "Something threw.",
        "",
        "when source-has=/never/i",
        "Never shown.",
        "```",
        "```jsconsole explain",
        'console.log("orphan");',
        "```",
    ].join("\n");
    const render = async () => {
        await page.goto("http://explain.test/fixture.html");
        await page.evaluate(async markdown => {
            const md = document.createElement("mark-down");
            md.textContent = markdown;
            const ready = new Promise(resolve => md.addEventListener("mark-down-ready", evt => {
                if (evt.target === md) resolve();
            }));
            document.body.append(md);
            await ready;
        }, markdown);
        await page.waitForFunction(() => document.querySelector("mark-down-jsconsole qcode-view")?.textarea
            && document.querySelector("mark-down-console").shadowRoot?.querySelector("header button"));
        // autorun only applies to .md files on site paths; run the original code by hand.
        await page.evaluate(() => document.querySelector("mark-down-console").shadowRoot.querySelector("header button").click());
        await page.waitForFunction(() => document.querySelector("mark-down-console").shadowRoot.querySelector("pre").textContent.includes("my-tag"));
    };
    const panel = page.locator("mark-down-explain");
    // Type like a reader: fill fires input events on the editor's textarea.
    const setSource = source => page.locator("mark-down-jsconsole qcode-view textarea").first().fill(source);
    const stored = () => page.evaluate(() => {
        const key = Object.keys(localStorage).find(key => key.startsWith("mark-down-explain:"));
        return key ? JSON.parse(localStorage.getItem(key)) : null;
    });
    const settle = () => page.waitForTimeout(1200);

    await render();
    await settle();
    assert.equal(await panel.isHidden(), true, "Nothing shows before the reader changes the code");
    assert.equal(await panel.getAttribute("aria-live"), "polite");
    assert.equal(await stored(), null, "The original code is not recorded");
    assert.equal(await page.locator("mark-down-console").first().getAttribute("explain"), "true", "explain moves to the console");

    // Typing: every edit re-runs, only the settled source counts.
    for (const name of ["y", "yo", "you", "your-", "your-tag"]) await setSource(`console.log("name", "${name}", true);`);
    await settle();
    let state = await stored();
    assert.equal(state.entries.length, 1, "Rapid edits record one settled run");
    assert.equal(state.entries[0].output, "name your-tag true", "Rules see the raw output, not ✅️");
    assert.equal(await panel.locator("article").count(), 1);
    assert.equal(await panel.locator("article.newest strong").textContent(), "renamed", "Explanations render as Markdown");

    await setSource('throw new Error("boom");');
    await settle();
    assert.deepEqual(await panel.locator("article").allTextContents(), ["You renamed it.", "Something threw."], "Unlocked explanations stay");
    assert.equal(await panel.locator("article.newest").textContent(), "Something threw.");
    await setSource('throw new Error("boom");   ');
    await settle();
    assert.equal((await stored()).entries.length, 2, "Identical and whitespace-only runs are not recorded twice");

    await render();
    assert.equal(await panel.locator("article").count(), 2, "Unlocked explanations survive a reload");
    await panel.locator(".explain-reset").click();
    await page.waitForFunction(() => document.querySelector("mark-down-jsconsole qcode-view").value.includes("my-tag"));
    await settle();
    state = await stored();
    assert.deepEqual([state.entries.length, state.unlocked.length], [0, 0], "Reset clears the recording");
    assert.equal(await panel.isHidden(), true, "Reset hides the panel");

    const orphanWarnings = warnings.filter(text => text.includes("no ```explain fence"));
    // qcode/markdown-explain.js is not part of the minified mark-down build, so it warns in both.
    assert.equal(orphanWarnings.length, 2, "A console without an explain fence warns once per render");
    // "boom" is the reader's own uncaught error, thrown inside the console iframe on purpose.
    assert.deepEqual(errors.filter(message => message !== "boom"), []);
    await context.close();
    console.log(`${minified ? "Minified" : "Source"}: jsconsole explain passed.`);
}

/** Many code fences rendered together call loadScript for qcode-view.js once, and every fence still becomes a <qcode-view>.
 * @param {object} options - Browser and distribution.
 * @returns {Promise<void>} Resolves after all assertions.
 */
async function verifyQcodeViewLoadsOnce({ browser, minified }) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = [];
    let loads = 0;
    page.on("pageerror", error => errors.push(error.message));
    // The browser merges identical script requests, so count the loader calls WCQ.loadScript logs.
    page.on("console", message => { if (/loadScript .*qcode-view\.js/.test(message.text())) loads++; });
    await page.route("**/*", route => {
        const url = new URL(route.request().url());
        if (url.pathname === "/fixture.html") return route.fulfill({ contentType: "text/html", body:
            '<!doctype html><meta charset="utf-8"><script src="/helper.js"></script><script src="/qcode/qcode-font.js"></script>' +
            `<script src="/customElements/define/mark-down/mark-down${minified ? ".min" : ""}.js"></script>` });
        if (url.pathname === "/helper.js") return route.fulfill({ contentType: "text/javascript", body: bootstrap });
        const file = path.join(root, decodeURIComponent(url.pathname));
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: "Missing asset" });
        const contentType = { ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" }[path.extname(file)];
        return route.fulfill({ contentType: contentType || "text/plain", body: fs.readFileSync(file) });
    });
    const fences = 5;
    await page.goto("http://once.test/fixture.html");
    await page.evaluate(markdown => {
        const md = document.createElement("mark-down");
        md.textContent = markdown;
        document.body.append(md);
    }, Array.from({ length: fences }, (_, index) => `\`\`\`js\nconsole.log(${index});\n\`\`\``).join("\n\n"));
    await page.waitForFunction(count => document.querySelectorAll("mark-down qcode-view").length === count, fences);
    assert.equal(loads, 1, `loadScript called ${loads} times for qcode-view.js`);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`${minified ? "Minified" : "Source"}: qcode-view loads once for ${fences} fences.`);
}

(async () => {
    const browser = await chromium.launch();
    try {
        for (const minified of [false, true]) {
            if (minified && !fs.existsSync(path.join(root, "customElements/define/mark-down/mark-down.min.js"))) {
                console.warn("SKIPPED minified list fence check: mark-down.min.js is not built.");
            } else {
                await verifyListFence({ browser, minified });
                await verifyExplain({ browser, minified });
                await verifyQcodeViewLoadsOnce({ browser, minified });
            }
        }
        for (const minified of [false, true]) {
            for (const blocked of [false, true]) await verify({ browser, minified, blocked });
        }
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
