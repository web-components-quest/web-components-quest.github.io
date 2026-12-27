!(() => {

    /**
     * Web components defined in this file
     *
     * <mark-down-header>
     * Attributes:
     * - name: YAML declaration name used when markdown front matter is expanded.
     * Methods:
     * - constructor(): attaches an open shadow root for header rendering.
     *
     * <mark-down-raw>
     * Attributes:
     * - none documented.
     * Methods:
     * - none; acts as a marker element for raw markdown payloads.
     *
     * <mark-down-table>
     * Content:
     * - rows of plain text; two or more spaces or tabs delimit cells.
     * - if the second nonblank line is ---, the first line supplies column names.
     * Properties:
     * - value: original text; assign selected text here to replace the table.
     * - table: the generated native table (or an existing supplied native table).
     * Methods:
     * - connectedCallback(): waits for authored content, then renders once.
     * - render(): creates semantic table nodes in light DOM, inheriting the table theme.
     *
     * <mark-down-shell> / <mark-down-sh> / <mark-down-cmd>
     * Content:
     * - literal shell commands, displayed through a child <qcode-view> in light DOM.
     * Attributes:
     * - rows, marklines: optional settings forwarded to qcode-view.
     * Properties:
     * - value: command source; assigning it refreshes the viewer.
     * - view: the child qcode-view (available after the viewer is registered).
     * Methods:
     * - render(): waits for qcode-view, then creates or updates its read-only display.
     *
     * <mark-down-code-term>
     * Attributes:
     * - text content: URL-encoded inline code payload.
     * Methods:
     * - connectedCallback(): decodes text content and renders a shadow DOM <code> node.
     *
     * <mark-down-link>
     * Attributes:
     * - src: mirrored to the internal anchor href and fallback slot text.
     * Methods:
     * - constructor(): creates the shadow DOM anchor wrapper.
     * - connectedCallback(): performs the initial render.
     * - attributeChangedCallback(): rerenders when src changes.
     * - render(): synchronizes the internal anchor and visible text.
     *
     * <mark-down-code-inject>
     * Attributes:
     * - language: selects the injected renderer/viewer component.
     * - marktextcolor: stores section-level mark text colors for nested consumers.
     * - component-src: explicit script URL override for the injected component.
     * - loader-src: fallback script URL override.
     * - additional fenced-code attributes are forwarded to the injected component.
     * Methods:
     * - connectedCallback(): resolves the target component, lazy-loads it, and replaces the injector element.
     *
     * <mark-down-quote>
     * Attributes:
     * - color: explicit CSS color or a 1-based index into the current section marktextcolor list.
     * - language: consumed and removed during quote normalization.
     * Methods:
     * - connectedCallback(): wraps quote content in a nested <mark-down> instance and resolves quote color.
     *
     * <mark-down-term>
     * Attributes/content syntax:
     * - text content uses content::marktext::color.
     * - marktext may contain aliases separated by ,,.
     * - color may be a literal CSS color or a 1-based index into section marktextcolor.
     * Methods:
     * - connectedCallback(): parses term metadata, registers marktext aliases, and applies the resolved color.
     *
     * <mark-down>
     * Attributes:
     * - src: remote markdown source or url[:queryParam] indirection.
     * - section: heading title or anchor to render, including its subsections.
     * - loading: internal render-state marker toggled while content is being resolved.
     * - data-mark-down-depth: internal recursion depth marker.
     * - data-mark-down-recursion-blocked: internal recursion guard.
     * - data-mark-down-scope: scoped-style identifier for fenced style blocks.
     * Methods:
     * - connectedCallback(): queues the initial render after authored children are parsed.
     * - disconnectedCallback(): clears pending render state.
     * - attributeChangedCallback(name, oldValue, newValue): rerenders when src changes.
     * - render(): resolves markdown, cache fallback, YAML headers, and DOM replacement.
     * - md2html(mdText): converts block-level markdown into DOM nodes.
     * - parseImageMeta(altText): parses image alt payload metadata.
     * - parseInline(text): converts inline markdown, inline HTML, code spans, images, and links.
     * - __recursiveMarkdownDepth(): computes nested <mark-down> depth.
     * - __recursiveMarkdownBlocked(): prevents excessive recursive rendering.
     * - __queueMarkdownRender(): marks the instance as render-pending for page fade coordination.
     * - __finishMarkdownRender(detail): clears pending state, restores page state, and dispatches the render-finished event.
     */

    const PAGE_STATES_STORAGE_KEY = "PageStates";
    const MARKDOWN_PAGE_FADE_STYLE_ID = "mark-down-page-fade-style";
    const MARKDOWN_FADE_SUMMARY_MARKER_COLOR = "darkgoldenrod";
    const DEFAULTMARKCOLORS = ["blue", "darkgreen", "firebrick", "rebeccapurple", "darkorange", "teal"];
    const SECTION_TAG = "section";
    // sections are wrapped in <details-summary> (../details-summary/details-summary.js), loaded on first use
    const DETAILS_TAG = "details-summary";
    const DETAILS_SUMMARY_SLOT = "summary";  // its slot shown in both states, holds the section heading
    const SUMMARY_TAG = "summary";           // the native <summary> inside its shadow root, seen in composedPath()
    const ANCHOR_TAG = "a";
    const STYLE_TAG = "style";
    const CODE_TAG = "code";
    const PRE_TAG = "pre";
    const SLOT_TAG = "slot";
    const TABLE_TAG = "table";
    const TABLE_HEAD_TAG = "thead";
    const TABLE_BODY_TAG = "tbody";
    const TABLE_ROW_TAG = "tr";
    const TABLE_HEADER_TAG = "th";
    const TABLE_CELL_TAG = "td";
    const IMAGE_TAG = "img";
    const TEMPLATE_TAG = "template";
    const MARK_DOWN_TAG = "mark-down";
    const MARK_DOWN_HEADER_TAG = "mark-down-header";
    const MARK_DOWN_RAW_TAG = "mark-down-raw";
    const MARK_DOWN_CODE_TERM_TAG = "mark-down-code-term";
    const MARK_DOWN_LINK_TAG = "mark-down-link";
    const MARK_DOWN_CODE_INJECT_TAG = "mark-down-code-inject";
    const MARK_DOWN_QUOTE_TAG = "mark-down-quote";
    const MARK_DOWN_TERM_TAG = "mark-down-term";
    const MARK_DOWN_H_TAG = "mark-down-h";
    const MARK_DOWN_IMAGE_TAG = "mark-down-image";
    const MARK_DOWN_COMMENT_TAG = "mark-down-comment";
    const MARK_DOWN_TABLE_TAG = "mark-down-table";
    const MARK_DOWN_SHELL_TAG = "mark-down-shell";
    const MARK_DOWN_SH_TAG = "mark-down-sh";
    const MARK_DOWN_CMD_TAG = "mark-down-cmd";
    const SHELL_LANGUAGES = new Set(["sh", "shell", "cmd"]);
    const SHELL_VIEW_ATTRIBUTES = ["rows", "marklines", "fontsize"];
    const MARK_DOWN_HR_TAG = "mark-down-hr";
    const MARK_DOWN_ELEMENT_NAME_TAG = "mark-down-element-name";
    const QCODE_VIEW_TAG = "qcode-view";
    const LOAD_FILE_TAG = "load-file";
    const MARK_DOWN_CODE_TAG = "mark-down-code";
    const MD_CODE_TAG = "md-code";
    const RAW_MARKDOWN_CODE_TAGS = [MARK_DOWN_CODE_TAG, MD_CODE_TAG];
    const WCQ_SECTION_CLASS = "wcq-section";
    const WCQ_SECTION_SELECTOR = `.${WCQ_SECTION_CLASS}`;
    const SECTION_MARKDOWN_SELECTOR = `${SECTION_TAG},${MARK_DOWN_TAG}`;
    const MARKDOWN_PAGE_PENDING_CLASS = "mark-down-pending";
    const MARKDOWN_PAGE_READY_CLASS = "mark-down-ready";
    const _EVENT_RENDER_FINISHED = MARKDOWN_PAGE_READY_CLASS; // event name to dispatch when markdown rendering is finished
    const MARKDOWN_PAGE_FADE_TIMEOUT = 1500;
    const TERM_SEGMENT_DELIMITER = "::";
    const MARKTEXT_ALIAS_DELIMITER = ",,";
    const MARKTEXT_CLASS = "marktext";
    const EMPTY_MARKDOWN_TERM_WARNING = "Empty <mark-down-term>, forgot to escape inner content or use <mark-down-code-term> for unescaped content?";
    const SVG_LANGUAGE = "svg";
    const HTML_VIEW_LANGUAGES = new Set(["html", "css", "js"]);
    const SRC_ATTR = "src";
    const SECTION_ATTR = "section";
    const COLOR_ATTR = "color";
    const LANGUAGE_ATTR = "language";
    const MARKTEXTCOLOR_ATTR = "marktextcolor";
    const COMPONENT_SRC_ATTR = "component-src";
    const LOADER_SRC_ATTR = "loader-src";
    const LOADING_ATTR = "loading";
    const SCOPED_ATTR = "scoped";
    const MARKDOWN_STYLE_SCOPE_ATTR = "data-mark-down-scope";
    const MARK_DOWN_MAX_RECURSIVE_ADDITIONS = 2;
    const MARK_DOWN_DEPTH_ATTR = "data-mark-down-depth";
    const MARK_DOWN_RECURSION_BLOCKED_ATTR = "data-mark-down-recursion-blocked";
    const BROKEN_IMAGE_MAX_HEIGHT = "100px";
    const BROKEN_IMAGE_BORDER = "2px dashed red";
    const HEADER_LEVEL_TWO_TAG = "h2";
    const CUSTOM_ELEMENTS_DEFINE_ROOT = "/customElements/define";
    const FENCE_COMPONENT_SHORTHAND_PREFIX = "//";
    // ```list fence attributes: li-N set the bullet text per nesting level, the colours become --list-<name>.
    const LIST_MARKER_ATTRIBUTES = ["li-1", "li-2", "li-3"];
    const LIST_COLOR_ATTRIBUTES = ["bgcolor", "color", "sub"];
    const MARKDOWN_STYLESHEET_ID = "wcq-global-styles-markdown";
    const MARKDOWN_STYLESHEET_URL = new URL("../../../wcq-global-styles-markdown.css", document.currentScript?.src || location.href).href;
    const pendingMarkdownElements = new Set();
    let markdownPageFadeResolved = false;
    let markdownPageFadeClosed = document.readyState === "complete";
    let markdownPageFadeTimeout = 0;
    let markdownStylesheetPromise = null;
    // Share both in-flight requests and their resolved source text across instances.
    const markdownSourcePromises = new Map();

    // ======================================================================== class FrontMatterElement
    class FrontMatterElement extends HTMLElement {
        //  single baseclass to identify front matter elements in the DOM.
    }
    // Latest front matter value per tag. A tag can only be defined once per page, so the
    // defined class reads its value here: a later markdown document with the same key wins.
    const frontMatterValues = new Map();
    // Custom element name rules: starts with a-z, contains a dash, no uppercase.
    const isValidCustomElementName = (name = "") => /^[a-z][a-z0-9._]*-[a-z0-9._-]*$/.test(name);
    // ======================================================================== createElement
    // Retain the shared helper when available; standalone head loading needs no site loader.
    const buildElement = globalThis.WCQ?.createElement || ((tag, { attrs = {}, styles = {}, append = [], classes = [], ...props } = {}) => {
        const element = document.createElement(tag);
        Object.assign(element, props);
        const entries = attrs instanceof NamedNodeMap ? [...attrs].map(attr => [attr.name, attr.value]) : Object.entries(attrs);
        for (const [name, value] of entries) element.setAttribute(name, value);
        Object.assign(element.style, styles);
        if (classes.length) element.classList.add(...classes);
        element.append(...[append].flat(9));
        return element;
    });
    /** Use the shared builder without retaining its empty class attribute.
     * @param {string} tag - Element name.
     * @param {object} props - Builder properties and attributes.
     * @returns {HTMLElement} The created element.
     */
    const createElement = (tag, props) => {
        const element = buildElement(tag, props);
        if (element.getAttribute("class") === "") element.removeAttribute("class");
        return element;
    };
    /** Load an embedded component without requiring the broader site loader.
     * @param {object} options - Script properties, including src and optional callbacks.
     * @returns {void}
     */
    const loadScript = (options) => {
        if (globalThis.WCQ?.loadScript) { WCQ.loadScript(options); return; }
        document.head.append(createElement("script", { async: true, ...options }));
    };
    const rendererURL = document.currentScript?.src || location.href;
    // ======================================================================== loadDetailsSummary
    /** Load <details-summary> once; until then sections show their content and can not collapse.
     * @returns {void}
     */
    let detailsSummaryRequested = false;
    const loadDetailsSummary = () => {
        if (detailsSummaryRequested || customElements.get(DETAILS_TAG)) return;
        detailsSummaryRequested = true;
        loadScript({ src: new URL(`../${DETAILS_TAG}/${DETAILS_TAG}.js`, rendererURL).href });
    };
    // ======================================================================== loadQcodeView
    /** Load <qcode-view> once: every code fence asks for it before the first request can arrive.
     * @param {object} options - Script properties: src and optional callbacks.
     * @returns {void}
     */
    let qcodeViewRequested = false;
    const loadQcodeView = (options) => {
        if (qcodeViewRequested || customElements.get(QCODE_VIEW_TAG)) return;
        qcodeViewRequested = true;
        loadScript(options);
    };
    const interactionURL = new URL(/\.min\.js(?:[?#]|$)/.test(rendererURL) ? "mark-down-interactive.min.js" : "mark-down-interactive.js", rendererURL).href;
    let interactionPromise;
    let interactionHandler;
    const interactionIntent = new AbortController();
    // ======================================================================== loadInteractions
    /** Load optional behavior once; failure leaves the rendered document usable.
     * @returns {Promise<Function|null>} The deferred action handler, or null on failure.
     */
    const loadInteractions = () => interactionPromise ||= new Promise(resolve => {
        const script = createElement("script", { src: interactionURL, async: true });
        const finish = () => {
            document.removeEventListener("mark-down-interactions-ready", ready);
            interactionIntent.abort();
            script.remove();
            resolve(interactionHandler || null);
        };
        const ready = (evt) => {
            if (typeof evt.detail !== "function") return;
            interactionHandler = evt.detail;
        };
        document.addEventListener("mark-down-interactions-ready", ready);
        script.onload = finish;
        script.onerror = finish;
        document.head.append(script);
    });
    // ======================================================================== interact
    /** Forward an action without replacing DOM. Fullscreen needs the original user activation.
     * @param {string} action - Deferred action name.
     * @param {Event} evt - Original input event.
     * @returns {void}
     */
    const interact = (action, evt) => {
        if (action === "summary" && evt.ctrlKey) evt.preventDefault();
        if (interactionHandler) { interactionHandler(action, evt); return; }
        if (action === "fullscreen") {
            const img = evt.composedPath().find(node => node.localName === IMAGE_TAG);
            if (img?.requestFullscreen) {
                const result = document.fullscreenElement ? document.exitFullscreen() : img.requestFullscreen();
                result?.catch(() => { });
            } // Preserve privileged first-click behavior while the optional script loads.
            loadInteractions();
        } else {
            // composedPath() is cleared after dispatch; retain it while the dependency downloads.
            const path = evt.composedPath();
            const input = { ctrlKey: evt.ctrlKey, composedPath: () => path };
            loadInteractions().then(handler => handler?.(action, input));
        }
    };
    // Intent loads behavior before activation; these small bridges also work in shadow trees.
    for (const type of ["pointerover", "focusin", "pointerdown", "keydown"]) {
        document.addEventListener(type, evt => {
            if (evt.composedPath().some(node => node.localName?.startsWith("mark-down"))) loadInteractions();
        }, { capture: true, passive: true, signal: interactionIntent.signal });
    } // intent listeners

    window.addEventListener("scroll", () => {
        if (document.querySelector(MARK_DOWN_TAG)) loadInteractions().then(handler => handler?.("scroll"));
    }, { passive: true, signal: interactionIntent.signal });

    // One bridge handles current, cached, and later-created content, including open shadow trees.
    document.addEventListener("click", evt => {
        const path = evt.composedPath();
        if (!path.some(node => node.localName?.startsWith("mark-down"))) return;
        if (path.some(node => node.localName === SUMMARY_TAG)) interact("summary", evt);
        else if (path.some(node => node.localName === IMAGE_TAG)
            && path.some(node => [MARK_DOWN_IMAGE_TAG, "mark-down-img2"].includes(node.localName))) interact("fullscreen", evt);
    });

    /** Hydrate cached and cloned shadow templates through the same implementation.
     * @param {Element[]} elements - Roots that may contain declarative shadow templates.
     * @returns {void}
     */
    const hydrateDeclarativeShadowRoots = (elements = []) => {
        const hosts = [];
        for (const root of elements) {
            if (!(root instanceof Element)) continue;
            hosts.push(root, ...root.querySelectorAll("*"));
        }
        for (const host of hosts) {
            const tpl = host.firstElementChild;
            if (
                !tpl
                || tpl.tagName?.toLowerCase() !== TEMPLATE_TAG
                || (!tpl.hasAttribute("shadowrootmode") && !tpl.hasAttribute("shadowroot"))
            ) continue;
            if (host.shadowRoot) continue;
            const mode = (tpl.getAttribute("shadowrootmode") || tpl.getAttribute("shadowroot") || "open").toLowerCase();
            try {
                const shadow = host.attachShadow({ mode: mode === "closed" ? "closed" : "open" });
                shadow.append(tpl.content.cloneNode(true));
            } catch {
                // Ignore elements that cannot host shadow roots.
            }
        }
    };

    // ======================================================================== parseSpaceTable
    /**
     * Split selected/plain text into cells without splitting ordinary spaces inside phrases.
     * @param {string} source - Text containing one row per line.
     * @returns {{headers:string[]|null,rows:string[][],columns:number}} Parsed rectangular data.
     */
    const parseSpaceTable = (source) => {
        const lines = String(source).replace(/\r\n?/g, "\n").split("\n").map(line => line.trim()).filter(Boolean);
        const hasHeaders = lines[1] === "---";
        const cells = line => line.split(/ {2,}|\t+/).map(cell => cell.trim());
        const headers = hasHeaders ? cells(lines[0]) : null;
        const rows = lines.slice(hasHeaders ? 2 : 0).map(cells);
        const columns = rows.reduce((width, row) => Math.max(width, row.length), headers?.length || 0);
        return { headers, rows, columns };
    }; // parseSpaceTable

    // ======================================================================== createTextTableRow
    /**
     * Build one plain-text row, padding missing cells to the table's widest row.
     * @param {Object} options - Row settings.
     * @param {string[]} options.cells - Text cells.
     * @param {number} options.columns - Required column count.
     * @param {number} [options.index=0] - Zero-based body row number.
     * @param {boolean} [options.header=false] - Whether to create column headers.
     * @returns {HTMLTableRowElement} Row containing native th/td elements.
     */
    const createTextTableRow = ({ cells, columns, index = 0, header = false }) => {
        const row = createElement(TABLE_ROW_TAG, { attrs: { row: index + 1 } });
        row.append(...Array.from({ length: columns }, (_, column) => createElement(header ? TABLE_HEADER_TAG : TABLE_CELL_TAG, {
            attrs: { column: column + 1, ...(header ? { scope: "col" } : {}) },
            textContent: cells[column] || "", // Never interpret selected text as HTML.
        })));
        return row;
    }; // createTextTableRow

    // ======================================================================== createTextTable
    /**
     * Create a themed native table with optional thead and an always-present tbody.
     * @param {Object} data - Output of parseSpaceTable.
     * @param {string[]|null} data.headers - Column names, or null when all rows are data.
     * @param {string[][]} data.rows - Body rows.
     * @param {number} data.columns - Column count.
     * @returns {HTMLTableElement} Native semantic table.
     */
    const createTextTable = ({ headers, rows, columns }) => {
        const table = createElement(TABLE_TAG, { attrs: { columns, rows: rows.length } });
        if (headers) {
            const head = createElement(TABLE_HEAD_TAG);
            head.append(createTextTableRow({ cells: headers, columns, header: true }));
            table.append(head);
        } // optional headers
        const body = createElement(TABLE_BODY_TAG, { attrs: { rows: rows.length } });
        body.append(...rows.map((cells, index) => createTextTableRow({ cells, columns, index })));
        table.append(body);
        return table;
    }; // createTextTable

    // ======================================================================== loadMarkdownSource
    /**
     * Load a Markdown URL once per page; evict failures so a later render can retry.
     * @param {string} src - Source URL, resolved against the document's base URL.
     * @returns {Promise<string>} Shared promise resolving to the complete source text.
     */
    const loadMarkdownSource = (src) => {
        const url = new URL(src, document.baseURI);
        url.hash = ""; // Fragments do not change the fetched resource; query strings do.
        const key = url.href;
        if (!markdownSourcePromises.has(key)) {
            const request = fetch(key, { cache: "no-cache" })
                .then((response) => {
                    if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    return response.text();
                })
                .catch((error) => {
                    markdownSourcePromises.delete(key);
                    throw error;
                });
            markdownSourcePromises.set(key, request);
        }
        return markdownSourcePromises.get(key);
    }; // loadMarkdownSource

    // ======================================================================== escapeHTML
    /**
     * Escape HTML special characters
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
    */
    const escapeHTML = (text) => {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }
    const decodeHTML = (text) => {
        return text
            .replace(/&amp;/g, "&") //! &amp; first because other entities contain &
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'");
        // if (typeof text !== "string" || !text.includes("&")) return text;
        // let textarea = document.createElement("textarea");
        // textarea.innerHTML = text;
        // return textarea.value;
    }

    // ======================================================================== page State
    const readPageStates = () => {
        try { return JSON.parse(localStorage.getItem(PAGE_STATES_STORAGE_KEY) || "{}"); } catch { return {}; }
    };
    const readPageState = () => {
        return document.pageState = readPageStates()[location.pathname] || {};
    };
    readPageState(); // initialize document.pageState on load
    // ========================================================================

    const ensureMarkdownPageFadeStyle = () => {
        if (document.getElementById(MARKDOWN_PAGE_FADE_STYLE_ID)) return;
        const style = createElement(STYLE_TAG, {
            id: MARKDOWN_PAGE_FADE_STYLE_ID,
            textContent:
                `html.${MARKDOWN_PAGE_PENDING_CLASS} body,` +
                `\nhtml.${MARKDOWN_PAGE_READY_CLASS} body{transition:opacity .25s ease}` +
                `\nhtml.${MARKDOWN_PAGE_PENDING_CLASS} body{opacity:0}` +
                `\nhtml.${MARKDOWN_PAGE_READY_CLASS} body{opacity:1}` +
                `\ndetails>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:.5em}` +
                `\ndetails>summary::-webkit-details-marker{display:none}` +
                `\ndetails>summary::before{content:'\\25BC';font-size:.7em;transition:transform .2s;background:${MARKDOWN_FADE_SUMMARY_MARKER_COLOR};border-radius:3px;padding:2px 4px}` +
                `\ndetails:not([open])>summary::before{transform:rotate(-90deg)}` +
                `\ndetails>summary h2{margin:0;background:transparent;user-select:none}` +
                // the same marker for the <details-summary> section wrappers; their <summary> is a CSS part
                `\n${DETAILS_TAG}::part(${SUMMARY_TAG}){list-style:none;display:flex;align-items:center;gap:.5em}` +
                `\n${DETAILS_TAG}::part(${SUMMARY_TAG})::before{content:'\\25BC';font-size:.7em;transition:transform .2s;background:${MARKDOWN_FADE_SUMMARY_MARKER_COLOR};border-radius:3px;padding:2px 4px}` +
                `\n${DETAILS_TAG}:not([open])::part(${SUMMARY_TAG})::before{transform:rotate(-90deg)}` +
                `\n${DETAILS_TAG}>[slot=${DETAILS_SUMMARY_SLOT}]:is(h2,:has(h2)){margin:0;background:transparent;user-select:none}`
        });
        (document.head || document.documentElement).append(style);
    };

    const ensureMarkdownStylesheet = () => {
        if (markdownStylesheetPromise) return markdownStylesheetPromise;
        markdownStylesheetPromise = fetch(MARKDOWN_STYLESHEET_URL, { cache: "force-cache" })
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                return response.text();
            })
            .then((cssText) => {
                const sheet = new CSSStyleSheet();
                sheet.id = MARKDOWN_STYLESHEET_ID;
                sheet.replaceSync(cssText);
                if (document.adoptedStyleSheets) {
                    const adoptedSheets = document.adoptedStyleSheets;
                    if (!adoptedSheets.includes(sheet)) {
                        console.warn(`Adopting markdown stylesheet: ${MARKDOWN_STYLESHEET_URL}`);
                        document.adoptedStyleSheets = [...adoptedSheets, sheet];
                    }
                }
                return sheet;
            })
            .catch((error) => {
                console.warn(`Unable to load constructed markdown stylesheet: ${error.message || error}`);
                return null;
            });
        return markdownStylesheetPromise;
    };
    ensureMarkdownStylesheet();

    const revealMarkdownPage = () => {
        if (markdownPageFadeResolved) return;
        markdownPageFadeResolved = true;
        pendingMarkdownElements.clear();
        clearTimeout(markdownPageFadeTimeout);
        requestAnimationFrame(() => {
            document.documentElement.classList.remove(MARKDOWN_PAGE_PENDING_CLASS);
            document.documentElement.classList.add(MARKDOWN_PAGE_READY_CLASS);
        });
    };

    const registerMarkdownPending = (element) => {
        if (markdownPageFadeResolved || markdownPageFadeClosed) return;
        ensureMarkdownPageFadeStyle();
        pendingMarkdownElements.add(element);
        document.documentElement.classList.remove(MARKDOWN_PAGE_READY_CLASS);
        document.documentElement.classList.add(MARKDOWN_PAGE_PENDING_CLASS);
        if (!markdownPageFadeTimeout) {
            markdownPageFadeTimeout = setTimeout(() => {
                revealMarkdownPage();
            }, MARKDOWN_PAGE_FADE_TIMEOUT);
        }
    };

    const registerMarkdownRendered = (element) => {
        pendingMarkdownElements.delete(element);
        if (!markdownPageFadeResolved && pendingMarkdownElements.size === 0) {
            revealMarkdownPage();
        }
    };

    const ATTRIBUTE_NAME_CHAR = /[A-Za-z0-9\-:]/;
    const STANDARD_HTML_TAGS = [
        "a", "abbr", "acronym", "address", "applet", "area", "article", "aside", "audio",
        "b", "base", "basefont", "bdi", "bdo", "big", "blockquote", "body", "br", "button",
        "canvas", "caption", "center", "cite", "code", "col", "colgroup", "data", "datalist",
        "dd", "del", "details", "dfn", "dialog", "dir", "div", "dl", "dt", "em", "view",
        "fieldset", "figcaption", "figure", "font", "footer", "form", "frame", "frameset",
        "h1", "h2", "h3", "h4", "h5", "h6", "head", "header", "hr", "html", "i", "iframe",
        "img", "input", "ins", "kbd", "label", "legend", "li", "link", "main", "map", "mark",
        "meta", "meter", "nav", "noframes", "noscript", "object", "ol", "optgroup", "option",
        "output", "p", "param", "picture", "pre", "progress", "q", "rp", "rt", "ruby", "s",
        "samp", "script", "section", "select", "small", "source", "span", "strike", "strong",
        "style", "sub", "summary", "sup", "svg", "table", "tbody", "td", "template", "textarea",
        "tfoot", "th", "thead", "time", "title", "tr", "track", "tt", "u", "ul", "var", "video",
        "wbr"
    ];
    const STANDARD_HTML_TAG_NAMES = new Set(STANDARD_HTML_TAGS);
    const STANDARD_INLINE_HTML_TAG_NAMES = new Set(["abbr", "b", "code", "em", "i", "kbd", "mark", "s", "samp", "small", "span", "strong", "sub", "sup", "u", "var"]);
    const CUSTOM_ELEMENT_TAG_NAME_REGEX = /^[a-z](?:[a-z0-9._]*-[a-z0-9._-]*)$/i;
    const LEADING_HTML_TAG_REGEX = /^\s*<([a-z][a-z0-9._-]*)(\s|>|\/)/i;
    const INLINE_HTML_TAG_REGEX = /<([a-z][a-z0-9._-]*)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
    // HTML has no self-closing custom elements: <gzip-size/> would be an open tag swallowing what follows.
    const SELF_CLOSING_CUSTOM_ELEMENT_REGEX = /<([a-z][a-z0-9._]*-[a-z0-9._-]*)(\s[^<>]*?)?\s*\/>/gi;
    // <gzip-size/> → <gzip-size></gzip-size>, outside `code` and ``code`` spans only.
    const expandSelfClosingCustomElements = (text = "") =>
        String(text).split(/(``[^`]*``|`[^`]*`)/).map((part, i) =>
            i % 2 ? part : part.replace(SELF_CLOSING_CUSTOM_ELEMENT_REGEX, (match, tag, attrs = "") => `<${tag}${attrs}></${tag}>`)
        ).join("");
    const SAFE_INLINE_HTML_ATTRS = new Set(["class", "id", "title", "lang", "role"]);
    const SAFE_CUSTOM_ELEMENT_ATTR_NAME_REGEX = /^(?!on)[A-Za-z_:][-A-Za-z0-9_:.]*$/;
    const KEYFRAMES_BLOCK_REGEX = /@(?:-\w+-)?keyframes\s+[^{]+\{(?:[^{}]|\{[^{}]*\})*\}/gi;
    const isCustomElementTagName = (tagName = "") => CUSTOM_ELEMENT_TAG_NAME_REGEX.test(String(tagName || "").toLowerCase());
    const isSupportedRawHtmlTagName = (tagName = "") => {
        const normalizedTagName = String(tagName || "").toLowerCase();
        return STANDARD_HTML_TAG_NAMES.has(normalizedTagName) || isCustomElementTagName(normalizedTagName);
    };
    const isSupportedInlineHtmlTagName = (tagName = "") => {
        const normalizedTagName = String(tagName || "").toLowerCase();
        return STANDARD_INLINE_HTML_TAG_NAMES.has(normalizedTagName) || isCustomElementTagName(normalizedTagName);
    };
    const isAllowedMarkdownHtmlAttribute = (tagName = "", attrName = "") => {
        const normalizedAttrName = String(attrName || "").toLowerCase();
        if (!normalizedAttrName) return false;
        if (isCustomElementTagName(tagName)) {
            return SAFE_CUSTOM_ELEMENT_ATTR_NAME_REGEX.test(attrName) && !normalizedAttrName.startsWith("on");
        }
        return SAFE_INLINE_HTML_ATTRS.has(normalizedAttrName)
            || normalizedAttrName.startsWith("aria-")
            || normalizedAttrName.startsWith("data-");
    };
    const sanitizeCustomElementAttributes = (root) => {
        const elements = [];
        if (root instanceof Element) elements.push(root);
        if (typeof root?.querySelectorAll === "function") {
            elements.push(...root.querySelectorAll("*"));
        }
        elements.forEach((element) => {
            const tagName = element.tagName?.toLowerCase?.() || "";
            if (!isCustomElementTagName(tagName)) return;
            Array.from(element.attributes).forEach(({ name }) => {
                if (!isAllowedMarkdownHtmlAttribute(tagName, name)) {
                    element.removeAttribute(name);
                }
            });
        });
    };
    const isLooseAttributeBoundary = (source, index) => {
        let cursor = index;
        while (cursor < source.length && /\s/.test(source[cursor])) cursor++;
        if (cursor >= source.length) return true;
        const start = cursor;
        while (cursor < source.length && ATTRIBUTE_NAME_CHAR.test(source[cursor])) cursor++;
        if (cursor === start) return false;
        return cursor >= source.length || /\s/.test(source[cursor]) || source[cursor] === "=";
    };
    // ============================================================================ loose attribute parsing for fenced code block info strings, e.g. ```js key=value key2="value with spaces" ```
    const parseLooseAttributes = (attrSource = "") => {
        const attrs = {};
        const source = String(attrSource || "");
        let cursor = 0;
        while (cursor < source.length) {
            while (cursor < source.length && /\s/.test(source[cursor])) cursor++;
            const nameStart = cursor;
            while (cursor < source.length && ATTRIBUTE_NAME_CHAR.test(source[cursor])) cursor++;
            if (cursor === nameStart) {
                cursor++;
                continue;
            }
            const name = source.slice(nameStart, cursor);
            while (cursor < source.length && /\s/.test(source[cursor])) cursor++;
            let value = "true";
            if (source[cursor] === "=") {
                cursor++;
                while (cursor < source.length && /\s/.test(source[cursor])) cursor++;
                if (source[cursor] === `"` || source[cursor] === `'`) {
                    const quote = source[cursor++];
                    const valueStart = cursor;
                    while (cursor < source.length) {
                        if (
                            source[cursor] === quote
                            && source[cursor - 1] !== "\\"
                            && isLooseAttributeBoundary(source, cursor + 1)
                        ) break;
                        cursor++;
                    }
                    value = source.slice(valueStart, cursor);
                    if (source[cursor] === quote) cursor++;
                } else {
                    const valueStart = cursor;
                    while (cursor < source.length && !/\s/.test(source[cursor])) cursor++;
                    value = source.slice(valueStart, cursor);
                }
            }
            attrs[name] = value;
        }
        return attrs;
    };
    const parseQuoteAttributes = (quoteLines = []) => {
        const [firstLine = "", ...contentLines] = quoteLines;
        if (String(firstLine).startsWith(":")) {
            return {
                attrs: parseLooseAttributes(firstLine.slice(1).trim()),
                contentLines,
            };
        } else {
            return {
                attrs: {},
                contentLines: quoteLines,
            };
        }
    };
    const parseFence = (line = "") => {
        const trimmed = String(line || "").trim();
        const match = trimmed.match(/^(`{3,})(.*)$/);
        if (!match) return null;
        return {
            marker: match[1],
            info: match[2].trim()
        };
    };
    const parseSingleLineFence = (line = "") => {
        const trimmed = String(line || "").trim();
        const match = trimmed.match(/^(`{3,})([^`].*?)\1$/);
        if (!match) return null;
        return {
            marker: match[1],
            info: match[2].trim()
        };
    };

    // ======================================================================== selectMarkdownSection
    /**
     * Select a heading and its content up to the next equal/higher-level heading.
     * Heading-like lines inside backtick fences or HTML comments are ignored.
     * @param {Object} options - Selection settings.
     * @param {string} options.markdown - Markdown after front matter has been removed.
     * @param {string} options.section - Heading title or anchor, optionally prefixed with #.
     * @returns {string} Selected Markdown, or the complete source for an empty selection.
     */
    const selectMarkdownSection = ({ markdown, section }) => {
        const wanted = String(section || "").trim().toLowerCase();
        if (!wanted) return markdown;
        const lines = markdown.split(/\r?\n/);
        let start = -1;
        let level = 0;
        let fenceMarker = "";
        let inComment = false;
        for (let index = 0; index < lines.length; index++) {
            const line = lines[index].trim();
            if (fenceMarker) {
                const fence = parseFence(line);
                if (fence && fence.marker.length >= fenceMarker.length) fenceMarker = "";
                continue;
            }
            if (inComment) {
                if (line.includes("-->")) inComment = false;
                continue;
            }
            if (line.startsWith("<!--")) {
                inComment = !line.includes("-->");
                continue;
            }
            if (parseSingleLineFence(line)) continue;
            const fence = parseFence(line);
            if (fence) {
                fenceMarker = fence.marker;
                continue;
            }
            const heading = line.match(/^(#{1,6})\s+(.+)$/);
            if (!heading) continue;
            const depth = heading[1].length;
            if (start !== -1 && depth <= level) return lines.slice(start, index).join("\n");
            if (start !== -1) continue;
            // Use the renderer's title/+closed/#anchor conventions for matching.
            const rawTitle = heading[2].replace(/\s*\+closed\b/, "").trim();
            const hashIndex = rawTitle.lastIndexOf("#");
            const title = hashIndex === -1 ? rawTitle : rawTitle.slice(0, hashIndex).trim();
            const anchor = hashIndex === -1
                ? title.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "")
                : rawTitle.slice(hashIndex + 1).trim();
            if (title.toLowerCase() === wanted || anchor.toLowerCase() === wanted.replace(/^#/, "")) {
                start = index;
                level = depth;
            }
        } // heading scan
        if (start === -1) throw new Error(`Markdown section not found: ${section}`);
        return lines.slice(start).join("\n");
    }; // selectMarkdownSection
    const isFenceAttributeContinuation = (line = "") => {
        const trimmed = String(line || "").trim();
        if (!trimmed || !trimmed.includes("=") || parseFence(trimmed)) return false;
        let cursor = 0;
        while (cursor < trimmed.length) {
            while (cursor < trimmed.length && /\s/.test(trimmed[cursor])) cursor++;
            if (cursor >= trimmed.length) return true;
            const nameStart = cursor;
            while (cursor < trimmed.length && ATTRIBUTE_NAME_CHAR.test(trimmed[cursor])) cursor++;
            if (cursor === nameStart) return false;
            while (cursor < trimmed.length && /\s/.test(trimmed[cursor])) cursor++;
            if (trimmed[cursor] !== "=") return false;
            cursor++;
            while (cursor < trimmed.length && /\s/.test(trimmed[cursor])) cursor++;
            if (cursor >= trimmed.length) return false;
            if (trimmed[cursor] === `"` || trimmed[cursor] === `'`) {
                const quote = trimmed[cursor++];
                while (cursor < trimmed.length) {
                    if (
                        trimmed[cursor] === quote
                        && trimmed[cursor - 1] !== "\\"
                        && isLooseAttributeBoundary(trimmed, cursor + 1)
                    ) {
                        cursor++;
                        break;
                    }
                    cursor++;
                }
            } else {
                while (cursor < trimmed.length && !/\s/.test(trimmed[cursor])) cursor++;
            }
        }
        return true;
    };
    const hasUnbalancedQuotedAttributeValue = (source = "") => {
        const text = String(source || "");
        let activeQuote = "";
        for (let index = 0; index < text.length; index += 1) {
            const char = text[index];
            if ((char === `"` || char === `'`) && text[index - 1] !== "\\") {
                if (!activeQuote) {
                    activeQuote = char;
                } else if (activeQuote === char) {
                    activeQuote = "";
                }
            }
        }
        return !!activeQuote;
    };
    const isTemplateFenceBodyLine = (line = "") => /<template\b/i.test(String(line || ""));
    const normalizeFenceAttributeValue = (value = "") =>
        String(value || "").replace(/\s*\r?\n\s*/g, " ").trim();
    const normalizeYamlHeaderName = (name = "") =>
        String(name || "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9._-]+/g, "-")
            .replace(/^-+|-+$/g, "");
    const cleanYamlValue = (value = "") => {
        const trimmed = String(value || "").trim();
        if (
            (trimmed.startsWith(`"`) && trimmed.endsWith(`"`)) ||
            (trimmed.startsWith(`'`) && trimmed.endsWith(`'`))
        ) {
            return trimmed.slice(1, -1);
        }
        return trimmed;
    };
    const parseYamlHeader = (mdText = "") => {
        const md = String(mdText || "").replace(/\r\n?/g, "\n");
        const lines = md.split("\n");
        let start = 0;
        while (start < lines.length && lines[start].trim() === "") start++;
        if (lines[start]?.trim() !== "---") {
            return { declarations: [], markdown: md };
        }
        let end = -1;
        for (let i = start + 1; i < lines.length; i += 1) {
            if (/^(---|\.\.\.)\s*$/.test(lines[i].trim())) {
                end = i;
                break;
            }
        }
        if (end === -1) return { declarations: [], markdown: md };
        const declarations = [];
        let current = null;
        const commitCurrent = () => {
            if (!current) return;
            if (Array.isArray(current.value)) {
                current.value = current.value.map(cleanYamlValue).filter(Boolean);
            } else {
                current.value = cleanYamlValue(current.value);
            }
            if (current.name == "components") {
                // "components: a.js, b.js" or a YAML list "components:\n  - a.js"
                [].concat(current.value)
                    .flatMap((value) => value.split(","))
                    .map((value) => value.trim())
                    .filter(Boolean)
                    .forEach((src) => loadScript({ src }));
            } else {
                // a dash key (e.g. wcq-author) becomes a <wcq-author> element showing its value
                const tag = current.tagName; // normalized: lowercase, invalid characters as dashes
                if (tag.includes("-")) {
                    const Defined = customElements.get(tag);
                    if (!isValidCustomElementName(tag)) {
                        console.warn(`Front matter key "${current.name}" is not a valid custom element name`);
                    } else if (Defined && !(Defined.prototype instanceof FrontMatterElement)) {
                        console.warn(`Front matter key "${current.name}": <${tag}> is already defined by another component`);
                    } else {
                        frontMatterValues.set(tag, [].concat(current.value).join(", "));
                        if (!Defined) {
                            try {
                                customElements.define(tag, class extends FrontMatterElement {
                                    connectedCallback() {
                                        this.innerHTML = frontMatterValues.get(tag);
                                    }
                                });
                            } catch (error) {
                                console.warn(`Front matter key "${current.name}" could not be defined:`, error);
                            }
                        }
                    }
                }
                declarations.push(current);
            }
            current = null;
        };
        for (const rawLine of lines.slice(start + 1, end)) {
            const line = rawLine.replace(/\s+#.*$/, "");
            if (!line.trim() || /^\s*#/.test(rawLine)) continue;
            const keyMatch = line.match(/^([A-Za-z0-9._-]+)\s*:\s*(.*)$/);
            if (keyMatch) {
                commitCurrent();
                current = {
                    name: keyMatch[1],
                    tagName: normalizeYamlHeaderName(keyMatch[1]),
                    value: keyMatch[2] || "",
                };
                continue;
            }
            const listMatch = line.match(/^\s+-\s*(.*)$/);
            if (listMatch && current) {
                if (!Array.isArray(current.value)) current.value = [];
                current.value.push(listMatch[1]);
                continue;
            }
            if (/^\s+/.test(line) && current) {
                if (Array.isArray(current.value)) {
                    current.value.push(line.trim());
                } else if (current.value === "|" || current.value === ">") {
                    current.value = line.trim();
                } else {
                    current.value = `${current.value} ${line.trim()}`.trim();
                }
            }
        }
        commitCurrent();
        return {
            declarations: declarations.filter((item) => item.tagName),
            markdown: lines.slice(end + 1).join("\n"),
        };
    };
    const createMarkdownHeaderFragment = (declarations = []) => {
        const fragment = new DocumentFragment();
        for (const declaration of declarations) {
            const value = Array.isArray(declaration.value)
                ? declaration.value.join(", ")
                : declaration.value;
            fragment.append(createElement(MARK_DOWN_HEADER_TAG, {
                attrs: { name: declaration.name },
                textContent: value,
            }));
        }
        return fragment;
    };
    const normalizeFenceComponentDirectory = (language = "") => {
        const normalizedLanguage = String(language || "").trim();
        if (!normalizedLanguage.startsWith(FENCE_COMPONENT_SHORTHAND_PREFIX)) return normalizedLanguage;
        const shorthandPath = normalizedLanguage.slice(FENCE_COMPONENT_SHORTHAND_PREFIX.length).replace(/^\/+/, "");
        return `${CUSTOM_ELEMENTS_DEFINE_ROOT}/${shorthandPath}`;
    };
    let markdownStyleScopeCounter = 0;
    const getOwnAttribute = (attrs = {}, name = "") =>
        Object.entries(attrs).find(([key]) => key.toLowerCase() === name.toLowerCase());
    const escapeCssString = (value = "") =>
        String(value)
            .replace(/\\/g, "\\\\")
            .replace(/"/g, "\\\"")
            .replace(/\r?\n/g, "\\A ");
    const normalizeMarkdownStyleScope = (rawScope, element) => {
        const scope = String(rawScope || "").trim();
        if (scope && scope !== "true") return scope;
        if (!element.__markdownStyleScope) {
            markdownStyleScopeCounter += 1;
            element.__markdownStyleScope = `md-${markdownStyleScopeCounter}`;
        }
        return element.__markdownStyleScope;
    };
    const scopeCssSelector = (selectorText = "", scopeSelector = "") =>
        selectorText
            .split(",")
            .map(selector => {
                const trimmed = selector.trim();
                if (!trimmed) return trimmed;
                if (trimmed.includes(":host")) {
                    return trimmed.replace(/:host(?:\(([^)]*)\))?/g, (match, hostSelector = "") =>
                        `${scopeSelector}${hostSelector}`
                    );
                }
                if (trimmed.startsWith(scopeSelector)) return trimmed;
                return `${scopeSelector} ${trimmed}`;
            })
            .join(", ");
    const protectKeyframes = (cssText = "") => {
        const blocks = [];
        const text = String(cssText).replace(KEYFRAMES_BLOCK_REGEX, (match) => {
            const token = `__MARK_DOWN_KEYFRAMES_${blocks.length}__`;
            blocks.push(match);
            return token;
        });
        return {
            text,
            restore: (scopedText = "") =>
                blocks.reduce((result, block, index) =>
                    result.replace(`__MARK_DOWN_KEYFRAMES_${index}__`, block), scopedText)
        };
    };
    const scopeCssText = (cssText = "", scopeSelector = "") => {
        const protectedCss = protectKeyframes(cssText);
        const scopedText = protectedCss.text.replace(/(^|[{}])\s*([^@{}][^{}]*)\{/g, (match, prefix, selectorText) =>
            `${prefix} ${scopeCssSelector(selectorText, scopeSelector)} {`
        );
        return protectedCss.restore(scopedText);
    };

    if (!markdownPageFadeClosed) {
        window.addEventListener("load", () => {
            markdownPageFadeClosed = true;
            if (pendingMarkdownElements.size) revealMarkdownPage();
        }, { once: true });
    }

    // **************************************************************************** <mark-down-header>
    customElements.define(MARK_DOWN_HEADER_TAG, class extends HTMLElement {
        constructor() {
            super().attachShadow({ mode: "closed" }).append(
            );
        }
    });

    customElements.define(MARK_DOWN_RAW_TAG, class extends HTMLElement { });
    // **************************************************************************** <mark-down-code-term>
    customElements.define(MARK_DOWN_CODE_TERM_TAG, class extends HTMLElement {
        connectedCallback() {
            if (this.shadowRoot) return;
            const encodedValue = this.textContent || "";
            let decodedValue = encodedValue;
            try {
                decodedValue = decodeURIComponent(encodedValue);
            } catch {
                decodedValue = encodedValue;
            }
            this
                .attachShadow({ mode: "open" })
                .append(
                    createElement(STYLE_TAG, {
                        textContent: `:host{display:inline-block}code{font:inherit}`
                    }),
                    createElement(CODE_TAG, {
                        textContent: decodedValue
                    })
                );
        }
    });
    // **************************************************************************** <mark-down-table>
    /**
     * Convert authored/selected space-separated text into a native, themed table.
     * Intentionally uses light DOM so document table styles and semantics apply.
     * Existing native tables from pipe-based Markdown fences are preserved.
     * @extends HTMLElement
     */
    customElements.define(MARK_DOWN_TABLE_TAG, class extends HTMLElement {
        __source = undefined;
        __dirty = false;
        table = null;

        // ======================================================================== value
        /** @returns {string} Original source text, rather than concatenated rendered cells. */
        get value() { return this.__source ?? this.textContent; } // value
        /** @param {string|null} source - New text, such as window.getSelection().toString(). */
        set value(source) {
            this.__source = String(source ?? "");
            this.__dirty = true;
            if (this.isConnected) this.render();
        } // value

        // ======================================================================== connectedCallback
        /** Wait for inline/parser-created children and preserve already-generated tables.
         * @returns {void}
         */
        connectedCallback() {
            // A focusable, named scroll region makes wide tables keyboard accessible.
            if (!this.hasAttribute("keepscript")) this.setAttribute("keepscript", "");
            if (!this.hasAttribute("tabindex")) this.tabIndex = 0;
            if (!this.hasAttribute("role")) this.role = "region";
            if (!this.hasAttribute("aria-label") && !this.hasAttribute("aria-labelledby")) this.ariaLabel = "Text table";
            // A component defined in <head> can connect before its child text is parsed.
            // A microtask alone is insufficient for that HTML-parser case.
            if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", this.__initialize, { once: true });
            else queueMicrotask(this.__initialize);
        } // connectedCallback

        // ======================================================================== disconnectedCallback
        /** Release a pending parser-ready listener if removed before DOMContentLoaded.
         * @returns {void}
         */
        disconnectedCallback() {
            document.removeEventListener("DOMContentLoaded", this.__initialize);
        } // disconnectedCallback

        // ======================================================================== __initialize
        /** Render original text, or reuse a supplied/generated native table.
         * @returns {void}
         */
        __initialize = () => {
            if (!this.isConnected) return;
            if (!this.__dirty) {
                const existing = [...this.children].find(child => child.localName === TABLE_TAG);
                if (existing) {
                    this.table = existing;
                    return;
                } // native table or reconnect
            } // preserve existing content
            this.render();
        }; // __initialize

        // ======================================================================== render
        /** Build cells through createElement/textContent, retaining the source for reconnects.
         * @returns {void}
         */
        render() {
            this.__source ??= this.textContent;
            this.table = createTextTable(parseSpaceTable(this.__source));
            if (this.hasAttribute("markdown") && this.getAttribute("markdown") !== "false") {
                const parser = this.closest(MARK_DOWN_TAG) || createElement(MARK_DOWN_TAG);
                for (const row of this.table.rows) {
                    for (const cell of row.cells) cell.replaceChildren(...parser.parseInline(cell.textContent));
                } // Parse each cell independently, preserving native table semantics.
            } // Plain-text tables remain the default outside a Markdown fence.
            this.__dirty = false;
            this.replaceChildren(this.table);
        } // render
    });

    // **************************************************************************** <mark-down-shell>
    /**
     * Display commands in a child qcode-view rather than executing shell/HTML source.
     * Light DOM exposes the viewer through innerHTML and keeps the page's qcode styling.
     * @extends HTMLElement
     */
    customElements.define(MARK_DOWN_SHELL_TAG, class extends HTMLElement {
        __source = undefined;
        __run = 0;
        view = null;

        // ======================================================================== observedAttributes
        /** @returns {string[]} Supported qcode-view settings forwarded from the alias. */
        static get observedAttributes() { return SHELL_VIEW_ATTRIBUTES; } // observedAttributes

        // ======================================================================== value
        /** @returns {string} Original command text, independent of generated viewer markup. */
        get value() { return this.__source ?? this.textContent; } // value
        /** @param {string|null} source - Literal shell command(s), or null for empty text. */
        set value(source) {
            this.__source = String(source ?? "");
            if (this.isConnected) this.render();
        } // value

        // ======================================================================== connectedCallback
        /** Wait for parser-authored command text before creating the code viewer.
         * @returns {void}
         */
        connectedCallback() {
            if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", this.__initialize, { once: true });
            else queueMicrotask(this.__initialize);
        } // connectedCallback

        // ======================================================================== disconnectedCallback
        /** Invalidate pending viewer creation while keeping source/view references for reconnect.
         * @returns {void}
         */
        disconnectedCallback() {
            this.__run++;
            document.removeEventListener("DOMContentLoaded", this.__initialize);
        } // disconnectedCallback

        // ======================================================================== attributeChangedCallback
        /** Update supported viewer attributes without replacing the viewer instance.
         * @param {string} name - Setting changed by the browser.
         * @param {string|null} oldValue - Previous value.
         * @param {string|null} newValue - Current value.
         * @returns {void}
         */
        attributeChangedCallback(name, oldValue, newValue) {
            if (oldValue !== newValue && this.isConnected && this.view) this.render();
        } // attributeChangedCallback

        // ======================================================================== __initialize
        /** Stable callback for both parser readiness and reconnection.
         * @returns {void}
         */
        __initialize = () => {
            if (this.isConnected) this.render();
        }; // __initialize

        // ======================================================================== render
        /** Build/update qcode-view in this element's innerHTML, retaining literal source text.
         * @returns {Promise<void>} Resolves once qcode-view has been registered and updated.
         */
        async render() {
            const run = ++this.__run;
            // A restored HTML snapshot may already contain a viewer. Keep that object.
            this.view ||= [...this.children].find(child => child.localName === QCODE_VIEW_TAG) || null;
            this.__source ??= this.view?.textContent ?? this.textContent;
            await customElements.whenDefined(QCODE_VIEW_TAG);
            if (!this.isConnected || run !== this.__run) return;
            if (!this.view) {
                this.view = createElement(QCODE_VIEW_TAG, {
                    attrs: { readonly: "", nolinenumbers: "", part: "code", language: "shell" },
                });
            } // create viewer once
            for (const name of SHELL_VIEW_ATTRIBUTES) {
                if (this.hasAttribute(name)) this.view.setAttribute(name, this.getAttribute(name));
                else this.view.removeAttribute(name);
            } // forward settings
            // Keep light-DOM text for readable innerHTML and serialized cache snapshots.
            // value sends the same literal source to the textarea, not an HTML interpreter.
            this.view.textContent = this.__source;
            this.view.value = this.__source;
            if (this.view.parentNode !== this) this.replaceChildren(this.view);
        } // render
    });

    // **************************************************************************** <mark-down-sh>
    /** Short alias with exactly the same command display behavior. @extends HTMLElement */
    customElements.define(MARK_DOWN_SH_TAG, class extends customElements.get(MARK_DOWN_SHELL_TAG) { });

    // **************************************************************************** <mark-down-cmd>
    /** Command-display alias sharing the shell viewer's behavior and lifecycle. */
    customElements.define(MARK_DOWN_CMD_TAG, class extends customElements.get(MARK_DOWN_SHELL_TAG) { });

    // **************************************************************************** <mark-down-link>
    customElements.define(MARK_DOWN_LINK_TAG, class extends HTMLElement {
        static get observedAttributes() {
            return [SRC_ATTR];
        }

        get src() {
            return this.getAttribute(SRC_ATTR) || "";
        }

        set src(value) {
            if (value === null || value === undefined || value === "") {
                this.removeAttribute(SRC_ATTR);
                return;
            }
            this.setAttribute(SRC_ATTR, value);
        }

        constructor() {
            super()
                .attachShadow({ mode: "open" })
                .append(
                    createElement(STYLE_TAG, {
                        textContent: /*css*/`:host {display:inline}a {color:inherit}`
                    }),
                    this.__anchor = createElement(ANCHOR_TAG, {
                        attrs: { part: "link", target: "_blank", rel: "noopener noreferrer" },
                        append: this.__slot = createElement(SLOT_TAG)
                    })
                );
        }

        connectedCallback() {
            this.render();
        }

        attributeChangedCallback() {
            this.render();
        }

        render() {
            if (this.src) this.__anchor.href = this.src;
            else this.__anchor.removeAttribute("href");
            this.__slot.textContent = this.src;
        }
    });
    !(() => {
        // ************************************************************************ <mark-down-code-inject>
        customElements.define(MARK_DOWN_CODE_INJECT_TAG, class extends HTMLElement {
            // ==================================================================== connectedCallback
            /** Render ordinary code immediately; defer optional component resolution. */
            connectedCallback() {
                const language = (this.getAttribute(LANGUAGE_ATTR) || "").toLowerCase();
                if (!HTML_VIEW_LANGUAGES.has(language) && !["javascript", "xml"].includes(language) && !this.hasAttribute("data-fence-code")) {
                    loadInteractions().then(handler => {
                        if (this.isConnected) handler?.("component", { element: this, createElement, loadScript, normalizeFenceComponentDirectory });
                    });
                    return;
                }
                if (this.hasAttribute(MARKTEXTCOLOR_ATTR)) {
                    const container = this.closest(SECTION_MARKDOWN_SELECTOR);
                    if (container) container.data = { ...container.data, marktextcolor: this.getAttribute(MARKTEXTCOLOR_ATTR).split(",") };
                }
                const dispatchLoaded = () => document.dispatchEvent(new CustomEvent(QCODE_VIEW_TAG + "-loaded"));
                loadQcodeView({
                    src: this.getAttribute(COMPONENT_SRC_ATTR) || this.getAttribute(LOADER_SRC_ATTR) || "/qcode/qcode-view.js",
                    onload: dispatchLoaded,
                    onerror: dispatchLoaded,
                });
                setTimeout(() => {
                    dispatchLoaded();
                    customElements.whenDefined(QCODE_VIEW_TAG).then(() => {
                        if (!this.isConnected) return;
                        this.replaceWith(createElement(QCODE_VIEW_TAG, { innerHTML: this.innerHTML, attrs: this.attributes, classes: ["attributes"] }));
                    });
                });
            }
        });
        // ************************************************************************ <mark-down-quote>
        customElements.define(MARK_DOWN_QUOTE_TAG, class extends HTMLElement {
            // ==================================================================== connectedCallback
            connectedCallback() {
                console.log(this.attributes, this.innerHTML);
                //BC set CSS with attr() function
                let wcq = this.hasAttribute("wcq");
                [["size", wcq ? "1em" : "1em"],
                ["fontsize", wcq ? "1.7em" : "1em"],
                ["border", wcq ? "goldenrod" : "green"],
                ["color", wcq ? "navy" : "#111"],
                ["bgcolor", wcq ? "gold" : "beige"],
                ["padding", wcq ? "2em" : "0.5em"],
                ["align", wcq ? "center" : "left"],
                ["radius", wcq ? "50%" : "0.5em"]
                ].forEach(([name, value]) => {
                    // its a mess, css styles also in wcq-global-styles-markdown.css
                    this.style.setProperty("--quote" + name, this.getAttribute(name) || value);
                });
                // return;
                let innerHTML = this.innerHTML || "";
                console.log(innerHTML);
                this.innerHTML = "";
                this.append(
                    createElement(MARK_DOWN_TAG , {
                        innerHTML,
                    }));
            } // connectedCallback
        }); // define <mark-down-quote>
    })();

    // **************************************************************************** <mark-down-term>
    customElements.define(MARK_DOWN_TERM_TAG, class extends HTMLElement {
        connectedCallback() {
            let container = this.closest(SECTION_MARKDOWN_SELECTOR);
            if (this.innerHTML.length) {
                if (this.innerHTML.includes(TERM_SEGMENT_DELIMITER)) {
                    let [content, marktext = "", color] = this.innerHTML.split(TERM_SEGMENT_DELIMITER).map(s => s.trim());
                    marktext = decodeHTML(marktext);
                    let marktexts = [...new Set(
                        String(marktext || "")
                            .split(MARKTEXT_ALIAS_DELIMITER)
                            .map(s => s.trim())
                            .filter(Boolean)
                    )];
                    let colors = container?.data?.marktextcolor ?? DEFAULTMARKCOLORS;
                    if (Number.isInteger(Number(color))) {
                        color = colors[Number(color) - 1] || color;
                    }
                    // Store marktext in the nearest container's marktextMap
                    let mapContainer = this.closest(WCQ_SECTION_SELECTOR);
                    if (color && mapContainer) {
                        mapContainer.marktextMap = mapContainer.marktextMap || new Map();
                        if (marktexts.length) {
                            marktexts.forEach(marktext => mapContainer.marktextMap.set(marktext, this));
                            this.classList.add(MARKTEXT_CLASS);
                            this.title = `${marktexts.join(", ")} (color: ${color})`;
                        }
                        this.marktextcolor = color;
                        this.style.setProperty("--backgroundcolor", color);
                    }
                    const markdownHost = this.closest(MARK_DOWN_TAG);
                    if (markdownHost && typeof markdownHost.parseInline === "function") {
                        this.replaceChildren(...markdownHost.parseInline(content));
                    } else {
                        this.innerHTML = decodeHTML(content);
                    }
                } else {
                    if (this.innerHTML.includes("(/")) {
                        let [text, url] = this.innerHTML.split("(/").map(part => part.trim());
                        this
                            .attachShadow({ mode: "open" })
                            .append(
                                createElement(STYLE_TAG, {
                                    textContent: `:host{display:inline-block}code{font:inherit;color:inherit;text-decoration:underline;cursor:pointer}`
                                }),
                                createElement(ANCHOR_TAG, {
                                    attrs: {
                                        href: url, target: "_blank", rel: "noopener noreferrer"
                                    },
                                    append: createElement(CODE_TAG, {
                                        textContent: text
                                    })
                                })
                            )
                    } else {
                        this
                            .attachShadow({ mode: "open" })
                            .append(
                                createElement(STYLE_TAG, {
                                    textContent: `:host{display:inline-block}code{font:inherit;color:inherit}`
                                }),
                                createElement(CODE_TAG, {
                                    textContent: decodeHTML(this.innerHTML)
                                })
                            );
                    }
                }
            } else {
                console.warn(EMPTY_MARKDOWN_TERM_WARNING, this);
            }
        }
    });

    const createMarkdownCodeElement = (source = "", {
        attrs = {},
        inline = false
    } = {}) => {
        const attrObj = Object.fromEntries(
            Object.entries(attrs || {}).filter(([, value]) => value !== undefined && value !== null)
        );
        if (inline) {
            return createElement(CODE_TAG, {
                attrs: attrObj,
                textContent: String(source || "")
            });
        }
        return createElement(PRE_TAG, {
            append: createElement(CODE_TAG, {
                attrs: attrObj,
                textContent: String(source || "")
            })
        });
    };

    // **************************************************************************** <mark-down>
    customElements.define(MARK_DOWN_TAG, class MarkDown extends HTMLElement {
        static get observedAttributes() {
            return [SRC_ATTR, SECTION_ATTR];
        }

        /** @returns {string} The selected heading title/anchor, or an empty string. */
        get section() { return this.getAttribute(SECTION_ATTR) || ""; }
        /** @param {string|null} value - Heading to select; null restores the whole document. */
        set section(value) {
            if (value == null) this.removeAttribute(SECTION_ATTR);
            else this.setAttribute(SECTION_ATTR, value);
        }

        __recursiveMarkdownDepth() {
            let depth = 0;
            let ancestor = this.parentElement?.closest?.(MARK_DOWN_TAG) || null;
            while (ancestor) {
                depth += 1;
                ancestor = ancestor.parentElement?.closest?.(MARK_DOWN_TAG) || null;
            }
            this.setAttribute(MARK_DOWN_DEPTH_ATTR, String(depth));
            return depth;
        }

        __recursiveMarkdownBlocked() {
            const maxDepth = this.hasAttribute("from-load-fence")
                ? MARK_DOWN_MAX_RECURSIVE_ADDITIONS + 1
                : MARK_DOWN_MAX_RECURSIVE_ADDITIONS;
            const blocked = this.__recursiveMarkdownDepth() > maxDepth;
            this.toggleAttribute(MARK_DOWN_RECURSION_BLOCKED_ATTR, blocked);
            if (blocked) this.removeAttribute(LOADING_ATTR);
            return blocked;
        }

        connectedCallback() {
            if (this.__recursiveMarkdownBlocked() || this.__markdownPagePending) return;
            this.__queueMarkdownRender();
            if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", this.__initializeMarkdown, { once: true });
            else this.render();
        }

        /** Wait for authored children when registered by a synchronous head script. */
        __initializeMarkdown = () => { if (this.isConnected) this.render(); };

        disconnectedCallback() {
            document.removeEventListener("DOMContentLoaded", this.__initializeMarkdown);
            this.removeAttribute(LOADING_ATTR);
            if (this.__markdownPagePending) {
                this.__markdownPagePending = false;
                registerMarkdownRendered(this);
            }
        }

        attributeChangedCallback(name, oldValue, newValue) {
            // console.warn("attributeChangedCallback", { name, oldValue, newValue });
            if ((name === SRC_ATTR || name === SECTION_ATTR) && oldValue !== newValue && this.isConnected) {
                if (this.__recursiveMarkdownBlocked()) return;
                this.__queueMarkdownRender();
                this.render();
            }
        }

        __queueMarkdownRender() {
            this.setAttribute(LOADING_ATTR, "");
            if (this.__markdownPagePending) return;
            this.__markdownPagePending = true;
            registerMarkdownPending(this);
        }

        __finishMarkdownRender(detail = {}) {
            this.removeAttribute(LOADING_ATTR);
            if (this.__markdownPagePending) {
                this.__markdownPagePending = false;
                registerMarkdownRendered(this);
            }
            // restore details open/closed state and scroll position from PageState
            const state = readPageState();
            if (state.details) {
                document.querySelectorAll(DETAILS_TAG).forEach(d => {
                    const id = d.querySelector(SECTION_TAG)?.id;
                    // the attribute also works before <details-summary> is defined; d.open is its open() method
                    if (id && id in state.details) d.toggleAttribute("open", Boolean(state.details[id]));
                });
            }
            if (typeof state.scroll === "number" && state.scroll > 0) {
                requestAnimationFrame(() => window.scrollTo({ top: state.scroll, behavior: "instant" }));
            }
            this.dispatchEvent(new CustomEvent(_EVENT_RENDER_FINISHED, {
                bubbles: true,
                composed: true,
                detail
            }));
        }

        // ======================================================================== render
        async render() {
            if (this.__recursiveMarkdownBlocked()) return;
            const renderToken = Symbol("mark-down-render");
            this.__renderToken = renderToken;
            let src = this.getAttribute("src");
            if (src?.startsWith("url")) {
                const [, paramName = "view"] = src.split(":").map(s => s.trim());
                src = location.pathname === "/view/"
                    ? location.search.slice(1)
                    : new URLSearchParams(location.search).get(paramName) || location.pathname.split(/[/.]/).at(-2);
                if (!src.endsWith(".md")) src += ".md";
            }
            const section = this.section.trim();
            let markdown = "";
            let servedFromStale = false;
            // Save inline markdown source before any DOM changes so stale-while-revalidate
            // can re-parse original text even after the DOM has been replaced with stale HTML.
            const idbEl = this.querySelector("indexed-db");
            // An HTML snapshot for a complete document cannot represent a section view.
            // Section views share raw Markdown instead and leave the full-document cache intact.
            const useRenderedCache = idbEl && !section;
            const addBookmarks = fragment => {
                const source = new URL(src || location.href, document.baseURI);
                source.hash = "";
                const occurrences = new Map();
                for (const heading of fragment.querySelectorAll(
                    'details-summary > h2[slot="summary"], details-summary > mark-down-h[slot="summary"] > h2'
                )) {
                    const id = heading.querySelector("a[name]")?.name || heading.textContent.trim();
                    const index = occurrences.get(id) || 0;
                    occurrences.set(id, index + 1);
                    const bookmark = heading.querySelector(":scope > details-summary-bookmark")
                        || createElement("details-summary-bookmark");
                    bookmark.setAttribute("storage-key", JSON.stringify([source.href, id, index]));
                    heading.prepend(bookmark);
                }
            };
            const restoreSnapshot = html => {
                const tpl = createElement(TEMPLATE_TAG);
                tpl.innerHTML = html;
                const label = tpl.content.firstElementChild;
                if (src && label?.localName === "mark-down-src-name") {
                    const name = label.querySelector("b");
                    if (name) name.textContent = src;
                }
                addBookmarks(tpl.content);
                if (tpl.content.querySelector(DETAILS_TAG)) loadDetailsSummary();
                this.replaceChildren(tpl.content);
                hydrateDeclarativeShadowRoots(Array.from(this.children));
                this.append(idbEl);
            };
            let inlineSrc = null;
            if (!src) {
                // Retain authored inline Markdown before replaceChildren renders it,
                // so changing/removing section can re-render the original source.
                if (this.__inlineMarkdownSource === undefined) {
                    const clone = this.cloneNode(true);
                    clone.querySelectorAll("indexed-db").forEach((el) => el.remove());
                    this.__inlineMarkdownSource = clone.innerHTML || "";
                }
                inlineSrc = this.__inlineMarkdownSource;
            }
            try {
                // ---------------------------------------------------------- IndexedDB cache check
                if (useRenderedCache) {
                    const entry = await idbEl.read();
                    const fresh = entry && idbEl.isFresh(entry);
                    if (fresh) {
                        if (this.__renderToken !== renderToken) return;
                        restoreSnapshot(entry.html);
                        idbEl.__dispatch("indexed-db-hit", { id: idbEl.cacheKey, version: entry.version });
                        this.__finishMarkdownRender({ fromCache: true });
                        return;
                    }
                    // Dispatch miss before deciding whether to serve stale
                    idbEl.__dispatch("indexed-db-miss", { id: idbEl.cacheKey, stale: !!entry });
                    // Serve stale immediately and continue re-fetching in background
                    if (entry && idbEl.hasAttribute("stale-while-revalidate")) {
                        if (this.__renderToken !== renderToken) return;
                        restoreSnapshot(entry.html);
                        servedFromStale = true;
                        this.__finishMarkdownRender({ fromCache: true, stale: true });
                        // fall through to background re-fetch

                    }
                }

                if (src) {
                    try {
                        markdown = await loadMarkdownSource(src);
                        // VS Code Live Preview injects this script into served HTML;
                        // remove it so loaded markdown/html content parses consistently.
                        markdown = markdown
                            .replace(/<script[^>]*src=["'][^"']*___vscode_livepreview_injected_script[^"']*["'][^>]*><\/script>/gi, "")
                            .replace(/<script[^>]*src=["'][^"']*___vscode_livepreview_injected_script[^"']*["'][^>]*\/?>/gi, "");
                        this.setAttribute("fetched-src", src); // update src in case it was a URL param shorthand
                    } catch (fetchError) {
                        // Use stale cache as offline fallback when fetch fails
                        if (useRenderedCache && idbEl.hasAttribute("offline-fallback") && !servedFromStale) {
                            const fallback = await idbEl.read();
                            if (fallback) {
                                if (this.__renderToken !== renderToken) return;
                                restoreSnapshot(fallback.html);
                                idbEl.__dispatch("indexed-db-hit", { id: idbEl.cacheKey, offline: true });
                                this.__finishMarkdownRender({ fromCache: true, offline: true });
                                return;
                            }
                        }
                        throw fetchError;
                    }
                } else {
                    markdown = inlineSrc !== null ? inlineSrc : (this.innerHTML || ""); // patch: AI kept using textContent which loses line breaks, changed to innerHTML
                }
                const yamlHeader = parseYamlHeader(markdown);
                const fragment = this.md2html(selectMarkdownSection({ markdown: yamlHeader.markdown, section }));
                const headerFragment = createMarkdownHeaderFragment(yamlHeader.declarations);
                if (headerFragment.childNodes.length) {
                    fragment.insertBefore(headerFragment, fragment.firstChild);
                }
                fragment.normalize();
                if (this.__renderToken !== renderToken) return;

                let H1count = Array.from(fragment.querySelectorAll("H1")).length;
                if (H1count > 1) {
                    // -------------------------------- fix heading H1 to H2
                    this.setAttribute("h1count", H1count);
                    Array
                        .from(fragment.querySelectorAll("h1,h2,h3,h4,h5,h6"))
                        .forEach(heading => {
                            let headerLevel = "h" + (parseInt(heading.tagName[1]) + 1);
                            heading.closest(DETAILS_TAG)?.setAttribute("level", headerLevel);
                            heading.replaceWith(
                                createElement("mark-down-h", {
                                    // a section heading keeps its place in the <details-summary> summary slot
                                    attrs: heading.slot ? { slot: heading.slot } : {},
                                    append: createElement(headerLevel, {
                                        append: Array.from(heading.childNodes)
                                    })
                                })
                            );
                        });
                }
                addBookmarks(fragment);
                // display the src filename on the righttop of the mark-down block
                if (src) {
                    fragment.prepend(
                        createElement("mark-down-src-name", {
                            textContent: "mark-down-src: ",
                            styles: {
                                display: "inline-block",
                                color: "grey",
                                width: "100%",
                                textAlign: "right",
                                fontSize: "70%"
                            },
                            append: [
                                createElement("b", {
                                    textContent: src
                                })
                            ]
                        })
                    );
                }
                // Retain roots so snapshots include completed optional fences, never loading fallbacks.
                const cacheRoots = useRenderedCache ? [...fragment.children] : null;
                hydrateDeclarativeShadowRoots(Array.from(fragment.childNodes).filter((node) => node instanceof Element));
                const fenceJobs = fragment.__markdownFenceJobs || [];
                this.replaceChildren(fragment);
                if (fenceJobs.length) await Promise.all(fenceJobs);
                if (this.__renderToken !== renderToken) return;
                const serialized = cacheRoots && !this.querySelector("[data-mark-down-fallback]")
                    ? cacheRoots.map(node => node.outerHTML).join("") : null;
                if (idbEl) this.append(idbEl);
                if (idbEl && serialized !== null) idbEl.write(serialized);
                if (!servedFromStale) this.__finishMarkdownRender({ error: null });
            } catch (error) {
                if (this.__renderToken !== renderToken) return;
                if (servedFromStale) return; // keep stale content, silent background fail
                this.replaceChildren(
                    createElement("p", {
                        textContent: `Could not load markdown: ${escapeHTML(String(error.message || error))} `
                    })
                );
                if (idbEl) this.append(idbEl);
                this.__finishMarkdownRender({ error: String(error.message || error) });
            }
        }

        // ======================================================================== md2html
        /**
         * Convert markdown text to DOM elements
         * @param {string} mdText - Markdown text to convert
         * @returns {DocumentFragment} Fragment containing converted DOM elements
         */
        md2html(mdText) {
            let inCodeBlock = false;
            let activeFenceMarker = "";
            let codeLines = [];
            const listStack = [];
            const listMarker = /^([-*+]|\d+\.)\s+(.+)$/;
            const indentation = raw => raw.match(/^\s*/)[0].replace(/\t/g, "    ").length;
            let paragraphLines = [];
            let currentLiLines = [];
            const fragment = new DocumentFragment();
            const sectionStack = [];
            const currentContainer = () =>
                sectionStack.length ? sectionStack[sectionStack.length - 1].element : fragment;
            const flushSections = () => {
                while (sectionStack.length) {
                    const item = sectionStack.pop();
                    const parent = sectionStack.length ? sectionStack[sectionStack.length - 1].element : fragment;
                    parent.append(item.element.__detailsWrapper || item.element);
                }
            };

            const md = mdText.replace(/\r\n?/g, "\n");
            const lines = md.split("\n");

            const flushParagraph = () => {
                if (!paragraphLines.length) return;
                const text = paragraphLines.join(" ").trim();
                if (text) {
                    currentContainer().append(createElement("p", {
                        append: this.parseInline(text)
                    }));
                }
                paragraphLines = [];
            };

            const flushCurrentLi = () => {
                if (!currentLiLines.length) return;
                // Join lines, split on blank lines (paragraph breaks)
                const liText = currentLiLines.join("\n").trim();
                // Split on two or more newlines (paragraph breaks)
                const liParagraphs = liText.split(/\n{2,}/);
                let liContent = [];
                for (let idx = 0; idx < liParagraphs.length; idx++) {
                    if (idx > 0) {
                        // Insert two <br> for paragraph break
                        liContent.push(createElement("br"));
                        liContent.push(createElement("br"));
                    }
                    liContent = liContent.concat(this.parseInline(liParagraphs[idx].replace(/\n/g, " ").trim()));
                }
                const breakIndex = liContent.findIndex(node => node.localName === "br");
                if (breakIndex >= 0 && breakIndex + 1 < liContent.length) {
                    const continuation = liContent.splice(breakIndex + 1);
                    liContent.push(createElement("span", { classes: ["li-continuation"], append: continuation }));
                }
                listStack.at(-1).item.append(...liContent);
                currentLiLines = [];
            };

            const flushList = () => {
                flushCurrentLi();
                listStack.length = 0;
            };
            fragment.__markdownFenceJobs = [];
            // Each handler owns one fence behavior; parser and metadata handling stay shared.
            const fenceHandlers = {
                style: ({ attrs, bodyLines, fenceContainer }) => {
                    const scopedAttr = getOwnAttribute(attrs, "scoped");

                    const scope = normalizeMarkdownStyleScope(scopedAttr[1], this);
                    this.setAttribute(MARKDOWN_STYLE_SCOPE_ATTR, scope);
                    const scopeSelector = `mark-down[${MARKDOWN_STYLE_SCOPE_ATTR}="${escapeCssString(scope)}"]`;
                    fenceContainer.append(createElement(STYLE_TAG, {
                        attrs: { "data-mark-down-style-scope": scope },
                        textContent: scopeCssText(bodyLines.join("\n"), scopeSelector)
                    }));
                },
                deferred: ({ language, attrs, bodyLines, fenceArgument, fenceContainer }) => {
                    const fallback = createElement(PRE_TAG, {
                        attrs: { "data-mark-down-fallback": "" },
                        textContent: bodyLines.join("\n") || fenceArgument,
                    });
                    fenceContainer.append(fallback);
                    const job = loadInteractions().then(handler => {
                        if (!handler) return;
                        fallback.remove();
                        return handler("fence", { language, attrs, fenceArgument, fenceContainer, createElement, hydrateDeclarativeShadowRoots });
                    }).catch(error => {
                        fenceContainer.replaceChildren(fallback);
                        console.warn("Unable to render optional Markdown fence:", error);
                    });
                    fragment.__markdownFenceJobs.push(job);
                },
                list: ({ attrs, bodyLines, fenceContainer }) => {
                    // Theming only: a fixed allow-list becomes inline custom properties, read by the global stylesheet.
                    const problems = [];
                    for (const [name, value] of Object.entries(attrs)) {
                        if (name === "language") continue;
                        if (name.startsWith("x")) {
                            // An x prefix switches an attribute off without deleting it, e.g. xbgcolor=navy.
                            fenceContainer.removeAttribute(name);
                            continue;
                        }
                        if (LIST_MARKER_ATTRIBUTES.includes(name)) {
                            // Literal marker text plus a gap; an empty value hides the marker.
                            fenceContainer.style.setProperty("--" + name, JSON.stringify(value ? value + " " : ""));
                        } else if (!LIST_COLOR_ATTRIBUTES.includes(name)) {
                            problems.push(`unknown attribute "${name}"`);
                        } else if (CSS.supports("color", value)) {
                            fenceContainer.style.setProperty("--list-" + name, value);
                        } else {
                            problems.push(`${name}="${value}" is not a CSS color`);
                        }
                        fenceContainer.removeAttribute(name); // The custom properties are the single source of truth.
                    }
                    if (problems.length) {
                        console.warn(`\`\`\`list fence: ${problems.join(", ")}. Allowed: ${[...LIST_MARKER_ATTRIBUTES, ...LIST_COLOR_ATTRIBUTES].join(", ")}.`);
                    }
                    const content = this.md2html(bodyLines.join("\n"));
                    fragment.__markdownFenceJobs.push(...content.__markdownFenceJobs);
                    fenceContainer.append(content);
                },
                table: ({ attrs, bodyLines, fenceContainer }) => {
                    if (!Object.hasOwn(attrs, "markdown")) attrs.markdown = "";
                    const fencedTable = parseTableAtIndex(bodyLines, 0);
                    const table = createElement(MARK_DOWN_TABLE_TAG, { attrs });
                    if (fencedTable?.tableElement) {
                        table.append(fencedTable.tableElement); // Existing pipe tables keep inline Markdown/images.
                    } else {
                        table.textContent = bodyLines.join("\n"); // New space-separated text is parsed on connection.
                    } // table format
                    fenceContainer.append(table);
                },
                shell: ({ attrs, bodyLines, fenceContainer }) => {
                    const shell = createElement(`${MARK_DOWN_TAG}-${attrs.language.toLowerCase()}`, { attrs });
                    shell.textContent = decodeHTML(bodyLines.join("\n")); // Decode inline Markdown entities while keeping commands literal text.
                    fenceContainer.append(shell);
                },
                code: ({ language, attrs, bodyLines, legacyRenderer, keepscript, fenceContainer }) => {
                    if (!legacyRenderer && !language.includes("/")) attrs["data-fence-code"] = "";
                    if (!keepscript) delete attrs.keepscript;
                    let safeBodyLines = bodyLines;
                    if (!keepscript) {
                        safeBodyLines = safeBodyLines.filter(line => !/<\s*\/?script\b/i.test(line));
                    }
                    fenceContainer.append(
                        createElement(MARK_DOWN_CODE_INJECT_TAG, {
                            attrs,
                            append: safeBodyLines.join("\n")
                        }));
                },
                console: ({ bodyLines, fenceContainer }) => {
                    // Preserve authored transcripts as static output.
                    fenceContainer.textContent = bodyLines.join("\n");
                },
                md: ({ attrs, bodyLines, fenceContainer }) => {
                    fenceContainer.append(
                        createElement(MARK_DOWN_TAG, {
                            attrs,
                            append: bodyLines.join("\n")
                        })
                    );
                },
                explain: ({ bodyLines, fenceContainer }) => {
                    // Rules for the ```jsconsole explain console before it; nothing shows until a rule unlocks.
                    // A template keeps them inert and survives IndexedDB snapshots; qcode/markdown-explain.js reads it.
                    const rules = createElement("template");
                    rules.content.append(bodyLines.join("\n"));
                    fenceContainer.append(rules);
                    fenceContainer.hidden = true;
                },
                quote: ({ attrs, bodyLines, fenceContainer }) => {
                    fenceContainer.append(
                        ...bodyLines.map(line => line)
                    );
                    attrs.color = "black";
                }
            }; // fenceHandlers
            const renderFencedBlock = ({ ticksLine = "", bodyLines = [] } = {}) => {
                let attrs = {};
                let keepscript = false;
                let fenceArgument = "";
                if (ticksLine) {
                    let firstSpace = ticksLine.search(/\s/);
                    let lang = firstSpace === -1 ? ticksLine : ticksLine.slice(0, firstSpace);
                    let attrSource = firstSpace === -1 ? "" : ticksLine.slice(firstSpace + 1);
                    fenceArgument = attrSource.trim();
                    if (lang) attrs.language = lang.replace(/`/g, "");
                    for (const [k, rawValue] of Object.entries(parseLooseAttributes(attrSource))) {
                        let v = normalizeFenceAttributeValue(decodeHTML(rawValue));
                        if (k == "keepscript") keepscript = v !== "false";
                        attrs[k] = v;
                    }
                }
                const language = String(attrs.language || "").toLowerCase();
                const live = language === "jsconsole";
                if (live || language === "js" || language === "javascript") delete attrs.autoupdate;
                const consoleAttrs = {};
                if (live) {
                    attrs.language = "js";
                    for (const key of ["autorun", "clear", "explain"]) {
                        if (Object.hasOwn(attrs, key)) {
                            consoleAttrs[key] = attrs[key];
                            delete attrs[key];
                        }
                    }
                }
                const wrapperName = "mark-down-" + (language.replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "code");
                const selfRendering = language === TABLE_TAG || SHELL_LANGUAGES.has(language);
                const legacyRenderer = ["text", "copytext"].includes(language);
                const fenceContainer =
                    (selfRendering || legacyRenderer)
                        ? currentContainer()
                        : createElement(wrapperName, { attrs });
                if (!selfRendering && !legacyRenderer) currentContainer().append(fenceContainer);
                // HTML examples preserve scripts as source by default; explicit false still removes them.
                if (["html", "xml", TABLE_TAG].includes(language) && !Object.hasOwn(attrs, "keepscript")) {
                    keepscript = true;
                    attrs.keepscript = "";
                }
                // Determine the appropriate handler for the fenced block based on language and attributes.
                const handler =
                    (language === "style" && getOwnAttribute(attrs, "scoped"))
                        ? "style"
                        : language === "load" || attrs.language?.includes(SVG_LANGUAGE)
                            ? "deferred"
                            : language === TABLE_TAG || language === "console" || language === "list" || language === "explain"
                                ? language
                                : language === "quote"
                                    ? "quote"
                                    : SHELL_LANGUAGES.has(language)
                                        ? "shell"
                                        : "code";
                fenceHandlers[handler]({ language, attrs, bodyLines, fenceArgument, fenceContainer, keepscript, legacyRenderer });
                if (live) fenceContainer.after(createElement("mark-down-console", { attrs: consoleAttrs }));
            }; // renderFencedBlock
            const TABLE_SEPARATOR_REGEX = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/;
            const splitTableRow = (line = "") => String(line)
                .trim()
                .replace(/^\|/, "")
                .replace(/\|$/, "")
                .split("|")
                .map((cell) => cell.trim());
            const createMarkdownTableElement = (headers = [], rows = []) => createElement(TABLE_TAG, {
                attrs: { columns: headers.length, rows: rows.length },
                append: [
                    createElement(TABLE_HEAD_TAG, {
                        append: createElement(TABLE_ROW_TAG, {
                            append: headers.map((header, colIndex) => createElement(TABLE_HEADER_TAG, {
                                attrs: { column: colIndex + 1 },
                                append: this.parseInline(header)
                            }))
                        })
                    }),
                    createElement(TABLE_BODY_TAG, {
                        attrs: { rows: rows.length },
                        append: rows.map((row, rowIndex) =>
                            createElement(TABLE_ROW_TAG, {
                                attrs: { row: rowIndex + 1 },
                                append: headers.map((_, colIndex) =>
                                    createElement(TABLE_CELL_TAG, {
                                        attrs: { column: colIndex + 1 },
                                        append: this.parseInline(row[colIndex] || "")
                                    })
                                )
                            })
                        )
                    })
                ]
            });
            const parseTableAtIndex = (tableLines = [], start = 0) => {
                let idx = start;
                while (idx < tableLines.length && !String(tableLines[idx] || "").trim()) idx += 1;
                if (idx + 1 >= tableLines.length) return null;
                const headerLine = String(tableLines[idx] || "");
                const separatorLine = String(tableLines[idx + 1] || "");
                if (!headerLine.includes("|")) return null;
                if (!TABLE_SEPARATOR_REGEX.test(separatorLine)) return null;
                const headers = splitTableRow(headerLine);
                const rows = [];
                let rowIndex = idx + 2;
                while (rowIndex < tableLines.length && String(tableLines[rowIndex] || "").includes("|") && String(tableLines[rowIndex] || "").trim() !== "") {
                    rows.push(splitTableRow(tableLines[rowIndex]));
                    rowIndex += 1;
                }
                return {
                    tableElement: createMarkdownTableElement(headers, rows),
                    nextIndex: rowIndex - 1,
                };
            };
            const maybeParseTable = (start) => parseTableAtIndex(lines, start);

            for (let i = 0; i < lines.length; i += 1) {
                const rawLine = lines[i];
                const line = rawLine.trim();
                // HTML comment line: preserve as comment node in output (must skip adding to paragraphLines)
                if (!inCodeBlock && /^<!--.*-->$/.test(line)) {
                    flushParagraph();
                    flushList();
                    // currentContainer().append(document.createComment(line.slice(4, -3).trim()));
                    currentContainer().append(createElement(MARK_DOWN_COMMENT_TAG, {
                        styles: { display: "none" },
                        innerHTML: line.slice(4, -3).trim()
                    }));
                    continue;
                }
                // Blockquote: collect consecutive lines starting with '>'
                if (!inCodeBlock && /^>\s?/.test(line)) {
                    flushParagraph();
                    flushList();
                    let quoteLines = [];
                    let j = i;
                    while (j < lines.length && /^>\s?/.test(lines[j].trim())) {
                        // Remove leading '> ' or '>'
                        quoteLines.push(lines[j].replace(/^>\s?/, ""));
                        j++;
                    }
                    const { attrs, contentLines } = parseQuoteAttributes(quoteLines);
                    // Recursively parse the blockquote content
                    const quoteMarkdown = contentLines
                        .map((contentLine, index) => index < contentLines.length - 1 ? `${contentLine}___BR___` : contentLine)
                        .join("\n");
                    const quoteFragment = this.md2html(quoteMarkdown);
                    currentContainer()
                        .append(
                            createElement(MARK_DOWN_QUOTE_TAG, {
                                attrs,
                                quoteLines: contentLines,
                                append: Array.from(quoteFragment.childNodes),
                            }));
                    i = j - 1;
                    continue;
                }
                // Replace exact '---' with <mark-down-hr> custom element
                if (!inCodeBlock && line === '---') {
                    flushParagraph();
                    flushList();
                    //! create UNdefined Custom Element, user can upgrade/define
                    currentContainer().append(createElement(MARK_DOWN_HR_TAG, {
                        innerHTML: '<hr>'
                    }));
                    continue;
                }
                const singleLineFence = !inCodeBlock ? parseSingleLineFence(line) : null;
                if (singleLineFence) {
                    flushParagraph();
                    flushList();
                    renderFencedBlock({ ticksLine: singleLineFence.info });
                    continue;
                }
                const fence = parseFence(line);
                const rawCodeLineMatch = rawLine.match(/^\s*<(mark-down-code|md-code)([^>]*)>([\s\S]*?)<\/\1>\s*$/i);
                // --- CODE BLOCK (```...)
                if (fence) {
                    flushParagraph();
                    flushList();
                    if (inCodeBlock) {
                        if (fence.marker.length < activeFenceMarker.length) {
                            codeLines.push(rawLine);
                            continue;
                        }
                        renderFencedBlock({
                            ticksLine: (codeLines.infoString || "").trim(),
                            bodyLines: codeLines
                        });
                        inCodeBlock = false;
                        activeFenceMarker = "";
                        codeLines = [];
                        continue;
                    } else {
                        // Start of code block: parse info string
                        inCodeBlock = true;
                        activeFenceMarker = fence.marker;
                        codeLines = [];
                        codeLines.infoString = fence.info;
                        codeLines.collectingInfoLines = false;
                        continue;
                    }
                }
                if (inCodeBlock) {
                    if (codeLines.length === 0 && isTemplateFenceBodyLine(rawLine)) {
                        codeLines.collectingInfoLines = false;
                        codeLines.push(rawLine);
                        continue;
                    }
                    if (codeLines.length === 0) {
                        codeLines.collectingInfoLines = codeLines.collectingInfoLines
                            || hasUnbalancedQuotedAttributeValue(codeLines.infoString)
                            || isFenceAttributeContinuation(rawLine);
                    }
                    if (codeLines.length === 0 && codeLines.collectingInfoLines) {
                        codeLines.infoString = `${codeLines.infoString || ""}\n${rawLine}`.trim();
                        continue;
                    }
                    codeLines.push(rawLine);
                    continue;
                }
                if (rawCodeLineMatch) {
                    flushParagraph();
                    flushList();
                    const attrs = Object.fromEntries(
                        Object.entries(parseLooseAttributes(rawCodeLineMatch[2]))
                            .map(([key, value]) => [key, decodeHTML(value)])
                    );
                    currentContainer().append(createMarkdownCodeElement(rawCodeLineMatch[3], {
                        attrs,
                        inline: attrs.inline !== undefined && attrs.inline !== "false"
                    }));
                    continue;
                }
                const rawCodeOpenMatch = rawLine.match(/^\s*<(mark-down-code|md-code)([^>]*)>\s*$/i);
                if (rawCodeOpenMatch) {
                    let innerLines = [];
                    let foundClose = false;
                    let j = i + 1;
                    while (j < lines.length) {
                        if (lines[j].trim().match(new RegExp(`^<\/${rawCodeOpenMatch[1]}>\s*$`, "i"))) {
                            foundClose = true;
                            break;
                        }
                        innerLines.push(lines[j]);
                        j++;
                    }
                    if (foundClose) {
                        flushParagraph();
                        flushList();
                        const attrs = Object.fromEntries(
                            Object.entries(parseLooseAttributes(rawCodeOpenMatch[2]))
                                .map(([key, value]) => [key, decodeHTML(value)])
                        );
                        currentContainer().append(createMarkdownCodeElement(innerLines.join("\n"), {
                            attrs,
                            inline: attrs.inline !== undefined && attrs.inline !== "false"
                        }));
                        i = j;
                        continue;
                    }
                }
                // Multiline custom element block detection
                const openTagMatch = line.match(/^<([a-z][a-z0-9\-]*-[a-z0-9\-]*)([^>]*)>/i);
                if (openTagMatch) {
                    const tag = openTagMatch[1];
                    if (RAW_MARKDOWN_CODE_TAGS.includes(tag.toLowerCase())) continue;
                    const attrs = openTagMatch[2];
                    // Find closing tag — track nesting depth so same-tag children don't terminate early
                    const openTagRe = new RegExp(`^<${tag}(\\s|>|$)`, 'i');
                    const closeTagRe = new RegExp(`^<\\/${tag}>\\s*$`, 'i');
                    let innerLines = [];
                    let foundClose = false;
                    let nestDepth = 0;
                    let j = i + 1;
                    while (j < lines.length) {
                        const trimmedInner = lines[j].trim();
                        if (openTagRe.test(trimmedInner)) nestDepth++;
                        if (closeTagRe.test(trimmedInner)) {
                            if (nestDepth === 0) { foundClose = true; break; }
                            nestDepth--;
                        }
                        innerLines.push(lines[j]);
                        j++;
                    }
                    if (foundClose) {
                        flushParagraph();
                        flushList();
                        // Parse attributes (very basic, does not handle quotes inside values)
                        const attrObj = Object.fromEntries(
                            Object.entries(parseLooseAttributes(attrs))
                                .map(([key, value]) => [key, decodeHTML(value)])
                        );
                        const el = createElement(tag, { attrs: attrObj });
                        const innerContent = innerLines.join("\n").trim();
                        if (innerContent) {
                            if (innerContent.startsWith("<")) {
                                const temp = createElement('template');
                                temp.innerHTML = innerContent;
                                el.append(...temp.content.childNodes);
                            } else {
                                el.append(innerContent);
                            }
                        }
                        currentContainer().append(el);
                        i = j; // Skip to line after closing tag
                        continue;
                    }
                }
                const leadingVoidHtmlMatch = rawLine.match(/^\s*(<(?:br|hr)\b[^>]*>)(.*)$/i);
                if (leadingVoidHtmlMatch && leadingVoidHtmlMatch[2].trim()) {
                    flushParagraph();
                    flushList();
                    const temp = createElement('template');
                    temp.innerHTML = leadingVoidHtmlMatch[1];
                    currentContainer().append(...temp.content.childNodes);
                    lines[i] = leadingVoidHtmlMatch[2].trimStart();
                    i -= 1;
                    continue;
                }

                // If the line contains any whitelisted HTML tag, insert as DOM fragment
                const inlineCodeStrippedLine = rawLine
                    .replace(/``[^`]*``/g, "")
                    .replace(/`[^`]*`/g, "");
                const leadingHtmlTagMatch = inlineCodeStrippedLine.match(LEADING_HTML_TAG_REGEX);
                if (leadingHtmlTagMatch && isSupportedRawHtmlTagName(leadingHtmlTagMatch[1])) {
                    flushParagraph();
                    flushList();
                    const temp = createElement('template');
                    temp.innerHTML = expandSelfClosingCustomElements(rawLine);
                    sanitizeCustomElementAttributes(temp.content);
                    currentContainer().append(...temp.content.childNodes);
                    continue;
                }

                if (!line) {
                    flushParagraph();
                    if (listStack.length) {
                        // Loose lists can have blank lines before a child or sibling.
                        while (i + 1 < lines.length && !lines[i + 1].trim()) i++;
                        if (listMarker.test(lines[i + 1]?.trim() || "")) continue;
                    }
                    flushList();
                    continue;
                }

                const table = maybeParseTable(i);
                if (table) {
                    flushParagraph();
                    flushList();
                    currentContainer().append(createElement(MARK_DOWN_TABLE_TAG, {
                        attrs: { markdown: "" },
                        append: table.tableElement
                    }));
                    i = table.nextIndex;
                    continue;
                }

                const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
                if (headingMatch) {
                    flushParagraph();
                    flushList();
                    // Shift heading level by +1, cap at 6
                    let headerLevel = headingMatch[1].length;
                    if (headerLevel > 6) headerLevel = 6;
                    let rawHeadingText = headingMatch[2].trim();
                    // ------ parse +closed flag (default is open)
                    const isClosed = /\+closed\b/.test(rawHeadingText);
                    rawHeadingText = rawHeadingText.replace(/\s*\+closed\b/, "").trim();
                    // ------ parse #anchor from heading text (optional)
                    const hashIdx = rawHeadingText.lastIndexOf("#");
                    let displayText, anchorId;
                    if (hashIdx !== -1) {
                        displayText = rawHeadingText.slice(0, hashIdx).trim();
                        anchorId = rawHeadingText.slice(hashIdx + 1).trim();
                    } else {
                        displayText = rawHeadingText;
                        anchorId = displayText.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "");
                    }
                    const headerLevelElement = "h" + headerLevel;
                    const contentEl = createElement(SECTION_TAG, {
                        classes: [WCQ_SECTION_CLASS],
                        level: headerLevelElement,
                        attrs: { id: anchorId },
                        marktextMap: new Map()
                    });
                    loadDetailsSummary();
                    contentEl.__detailsWrapper = createElement(DETAILS_TAG, {
                        // the open attribute, not the property: open() is a <details-summary> method
                        attrs: isClosed ? {} : { open: "" },
                        append: [
                            createElement(headerLevelElement, {
                                attrs: { slot: DETAILS_SUMMARY_SLOT },
                                append: createElement(ANCHOR_TAG, {
                                    attrs: { name: anchorId },
                                    append: this.parseInline(displayText)
                                })
                            }), contentEl
                        ]
                    });
                    while (sectionStack.length && sectionStack[sectionStack.length - 1].level >= headerLevel) {
                        const closed = sectionStack.pop();
                        const parent = sectionStack.length ? sectionStack[sectionStack.length - 1].element : fragment;
                        parent.append(closed.element.__detailsWrapper || closed.element);
                    }
                    sectionStack.push({ level: headerLevel, element: contentEl });
                    continue;
                }

                const marker = line.match(listMarker);
                if (marker) {
                    flushParagraph();
                    flushCurrentLi();
                    const indent = indentation(rawLine);
                    const type = marker[1].endsWith(".") ? "ol" : "ul";
                    while (listStack.at(-1)?.indent > indent) listStack.pop();
                    let level = listStack.at(-1);
                    if (level?.indent === indent && level.list.localName !== type) {
                        listStack.pop();
                        level = listStack.at(-1);
                    }
                    if (level?.indent !== indent) {
                        const list = createElement(type);
                        (level?.item ?? currentContainer()).append(list);
                        level = { indent, list };
                        listStack.push(level);
                    }
                    level.item = createElement("li");
                    level.list.append(level.item);
                    let listContent = marker[2].trim();
                    if (/  +$/.test(rawLine)) listContent += "___BR___";
                    currentLiLines = [listContent];
                    continue;
                }

                if (listStack.length) {
                    let lineContent = line.trim();
                    if (/  +$/.test(rawLine)) lineContent += "___BR___";
                    currentLiLines.push(lineContent);
                    continue;
                }

                let lineContent = line.trim();
                if (/  +$/.test(rawLine)) lineContent += "___BR___";
                paragraphLines.push(lineContent);

            }

            flushParagraph();
            flushList();

            if (inCodeBlock && codeLines.length) {
                currentContainer().append(createElement("pre", {
                    append: createElement("code", {
                        textContent: codeLines.join("\n")
                    })
                }));
            }

            flushSections();
            return fragment;
        }

        // ======================================================================== parseImageMeta
        /**
         * Parse markdown image alt payload into alt, style, and class metadata.
         * Supports both `![alt](src)` and `![alt|css|class](src)` syntaxes.
         * @param {string} altText - Raw alt payload from markdown image syntax
         * @returns {{ alt: string, style: string, className: string }} Parsed image metadata
         */
        parseImageMeta(altText = "") {
            const [alt = "", style = "", className = ""] = String(altText).split("|", 3).map(part => part.trim());
            return { alt, style, className };
        }

        // ======================================================================== parseInline
        /**
         * Parse inline markdown syntax and return array of text nodes and elements
         * @param {string} text - Text with inline markdown
         * @returns {Array} Array of text and element nodes
         */
        parseInline(text) {
            // patch:
            if (text == "constructor") return [text];

            // original code:
            let output = text;
            const placeholders = {};
            let index = 0;

            output = output.replace(/<(mark-down-code|md-code)([^>]*)>([\s\S]*?)<\/\1>/gi, (match, tagName, attrSource, codeText) => {
                const key = `@@RAWCODE${index}@@`;
                const attrs = Object.fromEntries(
                    Object.entries(parseLooseAttributes(attrSource || ""))
                        .map(([key, value]) => [key, decodeHTML(value)])
                );
                placeholders[key] = createMarkdownCodeElement(codeText, {
                    attrs,
                    inline: attrs.inline !== undefined && attrs.inline !== "false"
                });
                index += 1;
                return key;
            });
            // ------ @@ parts @@
            /**
             * Resolve placeholder tokens into text/nodes
             * @param {string} raw - Raw text with placeholder tokens
             * @returns {(Node|string)[]} Resolved node/text parts
             */
            const resolveParts = (raw) => {
                const parts = raw.split(/(@@[A-Z]+\d+@@|@@LINEBREAK@@)/);
                const result = [];
                for (const part of parts) {
                    if (!part) continue;
                    if (part === "@@LINEBREAK@@") {
                        result.push(createElement("br"));
                        continue;
                    }
                    if (placeholders[part]) {
                        result.push(placeholders[part]);
                        continue;
                    }
                    result.push(decodeHTML(part));
                }
                return result;
            };
            /**
             * Recursively resolve nested strong/emphasis markup after protected tokens
             * such as code, images, and links have been replaced by placeholders.
             * @param {string} raw - Inline markdown segment to format
             * @returns {(Node|string)[]} Resolved inline nodes and text parts
             */
            const parseEmphasis = (raw) => {
                let formatted = raw;

                formatted = formatted.replace(/\*\*([^*]+)\*\*/g, (match, inner) => {
                    const key = `@@STRONG${index}@@`;
                    placeholders[key] = createElement("strong", { append: parseEmphasis(inner) });
                    index += 1;
                    return key;
                });

                formatted = formatted.replace(/__([^_]+)__/g, (match, inner) => {
                    const key = `@@STRONG${index}@@`;
                    placeholders[key] = createElement("strong", { append: parseEmphasis(inner) });
                    index += 1;
                    return key;
                });

                formatted = formatted.replace(/\*([^*]+)\*/g, (match, inner) => {
                    const key = `@@EM${index}@@`;
                    placeholders[key] = createElement("em", { append: parseEmphasis(inner) });
                    index += 1;
                    return key;
                });

                formatted = formatted.replace(/_([^_]+)_/g, (match, inner) => {
                    const key = `@@EM${index}@@`;
                    placeholders[key] = createElement("em", { append: parseEmphasis(inner) });
                    index += 1;
                    return key;
                });

                return resolveParts(formatted);
            };
            const parseInlineHtml = (raw) => {
                INLINE_HTML_TAG_REGEX.lastIndex = 0;
                return raw.replace(
                    INLINE_HTML_TAG_REGEX,
                    (match, tagName, attrSource = "", innerHTML = "") => {
                        const normalizedTagName = tagName.toLowerCase();
                        if (!isSupportedInlineHtmlTagName(normalizedTagName)) return match;
                        const key = `@@HTML${index}@@`;
                        const attrs = {};
                        for (const [rawName, rawValue] of Object.entries(parseLooseAttributes(attrSource))) {
                            const attrName = rawName.toLowerCase();
                            if (isAllowedMarkdownHtmlAttribute(normalizedTagName, attrName)) {
                                attrs[attrName] = decodeHTML(rawValue);
                            }
                        }
                        placeholders[key] = createElement(normalizedTagName, {
                            attrs,
                            append: parseEmphasis(innerHTML)
                        });
                        index += 1;
                        return key;
                    }
                );
            };
            // Protect inline code spans before markdown emphasis runs.
            output = output.replace(/``([^`]+)``/g, (match, codeText) => {
                const key = `@@DOUBLETICK${index}@@`;
                placeholders[key] = createElement(MARK_DOWN_CODE_TERM_TAG, {
                    textContent: encodeURIComponent(codeText)
                });
                index += 1;
                return key;
            });
            // Protect single-backtick code spans, with optional e:: shorthand for element names.
            output = output.replace(/`([^`]+)`/g, (match, codeText) => {
                const key = `@@INLINECODE${index}@@`;
                if (codeText.startsWith("e::")) {
                    placeholders[key] = createElement(MARK_DOWN_ELEMENT_NAME_TAG, {
                        textContent: `<${decodeHTML(codeText.slice(3))}>`,
                    });
                } else {
                    placeholders[key] = createElement(MARK_DOWN_TERM_TAG, {
                        textContent: decodeHTML(codeText),
                    });
                }
                index += 1;
                return key;
            });

            // Convert markdown image syntax into placeholder-backed DOM nodes.
            output = output.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, altText, src) => {
                const key = `@@IMAGE${index}@@`;
                const imageMeta = this.parseImageMeta(altText);
                const attrs = { src };
                if (imageMeta.alt) attrs.alt = imageMeta.alt;
                if (imageMeta.className) attrs.class = imageMeta.className;
                if (imageMeta.style) attrs.style = imageMeta.style;
                placeholders[key] =
                    createElement(MARK_DOWN_IMAGE_TAG, {
                        append:
                            createElement(IMAGE_TAG, {
                                onerror: function (evt) {
                                    console.error(`Failed to load image: ${src}`, src);
                                    this.style.maxHeight = BROKEN_IMAGE_MAX_HEIGHT;
                                    this.style.border = BROKEN_IMAGE_BORDER;
                                    // document.body.prepend(
                                    //     createElement("img", {
                                    //         src
                                    //     })
                                    // )
                                },
                                attrs
                            }),
                    });
                index += 1;
                return key;
            });

            // Convert markdown links after image placeholders have been extracted.
            output = output.replace(/\[(.+?)\]\((.+?)\)/g, (match, label, href) => {
                const key = `@@LINK${index}@@`;
                placeholders[key] = createElement(MARK_DOWN_LINK_TAG, {
                    attrs: {
                        href
                    },
                    append: createElement(ANCHOR_TAG, {
                        attrs: {
                            href,
                            // target: "_blank", // Not set: open in same window
                            // rel: "noopener noreferrer" // don't give opened page access to this page's window object
                        },
                        append: resolveParts(label)
                    })
                });
                index += 1;
                return key;
            });

            // Auto-link bare https URLs while preserving trailing punctuation outside the link.
            output = output.replace(/(^|[\s([>])((https:\/\/[^\s<]+))/g, (match, prefix, rawUrl) => {
                let href = rawUrl;
                let trailing = "";
                while (/[),.!?\]]/.test(href[href.length - 1])) {
                    trailing = href[href.length - 1] + trailing;
                    href = href.slice(0, -1);
                }
                if (!href) return match;
                const key = `@@AUTOLINK${index}@@`;
                placeholders[key] = createElement(MARK_DOWN_LINK_TAG, {
                    attrs: { src: href }
                });
                index += 1;
                return `${prefix}${key}${trailing}`;
            });

            // Rehydrate hard line-break markers inserted by block or list parsing.
            output = output.replace(/___BR___/g, "@@LINEBREAK@@");

            // Convert safe inline HTML after code/link placeholders have been protected.
            output = parseInlineHtml(expandSelfClosingCustomElements(output));

            // Resolve nested emphasis last so strong/em nodes can contain restored placeholders.
            return parseEmphasis(output);
        }
    }) // class MarkDown
    customElements.define("mark-down-console", class extends HTMLElement {
        connectedCallback() {
            import(new URL("/qcode/markdown-console.js", rendererURL).href)
                .then(({ mountConsole }) => {
                    if (this.isConnected && !this.shadowRoot?.childElementCount) this.cleanupConsole = mountConsole(this);
                })
                .catch(error => {
                    console.error(error);
                    if (this.isConnected) this.textContent = "Console unavailable";
                });
        }
        disconnectedCallback() {
            this.cleanupConsole?.();
            this.cleanupConsole = null;
            this.shadowRoot?.replaceChildren();
        }
    });

    async function imagePNG(img) {
        await img.decode();
        const canvas = document.createElement("canvas");
        // A viewBox-only SVG can have a tiny default intrinsic size.
        const scale = /\.svg(?:[?#]|$)/i.test(img.currentSrc || img.src)
            ? Math.max(1, img.width / img.naturalWidth) : 1;
        canvas.width = Math.round(img.naturalWidth * scale);
        canvas.height = Math.round(img.naturalHeight * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        return new Promise((resolve, reject) => canvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error("Cannot encode image as PNG"));
        }, "image/png"));
    }

    customElements.define(MARK_DOWN_IMAGE_TAG, class extends HTMLElement {
        connectedCallback() {
            if (this.shadowRoot) return;
            const root = this.attachShadow({ mode: "open" });
            root.innerHTML = `<style>:host{position:relative;vertical-align:top;font-size:0;line-height:0}
                ::slotted(img){max-width:100%;vertical-align:top;font-size:1rem;line-height:normal;anchor-name:--copy-image}
                :host .qcode-capture-hotspot {
                    position-anchor: --copy-image;
                    top: anchor(top, 0px);
                    right: anchor(right, 0px);
                }
            </style><slot></slot>`;
            import(new URL("/qcode/qcode-copy.js", rendererURL).href).then(({ addCopyButton, copyText }) => {
                addCopyButton(this, "Copy image (Shift: SVG source, Ctrl or Cmd: image URL)", async (event, detail) => {
                    const img = this.querySelector("img");
                    const url = img.currentSrc || img.src;
                    detail.url = url;
                    if (event.ctrlKey || event.metaKey) {
                        detail.value = url;
                        return copyText(url);
                    }
                    if (event.shiftKey) {
                        const response = await fetch(url);
                        if (!response.ok) throw new Error("Cannot fetch SVG");
                        const source = await response.text();
                        const doc = new DOMParser().parseFromString(source, "image/svg+xml");
                        if (doc.documentElement.localName !== "svg") throw new Error("Expected an SVG image");
                        detail.value = source;
                        return copyText(source);
                    }
                    // Begin the clipboard write during the click, before decoding finishes.
                    return navigator.clipboard.write([new ClipboardItem({ "image/png": imagePNG(img) })]);
                });
            });
        }
    });

    // Older names remain registered; their optional layout code does not block ordinary Markdown.
    for (const name of ["mark-down-img", "mark-down-img2", "md-block"]) {
        customElements.define(name, class extends HTMLElement {
            __initialize = () => {
                if (!this.isConnected || this.shadowRoot) return;
                loadInteractions().then(handler => {
                    if (this.isConnected && !this.shadowRoot) handler?.("legacy", { element: this, createElement, stylesheetURL: MARKDOWN_STYLESHEET_URL });
                });
            };
            connectedCallback() {
                if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", this.__initialize, { once: true });
                else this.__initialize();
            }
            disconnectedCallback() { document.removeEventListener("DOMContentLoaded", this.__initialize); }
        });
    }
})(); // IIFE
