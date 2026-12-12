Before I retired in 2026 I was in Internet development for 36 years. With side-track in E-learning and Microsoft SharePoint

# Web Design

* [required HTML tags in head and body](https://www.matuzo.at/blog/2026/html-boilerplate)
* [Banning Bots with a honeypot](https://shkspr.mobi/blog/2026/11/blunt-banhammer-blocks-basic-bots-ballistically/)

# WCQ Articles

> [How to write titles and text](https://ericwbailey.website/published/a-compelling-title-that-is-cryptic-enough-to-get-you-to-take-action-on-it/)

* The proper way to handle FOUCs - [text](https://dev.to/stuffbreaker/reducing-fouc-with-web-components-1jnh)

* [C:market Q](https://chatgpt.com/s/t_6998bca6b4bc8191a30a953f343d3049)

# Curation is more important than (AI) Generation


## My Web Components Quest

This is my Quest. My failures, My successes, My learning.

I spent all my Internet development life in R&D (Research & Development) departments/teams.
That means failure was always the best option, because failure discovers the boundary between possible and impossible.
Just getting something to production has hardly ever been a challenge.

When my Web Components Quest started in 2016 it felt like my early HTML days all over again.
In the past decade Web Development more and more felt like you had to be a rocket scientist with all the tooling and frameworks involved.
Web Components felt 100% HTML again; CSS and JavaScript did not exist when I started with Web Development in 1994
That 1994 website is no longer there; I learned later keeping a copy of your sources and assets is the most important part of Web Development.
In general we have saved more Egyptian artifacts from over 2000 years ago then we saved Web artifacts from before 2000

* HTML, CSS or JavaScript, whatever Web Components code you write in your IDE it is 100% the same in the Browser. With Script Sources and (Local) Overrides that Browser becomes the IDE.

## AI prompts 

* Wrap all elements.*.js files in one IIFE per file
* Increase the SVG viewBox by 10. then reduce all precision in this SVG to 0, then remove all translates
* make svg in line 1046 a circle path with minimal coordinates
* Converting 3061 M/m paths in playing-card.json

# Introduction

At 57 I am probably one of the oldest Web Component developers around. My first Web Component dates from 2016.

I am an old [fart](https://fart-it.sourceforge.net/) not afraid to use the CMD tricks I learned on MS-DOS in the '80s

Since I started my professional Internet career in 1990 that also means I have seen many technolgies come an go. Mosaic, Netscape, remember how Internet Explorer once had 90% market-share? So when a 30+ something punk tells me React is the best Framework because it has 60% marketshare, I only think ...You will be old in 20 years time too..

In 1993 my colleague at the next desk had a SunSparc running Linux and this thing called a WebServer. Cut as a "Front-end" guy it was all to rudimentary for me.
I was doing (Macromedia) Multimedia applications at the time, and this text-based editting (cool? you can make text bold by typing `<b>`) just reminded me of my MS-DOS days 15 years earlier. So I learned HTML a tad late.
In my 1994 summer holiday I finally took some days off and put a "Homepage" online. Since I had a Apple-Quicktake digital camera it included lots of pictures, so I learned early on "The Web" is all about download sizes. A JPG of my girlfriends tabby cat took 20 seconds to download on a 14K4 modem.

There were no (online) manuals to learn HTML. We learned new Web technologies by peeking at the page source of cool websites. I can still recall my amazement when I say the highly experimental `<table>` Element being (ab)used to layout a whole 640x480 screen with clickable images and shims. To reproduce you had to create `imagemap` by hand! Remember; CSS and JavaScript did not exist in 1994

The hunt for "Source Code" to learn new technologies was not limitted to Page Sources.
When Flash ended up in my toolbox because Macromedia had bought "FutureSplash", 
I emailed the guy who had created the then (1995) coolest Flash app _"Hey! may I have a copy of your source-code?"_ (GitHub did not exist)

Communities where my _vibe_
By the late '90s I organized all-inclusive trips to the yearly Macromedia User Conferences in San Francisco. And the off-spin AWARE community conferences in Orlando, Salt Lake City, Utrecht  (The Netherlands) (my hometown) and Edinburgh (Scotland)
Developing Multimedia E-learning applications delivered on CD-Rom still paid the bills till Adobe killed all but Flash of the former Macromedia tools.
And then ofcourse Steve killed Flash.

So by 2006 I ended up in the Microsoft SharePoint world, probably because I had some serious database skills. As I had always focussed on the front-end I soon almost got into a physical fight with the SharePoint guru in the team when he had written a POST back to the server when clicking a multiple choice answer and I suggested to just have jQuery handle it client-side only. Principal developers (I was hired a Senior) can be a pain to work with.

It payed the bills, got me on the Office365 track early on, but Client-Side/Front-End was always my first love. JavaScript was the daily technology for me.
And then, in 2016, Microsoft decided to rewrite the whole SharePoint Front-End in React.

This probably is the story of my life, every decade there is a major shift. 1995 learned me The Web. 10 years later Adobe then Steve Jobs killed all the Macromedia tools. Now Microsoft (tried to) force a technology down my throat I despised.
with hindsight I can say it was a valuable decade in the Microsoft world, because I learned all about XML/XSLT and SSR/SSG 


I just want to be that 10 year old again, just playing with BASIC code, just having fun.

And I can, and I do, and I have.

The E-learning stack we built in 1990 isn't much different from todays.
Teachers would use a simple templating language in WordPerfect. 
Our Elearning generator would convert that to a plain text file, parse all lines and generate (3 rd party) source code. That 3 rd party compiler would then generate an .EXE file
I rebuilt that generator plenty of times in the '90s.
It wasn't much different from what current tools like Astro and 11ty do today.
I am pretty sure I could rebuilt it in a week... or give AI a 20 line prompt.

I always loved playing code-golf, but clients don't pay you to be nerdy with cool language constructs.


That 10 year cycle again turned my live upside-down in 2026, another manic episode was 
the Dutch government now is of the opinion it is cheaper to pay me a fixed monthly income then to pay the expenses for admitance into a crazy ward.

## Failure

Yes — **failure is important in R&D**. More precisely, *productive failure* is important.

In Research & Development, the goal isn't only to produce something that works. It's also to discover **what doesn't work, why it doesn't work, and where the boundaries are**. A failed experiment can therefore be a successful R&D result if it produces useful knowledge.

A useful distinction is:

> **Failure without learning = waste.**  
> **Failure with learning = R&D.**

For your Web Components experiments, for example, trying an unusual approach that turns out to have browser limitations isn't necessarily a failed project. If you document *why* it fails and what you learned, you've done useful R&D.

This is also why R&D should tolerate a **higher failure rate than production development**. Production optimizes for reliability; R&D optimizes for learning.


## What I learned

* KISS - Keep It Simple Stupid, no $$DOM but plain createElement
* createElement NOT in a separate library; that's a "framework"

# History

* [The Descned - What happened to the frontend](https://davidpoblador.com/deep-dives/the-descent/)

# No dependencies

* [Burnout is real for Open-Source maintainers](https://openjsf.org/blog/burnout-is-real-for-open-source-maintainers)

## Dependencies

* NodeJS
* Terser
* PHP

## Dependencies that are worth it

* [Pele : replacing MermaidJS](https://pele.run/)

# Monetize

* [GuildAds - started march 26](https://guildads.com/)

# WHY Web Components

## The Birth of Web Components

Around 2011, browser vendors faced a critical challenge: the standardization process couldn't keep pace with emerging web technologies. Rather than wait for formal standards approval, they agreed on a unified solution—a standard technology that would let each vendor innovate independently within their browser.

Browser vendors began reimplementing complex HTML elements like `<video>` using this new technology. Today, `<video>` behaves consistently across browsers, though each vendor uses different underlying implementations.

This technology—native to JavaScript and available to developers—is called **Web Components**. 

### But no access for all mortal Web Developers

**Web Components v0** (2013–2016) was the **first experimental implementation** in Chrome, including early APIs like `document.registerElement`, `<content>` for slotting, and HTML Imports.

**Web Components v1** (2016–present) is the **standardized version** adopted across browsers.

It introduced `customElements.define`, `Shadow DOM v1`, `<slot>` instead of `<content>`, and ES-module-friendly patterns. And _removed_ HTML-Imports.

v0 is **deprecated and removed**, but can still be found in old blogs! While v1 is the **current web standard used today**.

- **2016**: Chrome
- **2017**: Safari  
- **2018**: Firefox

Those early years were chaotic; Google regurlarly took the lead, implementing syntax that never became 'standard' accross all 3 browsers. 

Apple hit the brakes hard (and many developers now agree) when they refused to implement _Customized Built-In Elements_, which was actually already accepted as 'standard'

This caused confusion and frustration.

Internet Explorer never supported Web Components, when Microsoft switched the Edge Browser engine to Chromium in 2020 **Web Components** truly became a standard in all evergreen browsers.


# Disclaimer

I am not going to tell you WHY you should use/develop Web Components, you have to make up your own mind

I am not going to focus on HOW you develop Web Components, I will show you WHAT you can do with Web Components

I follow standards, if technology is NOT supported in ALL THREE browser, I can't follow it (yet)

Am I complete, no! But I am always willing to learn new browser standards

If you wan't to read the other voices in the room, start here: [Ryan Web Components are not the future](https://dev.to/ryansolid/web-components-are-not-the-future-48bh)

Constraints aren’t a straitjacket, keeping us from doing our best work.  
Constraints are the foundation that makes innovation possible. When you have to work within severe limitations, you find elegant solutions that scale beyond those limitations.

# Q inspect other Web Components with <code-compare>

/customElements/define/3rdparty

* [Game wireloop Keith Cirkel](https://www.keithcirkel.co.uk/wire-loop/)
* [MDN bloated constructor](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements#lifecycle_callbacks)
* [execute SQL](https://seaquel.app/blog/run-sql-in-your-blog-posts)
* [<h5p-player>](https://github.com/missing-elements/h5p-offline-player)
* [Charts](https://shazmoghaddam.github.io/bezel-charts/site/#studio)

# Web Components & AI

I can write 5 blogs how bad AI is.

AI is best for accelerating development tasks you could do on your own; not new tasks you don't know how to do.

Almost nobody programs computers in machine language. Mostly, programmers work in high-level programming languages that simplify many aspects of the job. 
Thanks to AI English is just an extraordinarily high-level programming language. And vibe coding is coding.

I am not a designer, so I made a screenshot of the homepage and asked AI: _Make UI suggestions for this screenshot_

- Not learning by following a tutorial. You watch people skate-boarding, but you will never learn to skate-board by watching. You have to do it yourself. [image skateboarding](https://www.google.com/search?q=skateboarding&rlz=1C1GCEU_enDE832DE832&source=lnms&tbm=isch&sa=X&ved=0ahUKEwiJ6J6J9J7iAhXJyKYKHbJzBQoQ_AUIEigB&biw=1920&bih=937#imgrc=5)

- [AI steps to MCP](https://chatgpt.com/s/t_69a1981b3d1481918558c1bc7d0d486c)
- [Comprehension Debt - Addy Osmani](https://addyosmani.com/blog/comprehension-debt/)  
_AI handles the translation. But someone still has to understand what was produced, why it was produced that way, and whether those implicit decisions were the right ones - or you’re just deferring a bill that will eventually come due in full.

You will pay for comprehension sooner or later. The debt accrues interest rapidly._

## AI prompts that really saved time

* create a file /topic/HTMLElement_properties.md from this knowlegde in the last prompts

## AI Woes

* attributecChangedCallback reacts to LOWERCASE attributes, because the HTML parser converts attributenames to lowercase
* qcode-view-ai.js and qcode-view.js A 4 hour journey into AI producing more and more code

# Blogs

## Honorable mentions

* [Matthew James Taylor : Boggle shaker with undefined Custom Elements](https://matthewjamestaylor.com/boggle-shaker)

## 2026
* [Detailed blog how Gecko (FireFox) handles Custom Elements](https://castastrophe.blog/guides/gecko-web-components-rendering/)
* [Intro to Web Components](https://gorzelinski.com/blog/intro-to-web-components-what-are-custom-elements/)
* let js file load css, not let user load css file
* [Michael Warren - Inheritance vs. Cascade](https://michaelwarren.dev/blog/inheritance-vs-cascade/)
* [Styled CSV display ``<cssv-table>``](https://cssv.dev/)

## 2025
* [detailed shadowDOM desc](https://www.smashingmagazine.com/2025/07/web-components-working-with-shadow-dom/)

## 2022

* [Responsive hoouse floorplans with (undefined) Custom Elements](https://matthewjamestaylor.com/responsive-house)

## How AI helped me

* Lifecycle diagram, I asked "What is missing"
* I prefer to work with HTML colornames. I did a HTML Colorpicker Web Component years ago. So when AI gives me an Array of Hexcolor strings like "#c3e6cb" I immediatly prompt: "Replace all Hexcolor values with the nearest HTML colorname"


* [Suggested Article links for articles/SEO](https://chatgpt.com/s/t_69d8c826a24881919e946aea25dec074)

#### AI warnings

* [Chinas steel](https://leehanchung.github.io/blogs/2026/04/05/the-ai-great-leap-forward/)

# (My) Web Components

* [Lorem Ipsum](https://lo-sum.github.io/)


## Inspiration - Exploration - Education - Production

**Inspiration**: The phase where ideas start and creativity flows. It’s about feeling excited and motivated to begin something new.

**Exploration**: A time to look around, ask questions, and discover possibilities. It’s about finding out what’s out there and what could work.

**Education**: The stage of learning and gaining knowledge. It’s when you figure out how to turn your ideas into something real.

**Production**: The phase where you make your idea happen. It’s about creating and finishing the final result.

# Frame work authors

[Evan You response to Ryan](https://x.com/youyuxi/status/1839833110164504691)
[1.1 Response Harris to Ryans article](https://x.com/Rich_Harris/status/1839785839036887361)

[Chat: CQ:homepage content](https://chatgpt.com/s/t_6999a74775f08191a30fe2282211b38a)

# [DIV soup - guess technology](https://div-soup.github.io/)

# conversations

## Hacker news: [feb 2026](https://news.ycombinator.com/item?id=47085370)
summary: [summary](https://chatgpt.com/s/t_6999a77f05c08191baaa3a3f37e98cc2)

## Frameworks

* [JS Frameworks Benchmark](https://krausest.github.io/js-framework-benchmark/)
* [React.gg visualized](https://react.gg/?s=reactgg_visualized)

## 
## <styled-textarea>

- read code from HTML
- read code from file
- read code from Template
- syntax highlighting HTML
- syntax highlighting CSS
- syntax highlighting JS
- line numbers
- mark lines
- properly indent code
- tabsize
- switch themes light/dark
- make screenshot
- copy code to clipboard
  !\* double update from code-step click

- highlightAPI can only style text, not the whole linewidth

## BEM, @scope, shadowDOM

* [Adobe Spectrum team : CSS functionality and shadowDOM](https://shadow-dom-css.adobe.com/)
* [BEM, @scope, shadowDOM](https://chatgpt.com/s/t_69958663c2288191a751334849910b42)

## Syntax highlighters

* [Shiki](https://shiki.style/guide/#bundle-size)
* [EnlighterJS](https://github.com/EnlighterJS/EnlighterJS)

## Connectedcallback / render

* if (!this.display) return; when attributeChangedCallback runs first

## Interesting reads

* [NanoTags](https://nanotags.psdcoder.dev/)
* [Something with slotted content and CSS I don't understand yet](https://codepen.io/plasticmind/pen/RNKqBpG)
* [Elena - Progressive Web Components](https://arielsalminen.com/2026/progressive-web-components/)

#@ Fancy tools

* Do read: [devtoolstips.org](https://devtoolstips.org/)

## Not on devtoolstips.org

* (Firefox) $$$("selector") returns everything *including* content in shadowRoots

* [console inspect() function](https://learn.microsoft.com/en-us/microsoft-edge/devtools/console/utilities#inspectobjectfunction)


# FAQ

* Why did you not do videos?  
English is not my native language. Why would you want to listen to a foreign accent?
Think about that, to every non-native English speaker, English IS a foreign accent.
If courses just have static slides, then presentations are easy to narate, and hard to change.

* Why do you call Lit a Framework  
In native code you have to take care of attributes matched by properties yourself. Lit adds sugar and makes working with Attributes and matching Properties easier. You have to type less. But you can not swap Lit with another _library_ they all use different syntax for managing state.
Lit "frames" you into using a certain syntax, that is why I call Lit (and its 70+ alternatives) Frameworks. You can't swap Lit for WebAwesome like you can swap the engine in your Corvette (or your partner)

* Why was Polymer abandonedd
[AI answer](https://chatgpt.com/s/t_6a3bea7a53f481919ba1c0ddfebf425c)
Polymer succeeded in helping push Web Components into browsers. Once browsers implemented those capabilities natively, most of Polymer's reason for existing disappeared, and Google moved the project forward as Lit

# Blogs to verify content with:

* [HTML boilerplate tags explained](https://vale.rocks/posts/html-boilerplate)
* [simpel WC intro, make better code](https://www.weareyuma.com/en/insights/research/simplifying-ui-web-components)
* [BareDOM 73 Web Components](https://avanelsas.github.io/baredom/)
* [Litro Dev Web Components benchmarks](https://litro.dev/benchmarks)
* [DevTools tools](https://calendar.perfplanet.com/2025/chrome-devtools-all-the-time/)
* [Truskr dialog with Claude](https://gist.github.com/trusktr/f99c266b7b7346f588008a30cf23773a)
* [$$$ course with 150 hours of video, check index for topics](https://bluespire.com/course/web-component-engineering/)

## Security

* [ChatGPT suggestions anti-scraping](https://chatgpt.com/s/t_6a65d6a94c9c8191a213761fcd86d55b)

## Web Components

* [framework free renaissance](https://www.caimito.net/en/blog/2026/02/17/web-components-the-framework-free-renaissance.html)
## SLOTS

[Nathan Knowler - slots](https://knowler.dev/blog/on-slot-elements)

## shadowRoot

"Shadow DOM is the part the component owns. Light DOM is the part the consumer provides. A slot is the doorway between them."

* open/closed
* attachInternals
* delegatesFocus - [blog](https://blog.mspk.me/posts/the-browser-s-role-in-managing-keyboard-focus-order-and-tabindex-with-shadow-dom)
* 


- [Blog: shadowDOM is a facade in the front](https://abstract.properties/the-shadow-dom-is-in-the-front.html)
- attach shadowRoot to non Custom Element first
- closestElement and shadowDive
  [MDN clonable property](https://developer.mozilla.org/en-US/docs/Web/API/ShadowRoot/clonable)
- [Declarative shadowDOM](https://danholloran.me/posts/declarative-shadow-dom-server-rendered-web-components)
- [](https://www.youtube.com/watch?v=Vdg3Xl_O9hU)
- [pointerLockElement](https://developer.mozilla.org/en-US/docs/Web/API/ShadowRoot/pointerLockElement)
- [Dave lesson shadowDOM](https://htmlwithsuperpowers.netlify.app/get-started/shadow-dom.html)
- [CSS properties explained decent](https://markodenic.com/css-variables/)


## 3rd party Web Components examples

BC = BaseClass
Lit
TS - TypeScript
DOC - documentation

* [<motion-components>](https://www.motion-components.dev/docs/code/motion-code-inline/)
* [<math-live>](https://mathlive.io/tutorials/simple-quiz/)
* [Validation-enhancer](https://gitlab.com/alistairldavidson/validation-enhancer/-/blob/main/dist/validation-enhancer.js?ref_type=heads)
* [Diffs Web Component - by Pierre](https://diffs.com/)
* [Trees Web Component - by Pierre](https://trees.software/)
* [item -> items, time since](https://tangled.org/jimray.net/human-eyes#web-components)
* [text](https://www.aaron-gustafson.com/notebook/never-lose-form-progress-again/)
* [Sortable tables](https://www.aaron-gustafson.com/notebook/sortable-tables-with-progressive-enhancement/)
* [status-indicator](https://github.com/ayo-run/status-indicator/blob/main/src/status-indicator.ts) BC,JS
* [Markdown editor buttons (by Github)](https://github.com/github/markdown-toolbar-element)
* [spark-line (CSS nuke)](https://chrisburnell.com/svg-sparkline/)
* [pull-quote; show larger quotes](https://miklb.github.io/pull-quote/demo.html)
* [tear-line - optimize constructor and #render!](https://github.com/kyisaiah47/tearline/blob/main/src/tearline.js)
* [baby-video play reverse audio too](https://github.com/MattiasBuelens/baby-video)
* [relative date and time WCs](https://chrisburnell.com/note/early-2024-web-components/)
* [why not listen() in the script load? ](https://getquick.link/)
* [Bramus <page-flip>](https://www.bram.us/2026/09/02/html-in-canvas-pageflip/)
* [Nvidea Elements: format value in Bytes/MB/GB](https://nvidia.github.io/elements/docs/elements/format-bytes/)
* [sortable-table](https://aarongustafson.github.io/table-sortable/demo/)


### TODO

* [VIN number information API](https://www.raymondcamden.com/2026/06/26/decoding-vins-with-api)
* [google-translare-lightdom Web Component](https://google-translate-text.github.io/)

## Code Examples

- [Kevin Powell LEARNING with a video](https://www.youtube.com/watch?v=fgwumo4xuT4) Convert to my **_step-by-step-webtutor format_**
- [Bramus cards view transitions (Make blackjack game?)](https://codepen.io/bramus/pen/zxOOzYX?editors=0010)

## Other Web Component courses

- [Frontend Master - Max firtman - intro Web Components star-rating](https://www.youtube.com/watch?v=aPi4b49lx80)
- [plain vanilla](https://plainvanillaweb.com/pages/components.html)
- WebAwesome - Web Components
- [Danny Moerkerke - Mastering Web Components](https://dannymoerkerke.gumroad.com/l/mastering-web-components?ref=modern-web-weekly.ghost.io)
- [Chris Fernandi - Prism editors](https://gist.github.com/cferdinandi/df9c95ae5f5ebcddf2ab85bb2805ff07)
- [Chris Fernandi - SD sucks, don't use it](https://gomakethings.com/guides/web-components/)
- [Jake Lazaroff - first Custom Element / define](https://til.jakelazaroff.com/html/define-a-custom-element/)
- [Dave Rupert - Frontend Masters](https://frontendmasters.com/courses/web-components/)
- [Mark Volkmann - WREC Components BaseClass](https://github.com/mvolkmann/wrec) With video explanations
- [5 styling options](https://its-hcd.github.io/learn-webcomponent-style-flexibility/#locked)
## Web Components /framework/baseclass

* Baseclass
*

## UNdefined Custom Elements

* [TAC - Tag, Attributes, Classes](https://jordanbrennan.hashnode.dev/tac-a-new-css-methodology)


## Dropped React for Web Components

* [From React to Native Web, saing 100kb](https://evilmartians.com/chronicles/from-react-to-native-web-with-nanotags-a-migration-that-saved-100kb)
* [Under the hood of the new MDN FrontEnd, from React to Web Components](https://developer.mozilla.org/en-US/blog/mdn-front-end-deep-dive/)

## Web Components course topics
[
    "Course Description",
    "Course Details",
    "Learning Paths",
    "Topics",
    "Introduction",
    "Overview",
    "Web Components Overview",
    "Web Components Adoption",
    "Web Components and Frameworks Q&A",
    "Using Components",
    "Using Web Components Examples",
    "Enhancing the HTML Details Element",
    "Skypack, Tabs & Generic Components",
    "Fun & 3D Components",
    "Using Web Components Recap",
    "Finding Web Components",
    "Use a Web Component Exercise",
    "Use a Web Component Solution",
    "DOM",
    "Light DOM & Shadow DOM",
    "Shadow DOM CSS",
    "Variables, Theme & Parts",
    "Host & Other Selectors",
    "Recap & Q&A",
    "adoptedStyleSheets",
    "JS Libraries",
    "Web Components with JavaScript",
    "Comparing Web Component JS Libraries",
    "JS Recap & Q&A",
    "Building a Web Component",
    "Basic Counter",
    "Single Web Component Project",
    "Web Component Application Project",
    "Fetching Data",
    "Web Components FAQ",
    "Wrapping Up",
    "Wrapping Up"
]

## other editors

- [code-bubble](https://www.npmjs.com/package/code-bubble)
- Svelte 270KB https://tipex.pages.dev/
- codemirror 113KB https://bundlephobia.com/package/codemirror@6.0.1

## Syntax Highlighters
  
[](https://begin.com/blog/posts/2021-11-09-tale-of-the-tape-highlightjs-vs-shiki)
- [Shiki bundle sizes](https://shiki.style/guide/#bundle-size) 206 KB+
- HighlightJS
-  [HighlightJS removed HTML merging in 2020](https://github.com/highlightjs/highlight.js/issues/2889)

### Josh Comeau

- 460 KB fontfiles
- 2.6 MB JavaScript
- CodeMirror editor
- Veel video's

- Geen step-by-step uitleg

## Related

- [Havew a dialog - nerdy.dev - Adam Argyle](https://nerdy.dev/have-a-dialog)
- [QTI by CitoLab](https://qti-components.citolab.nl/?path=/docs/qti-interactions-qti-choice-interaction--docs)
- [QTI data format](https://digitaliser.getmarked.ai/blog/complete-guide-to-qti/)

- Matrix WCs are the bridge: [text](https://bsky.app/profile/tpitre.bsky.social/post/3lqdaegdpc22g)
## Web Components

[Eisenberg - debunking Web Component myths - 2023](https://readmedium.com/en/https:/eisenbergeffect.medium.com/debunking-web-component-myths-and-misconceptions-ea9bb13daf61#5f16)


[ShadowDOM makes perfect sense](https://dev.to/maxart2501/shadow-dom-makes-perfect-sense-4758)
[Intro to Web Components](https://gorzelinski.com/blog/intro-to-web-components-what-are-custom-elements/)
## APIs

* [tick.rs](https://tick.rs/)

<hr>

---
# styled-textarea.github.io
&lt;styled-textarea> Web Component

* I am available for code reviews, pair programming, and mentoring.
* People using my Web Components are also depencies


## Design

<web-code-tutor> [eventbus]
    <grid>
        <styled-textarea id="html">
        <styled-textarea id="css">
        <styled-textarea id="js">


## Learning

Video is:

* never played at your pace
* often in a foreign accent
* not searchable
* not copy-pasteable

Learn by example, learn by doing, learn by reading, learn by searching, learn by asking, learn by teaching.


## Topics

* getters and setters
* [What are Custom Elements](https://gorzelinski.com/blog/intro-to-web-components-what-are-custom-elements)

## Libraries for syntax highlighting

|library/component|GZip size<br>code and styling||
|---|---|---|
|**&lt;styled-textarea>**|**4 KB**|**Pattern highlight and editor**|
|[PrismJS]([text](https://bundlephobia.com/package/prismjs@1.29.0))|**19 KB**|Syntax highlight **No editor**|
|[CodeMirror]([text](https://bundlephobia.com/package/codemirror@6.0.1))|**113 KB** |Syntax highlight and editor|
|[HighLightJS]([text](https://bundlephobia.com/package/highlightjs@9.16.2))|**260 KB**|Syntax highlight **No editor**|
|[Monaco](https://macarthur.me/posts/run-prism-js-server-side/)|**995 KB**|Syntax highlight and editor (powering VS-Code)|

## Attributes

* Use a ``<script>`` tag inside a template to format the code inside your IDE    
    ``<script keep>`` on first (or any type) tag, keeps the tag in the textarea, otherwise the **innerHTML content** of the Node tag is used.

## ElementInternals

* [text](https://microsoftedge.github.io/Demos/platform-provided-behaviors-for-custom-elements/)

# Resources

* [Programming in the 80s - Dave's Garage](https://www.youtube.com/watch?v=vEAjtOI-Oaw)
* [Plain Vanilla JS (components)](https://plainvanillaweb.com/pages/components.html)
* [Font With Built-in Highlighting](https://blog.glyphdrawing.club/font-with-built-in-syntax-highlighting/)
* [Video: Modern OpenType Font capabilities](https://www.youtube.com/watch?v=WdBNYcWG0Yg)
* [display linenumbers in textarea with SVG](https://dev.to/phuocng/display-the-line-numbers-in-a-text-area-46mk)
* [WOFF2 tot Base64](https://hellogreg.github.io/woff2base/)
* [Base64 encoding and performance]([text](https://csswizardry.com/2017/02/base64-encoding-and-performance/))
* [clipboard copy/paste](https://alexharri.com/blog/clipboard)
* [Run Prism.js server-side](https://macarthur.me/posts/run-prism-js-server-side/)
* [Size Monaco Editor: 10MB+](https://vanillajsx.com/)
* [Blocking=render Why would you do that)]([text](https://csswizardry.com/2024/08/blocking-render-why-whould-you-do-that/))
* [Highlight API](https://www.bram.us/2024/02/18/custom-highlight-api-for-syntax-highlighting/)
* [CodePen prefill API](https://blog.codepen.io/documentation/prefill/)
* [CodePen prefill-views](https://blog.codepen.io/documentation/prefill-views/)
* [Open &lr;code> in CodePen Web Component](https://github.com/daviddarnes/code-pen/blob/main/code-pen.js)

* [Performance check String vs String-Literal](https://dev.to/maafaishal/benchmarking-string-literal-vs-template-literal-using-performancenow-49gh)
* [Spread array performance](https://jonlinnell.co.uk/articles/spread-operator-performance)

* [&lt;alpha-text-area> Web Component](https://learn.genesis.global/docs/previous/web/web-components/form/text-area/)
* [Adobe Spectrum &lt;sp-textfield> Web Component](https://opensource.adobe.com/spectrum-web-components/components/textarea/)
* [MeasureThat add HTML 4 ways](https://www.measurethat.net/Benchmarks/Show/31955/1/web-component-append-content-4-ways)
* [I really tried Svelte](https://svelte.dev/repl/382ed83cd7954f60882bd03b04e49714?version=4.2.19)
* [Syntax Highlighting Color Scheme Studies](https://softwareengineering.stackexchange.com/questions/89936/syntax-highlighting-color-scheme-studies)
* [Themes for Web Developers](https://devthemez.com/?sort=popular)
* ![video learning](https://i.imgur.com/Ws2DpSh.png)
* [JS Frameworks performance benchmarks](https://krausest.github.io/js-framework-benchmark/2024/table_chrome_129.0.6668.58.html)
* [settimeout 0 in Chrome](https://stackoverflow.com/questions/79026439/why-settimeout-is-executing-this-way)

* [Adobe Modern CSS Feature Support for ShadowDOM](https://shadow-dom-css.adobe.com/)


## FACE Documentation & Blogs

* [MDN - attachInternals](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/attachInternals)

* [WhatWG specs - FACE](https://html.spec.whatwg.org/dev/custom-elements.html#form-associated-custom-elements)

* [Web.Dev - Form Associated Custom Elements](https://web.dev/articles/more-capable-form-controls)

* [(2026) Dev.to - Burton Smith - CSS Only Custom Elements](https://dev.to/stuffbreaker/css-only-custom-elements-go6)

* [(2026) Dev.to - Burton Smith - Custom Forms](https://dev.to/stuffbreaker/custom-forms-with-web-components-and-elementinternals-4jaj)

* [(2026) FrontEnd Masters - Rob Levin - FACE in practice](https://frontendmasters.com/blog/form-associated-custom-elements-in-practice/)

* [(2025) - Dev.to - Danny Engelman - Not a DIV in side/site/sight)](https://dev.to/dannyengelman/not-a-div-insidein-sightsite-18lj)

( [(2023) Jordan Brennan - TAC : a new CSS methodology](https://jordanbrennan.hashnode.dev/tac-a-new-css-methodology))

* [(2023) Form Participation in Web Component - Raymond Camden](https://www.raymondcamden.com/2023/05/24/adding-form-participation-support-to-web-components)

* [(2021) CSS Tricks - Caleb Williams - Custom Form Controls](https://css-tricks.com/creating-custom-form-controls-with-elementinternals/)

### Color themes

https://evilmartians.com/chronicles/how-to-favicon-in-2021-six-files-that-fit-most-needs

[www.cbg.nl](https://cbg.nl/#q=Danny%20Engelman)

### Internet

[Kik the Internet (march 2017)](https://medium.com/nerd-for-tech/that-time-a-guy-broke-the-internet-23c00903ad6f)
[JavaScript Concepts](https://33jsconcepts.com/)

### Blogs

BlogRecorder
* Title
* Date
* URL
* Author
* Rating

* [Web Components are not the Future, they are the Present](https://www.abeautifulsite.net/posts/web-components-are-not-the-future-they-re-the-present/)
* [Web Components adoption challenges](https://uploadcare.com/blog/web-components-adoption-challenges/)
[MS Edge team ditches React for Web Components](https://thenewstack.io/how-microsoft-edge-is-replacing-react-with-web-components/)
* [ShadowDOM style performance - Nolan Lawson ](https://nolanlawson.com/2021/08/15/does-shadow-dom-improve-style-performance/)
* [Where Web Components shine - Dave Rupert](https://daverupert.com/2024/10/super-web-components-sunshine/)

# Some useful functionalities you can add to a <qcode-view> web component:
 
- Syntax highlighting (using libraries like Prism.js, highlight.js, or native CSS).
- Copy-to-clipboard button for the code.
- Download code as file.
- Toggle between light/dark themes.
- Show/hide line numbers.
- Inline code editing (with save/restore).
- Collapse/expand code blocks.
- Show code diffs (compare two code versions).
- Search and highlight text within the code.
- Show code language label or auto-detect language.
- Allow viewding code from external sources (GitHub, Gist, etc).
- Show code execution output (for supported languages).
- Responsive design for mobile viewing.
- Print code button.
- Show/hide marked lines or text highlights.
- Add comments or annotations to specific lines.
 


# Titles

* **Q**
* **Question**
* **Questionable**
* **Query**
* **Quest**
* **Queued**
* **Quiz**
* **Quizzer**
* **Questionnaire**
* **Quickstudy**
* **Quizzing**
* **Quiddity** (the “whatness”/essence of a thing—very academic)
* **Qualia** (subjective qualities of experience; philosophy/learning-adjacent)
* **Qualification** (credential/learning outcome)
* **Qualify** (to meet requirements / become competent)
* **Quantum** (as in “a quantum of knowledge”; also science-learning vibe)
* **Quotient** (math-learning vibe)
* **Quill** (writing/learning tool vibe)
* **Quixotic** (Extrely idealistic)
* **Quippy** (witty, clever, playful, quick to say; a fun, conversational, smart-alecky vibe)
* **Quiver** To tremble, vibrate

* Quarrel - angry or bitter argument
* Quibble - minor objection, unimportant detail
* Qualms - Moral Uneasiness: A pang of conscience or a second thought about whether something you are doing is ethica

# Web Components Communities
[text](https://www.w3.org/groups/cg/webcomponents/tools/)
## Discord

* **Active** [Discord channel](https://discord.gg/7e85A3Bx)

## Quarrels

Chris Coyier (in 2021): If I was kicking off a new product of any scope, but let's say it's something like CodePen, the thing that I have experience with, would I pick Web Components? Oh, most definitely not.

## Open Web Components Collective
Good start in 2019, last blog post is from 2023
* [https://open-wc.org](https://open-wc.org/)
* [Open-UI.org](https://open-ui.org/)
* [GitHub](https://github.com/open-wc/open-wc)
  * [recent pull requests](https://github.com/open-wc/open-wc/pulls)

## Web Components Guide
Started in 2023, last blog post: 2023

* [https://webcomponents.guide](https://webcomponents.guide/)

## Modern Web (Open Collective)

* [https://modern-web.dev](https://modern-web.dev/)
* [aggregating contributions](https://opencollective.com/modern-web#category-BUDGET)
* [Latest re-tweets in 2022](https://x.com/modern_web_dev)

## Unexplored

* [https://github.com/webcomponents/custom-elements-everywhere](https://github.com/webcomponents/custom-elements-everywhere)
* [Mozilla - Fluent - Localization](https://projectfluent.org/)

# Examples

[Chris and Dave Fart machine Web Component](https://www.youtube.com/shorts/G4WHSdI5MWw)

## Events / html-color-picker

Scan event_ like in html-color-picker
* [text](https://www.aleksandrhovhannisyan.com/blog/interactive-guide-to-javascript-events/)
* [text](https://dev.to/zeeshanali0704/frontend-system-design-event-handling-and-pubsub-patterns-120i)
* [text](https://www.aleksandrhovhannisyan.com/blog/interactive-guide-to-javascript-events/)

## CardMeister

* [Solitaire with *generator](https://zzymyn.github.io/SolitaireLib/)

## (old) Web Component posts

[2013 Mark Dalgliesh](https://markdalgleish.com/2013/11/web-components-why-youre-already-an-expert/)

# Build step

[RSPack](https://rspack.rs/guide/start/introduction)

# Design / UI
* [text](https://jakub.kr/writing/details-that-make-interfaces-feel-better)

# Quirks

* IDs become global variables, but not from shadowDOM
* Duplicate IDs
* return NodeList (but since 2018 no longer in FireFox)

# Create

* /tools/component-inspector

# todo

* [oklch CSS contrast color](https://css-tricks.com/approximating-contrast-color-with-other-css-features/)

# Reads

* [The Mathematical Reason Most People Never "Make It"](https://substack.com/home/post/p-184527011)

## Nice to know

* No need for an empty constructor
* Do empty slots in Chrom become whitespace with createElement?
* If you see repetition it could be a Web Component

# Questions

* Why does the WebAwesome JS loader not have a URL parameter to load the CSS itself

# Teaching shadowDOM

## Every Web Components course

1. This is shadowDOM
2. This is how you write shadowDOM 
3. This is how you use shadowDOM

## My Web Components Course

1. This is a REPL where styles style the whole page
2. This is why you need a boundary/scope
3. This is shadowDOM 

## Tales

* [Margaret Hamilton - Error 1202 - A tale about Software Engineering failing, when a child triggered program P01, and Jim Lovell made the error that would never happen](https://www.youtube.com/watch?v=OsI3Vzl7vgM)

# Refactor other WCs

* [<back-to-top-button>](https://github.com/DevManSam777/back-to-top/blob/main/back-to-top.js)

# Advertise

* [HTML2026 day](https://2026.html.energy/)
* [ORAC Blakes 7](https://www.youtube.com/watch?v=XCg43omcgZs)

# Site

/about
/blogs
/stackoverflow
/playground
/components

# 11 notes about Web Components

## replace ``tagName`` with ``localName``

.tagName returns the tag name in UPPERCASE
.localName returns the tag name in lowercase (baseline available since 2015)

``el.tagName.toLowerCase() === 'hic-pageflip-page'``

can be replaced with: 

``el.localName === 'hic-pageflip-page'``

## SVG namespace

the ``xmlns`` attribute is not required when the SVG is parsed by the DOMparser. The parser will set the correct namespace.
the setting is required when you use SVG as background image in CSS

## Fun Facts

* The opening episode of TNG was too short, Paramount wanted a 2 hour opening.
Gene Roddenbury added a new storyline: Q

## Tools

* [snapdom : capture DOM to images](https://snapdom.dev/)
* [CSS only annotaions with curvy arrows](https://neat-annotations.syabro.com/)

## Children parsed

* [WHATWG discussion with rniwa proposing code](https://github.com/WICG/webcomponents/issues/809)
* [SO - MutationObserver?](https://stackoverflow.com/questions/68475272/when-can-we-access-the-children-elements-of-a-custom-component-using-javascript)

## <code-analysis>

Use <qcode-view> and <highlight> to slide through mistakes in the source code

* using ``let shadow = attachShadow({mode:"open"})``
* using ``appendChild``

## Working model

* [https://make-it-snow.github.io](https://make-it-snow.github.io)

## Maybe create a Web Component

* De betoverde doolhof
* [Justin Fagnani - Chessboard](https://justinfagnani.github.io/chessboard-element/)
* [CSS only colored text annotations](https://github.com/syabro/neat-annotations)
* [How Lit rendering video](https://lit-html-series-v1.a1.demo.rictic.com/renders/)
* [moving spotlight over background](https://codepen.io/mysth/pen/emJwGyY)
* [Notan color square game](https://dr.eamer.dev/games/notan/?level=9)
* [A/B Video testing ChatGPT answer](https://chatgpt.com/s/t_6accf21be5c08191bb7fac9bfff43af4)
* [Complex CSS only Orbitory planets - replace DIV soup](https://codepen.io/editor/cbolson/pen/01a13660-f56c-78c7-8f94-8f97a1b77240)
* [Zach - Heading Anchors to H2](https://github.com/zachleat/heading-anchors)
* [Dave hover states](https://daverupert.com/2026/11/pseudo-pseudo-classes/)

## Site management

* [CSP for WCQ response ChatGPT](https://chatgpt.com/s/t_6ac7bd70f6b88191b5265554e0c59394)
* [Lazy Loading](https://calibreapp.com/blog/native-lazy-loading)

## Web Component Checklist

[ChatGPTs long list](https://chatgpt.com/s/t_6ac8973fa4848191b79080641e203208)

* No external script dependencies
* script loads CSS file
* Does work without type=module or defer
* Attributes documented
* Example / REPL 
* Documentation

## JavaScript tips

* Don't use (Lit) blobs of CSS and HTML
* use /*css*/ and /*html*/ in your IDE
* let gameboard = this; // makes reading scope inside methods/functions easier
* <grouped-style> for collapsed code inside DEV tools
* don't use ``if (!customElements.get("product-badge"))``, you are hiding your errors
* isConnected is on HTMLElement, its not a Web Component technology
* this.shadowRoot IS the semaphore when attachShadow is used in the connectedCallback

## Components inspiration

* [Engineers Tore Down a BYD - What they found should terrify carmakers](https://www.youtube.com/watch?v=Nim61oVLdwk)
* [Dependencies - single persons holding up the Internet](https://sheets.works/data-viz/holding-up-the-internet)
* [Bouncing squares by Adam Argyle](https://nerdy.dev/prop-flip)

# Mark down syntax

* +closed at end of heading closes the <details-summary>

# Technologies not 100% supported

## Chromium

* [CSS Mixins (by Microsoft)](https://patrickbrosset.com/articles/2026-11-25-the-beauty-of-css-mixins/)