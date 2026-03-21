!(() => {
    customElements.whenDefined("components-quest-baseclass").then((CQBaseClass) => {
        /**
         * code-embed component bundle.
         *
         * The local `code-embed-baseclass` now inherits from the shared
         * `components-quest-baseclass` when available, so logging and shared utility
         * behavior are centralized in one base implementation.
         */

        // Web Components defined in this file:
        // 1. code-embed-baseclass
        // 2. code-embed

        // Methods inside code-embed-baseclass:
        // - log(...args)
        // - connectedCallback()
        // - $fontready()
        // - connect()
        // - $fetch(src)
        // - for({ ... })
        // - remove_whitespace(text)
        // - texttype(str)
        // - settexttype(value, setAttribute)
        // - indentJS(code, indent)
        // - get rows()
        // - set rows(val)
        // - get initvalue()
        // - set initvalue(txt)
        // - get value()
        // - set value(value)
        // - get length()
        // - set length(value)
        // - get maxLength()
        // - set maxLength(value)
        // - get minLength()
        // - set minLength(value)

        // Methods inside code-embed:
        // - connectedCallback()
        // - attributeChangedCallback(name, oldValue, newValue)
        // - $attr_showlines(name, oldValue, newValue)
        // ------------------------------------------------------------------------ greatest Helper Function ever
        /**
         * Create a DOM element with properties, attributes, styles, and child nodes
         * @param {string} tag - HTML tag name
         * @param {Object} props - Element properties, attributes, styles, and append
         * @param {Object} props.attrs - HTML attributes to set
         * @param {Object} props.styles - CSS styles to apply
         * @param {Node|string|Array} props.append - Child nodes/strings to append
         * @returns {Element} The created element
         */
        const createElement = (tag, props = {}) => {
            const element = document.createElement(tag);
            const { attrs = {}, styles = {}, append = [], ...remainingProps } = props;
            // Try direct property assignment first
            for (const [key, value] of Object.entries(remainingProps)) {
                try {
                    element[key] = value;
                } catch {
                    if (value !== undefined && value !== null) {
                        element.setAttribute(key, value);
                    }
                }
            }
            // Apply attributes and styles
            for (const [key, value] of Object.entries(attrs))
                element.setAttribute(key, value);
            for (const [key, value] of Object.entries(styles)) element.style[key] = value;
            element.append(...[append].flat(9));
            return element;
        };
        // ====================================================================== polyfill for customElements.define
        // ========================================================================
        let fileName = document.currentScript.src.split("/").slice(-1)[0];

        const url = new URL(document.currentScript && document.currentScript.src || "");

        const componentName = url.searchParams.get("name") || "code-embed";
        // --------------------------------------------------------------------
        const CODE_EMBED_DEFAULT_PALETTE = "dark";
        // ******************************************************************** SVG linenumber settings
        let lineNR_Yoffset = 2; // push linenrs down a bit
        let textarea_fontsize = "16px"; // default font size for textarea, PIXELS!!

        // ******************************************************************** colors
        let theme = 1;
        // ------------------------------------------------------------------------
        let COLORS = {
            // decoration
            shadow: ["rgb(255,255,255)", "rgb(255,255,255)"][theme],
            shadow: ["none", "none"][theme],
            shadowsize: [".001em", ".001em"][theme],
            marktextcolor: ["rgb(0,0,205)", "rgb(0,0,205)"][theme],
            // styling step buttons hardcoded!
            stepbuttonbackground: ["rgb(34,34,34)", "rgb(34,34,34)"][theme],
            stepbuttoncolor: ["rgb(255,215,0)", "rgb(211,211,211)"][theme],
            stepbuttonhoverbackground: ["rgb(34,34,34)", "rgb(0,100,0)"][theme],
            stepbuttonhovercolor: ["rgb(255,215,0)", "rgb(245,245,220)"][theme],
            stepbuttonselectedbackground: ["rgb(34,34,34)", "rgb(0,100,0)"][theme],
            stepbuttonselectedcolor: ["rgb(255,215,0)", "rgb(255,215,0)"][theme],
        };
        COLORS.shadowsize = "0";
        COLORS.marklinecolor = "rgb(25,25,112)";
        COLORS.markcommentscolor = "rgb(0,100,0)";

        // ********************************************************************
        customElements.define(componentName + "-baseclass", class extends CQBaseClass {

            // ==================================================================== constructor <
            constructor() {
                super().attachShadow({ mode: "open" })
                    .append(
                        this.embedstyles = createElement("grouped-styles", { id: "embedstyles" }),
                        this.mainstyle = createElement("style", {
                            id: "main",
                            textContent:
                                `:host([hidden]){display:none}` +
                                `:host{position:relative;display:inline-block;width:100%}` + // position step-buttons absolute 
                                `textarea{white-space:pre;width:100%`
                                + `;box-sizing:border-box`
                                // + `;overflow:hidden`
                                + `;overflow-y:auto`
                                + `;resize:none;`
                                + `;line-height:${this.lineHeight}em`
                                + `}` +
                                `textarea{font-size:${textarea_fontsize}}`
                        }),
                        this.scrollstyle = createElement("style", {
                            id: "scroll",
                            textContent:
                                /*css*/``
                                // + `textarea{scrollbar-width:thin;scrollbar-color:grey transparent}`
                                // + `textarea::-webkit-scrollbar{width:8px}`
                                // + `textarea::-webkit-scrollbar-thumb{background:hotpink;border-radius:9px}`
                                + /*css*/`textarea{--bgcolor:transparent}`
                                + /*css*/`textarea{--barcolor:grey}`
                                + /*css*/`textarea{--shadowinset:inset 0 0 6px rgba(0,0,0,0.3)}`
                                + /*css*/`textarea::-webkit-scrollbar-track{-webkit-box-shadow:var(--shadowinset);border-radius:10px;background-color:var(--bgcolor)}`
                                + /*css*/`::-webkit-scrollbar{width:12px;background-color:var(--bgcolor)}`
                                + /*css*/`textarea::-webkit-scrollbar-thumb{border-radius:10px;-webkit-box-shadow:var(--shadowinset);background-color:var(--barcolor)}`

                        }),
                        // palette is connected in the connectedCallback, thus after <code-embed> 
                        // palettes are styles in head created by 
                        this.paletteStyle = createElement("font-palette-style", {
                            // as property, setAttribute later is too late!
                            palette: this.palette || CODE_EMBED_DEFAULT_PALETTE,
                        }),
                        // ------------------------------------------------------------------------ 
                        // style for line numbers in head, created by <font-palette-style> when palette is set
                        this.background = createElement("style", { id: "linenumbers" }),
                        // this.overlaystyle = createElement("style", {
                        //     id: "overlays",
                        //     // textContent: `{display:inline-block,width:100%;position:relative}`
                        // }),
                    );
                // div/textarea appended in connectedCallback because it needs lightDOM
                if (!this.log) this.log = (...args) => {
                    console.log(`%c <${this.localName}> `, "background:red", ...args);
                }
            }
            // ==================================================================== upgradeProperty
            upgradeProperty(name) {
                if (!Object.prototype.hasOwnProperty.call(this, name)) return;
                const value = this[name];
                delete this[name];
                this[name] = value;
            }
            // ==================================================================== connectedCallback
            $connectedCallback() {
                if (document.getElementById("syntax-highlight-font")) {
                    this.$fontready();
                } else {
                    /**
                     * Watches `document.head` for DOM mutations until the syntax highlight font marker
                     * (`#syntax-highlight-font`) appears, then triggers `$fontready()` and stops observing.
                     *
                     * @callback MutationObserverCallback
                     * @param {MutationRecord[]} mutations - The list of detected DOM mutations.
                     * @param {MutationObserver} obs - The active observer instance (same instance as `observer`).
                     *
                     */
                    const observer = new MutationObserver((mutations, obs) => {
                        // console.error("mutation in document.head");
                        if (document.getElementById("syntax-highlight-font")) {
                            this.$fontready();
                            obs.disconnect();
                        }
                    });
                    observer.observe(document.head, { childList: true, subtree: true });
                }
            }
            // ==================================================================== $fontready
            /**
             * Finalize font-dependent setup and re-apply the requested palette
             * after the syntax highlight font is available.
             *
             * @returns {void}
             */
            $fontready() {
                if (this.__fontready_ran) return;
                this.__fontready_ran = true;
                this.log("Font loaded, run connectedCallback", this);
                this.paletteStyle.settings.setcolors = {
                    color: "White",
                    foo: "Green",
                    background: "Black"
                };
                this.paletteStyle.settings.color = "Goldenrod";
                this.paletteStyle.settings.colorpicker = {
                    background: "Navy"
                };
                this.applyPalette();
                this.connect(); // run once!
            }
            // ==================================================================== connect
            connect() {
                this.connect = () => { } // run below code only once
                //??this.createStyle();
                this.shadowRoot.append(
                    // additional "DIV" around textarea to position other Nodes absolute
                    this.overlaycontainer = createElement("overlay-container"),
                    // main textarea for code
                    this.textarea = createElement("textarea", {
                        // rows: this.getAttribute("rows") || 0,
                        // rows: 0,
                        readOnly: this.hasAttribute("readonly"),
                        spellcheck: this.hasAttribute("spellcheck"),
                        // styles: {                        }
                    })
                );
                if (Number.isFinite(this._pendingRows)) {
                    this.textarea.rows = this._pendingRows;
                } else if (this.hasAttribute("rows")) {
                    this.textarea.rows = Number(this.getAttribute("rows")) || 10;
                } else {
                    this.textarea.rows = 10; // fallback
                }
                if (typeof this._pendingValue === "string") {
                    this.value = this._pendingValue;
                }
                if (this.hasAttribute("src")) {
                    this.$fetch();
                } else {
                    this.for({
                        removescript: true
                    });
                }
            }
            // ==================================================================== fetch
            $fetch(src = this.src) {
                if (src && src != null && src != "null") {
                    let element = document.getElementById(src);
                    if (element) { // src String matches ID in document todo: maybe querySelector?
                        this.setAttribute("for", src);
                        this.for({})
                    } else {
                        fetch(src)
                            .then(result => result.ok ? result.text() : Promise.reject(result.status))
                            .then(value => {
                                this.log(1, `fetched`, src)
                                this.initvalue = value;
                            }).catch((e) => {
                                this.log(`Unable to load(${e}): ` + src);
                            });
                    }
                }
            }
            // ==================================================================== get/set src
            get src() {
                return this.getAttribute("src") || "";
            }
            set src(src) {
                setTimeout(() => {
                    this.$fetch(src)
                }, 0);
            }
            // ==================================================================== for()
            // process the lightDOM <template>
            for({
                fromElement = this,
                // ---------------------------------------------------------------- for attribute
                forElement = document.getElementById(this.getAttribute("for")),
                // ----------------------------------------------------------------
                // fromElement can be <template> or have a <template> child
                template = fromElement.querySelector("template"),
                // ---------------------------------------------------------------- remove <script> from text
                removescript = true,
                // ----------------------------------------------------------------
                value = false
                // ----------------------------------------------------------------
            }) {
                this.log(0, "for", this.id, (fromElement.localName, template ? "from" : "NO"), "<template>", forElement);
                // ----------------------------------------------------------------
                const gettemplatescript = (template) => {
                    if (template.localName == "template") {
                        let scriptEl = template.content.querySelector("script");
                        if (removescript && scriptEl) value = scriptEl.innerHTML
                        else value = template.innerHTML;
                        this.initvalue = value;
                    } else {
                        console.warn("This is no template", { fromElement, template })
                    }
                }
                if (forElement) template = forElement;
                // ----------------------------------------------------------------
                if (template) {
                    gettemplatescript(template);
                } else {
                    // Use setInterval to check for children until they exist, then process and clear interval
                    let count = 10;
                    const intervalId = setInterval(() => {
                        if (count--) {
                            if (this.children && this.children.length) {
                                if (!this.children) console.error("no children", this.innerHTML);
                                let tmpl;
                                if (!this.hasAttribute("rawtemplate")) tmpl = this.querySelector("template");
                                if (tmpl) {
                                    gettemplatescript(tmpl);
                                } else {
                                    console.log("No tmpl, innerHTML", this.innerHTML.length, "chars");
                                    this.initvalue = this.innerHTML;
                                }
                                clearInterval(intervalId);
                            } else {
                                this.log(`Delayed innerHTML: <${this.localName}>`);
                            }
                        } else {
                            clearInterval(intervalId);
                            // this.log(`No innerHTML: <${this.localName}> `);
                        }
                    }, 0);
                } // else no template found
            } // for()
            // ======================================================================== <textarea> Instance properties
            // autocomplete
            // cols
            // defaultValue
            // dirName
            // disabled
            // form - readonly
            // labels - readonly
            // name
            // placeholder
            // readOnly
            // required
            // rows
            // selectionDirection
            // selectionEnd
            // selectionStart
            // textLength - readonly
            // type // readonly "textarea"
            // validationMessage // readonly
            // validity // readonly
            // value - implemented as getter/setter
            // willValidate // readonly
            // wrap
            // ======================================================================== <textarea> Instance methods
            // checkValidity() - readonly
            // reportValidity() - readonly
            // setCustomValidity() - readonly
            // select() - readonly
            // setRangeText() - readonly
            // setSelectionRange() - readonly
            // ======================================================================== <textarea> Events
            // HTMLElement events
            // select
            // selectionchange
            // ==================================================================== get/set value
            get initvalue() {
                return this.valuesaved;
            }
            set initvalue(txt) {
                // remove VSCode injections
                txt = txt.replace(`<script type="text/javascript" src="/___vscode_livepreview_injected_script"></script>`, "");
                //
                this.valuesaved = this.remove_whitespace(txt);
                this.value = this.valuesaved;
            }
            get value() {
                return this.textarea?.value ?? this._pendingValue ?? "";
            }
            set value(value) {
                if (Array.isArray(value)) value = value.join("\n");
                if (value == null) value = "";
                if (typeof value !== "string") value = String(value);
                if (typeof value === "string") {
                    // Remove last empty lines
                    let lines = value.split("\n");
                    while (lines.length && lines[lines.length - 1].trim() === "") lines.pop();
                    value = lines.join("\n");
                }
                this._pendingValue = value;
                if (!this.textarea) return;
                this.textarea.value = value;
                let eventName = this.localName + "-value-changed";
                this.log("<textarea> value set %s chars ", value.length, eventName);
                this.dispatchEvent(new CustomEvent(eventName, { bubbles: true, composed: true, detail: { value } }));
            }
            // ======================================================================== getWord
            getWord(textarea = this.textarea) {
                if (!textarea) return "";
                const text = textarea.value || "";
                const caret = Number(textarea.selectionStart || 0);
                const before = text.slice(0, caret);
                const after = text.slice(caret);
                const left = (before.match(/[A-Za-z0-9_-]+$/) || [""])[0];
                const right = (after.match(/^[A-Za-z0-9_-]+/) || [""])[0];
                return left + right;
            }
            // ======================================================================== getset length
            get length() {
                return this.textarea.value.length;                                     // return value length
            }
            set length(value) {
                this.textarea.value = this.textarea.value.slice(0, value);
            }
            // -------------------------------------------------------------------- getset maxlength
            get maxLength() {
                return this.textarea.maxLength;
            }
            set maxLength(value) {
                this.textarea.maxLength = value;
            }
            get minLength() {
                return this.textarea.minLength;
            }
            set minLength(value) {
                this.textarea.minLength = value;
            }
            // ==================================================================== custom properties
            // -------------------------------------------------------------------- getset maxentry
            get maxentry() {
                return this._maxEntryListener;
            }
            set maxentry(extrachars) {
                if (extrachars) {
                    const len = this.length
                    this.textarea.addEventListener('input', this._maxEntryListener = (evt) => {
                        if (len > len + extrachars) {
                            evt.preventDefault();
                        }
                    });
                } else {
                    if (this._maxEntryListener) {
                        this.textarea.removeEventListener('input', this._maxEntryListener);
                        delete this._maxEntryListener;
                    }
                }
            }
            // ==================================================================== custom methods
            // ======================================================================== texttype()
            texttype(
                str = this.code?.text,
                // declaration of variables
                isHTML = /<\/?(?!script\b)[a-z][\s\S]*?>/i.test(str), // match HTML tags except <script>
                isCSS = /\.[a-z0-9-_]+\s*\{|[a-z-]+\s*:/i.test(str),
                isJS = /\b(function|let|define|const|if|for|console|=>)\b/i.test(str)
            ) {
                const texttype =
                    this.attr("texttype") || (isHTML && !isJS)
                        ? "HTML"
                        : isCSS && !isJS
                            ? "CSS"
                            : isJS
                                ? "JavaScript"
                                : "";
                return texttype;
            }
            settexttype(
                value = this.getAttribute("texttype") || this.texttype(),
                setAttribute = false
            ) {
                // todo handle observed attribute
                if (value) {
                    if (setAttribute) this.setAttribute("texttype", value);
                    if (this.codeiconbar) {
                        this.codeiconbar.codetype.textContent = value;
                    }
                } else {
                    this.removeAttribute("texttype");
                }
            }


            // ==================================================================== removeLeadingWhitespace
            remove_whitespace(text) {
                if (typeof text !== "string") return text; // return if not a string
                let lines = text.split("\n");
                // ---------------------------------------------------------------- remove shared template indent only
                let indents = lines
                    .filter(line => line.trim())
                    .map(line => (line.match(/^\s*/) || [""])[0].length);
                let commonIndent = indents.length ? Math.min(...indents) : 0;
                if (commonIndent > 0) {
                    lines = lines.map(line =>
                        line.trim()
                            ? line.slice(commonIndent)
                            : line
                    );
                }
                // ---------------------------------------------------------------- remove leading empty lines
                // todo lines = [''] sometimes
                if (lines.length == 1 && lines[0] == '') {
                    console.error("empty lines");
                    console.trace();
                    this.log("empty lines");
                }
                while (lines.length > 1 && lines[0].length == 0) lines.shift();
                // ---------------------------------------------------------------- return String
                return lines.join("\n");
            }
            // ==================================================================== inner
            inner() {
                setTimeout(() => {
                    let template = this.querySelector("template");
                    if (template) {
                        let text = template.content.children[0].innerHTML;
                        this.initvalue = text;
                    }
                });
            }
            // ==================================================================== indentJS(code,tabsize)
            indentJS(code, indent = 2) {
                return code
                    .replace(/;\s*/g, ';\n')         // split statements
                    .replace(/{\s*/g, '{\n')         // open brace on new line
                    .replace(/}\s*/g, '}\n')         // close brace on new line
                    .replace(/\n\s*\n/g, '\n')       // remove empty lines
                    .split('\n')
                    .reduce((acc, line) => {
                        const trimmed = line.trim();
                        if (trimmed === '') return acc;
                        if (trimmed.endsWith('}')) indent--;
                        acc += ' '.repeat(indent * 2) + trimmed + '\n';
                        if (trimmed.endsWith('{')) indent++;
                        return acc;
                    }, '');
            }
            // ====================================================================
            get rows() {
                if (this.textarea) return this.textarea.rows;
                if (Number.isFinite(this._pendingRows)) return this._pendingRows;
                let attrRows = Number(this.getAttribute("rows"));
                return Number.isFinite(attrRows) ? attrRows : 40;
            }
            set rows(val) {
                let rows = Number(val);
                if (!Number.isFinite(rows)) return;
                this._pendingRows = rows;
                if (this.textarea) this.textarea.rows = rows;
                this.setAttribute("rows", rows);
            }

            // connectHive() {
            //     let id = crypto.randomUUID();
            //     document.addEventListener(id, (e) => e.composedPath().forEach(n => console.log(n)), { once: true });
            //     this.dispatchEvent(new CustomEvent(id, { bubbles: true, composed: true, }));
            // }

        }); // define code-embed-baseclass

        // ====================================================================
        function fadein(el = this.textarea) {
            // ---------------------------------------------------------------- function
            const afterFontLoaded = (nr) => {
                console.error("afterfont fadein", nr)
                el.style.display = "block";
                el.style.opacity = 0;
                el.style.transition = "opacity 2s";
                requestAnimationFrame(() => el.style.opacity = 1);
            }
            // ----------------------------------------------------------------
            const fonts = document.fonts;
            // ----------------------------------------------------------------
            if (fonts && fonts.check(`1em '${_FONTNAME_}'`)) {
                afterFontLoaded(1);
            } else if (fonts && fonts.ready) {
                fonts.ready.then(() => afterFontLoaded(2));
            } else {
                afterFontLoaded(3);
            }
        }
        // ********************************************************************
        // ********************************************************************
        customElements.whenDefined("code-embed-baseclass").then(CodeEmbedBaseClass => {

            // Helper function to apply mixins
            // JavaScript does not support multiple inheritance directly.
            // You can use mixins to combine functionality from multiple classes.
            // methods are set on the instance, not on the main prototype
            function MIXIN(BaseClass, ...Mixins) {
                class MixedBaseClass extends BaseClass {
                    // ==================================================================== delay
                    nodelay(func = () => { }) {
                        func();
                    }
                    delay(func = () => console.log('delayed'), delay = 0, label) {
                        // -------------------------------------------------------- get label
                        if (typeof delay == "string") [label, delay] = [delay, 0];
                        // --------------------------------------------------------
                        var log = (...args) => console.log(
                            `%c${this.nodeName} %c⏱️${label ? ` %s ` : ""}`,
                            "font-size:80%",
                            "background:orange;color:black;border-radius:.5em",
                            ...args
                        );
                        var log = () => { }
                        // --------------------------------------------------------
                        if (delay == 0 && this._delayed) {
                            // -------------------------------------------------------- already executing 0-delay timeouts
                            log("delay", label);
                            (this._delayedFunctions = this._delayedFunctions || []).push([label, func])
                        } else {
                            // -------------------------------------------------------- setTimeout
                            log("setTimeout", label, delay);
                            this._delayed = true;
                            setTimeout(() => {
                                log("executing setTimeout", label);
                                func();
                                this._delayed = false;
                                let arr = this._delayedFunctions || [];
                                while (arr.length) {
                                    let [label, f] = arr.pop();
                                    log("executing delayed", label);
                                    f();
                                }
                            }, delay);
                        }
                    }
                    // ==================================================================== delay
                    // ==================================================================== EVENTS
                    logevent(name, ...args) {
                        console.log(`🗓️ %c${this.nodeName} %c ${name} `, "font-size:80%", "background:orange;color:black;border-radius:5px", ...args);
                    }
                    dispatch(name, detail = {}, bubbles = true, composed = true) {
                        this.logevent("dispatch " + name);
                        this.dispatchEvent(new CustomEvent(name, {
                            bubbles,
                            composed,
                            detail
                        }));
                    }
                    // ------------------------------------------------------------
                    listen({ name, callback, options = {}, root = this }) {
                        this.logevent(name);
                        root.addEventListener(name, callback, options);
                    }
                } // class MixedBaseClass

                for (const Mixin of Mixins) {
                    Object.getOwnPropertyNames(Mixin.prototype).forEach(name => {
                        const excludeCallbacks = ["constructor", "connectedCallback", "disconnectedCallback", "adoptedCallback", "attributeChangedCallback"];
                        // process all non default methods
                        if (!excludeCallbacks.includes(name)) {
                            console.log(`%c ${fileName} %c MIXIN %c ${name}`, "font-size:75%", "background:darkgreen", "")
                            Object.defineProperty(
                                MixedBaseClass.prototype,
                                name,
                                Object.getOwnPropertyDescriptor(Mixin.prototype, name)
                            );
                        }
                    });
                }
                return MixedBaseClass;
            }

            // ******************************************************************** <code-embed>
            customElements.define(componentName, class extends MIXIN(CodeEmbedBaseClass) {
                // ========================================================================
                static observedAttributes =
                    [
                        "marklines", // marklines="1,2-5;$textinline" marklines with rect color
                        "marklinecolor",
                        "marktext",
                        "marktextcolor",
                        "markcomments",
                        "markcommentscolor",
                        "showlines",
                        "markduration",
                        "linecomment",
                        "palette",
                        "theme"
                        // "rows"
                        // "for"
                    ];

                // ======================================================================== palette
                get palette() { return this.getAttribute("palette") || ""; }
                set palette(v) { v ? this.setAttribute("palette", v) : this.removeAttribute("palette"); }

                // ======================================================================== theme
                get theme() { return this.getAttribute("theme") || ""; }
                set theme(v) { v ? this.setAttribute("theme", v) : this.removeAttribute("theme"); }

                // ======================================================================== resolvedPalette
                get resolvedPalette() { return this.palette || this.theme || "dark"; }

                // ======================================================================== applyPalette
                /**
                 * Apply the resolved palette to the internal font-palette-style element.
                 *
                 * @returns {void}
                 */
                applyPalette() {
                    const nextPalette = this.resolvedPalette;
                    this.log("Apply palette in $fontready", nextPalette);
                    getcallingFunction();
                    if (!this.paletteStyle) return;
                    if (this.paletteStyle.getAttribute("palette") === nextPalette) return;
                    this.paletteStyle.setAttribute("palette", nextPalette);
                }

                // ======================================================================== constructor
                constructor() {
                    super();
                    // ------------------------------------------------------------ append styles to grouped-styles
                    this.embedstyles.append(
                        createElement("style", {
                            id: "mainpro",
                            textContent:
                                `:host{--linenumberwidth:4ch}` // styles linenumber & overlay
                        })
                    );
                } // constructor
                // ======================================================================== connectedCallback
                connectedCallback() {
                    this.__definePropertiesForAttributes();
                    this.addEventListener("code-embed-value-changed", (evt) => {
                        this.log(665, evt.type, this.nodeName);
                        this.listenSelection();
                        this.textarea.addEventListener("focus", (evt) => {
                            this.log("Textarea focused", this.nodeName);
                        });
                        this.textarea.addEventListener("blur", (evt) => {
                            this.log("Textarea blurred", this.nodeName);
                        });
                        this.textarea.addEventListener("input", (evt) => {
                            this.$$dispatch({ log: 1, name: this.localName + "_input", detail: { evt } });
                            this.log(`input: ${evt.type} `, this.nodeName, evt.inputType, evt.data);
                            // Handle all inputType cases for textarea
                            switch (evt.inputType) {
                                case "insertText":
                                case "insertLineBreak":
                                case "deleteContentBackward":    // Handle backspace/delete
                                case "deleteContentForward":
                                case "deleteByCut":
                                case "insertFromPaste":
                                case "insertFromDrop":
                                case "insertReplacementText":
                                default:
                                    break;
                            }
                        });
                        // ------------------------------------------------------------------
                        // window.addEventListener("resize", () => this.$updatesvgbackground()); // TODO cleanup listener
                        // ------------------------------------------------------------------
                        this.$addstepbuttons_once();
                        // ------------------------------------------------------------------
                        this.delay(() => {
                            this.runstep(this.getAttribute("step") || 1);
                        }, "connectedCallback > runstep")
                    });
                    this.upgradeProperty("value");
                    super.connectedCallback();
                    this.applyPalette();
                    if (this.hasAttribute("reveal")) {
                        this._revealReady = false;
                        this.style.opacity = "0";
                        this.style.visibility = "hidden";
                        this.style.transition = "opacity .35s ease";
                    }
                    // call onload handler IF it was created by a createElement property
                    setTimeout((e) => this.onload?.(e));
                } // connectedCallback
                loadFromTemplate(template = this.querySelector("template")) {
                    console.warn("loadFromTemplate is deprecated, use for() instead");
                }
                // ======================================================================== listen selection
                cursormove = false;
                listenSelection() {
                    document.addEventListener("selectionchange", (evt) => {
                        // ----------------------------------------------------------------
                        // todo does this dig into nested shadowDOM?
                        let activeElement = document.activeElement;
                        while (activeElement && activeElement.shadowRoot) {
                            activeElement = activeElement.shadowRoot.activeElement;
                        }
                        // ----------------------------------------------------------------
                        if (activeElement === this.textarea) {
                            // ----------------------------------------------------------------
                            this.selectionStart = this.textarea.selectionStart;
                            this.selectionEnd = this.textarea.selectionEnd;
                            if (this.selectionStart !== this.selectionEnd) {
                                if (evt.detail === 2) console.log("Double click detected");
                            }
                            // ----------------------------------------------------------------
                            this.selectionText = this.textarea.value.substring(this.selectionStart, this.selectionEnd);
                            // ----------------------------------------------------------------
                            if (this.cursormove = this.selectionEnd == this.selectionStart) {
                                this.selectionEnd = 0;
                            } else {
                                this.cursormove = false;
                                this.log(`onselectionchange: ${this.selectionStart}-${this.selectionEnd} : ${this.selectionText}`);
                            }
                        }
                    });
                }
                // ======================================================================== attributeChangedCallback
                attributeChangedCallback(name, oldValue, newValue) {
                    let isNewValue = oldValue !== newValue;
                    let skipRerender = ["showlines", "palette", "theme"].includes(name);
                    // ------------------------------------------------------------
                    let hold = this.$_hold_attributeChangedCallback; // when runattribes, update all attributes fire on last
                    // ------------------------------------------------------------
                    if (!hold && isNewValue && !skipRerender) {
                        console.log(`%c aCC (%s %s) `, "background:darkred", name, newValue);
                        // console.error("aCC", name, oldValue, newValue);
                        clearTimeout(this._attributeChangedCallbackTimeout);
                        this._attributeChangedCallbackTimeout = setTimeout(() => {
                            this.$_hold_attributeChangedCallback = false;
                            this.rerender();
                        }, 100);
                        this.$_hold_attributeChangedCallback = true;
                    }
                    if (name == "palette" || name == "theme") {
                        this.applyPalette();
                        return;
                    }
                    // ------------------------------------------------------------ name = showlines
                    if (name == "showlines") this.$attr_showlines(name, oldValue, newValue);
                    if (name == "linecomment") {
                        console.error(`%c ${name} `, "background:firebrick", newValue, this.codesteps);

                        //! add overlays from code-step
                        // this.addoverlay({ linenumber: newValue, count: 1, opacity: .8 })
                        // this.addoverlay({ linenumber: Number(newValue) + 10, count: 1, opacity: .8 })
                    }
                }
                $attr_showlines(name, oldValue, newValue) {
                    setTimeout(() => {
                        console.log(`%c aCC showlines `, "background:purple", newValue);
                        this._valueupdate = true;
                        let lines = this.showlines;
                        let collapseEmptyLines = this.hasAttribute("collapselines");
                        let prevlinenr = 0;
                        let shownLineNumbers = [];
                        let show = this.valuelines.reduce((acc, line, linenr) => {
                            // console.log(linenr, lines.numbers, prevlinenr, linenr - prevlinenr);
                            if (lines.numbers.includes(linenr + 1)) {
                                // add ... in between showing lines
                                if (prevlinenr && linenr - prevlinenr > 1) {
                                    acc.push("...");
                                    shownLineNumbers.push("");
                                }
                                acc.push(line);
                                shownLineNumbers.push(linenr + 1);
                                prevlinenr = linenr;
                            } else {
                                // acc.push("//" + ".".repeat(10))
                                if (!collapseEmptyLines) {
                                    acc.push("");
                                    shownLineNumbers.push(linenr + 1);
                                }
                            }
                            return acc;
                        }, [])
                        if (show.length) {
                            this._showlinesLineNumberMap = shownLineNumbers;
                            this._keepShowlinesLineNumberMap = true;
                            this._showlinesReady = true;
                            try {
                                this.value = show
                            } finally {
                                this._keepShowlinesLineNumberMap = false;
                            }
                            // console.error(`%c ${name} `, "background:red", newValue, lines, show);
                        }
                    }, 100);
                    //}
                    if (name == "linecomment") {
                        console.error(`%c ${name} `, "background:firebrick", newValue, this.codesteps);
                        //! add overlays from code-step
                        // this.addoverlay({ linenumber: newValue, count: 1, opacity: .8 })
                        // this.addoverlay({ linenumber: Number(newValue) + 10, count: 1, opacity: .8 })
                    }
                }
                // ======================================================================== from v1 <styled-textarea>
                // ======================================================================== Attr ibute
                // read attribute from template OR from <code-embed> element
                attr(name) { // added 7 sept 2025 from older source
                    // get from "remote" <template> or from <styled-textarea> <template>
                    if (this.template)
                        return this.template.getAttribute(name)
                    else
                        return this.getAttribute(name);
                }
                // ======================================================================== get/set value
                get value() {
                    return this.textarea?.value || "";
                }
                set value(value) {
                    if (!this._keepShowlinesLineNumberMap) this._showlinesLineNumberMap = null;
                    console.log(`%c set value showlines `, "background:red", value.length);
                    if (Array.isArray(value)) value = value.join("\n");
                    if (typeof value !== "string") return console.error("value must be a string", value);

                    super.value = value; // pass value to parent class
                    const shouldRenderLinenumbers =
                        !this.hasAttribute("showlines")
                        || this._keepShowlinesLineNumberMap
                        || this._showlinesReady;
                    if (shouldRenderLinenumbers) this.requestLinenumbersUpdate({});
                    this.delay(() => {
                        this.linecount = (value.match(/\n/g) || []).length + 1;
                        this.rows = this.getAttribute("rows") || Math.max(40, this.linecount);
                    }, "value");
                }
                // ==================================================================== valuelines
                // current textarea.value to array of lines
                get valuelines() {
                    return this.value.split("\n");
                }
                sourceLineToVisibleLine(sourceLine) {
                    let source = Number(sourceLine);
                    if (!Number.isFinite(source)) return null;
                    let map = this._showlinesLineNumberMap;
                    if (!Array.isArray(map)) return source;
                    let idx = map.findIndex(line => Number(line) === source);
                    return idx === -1 ? null : idx + 1;
                }
                isSyntheticVisibleLine(visibleLine) {
                    let map = this._showlinesLineNumberMap;
                    if (!Array.isArray(map)) return false;
                    let source = map[visibleLine - 1];
                    return !Number.isFinite(source);
                }
                get currentLine() {
                    return this.textarea
                        .value
                        .slice(0, this.textarea.selectionStart)
                        .split("\n").length;
                }
                requestLinenumbersUpdate(options = {}) {
                    this._pendingLinenumbersOptions = {
                        ...(this._pendingLinenumbersOptions || {}),
                        ...(options || {})
                    };
                    clearTimeout(this._linenumbersDebounceTimeout);
                    this._linenumbersDebounceTimeout = setTimeout(() => {
                        const nextOptions = this._pendingLinenumbersOptions || {};
                        this._pendingLinenumbersOptions = null;
                        this.$linenumbers(nextOptions);
                        if (this.hasAttribute("reveal") && !this._revealReady) {
                            this._revealReady = true;
                            this.style.visibility = "visible";
                            requestAnimationFrame(() => {
                                this.style.opacity = "1";
                            });
                        }
                    }, 40);
                }
                rerender() {
                    console.log(`%c rerender `, "background:darkgreen", this._valueupdate ? "with valueupdate" : "");
                    // if (this._valueupdate){
                    // this.value = this.value;
                    // else
                    this.requestLinenumbersUpdate({});
                    this._valueupdate = false;
                }
                hold_attributeChangedCallback(state = false) {
                    this.$_hold_attributeChangedCallback = state;
                    if (!state) this.rerender();
                }
                // ======================================================================== step-buttons
                // todo create step-buttons as defined customElement later??
                $addstepbuttons_once() {
                    this.$addstepbuttons_once = () => console.warn("running addstepbuttons_once() again"); // RUN ONCE!
                    // ------------------------------------------------------------ append step styles
                    let {
                        stepbuttonbackground,
                        stepbuttoncolor,
                        stepbuttonhoverbackground,
                        stepbuttonhovercolor,
                        stepbuttonselectedbackground,
                        stepbuttonselectedcolor
                    } = {
                        // added 18 aug 2025 missing COLORS
                        stepbuttonbackground: "green",
                        stepbuttoncolor: "white",
                        stepbuttonhoverbackground: "darkgreen",
                        stepbuttonhovercolor: "white",
                        stepbuttonselectedbackground: "lightgreen",
                        stepbuttonselectedcolor: "black"
                    };
                    this.embedstyles.append(
                        createElement("style", {
                            id: "stepbuttons",
                            textContent:
                                `step-buttons{position:absolute;right:0;bottom:1em;z-index:1;display:flex;gap:0.5em}` +
                                `step-buttons button{position:relative;padding:0.5em 1em;border-radius:4px;cursor:pointer}` +
                                // todo parameterize colors below
                                `step-buttons button{background:${stepbuttonbackground};color:${stepbuttoncolor}}` +
                                `step-buttons button:hover{background:${stepbuttonhoverbackground};color:${stepbuttonhovercolor}}` +
                                `step-buttons button[selected]{background:${stepbuttonselectedbackground};color:${stepbuttonselectedcolor}}`

                            }),
                    );
                    // ------------------------------------------------------------ append step-buttons
                    this.shadowRoot.append(
                        this.stepbuttons = createElement("step-buttons", {
                            nextNr: () => this.stepbuttons.children.length + 1,
                            setCurrent: (nr) => {
                                Array.from(this.stepbuttons.children).forEach(btn => btn.removeAttribute("selected"));
                                if (this.stepbuttons.children[nr - 1]) {
                                    this.stepbuttons.children[nr - 1].setAttribute("selected", "");
                                }
                            }
                        })
                    );
                    // ------------------------------------------------------------ listener
                    this.addEventListener("CODE-STEPinit", evt => {
                        const step = evt.target;
                        step.stepnr = this.stepbuttons.nextNr();
                        this.stepbuttons.append(
                            createElement("button", {
                                step, // pass step element
                                textContent: "Step " + step.stepnr,
                                onclick: () => this.runstep(step.stepnr) // only accepts Number
                            })
                        )
                    });
                }
                get codesteps() {
                    return [...this.stepbuttons.children].map(button => button.step);
                }
                get overlays() {
                    return [...this.overlaycontainer.querySelectorAll("code-embed-overlay")];
                }
                // ======================================================================== runstep
                runstep(stepnr) {
                    stepnr = Number(stepnr);
                    let step;
                    // console.error("%c RUNSTEP ", "background:red", stepnr);
                    if (typeof Number(stepnr) === "number") {
                        let button = this.stepbuttons.children[stepnr - 1];
                        if (button) step = button.step;
                    }
                    if (step) {
                        // step.log("runstep");
                        setTimeout(() => {
                            this.stepbuttons.setCurrent(stepnr);
                            step.runattributes();
                            this.addoverlay({
                                linenumber: step.getAttribute("linecomment") || 1,
                                count: step.getAttribute("count") || 1,
                                opacity: step.getAttribute("opacity") || 0.5,
                                html: step.innerHTML
                            });
                        }, 1000);
                    }
                }
                // ======================================================================== addoverlay
                addoverlay({
                    linenumber,
                    count,
                    opacity = 0.5,
                    html = `<h1>Overlay</h1>`
                }) {
                    if (this.overlays.length) {
                        this.overlays[0].innerHTML = html;
                    } else {
                        this.overlaycontainer.append(
                            createElement("style", {
                                id: `style-h1-lightdom`,
                                textContent: `code-embed-overlay h1{margin-block:0}`
                            }),
                            createElement("code-embed-overlay", {
                                linenumber,
                                innerHTML: html
                            }),
                        );
                    }
                }
                // ======================================================================== reset attr setters
                reset(attrvalue = "*") {
                    (attrvalue == "*" ? this.constructor.observedAttributes : attrvalue.split(","))
                        .forEach(attrname => {
                            if (attrname in this) this[attrname] = "";
                        });
                    this.value = this.valuesaved;
                }
                // ======================================================================== defineproperties
                __definePropertiesForAttributes() {
                    this.constructor.observedAttributes.map(name => {
                        if (["palette", "theme"].includes(name)) return;
                        // this.log(`%c getter/setter `, "background:darkgreen", name);
                        let LOGNAME = name == "xxxlinecomment";
                        Object.defineProperty(this, name, {
                            enumerable: true,
                            // writable: true, // already a setter, enabled will break configurable: true, 
                            configurable: true, // allow redefine property to normal attribute after
                            get(val = this.getAttribute(name)) {
                                // console.warn(this.nodeName, "getter", name, val);
                                if (["marklines", "showlines"].includes(name)) {
                                    // -------------------------------------------- marklines, showlines
                                    val = this.$attr2array(name);
                                } else if (["marktext"].includes(name)) {
                                    // -------------------------------------------- marktext
                                    if (!val) val = [];
                                    else if (val.includes(","))
                                        val = val.split(",").map(s => s.trim()).filter(Boolean);
                                    else
                                        val = [val.trim()];
                                } else {
                                    // -------------------------------------------- others
                                    val = this.getAttribute(name) || {
                                        "marktextcolor": "HOTPINK",
                                        "marklinecolor": "TEAL",
                                        "markcommentscolor": "LIGHTBLUE"
                                    }[name];
                                }
                                // -------------------------------------------- return value
                                if (LOGNAME) console.error(`%c GET ${name} `, "background:red", typeof val, val, this.getAttribute(name));
                                if (!isNaN(val) && typeof val !== "object" && val !== "") val = Number(val);
                                return val;
                            },
                            set(val) {
                                if (LOGNAME) console.error(`%c SET ${name} `, "background:red", typeof val, val, this.getAttribute(name));
                                // if (this["set" + name]) this["set" + name](val);
                                if (val === null || val === undefined || val === "")
                                    this.removeAttribute(name);
                                else
                                    this.setAttribute(name, Array.isArray(val) ? val.join(",") : val);
                            }
                        })
                    })
                }
                // ======================================================================== attr2array
                $attr2array(attr) {
                    // ------------------------------------------------------------------ create marklines Array
                    let numbers = [];
                    let text = [];
                    // ------------------------------------------------------------------ function setLineColor
                    let setLineColor = (linenr, color = "green") => {
                        if (linenr) numbers.push(linenr); // store linenr as 1-based index
                        else console.error(665, linenr)
                    };
                    // ------------------------------------------------------------------ parse mark attribute
                    // Parse the "mark" attribute for line-color assignments, e.g. "1=red;2-3=yellow;4,5=blue;6"
                    (this.getAttribute(attr) || "").split(';').forEach((item) => {
                        let [line, color] = item.split('=');
                        if (line) {
                            if (line.startsWith("$")) { // search line by text
                                text.push(item.split("$")[1]);
                            } else { // linenumbers
                                if (line.includes('-')) { // Handle range, e.g. "2-3=yellow"
                                    let [start, end] = line.split('-').map(Number);
                                    for (let linenr = start; linenr <= end; linenr++) setLineColor(linenr, color);
                                } else if (line.includes(',')) { // Handle multiple lines, e.g. "4,5=blue"
                                    line.split(',').forEach((linenr) => setLineColor(Number(linenr), color));
                                } else if (line) { // Handle single line, e.g. "1=red" or just "6"
                                    setLineColor(Number(line), color);
                                }
                            }
                        }
                    });
                    // console.warn(`%c get${attr} `, "background:magenta;color:white");
                    return { numbers, text }
                }
                // ======================================================================== highlight
                // not supported in FF
                // highligth(txt) {
                //     const textarea = this.textarea;
                //     const text = this.textarea.value;
                //     if (textarea && text) {
                //         const ranges = [];
                //         let idx = 0;
                //         while ((idx = text.indexOf(txt, idx)) !== -1) {
                //             ranges.push(new StaticRange({
                //                 startContainer: textarea,
                //                 startOffset: idx,
                //                 endContainer: textarea,
                //                 endOffset: idx + txt.length
                //             }));
                //             idx += txt.length;
                //         }
                //         if (CSS.highlights) {
                //             const highlight = new Highlight(...ranges);
                //             textarea.highlight = highlight;
                //             CSS.highlights.set(txt, highlight);
                //             console.error("highlight", txt, ranges, CSS);
                //         } else {
                //             console.warn("CSS highlights not supported in this browser")
                //         }
                //     }
                // }
                // ======================================================================== reset
                // reset ["marklines", "marklinecolor", "marktext", "marktextcolor"]
                // ========================================================================
                // ====================================================================
                // getline(linenr = 0) {
                //     return this.textarea.value.split("\n")[linenr] || "";
                // }
                // setline(value) {
                //     setTimeout(() => {
                //         let lines = this.textarea.value.split("\n");
                //         let linenr = this.linenr || 0;
                //         lines[linenr] = value;
                //         this.textarea.value = lines.join("\n");
                //         this.linenumbers?.({});
                //     }, 0);
                // }
                // ========================================================================
                get lineHeight() {
                    return 1.2;
                }
                set lineHeight(val) {
                }
                // ======================================================================== scroll
                scroll(lineNumber) {
                    const lines = this.textarea.value.split('\n');
                    let scrollToLine = Math.min(100, lines.length - 1);
                    this.textarea.scrollTop = scrollToLine * this.lineHeight;
                }
                // ==================================================================== svg background
                $linenumbers({
                    marktext = this.marktext,
                    marktextcolor = this.marktextcolor,
                    marklines = this.marklines,
                    marklinecolor = this.marklinecolor,
                    markcommentscolor = this.markcommentscolor,
                    linenumbercolor = "lightgrey",
                    linenumbercolorhighlight = "gold",
                    linenumberbackground = "grey",
                    linenumberopacity = "0.7"
                }) {
                    if (!this.textarea) return;
                    // ------------------------------------------------------------ get textarea data
                    let { fontSize, paddingTop } = getComputedStyle(this.textarea);
                    fontSize = parseFloat(fontSize);
                    paddingTop = parseFloat(paddingTop) / 2;
                    // ------------------------------------------------------------ 
                    let lines = this.valuelines;
                    this.log(`%c linenumbers (%s lines) `, "background:purple", lines.length, "marklines:",
                        marklines.numbers.length ? marklines.numbers : "",
                        marklines.text.length ? marklines.text : "",
                        "marktext:", marktext.length ? marktext : "",
                        "marklinecolor:", marklinecolor
                    );
                    let showlineNumberMap = Array.isArray(this._showlinesLineNumberMap)
                        ? this._showlinesLineNumberMap
                        : null;
                    let lineNRoffset = -0.13;
                    let lineNRs = lines.map((line, linenr) => {
                        let visibleLinenr = linenr + 1;
                        let sourceLinenr = showlineNumberMap ? showlineNumberMap[linenr] : visibleLinenr;
                        let linenrColor = linenumbercolor;
                        let lineMark = "";
                        let DYoffset = 5 + linenr * lineNRoffset; // trial & error
                        // -------------------------------------------------------- correct y position for FireFox
                        if (navigator.userAgent.toLowerCase().includes("firefox")) DYoffset += 10;

                        let DY = ~~(visibleLinenr * (fontSize * this.lineHeight - paddingTop / 10) + paddingTop - DYoffset); /* Note: In Safari, deduct `(paddingTop / 10)` */
                        // -------------------------------------------------------- marking line and //line <rect>
                        let isMarkline = Number.isFinite(sourceLinenr)
                            ? marklines.numbers.includes(sourceLinenr)
                            : false;
                        // -------------------------------------------------------- mark lines by text
                        if (marklines.text.length) {
                            for (let i = 0; i < marklines.text.length; i++) {
                                if (line.indexOf(marklines.text[i]) > -1) isMarkline = true;
                            }
                        }
                        // -------------------------------------------------------- mark comment line
                        let isCommentLine = line.startsWith("//");
                        // -------------------------------------------------------- mark line with <rect>
                        if (isMarkline || isCommentLine) {
                            let addSVGrect = () => {
                                let starty = y;// - fontSize * 6;
                                let endy = y;
                                lineMark += `<rect rx='4' fill='${fill}' height='${height}' x='${x}' y='${starty}'>` +
                                    // unique id so animation always restarts. Does SVG remember a overwritten animation?
                                    `<animate id='id${new Date() / 1}}' begin='${dur}' attributeName='width' to='100%' dur='${dur}' fill='freeze'/>` +
                                    // animate lines to destination y position
                                    // `<animate attributeName='y' from='${y}' to='${endy}' dur='2s' fill='freeze'/>` +
                                    `</rect>`;
                            }
                            let dur = ".5s";
                            let fill = marklinecolor;
                            let x = 4, y = DY - fontSize + 1;
                            let height = 2 + fontSize + fontSize / 4;
                            // ---------------------------------------------------- 
                            if (isMarkline) { // use markline settings before commentline re-uses them
                                linenrColor = linenumbercolorhighlight;
                                addSVGrect();
                            }
                            if (isCommentLine) {
                                fill = markcommentscolor; x = 36; dur = 0.1;
                                addSVGrect();
                            }
                        }
                        // -------------------------------------------------------- mark textwords: Array of SVG <rect>
                        let charWidth = fontSize * 0.6;
                        let textMark = marktext.reduce((acc, findtxt) => {
                            if (Number.isFinite(sourceLinenr) && typeof findtxt === "string" && findtxt.length) {
                                let startIdx = 0; // start of line
                                while (startIdx < line.length) { // while not at end of line
                                    let idx = line.indexOf(findtxt, startIdx); // if findtext in remaining line
                                    if (idx === -1) break;
                                    // prepare SVG <rect>
                                    let x = (fontSize * 2.2) + (idx * charWidth) + 3.5 + (idx * .28); // trial & error 0.25 offset
                                    let width = ((findtxt.length * charWidth) + 12) - (findtxt.length < 5 ? 7 : 9);
                                    let SVG_rect =
                                        `<rect rx='4' fill='${marktextcolor}' y='${1 + DY - fontSize}' x='${x}'` +
                                        ` width='${width}' height='${2 + fontSize + fontSize / 4}'/>`
                                    acc.push(SVG_rect);
                                    startIdx = idx + findtxt.length;
                                }
                            }
                            return acc;
                        }, []).join('');
                        // -------------------------------------------------------- textSettings
                        let textSettings = `fill='${linenrColor}' font-size='${fontSize}px' font-family='arial' text-anchor='end'`;
                        let textdy = DY + lineNR_Yoffset;
                        let displayLinenr = Number.isFinite(sourceLinenr) ? sourceLinenr : "";
                        // -------------------------------------------------------- show/return linenumber in Array
                        let lineNRtext = `<text ${textSettings} x='3.5ch' opacity='${linenumberopacity}' dy='${textdy}'>${displayLinenr}</text>`;
                        return lineMark + textMark + lineNRtext;
                    }); // end lineNRs
                    // ------------------------------------------------------------------ style background with SVG that scrolls with the textarea
                    let svg = `<svg xmlns='http://www.w3.org/2000/svg'>` +
                        `<rect height='100%' width='${fontSize * 2.2}px' fill='${linenumberbackground}'/>` + // lineNR background <rect>
                        lineNRs.join('').replaceAll('#', '%23') + `</svg>`;
                    this.background.textContent =
                        `textarea{padding-inline:var(--linenumberwidth);` +
                        `\nbackground-image:url("data:image/svg+xml,${encodeURIComponent(svg)}");` +
                        `\nbackground-attachment:local;background-repeat:no-repeat;background-position:left top}`;
                } // end linenumbers
            }); // end class code-embed
            // ********************************************************************
            /*
            Web components defined in this file:
            - <code-embed-baseclass>
            - <code-embed>
            Web Components below
            - <code-embed-overlay>
            - <code-step>
            */
            // ********************************************************************
            // <code-embed-overlay> Web Component
            const _CODEEMBED_OVERLAY_ = `code-embed-overlay`;

            // const _CODEEMBED_OVERLAY_STEP_BASECLASS_ = MIXIN(HTMLElement);
            const _CODEEMBED_OVERLAY_STEP_BASECLASS_ = MIXIN(CodeEmbedBaseClass);

            customElements.define(_CODEEMBED_OVERLAY_, class extends _CODEEMBED_OVERLAY_STEP_BASECLASS_ {
                #linenum = 0; // current linenr position
                constructor() {
                    super()
                        .attachShadow({ mode: "open" })
                        .append(
                            createElement("style", {
                                id: `main-code-embed-overlay`,
                                textContent:
                                    `:host{display:inline-block;pointer-events:none;font-size:120%}` +
                                    `:host{--background:var(--${_CODEEMBED_OVERLAY_}-color_background,green)}` +
                                    `:host{--textcolor:var(--${_CODEEMBED_OVERLAY_}-color_textcolor,gold)}` +
                                    `:host{position:absolute;z-index:9999;width:100%}`
                            }),
                            this.linenumberwidth = createElement("style", {
                                id: `linenumber-style`,
                                set: (value = `var(--linenumberwidth)`) => this.linenumberwidth.textContent = `:host{left:${value}}`,
                                onload: () => this.linenumberwidth.set()
                            }),
                            createElement("style", {
                                id: `slot-style`,
                                textContent:
                                    `slot{display:inline-block;width:100%;color:var(--textcolor);padding:0 1em}` +
                                    `slot{background:linear-gradient(90deg,var(--background) 0%,var(--background) 30%,transparent 100%)}` +
                                    // `slot{background:-webkit-linear-gradient(315deg,var(--background) 0%,transparent 100%)}` +
                                    ``
                            }),
                            this.overlayslot = createElement("slot", {
                                onslotchange: (evt) => this.$event_slotchange(evt)
                            })
                        );
                    // ------------------------------------------------------------
                }
                // ================================================================ connectedCallback
                connectedCallback() {
                    // this.linenr = 100;
                    // this.linenr = "fetch(src)";
                    // this.linenr = "-3";
                }
                // ================================================================ $event_slotchange
                $event_slotchange(evt) {
                    // console.warn("%c slotchange ", "background:magenta;color:white")
                    const assigned = this.overlayslot.assignedElements();
                    // ------------------------------------------------------------ height ALL slotted elements
                    let height = [...assigned].reduce((acc, el) => acc + el.getBoundingClientRect().height, 0);
                    // ------------------------------------------------------------ set height of <slot>
                    this.overlayslot.style.height = height * 1.5 + "px";
                    this.dispatch("codeembedready");
                }
                // ================================================================ container
                get $codeembedElement() {
                    let c = this.closest("code-embed") || this.getRootNode().host;
                    console.assert(c.localName == "code-embed", "Failed to find <code-embed>", c);
                    return c;
                }
                // ================================================================ textarea
                get textarea() {
                    return this.$codeembedElement.textarea;
                }
                set textarea(v) {
                    // optional move overlays to another <textarea>
                }
                // ================================================================ linenrY
                linenrY(nr) {
                    const style = getComputedStyle(this.textarea);
                    const fontSize = parseFloat(style.fontSize);
                    const lineHeight = parseFloat(style.lineHeight) || this.lineHeight * fontSize;
                    const top = nr * .997 * lineHeight;
                    return ~~top;
                }
                get linenumber() {
                    return this.#linenum;
                }
                set linenumber(count) { // linenr or string
                    this.delay(() => {
                        // -------------------------------------------------------- make sure count is a number, if its a number
                        if (Number(count) == count) count = Number(count); // convert to number
                        // -------------------------------------------------------- 
                        const embed = this.$codeembedElement;
                        const { value, linecount } = embed;
                        //console.warn(`%c overlayset linenumber `, "background:darkblue;color:white", count, linecount);
                        if (value) {
                            const lines = value.split('\n') || [];
                            let linenr = -1;
                            if (typeof count === "number" && this.textarea) {
                                let visibleLine = embed.sourceLineToVisibleLine(count);
                                if (visibleLine !== null) {
                                    linenr = Math.max(0, Math.min(visibleLine, linecount));
                                }
                            } else if (typeof count === "string") {
                                linenr = lines.findIndex((line, idx) => !embed.isSyntheticVisibleLine(idx + 1) && line.includes(count));
                                linenr++; // lines Array and findIndex is 0 based
                            }
                            // if (linenr !== -1) {
                            //     // this.style.top = this.linenrY(linenr) + "px";
                            // }
                            this.animateto({ linenr: linenr });
                            this.#linenum = linenr;
                        }
                    }, "linenr");
                }
                // ================================================================ animateto
                animateto({
                    linenr = false,
                    translateY = false,
                    duration = 1000,
                    onfinish = () => console.log("animation finish to linenr", linenr)
                }) {
                    if (linenr) { // linenr can be 0
                        translateY = this.linenrY(linenr - this.linenumber) + "px";
                        //console.error("anim", linenr, this.#linenum, this.linenumber, translateY);
                    }
                    if (translateY) {
                        requestAnimationFrame(() => {
                            this.overlayslot.animate(
                                [{ transform: "translateY(0)" }, { transform: `translateY(${translateY})` }],
                                { duration, fill: "forwards", easing: "ease" }
                            ).onfinish = () => onfinish();
                        }, 0);
                    }
                }

            }); // defined code-embed-overlay

            // ********************************************************************
            customElements.define("code-step", class extends _CODEEMBED_OVERLAY_STEP_BASECLASS_ {
                // ================================================================ log
                log(label, ...args) {
                    console.log(`%c ${label} code-step:%c ${this.stepnr} `, "background:darkgreen", "background:gold;color:black", ...args);
                }
                // ================================================================ get <code-embed></code-embed>
                get codeembedElement() {
                    // Fire a custom event and capture all elements from composedPath, filtering <code-embed>
                    const eventName = "find-code-embed-" + Math.random();
                    let found = [];
                    let findTag = "code-embed";
                    findTag = "web-code-tutor";
                    document.addEventListener(eventName, e => {
                        found = e.composedPath();
                        found = found.filter(el => el?.localName === findTag);
                    }, { once: true });
                    this.dispatchEvent(new CustomEvent(eventName, { bubbles: true, composed: true }));
                    if (found.length) return found[0];

                    let c = this.closest("code-embed") || this.getRootNode().host;
                    console.assert(c.localName == "code-embed", "Failed to find <code-embed>", c);
                    return c;
                }
                // ================================================================ connectedCallback
                connectedCallback() {
                    // listener waits for slotchange event in code-embed
                    this.listen({
                        name: "codeembedready",
                        callback: () => {
                            this.logevent("connectedCallback");
                            // this.runattributes()
                        },
                        root: this.codeembedElement
                    });
                    this.dispatchEvent(new CustomEvent(this.nodeName + "init", { bubbles: true, composed: true }));
                }
                // ================================================================ runattributes
                // get all attributes from this code-step, set/call them on code-embed
                runattributes() {
                    const embed = this.codeembedElement;
                    // -------------------------------------------------------- get attributes
                    const attrs = Object.values(this.attributes).map(({ name }) => name);
                    // -------------------------------------------------------- hold updating linenumbers
                    embed.hold_attributeChangedCallback(true);
                    // -------------------------------------------------------- log
                    this.log(`runattributes`, attrs.join(", "));
                    // -------------------------------------------------------- run reset first
                    // if (this.hasAttribute("reset"))
                    embed.reset();
                    // -------------------------------------------------------- run all attributes except reset
                    attrs.forEach(name => {
                        if (name !== "reset") {
                            let value = this.getAttribute(name);
                            // console.error("runattributes", name, value);
                            // ------------------------------------------------
                            if (name in embed) {
                                embed[name] = value; /// run setter
                            } else if (typeof embed[name] === "function") {
                                embed[name](value || "*"); // run method
                            } else {
                                // this.log("MISSING setter or method.", name);
                            }
                        }
                    });
                    // -------------------------------------------------------- hold updating linenumbers
                    embed.hold_attributeChangedCallback(false);
                } // runattributes
            }) // customElements.define code-step
        }); // whenDefined <code-step>
    }); // whenDefined <code-embed>
})(); // IIFE
