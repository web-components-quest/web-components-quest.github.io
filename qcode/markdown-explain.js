// ```jsconsole explain: record what the reader changes and unlock authored explanations.
// Loaded by markdown-console.js only for a console with the explain attribute.
// The rules come from the ```explain fence directly after the console:
//
//   when source-lacks=/-/ output-has="not a valid custom element name"
//   Markdown explanation, up to the next when line.
//
// Conditions: output-has, output-lacks, source-has, source-lacks (text or /regex/flags) and error.
// The recording stays in localStorage on the reader's device; nothing is sent anywhere.

const EXPLAIN_TAG = "mark-down-explain";
const STORAGE_PREFIX = "mark-down-explain:";
const SETTLE_DELAY = 800; // ms without edits or output before a run counts
const MAX_ENTRIES = 50;
const TEXT_CONDITIONS = ["output-has", "output-lacks", "source-has", "source-lacks"];
const RULE_START = /^\s*when(?:\s|$)/;

// Whitespace-only edits are not changes.
const normalize = (source = "") => String(source).replace(/\s+/g, "");

// ======================================================================== hash
/** FNV-1a, enough to tell example code and rules apart in storage keys. */
const hash = (text = "") => {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    return (h >>> 0).toString(36);
};

// ======================================================================== parseWhen
/** Parses `when key=value key2="x y" key3=/re/i error` into conditions; unknown keys are reported. */
const parseWhen = (line, problems) => {
    const conditions = [];
    const token = /\s*([a-z-]+)(?:=(?:"([^"]*)"|'([^']*)'|\/((?:\\.|[^/\\])*)\/([a-z]*)|(\S+)))?/y;
    const source = line.replace(RULE_START, "");
    token.lastIndex = 0;
    let match;
    while (token.lastIndex < source.length && (match = token.exec(source))) {
        const [, name, double, single, regex, flags, bare] = match;
        if (name === "error") conditions.push({ name });
        else if (!TEXT_CONDITIONS.includes(name)) problems.push(`unknown condition "${name}"`);
        else if (regex !== undefined) {
            try { conditions.push({ name, test: new RegExp(regex, flags) }); }
            catch { problems.push(`invalid regex /${regex}/${flags}`); }
        } else {
            const text = double ?? single ?? bare;
            if (text === undefined) problems.push(`"${name}" needs a value`);
            else conditions.push({ name, test: text });
        }
    }
    if (source.slice(token.lastIndex).trim()) problems.push(`cannot read "${source.slice(token.lastIndex).trim()}"`);
    return conditions;
};

// ======================================================================== parseRules
/** Splits the explain fence body into rules: a when line, then Markdown up to the next when line. */
export const parseRules = (body = "", problems = []) => {
    const rules = [];
    for (const line of String(body).replace(/\r\n?/g, "\n").split("\n")) {
        if (RULE_START.test(line)) rules.push({ when: line.trim(), conditions: parseWhen(line, problems), lines: [] });
        else if (rules.length) rules.at(-1).lines.push(line);
        else if (line.trim()) problems.push("text before the first when line is ignored");
    }
    for (const rule of rules) {
        rule.markdown = rule.lines.join("\n").trim();
        rule.id = hash(rule.when + "\n" + rule.markdown);
        if (!rule.conditions.length) problems.push(`"${rule.when}" has no conditions`);
    }
    return rules.filter(rule => rule.conditions.length);
};

// ======================================================================== matches
/** True when every condition of the rule holds for one settled run. */
export const matches = (rule, { source, output, error }) => rule.conditions.every(({ name, test }) => {
    if (name === "error") return error;
    const text = name.startsWith("output") ? output : source;
    const found = typeof test === "string" ? text.includes(test) : test.test(text);
    return name.endsWith("-has") ? found : !found;
});

// ======================================================================== attachExplain
/**
 * Connects a live console to the explain fence after it.
 * @param {object} options
 * @param {HTMLElement} options.host - The <mark-down-console> element.
 * @param {HTMLElement} options.codeFence - The <mark-down-jsconsole> before it.
 * @param {() => string} options.readSource - Current editor text.
 * @param {() => {output: string, error: boolean}} options.readRun - Raw output of the current run.
 * @returns {{activity: () => void, cleanup: () => void} | null} Call activity() on every run and console message.
 */
export function attachExplain({ host, codeFence, readSource, readRun }) {
    const panel = host.nextElementSibling;
    if (panel?.localName !== EXPLAIN_TAG) {
        console.warn("```jsconsole explain: no ```explain fence directly after this console.", host);
        return null;
    }
    const template = panel.querySelector(":scope > template");
    const problems = [];
    const rules = parseRules(template?.content.textContent || "", problems);
    if (problems.length) console.warn(`\`\`\`explain fence: ${problems.join(", ")}.`, panel);

    const original = readSource();
    const key = STORAGE_PREFIX + location.pathname + ":" + (codeFence.id || hash(normalize(original)));
    const load = () => {
        try {
            const stored = JSON.parse(localStorage.getItem(key) || "null");
            if (Array.isArray(stored?.entries) && Array.isArray(stored?.unlocked)) return stored;
        } catch { }
        return { entries: [], unlocked: [] };
    };
    const save = () => {
        try { localStorage.setItem(key, JSON.stringify(state)); } catch { }
    };
    let state = load();
    // Rules the author has since removed or rewritten no longer count as unlocked.
    state.unlocked = state.unlocked.filter(id => rules.some(rule => rule.id === id));

    panel.setAttribute("aria-live", "polite");
    const render = () => {
        // Remove what an earlier mount or a cached snapshot left; the template keeps the rules.
        for (const child of [...panel.children]) if (child !== template) child.remove();
        state.unlocked.forEach((id, index) => {
            const rule = rules.find(rule => rule.id === id);
            const article = document.createElement("article");
            article.className = "explanation";
            article.dataset.rule = id;
            if (index === state.unlocked.length - 1 && state.fresh === id) article.classList.add("newest");
            const markdown = document.createElement("mark-down");
            markdown.textContent = rule.markdown;
            article.append(markdown);
            panel.append(article);
        });
        if (state.entries.length) {
            const reset = document.createElement("button");
            reset.type = "button";
            reset.className = "explain-reset";
            reset.textContent = "Reset example";
            reset.onclick = () => {
                state = { entries: [], unlocked: [] };
                save();
                render();
                const view = codeFence.querySelector("qcode-view");
                if (view) {
                    view.value = original;
                    // Assigning value is silent; an input event takes the typing path, so the live console re-runs.
                    view.textarea?.dispatchEvent(new Event("input"));
                }
            };
            panel.append(reset);
        }
        panel.hidden = !panel.querySelector(":scope > :is(article, button)");
    };

    const settle = () => {
        const source = readSource();
        if (normalize(source) === normalize(original)) return; // Only what the reader changed counts.
        const { output, error } = readRun();
        const last = state.entries.at(-1);
        if (last && normalize(last.source) === normalize(source) && last.output === output && last.error === error) return;
        state.entries.push({ source, output, error, time: Date.now() });
        state.entries = state.entries.slice(-MAX_ENTRIES);
        const unlocked = rules.filter(rule => !state.unlocked.includes(rule.id) && matches(rule, { source, output, error }));
        state.unlocked.push(...unlocked.map(rule => rule.id));
        state.fresh = unlocked.at(-1)?.id || state.fresh;
        save();
        render();
    };

    let timer = 0;
    const activity = () => {
        clearTimeout(timer);
        timer = setTimeout(settle, SETTLE_DELAY);
    };
    render();
    return { activity, cleanup: () => clearTimeout(timer) };
}
