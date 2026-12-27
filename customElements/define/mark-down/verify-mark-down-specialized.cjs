// Run: node customElements/define/mark-down/verify-mark-down-specialized.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "../../..");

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
            "```list bgcolor=navy color=gold sub=red li-1=🟢 li-2=🟩 li-3=🔸 sxub=red",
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
        assert(listWarnings[1].includes('color="notacolor" is not a CSS color'));
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`${minified ? "Minified" : "Source"}: list fence passed.`);
}

(async () => {
    const browser = await chromium.launch();
    try {
        for (const minified of [false, true]) {
            if (minified && !fs.existsSync(path.join(root, "customElements/define/mark-down/mark-down.min.js"))) {
                console.warn("SKIPPED minified list fence check: mark-down.min.js is not built.");
            } else await verifyListFence({ browser, minified });
        }
        for (const minified of [false, true]) {
            for (const blocked of [false, true]) await verify({ browser, minified, blocked });
        }
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
