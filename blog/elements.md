The history of `HTMLElement` and `HTMLUnknownElement` is particularly interesting in the context of **Web Components**.

The introduction of Custom Elements changed how browsers classify unrecognized HTML tags.

## Historical timeline - How we got to HTML in 2016

| Year | Development                                                        |
| ---- | ------------------------------------------------------------------ |
| 1995 | HTML 2.0 specifies that unrecognized tags should be ignored.       |
| 1998 | DOM Level 1 standardizes `HTMLElement`.                            |
| 2004 | Firefox 1 already supports `HTMLUnknownElement`.                   |
| 2006 | WHATWG specifies `HTMLElement` for unknown elements.               |
| 2009 | HTML5 formally specifies `HTMLUnknownElement`.                     |
| 2011 | WebKit implements `HTMLUnknownElement`.                            |
| 2013 | Custom Elements v0 distinguishes unknown from unresolved elements. |
| 2016 | Custom Elements v1 introduces `customElements.define()`.           |

## 1995 — How the HTML 2.0 standard defines Unknown tags

[The HTML 2.0 specification, RFC 1866](https://datatracker.ietf.org/doc/html/rfc1866.html), instructed browsers to ignore unrecognized opening and closing tags while preserving their content.

This allowed newer HTML documents to remain readable in older browsers.

```
<foobar>Hello World</foobar>
```

The text inside `<foobar>` would still be displayed.

## 1998 — The DOM Level 1 Specification Introduces the HTMLElement Interface

[The W3C DOM Level 1 specification](https://www.w3.org/TR/1998/REC-DOM-Level-1-19981001/DOM.pdf?page=107) introduced the `HTMLElement` interface on October 1, 1998.

Its original definition was surprisingly small:

```html
interface HTMLElement : Element { attribute DOMString id; attribute DOMString
title; attribute DOMString lang; attribute DOMString dir; attribute DOMString
className; };
```

Just five properties!

Specialized interfaces extended this base interface, including `HTMLInputElement`, `HTMLImageElement` and `HTMLTableElement`.

## 2009 — HTMLUnknownElement a Dedicated Interface for Unrecognized HTML Tags

Interestingly, [the February 2009 HTML5 draft](https://www.w3.org/TR/2009/WD-html5-20090212/dom.html) still used `HTMLElement` as its generic fallback.

By the August 25, 2009 draft, this separate interface had appeared:

```html
interface HTMLUnknownElement : HTMLElement {};
```

It introduced **no additional properties or methods**. Its purpose was to distinguish unrecognized elements from recognized HTML elements.

This distinction already existed in some browsers before standardization. WebKit, however, still returned `HTMLElement` for unknown tags in 2010 and implemented the new interface in 2011. [WebKit bug #41841](https://bugs.webkit.org/show_bug.cgi?id=41841)

## 2013 — Custom Elements Changed the Rules and Distinguished Unresolved Elements

[The May 2013 Custom Elements specification](https://www.w3.org/TR/custom-elements/) explicitly distinguished unrecognized tags from elements awaiting registration.

```quote
Every `<tag-name>` **_with at least one hyphen_** is a Custom Element
```

A valid custom element name received the `HTMLElement` interface instead of `HTMLUnknownElement`,  
**even before its definition was registered**. This distinction remains today:

```
document.createElement("div").constructor.name // "HTMLElement"

document.createElement("foo-bar-baz").constructor.name // "HTMLElement"

document.createElement("foobarbaz").constructor.name // "HTMLUnknownElement"
```

## Today's HTML element inheritance hierarchy and interface relationships

![](../svg/element-inheritance.svg)

## Why HTML element inheritance and custom element upgrades matter

Consider this example:

```html
<playing-card></playing-card>

<script>
  const card = document.querySelector("playing-card");

  console.log(card.constructor.name); // now default value: HTMLElement

  customElements.define(
    "playing-card",
    class extends HTMLElement {
      constructor() {
        super().attachShadow({ mode: "open" }).innerHTML = "<slot></slot>";
      }
    },
  );

  console.log(card.constructor.name); // now upgraded value: PlayingCard
</script>
```

The browser **upgrades the existing DOM object**, rather than replacing it.

[The WHATWG specification](https://html.spec.whatwg.org/multipage/dom.html?#elements-in-the-dom:~:text=The%20use%20of%20HTMLElement%20instead%20of%20HTMLUnknownElement) explicitly explains that using `HTMLElement` **allows upgrades** to extend the existing prototype chain rather than switch between unrelated subclasses.

## 🧪 Test the Element Interface and Constructor Relationships Yourself (Live Console)

```jsconsole
console.table(
  ["img", "b", "button", "foobar", "foo-bar", "blink"].map(tag => {
    const el = document.createElement(tag);
    return {
      tag,
      "constructor Name": el.constructor.name,
      HTMLElement: el instanceof HTMLElement,
      HTMLUnknownElement: el instanceof HTMLUnknownElement
    };
  })
);
```

**The important takeaway: an _Undefined Custom Element_ is NOT an unknown HTML element.**  
It is an `HTMLElement` awaiting a potential upgrade.

The precise first-ever browser implementation of `HTMLUnknownElement` is harder to establish, but its inclusion in the August 2009 HTML5 specification is documented.

## Naming (Undefined) Custom Elements

A string name [is a valid custom element name](https://html.spec.whatwg.org/multipage/custom-elements.html#valid-custom-element-name) if all of the following are true:

```list xbgcolor=navy color=goldenrod xsub=red li-1=👉 xli-2=🟩
* **The custom element name must be a valid element local name:**
This ensures the custom element can be created with `createElement()`.

* **The first character must be one of 26 ASCII lowercase characters:**
This ensures the HTML parser will treat the name as a tag name instead of as text.

* **The custom element name must not contain any ASCII uppercase letters:**
This ensures the user agent (browser) can always treat HTML element names as ASCII-case-insensitive.

* **The custom element name must contain _at least one_ hyphen (`-`):**
This provides namespacing and ensures forward compatibility.
The WHATWG will not add hyphen-containing local names in the future.

* **The custom element name must NOT match a reserved SVG or MathML element name:**
annotation-xml, color-profile, font-face, font-face-src, font-face-uri, font-face-format, font-face-name, and missing-glyph.
```

Apart from these restrictions, a large variety of names is allowed.

To give maximum flexibility for use cases like <math-α> or <emotion-😍>, yes you can use emoji in the Custom Element name.

### Valid Custom Element names

| Valid names        | Valid names        |
| ------------------ | ------------------ |
| `emoji-😀-face`    | `cosmic-🚀-card`   |
| `solar-☀️-panel`   | `moon-🌙-phase`    |
| `rainbow-🌈-meter` | `heart-💖-button`  |
| `pixel-🎮-game`    | `music-🎵-player`  |
| `fire-🔥-alert`    | `snow-❄️-widget`   |
| `star-⭐-rating`   | `magic-✨-effect`  |
| `coffee-☕-timer`  | `pizza-🍕-picker`  |
| `flower-🌸-badge`  | `planet-🪐-viewer` |
| `math-α`           | `emotion-😍`       |
| `weather-°-gauge`  | `currency-€-tag`   |

## Testing your (Undefined) Custom Elements knowledge

Change the names passed to `showName`, or give the class a name, and see what the browser says.

```jsconsole explain
function showName( name ) {
  customElements.define(name, class extends HTMLElement {
    constructor(){
        super();
        console.log( "constructed nodeName:", this.nodeName, "localName:",this.localName );
    }
  });
  let element = document.createElement(name);
  let constructorName = element.constructor.name;
  console.error(name, "constructor:", constructorName, `(${constructorName.length} chars)`);
}
showName( "currency-€-tag" );
showName( "magic-✨-effect" );
```

```explain
when output-has=/not a valid custom element name/
`customElements.define` throws a `SyntaxError` when the name breaks a rule: it must start with a lowercase ASCII letter, contain a hyphen, contain no uppercase ASCII letters, and not be a reserved name.

when source-has=/annotation-xml|color-profile|font-face|missing-glyph/
`annotation-xml`, `color-profile`, `missing-glyph` and the `font-face` names have hyphens, but they already belong to SVG and MathML, so they can never be custom element names.

when output-has=/already been used/
A name can be defined only once per registry. A second `define` with the same name throws a `NotSupportedError`, and there is no way to undefine it.

when source-has=/class\s+[A-Za-z_$][\w$]*\s+extends/
A named class sets `constructor.name`. The anonymous `class extends HTMLElement` gives an empty name: `(0 chars)`.
```

```hidden
---
```