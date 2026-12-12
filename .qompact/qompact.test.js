// Tests for qompact.js: node --test .qompact/   (Node 20+, no dependencies besides terser for the build tests)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const q = require("./qompact.js");

// A fresh temporary folder with the given files ({ "name": "content" }); removed after the test
function tempFolder(t, files = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "qompact-test-"));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    for (const [name, content] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
        fs.writeFileSync(path.join(dir, name), content);
    }
    return dir;
}

test("removeMarkedLines drops lines containing a marker, including suffixed variants", () => {
    const source = "a\nb // NOTDETAIL0\nc // KEEP\nd // NOTDETAIL";
    assert.equal(q.removeMarkedLines(source, ["NOTDETAIL"]), "a\nc // KEEP");
    assert.equal(q.removeMarkedLines(source, []), source);
});

test("uncommentMarker turns marked comment lines into code and keeps indentation", () => {
    const source = "  // UNCOMMENT_FULL: go();\n// UNCOMMENT_FULLER: no();\n// OTHER: no();";
    assert.equal(q.uncommentMarker(source, "UNCOMMENT_FULL"), "  go();\n// UNCOMMENT_FULLER: no();\n// OTHER: no();");
});

test("replaceDunderNames shortens whole __names, keeps __x__ names and avoids taken $names", () => {
    const source = 'this.__state = 1; obj["__state"]; court_pip__size; __proto__; this.__render(); let $0;';
    const result = q.replaceDunderNames(source);
    assert.equal(result, 'this.$1 = 1; obj["$1"]; court_pip__size; __proto__; this.$2(); let $0;');
    assert.equal(q.replaceDunderNames("no names"), "no names");
});

test("stringSegments finds string literals, skips comments and leaves out ${ } expressions", () => {
    const source = "// don't\n/* it's */ const a = 'x', b = \"y\\\"z\", c = `t ${ { k: `inner` }.k } u`;";
    assert.deepEqual(q.stringSegments(source), [
        { quote: "'", text: "x" },
        { quote: '"', text: 'y\\"z' },
        { quote: "`", text: "inner" },
        { quote: "`", text: "t  u" }
    ]);
});

test("dunderNamesInMarkup reports __names in template text and HTML strings only", () => {
    const source = [
        'obj["__plain"];',                       // plain string: fine
        "html = `<div part='__part'>${this.__expr}</div>`;", // template text: risky; ${ } code: fine
        'el.innerHTML = "<b class=__cls>";',     // HTML string: risky
        "x = `__proto__`;"                       // ends in __: never renamed
    ].join("\n");
    assert.deepEqual(q.dunderNamesInMarkup(source), ["__part", "__cls"]);
});

test("expandIncludes expands nested includes relative to the including file", t => {
    const dir = tempFolder(t, {
        "main.js": "a\n  // INCLUDE:sub/one.js\nz",
        "sub/one.js": "one\n// INCLUDE:two.js",
        "sub/two.js": "two"
    });
    const files = new Set();
    assert.equal(q.expandIncludes(path.join(dir, "main.js"), [], files), "a\none\ntwo\nz");
    assert.equal(files.size, 3);
});

test("expandIncludes stops on circular and missing includes", t => {
    const dir = tempFolder(t, { "a.js": "// INCLUDE:b.js", "b.js": "// INCLUDE:a.js", "c.js": "// INCLUDE:none.js" });
    assert.throws(() => q.expandIncludes(path.join(dir, "a.js")), /Circular INCLUDE/);
    assert.throws(() => q.expandIncludes(path.join(dir, "c.js")), /INCLUDE file not found/);
});

test("mergeOptions merges objects per setting, replaces arrays, and treats output/format as one", () => {
    const base = { compress: { passes: 1, unused: true }, output: { comments: 0 }, mangle: { reserved: ["A"] } };
    const merged = q.mergeOptions(base, { compress: { passes: 2 }, format: { beautify: true }, mangle: { reserved: [] } });
    assert.deepEqual(merged, {
        compress: { passes: 2, unused: true },
        output: { comments: 0, beautify: true },
        mangle: { reserved: [] }
    });
    assert.equal(q.mergeOptions(base, { mangle: false }).mangle, false);
});

test("terserOptionsFor: the package.json preamble is the base, every other preamble overrules it", () => {
    const readOptionsFile = () => ({ output: { comments: 0, preamble: "//terser file" }, compress: { drop_console: 1 } });
    const settings = { preamble: "//repo" };
    const preambleOf = (config, output = {}, options = {}) =>
        q.terserOptionsFor(config, output, ".", options, readOptionsFile, settings).output.preamble;
    assert.equal(preambleOf({}), "//repo");
    assert.equal(preambleOf({ terser: { output: { preamble: "//folder terser" } } }), "//folder terser");
    assert.equal(preambleOf({ preamble: "folder" }), "//folder");
    assert.equal(preambleOf({ preamble: "//folder" }, { preamble: "//output" }), "//output");
    assert.equal(preambleOf({ preamble: "//folder" }, { preamble: "//output" }, { preamble: "//cli" }), "//cli");
    assert.equal(preambleOf({ preamble: "" }), undefined);
});

test("terserOptionsFor: dropconsole overrules compress.drop_console, compress:false stays off unless true", () => {
    const options = (file, config, cli = {}) => q.terserOptionsFor(config, {}, ".", cli, () => file, {});
    assert.equal(options({ compress: { drop_console: 1 } }, { dropconsole: false }).compress.drop_console, false);
    assert.equal(options({ compress: {} }, {}, { dropconsole: "true" }).compress.drop_console, true);
    assert.equal(options({ compress: false }, { dropconsole: false }).compress, false);
    assert.deepEqual(options({ compress: false }, { dropconsole: true }).compress, { drop_console: true });
});

test("applyTransforms runs modules in order, async too, and reloads them", async t => {
    const dir = tempFolder(t, {
        "upper.js": "module.exports = source => source.toUpperCase();",
        "suffix.js": "exports.default = async (source, { output }) => source + output.file;",
        "bad.js": "module.exports = () => 42;"
    });
    const files = new Set();
    const context = { file: "x.js", output: { file: "!" }, root: dir };
    assert.equal(await q.applyTransforms("ab", ["./upper.js", "./suffix.js"], context, files), "AB!");
    assert.equal(files.size, 2);
    fs.writeFileSync(path.join(dir, "upper.js"), "module.exports = source => source + source;");
    assert.equal(await q.applyTransforms("ab", "./upper.js", context), "abab");
    await assert.rejects(q.applyTransforms("ab", "./bad.js", context), /did not return a string/);
    await assert.rejects(q.applyTransforms("ab", "./none.js", context), /Transform not found/);
});

test("repoSettings reads folders and preamble relative to package.json", t => {
    const dir = tempFolder(t, { "package.json": JSON.stringify({ qompact: { folders: "src", preamble: "//p" } }) });
    assert.deepEqual(q.repoSettings(path.join(dir, "package.json")), { folders: [path.join(dir, "src")], preamble: "//p" });
    assert.deepEqual(q.repoSettings(path.join(dir, "none.json")), { folders: [] });
});

test("build runs every step and writes the outputs", async t => {
    const dir = tempFolder(t, {
        "src.js": "// INCLUDE:part.js\nconsole.log('x'); // DEBUG\n// FULL: full();\n",
        "part.js": "window.__count = 1 === 1;",
        "suffix.transform.js": "module.exports = source => source + '/* transformed */';",
        "build-sources.json": JSON.stringify({
            sources: {
                "src.js": [{
                    file: "out.js", include: true, uncomment: ["FULL"], removemarkers: ["DEBUG"],
                    replace: [["===", "=="]], replace__: true, transform: "./suffix.transform.js"
                }]
            }
        })
    });
    const results = await q.build(dir, { force: true });
    assert.equal(fs.readFileSync(path.join(dir, "out.js"), "utf8"), "window.$0 = 1 == 1;\nfull();\n/* transformed */");
    assert.equal(results[0].file, "out.js");
});

test("build writes nothing when one output fails", async t => {
    const dir = tempFolder(t, {
        "src.js": "let x = 1;",
        "build-sources.json": JSON.stringify({
            sources: { "src.js": [{ file: "plain.js" }, { file: "broken.min.js", minify: true, replace: [["=", "= ="]] }] }
        })
    });
    await assert.rejects(q.build(dir, { force: true }));
    assert.equal(fs.existsSync(path.join(dir, "plain.js")), false);
    assert.equal(fs.existsSync(path.join(dir, "broken.min.js")), false);
});
