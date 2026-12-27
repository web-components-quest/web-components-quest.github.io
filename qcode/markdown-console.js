import { addCopyButton, copyText } from "./qcode-copy.js";
import "./qcode-repl-output.js";

function autoRun(host) {
    if (host.getAttribute("autorun") === "false") return false;
    let owner = host.closest("mark-down");
    while (owner?.parentElement?.closest("mark-down")) owner = owner.parentElement.closest("mark-down");
    if (owner?.hasAttribute("manual-console")) return false;
    const src = owner?.getAttribute("fetched-src") || owner?.getAttribute("src");
    if (!src || src.startsWith("url")) return false;
    const url = new URL(src, document.baseURI);
    if (url.origin !== location.origin || !url.pathname.endsWith(".md")) return false;
    return /^\/(blog|courses|topic|lesson)\//.test(url.pathname) || host.hasAttribute("autorun");
}

// Align the columns in both the monospace display and the clipboard text.
function formatTable(args, formatValue) {
    let data, fields;
    try {
        data = JSON.parse(args[0]);
        if (args[1]) fields = JSON.parse(args[1]);
    } catch { return args.join(" "); }
    if (!data || typeof data !== "object") return args.join(" ");
    const rows = Object.entries(data).map(([key, value]) => [
        key, value && typeof value === "object" ? value : { Value: value }
    ]);
    const columns = Array.isArray(fields) ? fields : [...new Set(rows.flatMap(([, row]) => Object.keys(row)))];
    const lines = [["(index)", ...columns], ...rows.map(([key, row]) =>
        [key, ...columns.map(column => Object.hasOwn(row, column) ? formatValue(row[column], true) : "")])];
    const widths = lines[0].map((_, i) => lines.reduce((n, line) => Math.max(n, String(line[i]).length), 0));
    return lines.map(line => line.map((value, i) => String(value).padEnd(widths[i])).join("  ").trimEnd()).join("\n");
}

export function mountConsole(host) {
    const root = host.shadowRoot || host.attachShadow({ mode: "open" });
    root.innerHTML = `
        <style>
            :host{display:block;position:relative;background:#11161e;color:#eef3fa;border-radius:6px;margin:.6em 0;overflow:hidden}
            header{display:flex;align-items:center;gap:12px;padding:5px 36px 5px 12px;background:#202733;font:600 13px system-ui}
            button{cursor:pointer;color:inherit;background:transparent;border:1px solid #8794a7;border-radius:4px;padding:2px 8px}
            pre{margin:0;padding:10px 12px;overflow:auto;white-space:pre;font:14px/1.5 monospace;max-height:60vh;min-height:1.5em}
            .info{color:#8acbff}.warn{color:#ffcb78}.error{color:#ff9292}
            qcode-repl-output{display:none}
        </style>
        <header>Console</header><pre role="log" aria-label="JavaScript output"></pre>`;
    const output = root.querySelector("pre");
    const rows = Number(host.getAttribute("rows"));
    if (Number.isInteger(rows) && rows > 0) output.style.height = rows * 1.5 + "em";
    addCopyButton(host, "Copy console output", (_, detail) => {
        detail.value = output.textContent;
        return copyText(detail.value);
    });
    if (host.textContent.trim()) {
        output.textContent = host.textContent;
        return;
    }
    const previous = host.previousElementSibling;
    if (!previous?.matches("mark-down-jsconsole, mark-down-js, mark-down-javascript")) {
        output.textContent = "Place this console immediately after a js or javascript fence.";
        return;
    }

    const live = previous.matches("mark-down-jsconsole");
    const formatValue = (value, table = false) => {
        if (live && (value === true || value === "true")) return "✅️";
        if (live && (value === false || value === "false")) return "❌";
        return table ? JSON.stringify(value) : value;
    };
    const runner = document.createElement("qcode-repl-output");
    root.append(runner);
    // Raw text of the current output, before ✅️/❌ formatting, for ```jsconsole explain rules.
    let rawLines = [];
    let hadError = false;
    let explain = null;
    const clearOutput = () => {
        output.replaceChildren();
        rawLines = [];
        hadError = false;
    };
    runner.addEventListener("code-repl-console", event => {
        event.stopPropagation();
        const { method, args } = event.detail;
        if (method === "clear") {
            clearOutput();
            return explain?.activity();
        }
        if (!Array.isArray(args) || !["log","debug","info","warn","error","table"].includes(method)) return;
        rawLines.push(args.join(" "));
        if (method === "error") hadError = true;
        explain?.activity();
        const line = document.createElement("span");
        line.className = method;
        const text = method === "table" ? formatTable(args, formatValue) : args.map(value => formatValue(value)).join(" ");
        line.textContent = (output.childNodes.length ? "\n" : "") + text;
        output.append(line);
        output.scrollTop = output.scrollHeight;
    });

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Run";
    root.querySelector("header").append(button);
    const readSource = () => previous.querySelector("qcode-view")?.textarea?.value ?? previous.textContent;
    let lastSource = readSource();
    const run = (clear = false) => {
        const source = readSource();
        lastSource = source;
        if (clear || host.hasAttribute("clear") || button.textContent === "Run") clearOutput();
        if (live) button.remove();
        else button.textContent = "Rerun";
        runner.renderoutput({ js: source, consoleOnly: true });
        explain?.activity(); // a run without output still settles
    };
    button.onclick = () => run();
    if (autoRun(host)) run();
    if (live) {
        // The editor replaces the initial code placeholder after the fence connects.
        const update = () => {
            if (readSource() !== lastSource) run(true);
        };
        previous.addEventListener("qcode-view-value-changed", update);
        let disconnected = false;
        if (host.hasAttribute("explain")) {
            import("./markdown-explain.js").then(({ attachExplain }) => {
                if (disconnected) return;
                explain = attachExplain({
                    host,
                    codeFence: previous,
                    readSource,
                    readRun: () => ({ output: rawLines.join("\n"), error: hadError }),
                });
            }).catch(error => console.error(error));
        }
        return () => {
            disconnected = true;
            explain?.cleanup();
            explain = null;
            previous.removeEventListener("qcode-view-value-changed", update);
        };
    }
}
