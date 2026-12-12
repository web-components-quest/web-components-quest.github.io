!(() => {

  // TODO template id as observed attribute
  // todo attachInternals to expose :state(faceu)

  // ************************************************************************** processing URL parameters
  let params = new URL(document.currentScript?.src).searchParams;
  let componentName = params.get("name") ?? "playing-card";

  // ========================================================================== parse String
  // One shared data-provider definition serves all card registrations on this page.
  let fullComponentName = "playing-card-full";

  // ************************************************************************** DE_buildScript.js includes
  // DE_buildScript.js embeds these providers here, before checking external loading.
  // INCLUDE:playing-card-svg.js
  // INCLUDE:playing-card-methods.js

  // ************************************************************************** processing included scripts
  for (let [name, file] of [[fullComponentName, "svg"], ["playing-card-methods", "methods"]]) {
    if (!customElements.get(name))
      document.head.append(
        Object.assign(document.createElement("script"), {
          src: new URL(`playing-card-${file}.js`, document.currentScript?.src || location.href).href
          , onload: () => console.log(`${name} loaded`) // REMOVE_IN_MINIMAL-VERSION
        }));
  }

  // ************************************************************************** adopted style sheet
  // MINIMAL/VANILLA, SHADOWDOM-IMG, SLOTTED-IMG
  let sharedStyleSheet = new CSSStyleSheet(); // WITH_SHADOWDOM

  // ************************************************************************** flip style sheet
  // Face and back IMG are stacked; the host face attribute (1=front, 0=back) turns them over.
  // Kept apart from sharedStyleSheet, because that one is replaced by the page template styles.
  // Adopted by the root (document or shadowRoot) each card is connected to.
  // One sheet per tag name: a subclass registered under another tag (e.g. card-games.js
  // defines <playing-card> on top of ?name=cardmeister-card) needs selectors for ITS tag.
  let flipStyleSheets = new Map();
  let flipStyleSheet = (tag) => {
    let sheet = flipStyleSheets.get(tag);
    if (!sheet) {
      flipStyleSheets.set(tag, sheet = new CSSStyleSheet());
      sheet.replaceSync(
        // :where() keeps specificity at zero for the host, so any page CSS (display, position) wins
        // an inline host can not position the back IMG over the face IMG, so default to inline-block
        `:where(${tag}){display:inline-block;position:relative;perspective:var(--flip-perspective,800px)}` +
        // each IMG rotates on its own; visibility switches halfway, so the hidden side is not read by screenreaders
        `:where(${tag})>img{backface-visibility:hidden;` +
        `transition:transform var(--flip-duration,.6s) ease-in-out,visibility 0s calc(var(--flip-duration,.6s)/2)}` +
        `:where(${tag})>img.back{position:absolute;top:0;left:0;transform:rotateY(180deg);visibility:hidden}` +
        `:where(${tag}[face="0"])>img.face{transform:rotateY(-180deg);visibility:hidden}` +
        `:where(${tag}[face="0"])>img.back{transform:rotateY(0deg);visibility:visible}` +
        `@media (prefers-reduced-motion:reduce){:where(${tag})>img{transition:none}}`
      );
    }
    return sheet;
  };
  // one back image per back design, shared by all cards
  let backCache = new Map();

  // ========================================================================== defaultProperties
  let defaultProperties =
  {
    // ------------------------------------------------------------------------ standard card properties
    face: 1,                    // 1=front, 0=back (preserves is)
    min: 0,                     // Use minimal court images (Hearts courts for all suits)
    is: 0,                      // Card ID overrides suit/rank (e.g. "Kh", "QC", "jd")
    rank: 1,                    // 1=Ace, 2–10, 11=Jack, 12=Queen, 13=King
    suit: 0,                    // 0=Spades, 1=Hearts, 2=Diamonds, 3=Clubs
    norank: 0,                  // Hide rank and suit in corners
    // ------------------------------------------------------------------------ card animation time
    remove: 1000,               // milliseconds fading new card
    // ------------------------------------------------------------------------ card opacity
    opacity: .8,                // whole <svg> style="opacity="${opacity}"
    // !so can set any CSS here! :-) opacity: ";display: none;"
    // opacity: ";display: none;",
    // ------------------------------------------------------------------------ card border
    cardcolor: "#ffe",          // full card color background
    bordercolor: "#444",        // card border color
    borderwidth: 2,             // card border line thickness
    // ------------------------------------------------------------------------ card design details
    backtext: "playing-card",   // text displayed on the back of the card
    backtextcolor: "#555",      // color of the text on the back of the card
    backcolor: "#e55",          // redish color '#33D';//blue
    // ------------------------------------------------------------------------ card dcontent
    letters: 0,                 // falsy value or String - optional AJQK letters for other countries
    //letters: "A,B,V,H",       // A,B,V,H = Aas,Boer,Vrouw,Heer (Dutch language)
    // standard suit colors for Spades, Hearts, Diamonds, Clubs
    suitcolors: "#000,#f00,#f00,#000",        // black,red,red,black
    // suitcolors: "black,red,blue,darkgreen",

    // ------------------------------------------------------------------------ card design
    courtcolors: "#db3,#f00,#44f,#000,#000",  // colors for courts: gold,red,purple,black,black detail lines:
    courtstroke: 6,                           // stroke for black detail lines in courts
    // todo courtfill=color attribute, draw rect under court

    // ------------------------------------------------------------------------ template
    // <template id="[template]"> inside the HTML document
    // ALL <style> from template will be applied to the card component
    // <svg> from template will be inserted at the end of the create SVG
    // <script> from template will be applied to the card component
    template: componentName,

    // ------------------------------------------------------------------------ card design details
    suitsize: 650, // main suit under rank and inside court, pipsize = suitsize / 10
    pipsize: 60, // default size for the suit symbols (pips) on Number cards
    // SOME real cards typically have the suit on the left suit (value 0)
    // modern cards then have 2 suits on the left
    // I courtflip with 1 to display the suit appear on the other side
    courtflip: "1000,0100,1111", // courtflips: JS , QH , KS KH KD KC
    // courtflip="0" is shorthand for "0000,0000,0000" forces all cards to use the default orientation
    //! NOTE! the minified version uses the Hearts-only courts for rendering court images
    // courtflip then is wrong for JS , QH , KS KH KD KC
    // I did not want to add more code to handle courtflipping for the minified version

  };

  // **************************************************************************

  // #endregion Attributes and parsing

  // #region Embedded court SVG paths
  // Embedded Hearts-only courts: [court rank][color layer][suit].
  let SVGpaths_onlyHeartsCourts = [
    [
      /* 0 = JACK */
      [
        /* 0,0 = Jack court_GOLD color */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 0,0,1 Jack court_gold 1 Hearts */
        // gold axe
        "M0 27v75l60 73V654l45-31V332c48 14 58 60 60 113 42-79 7-103-10-140l60-40-60-35c46-70 20-97-2-126 4 34 6 68-47 117l-1-66Z"
        // gold coat and hair simplified
        + "M644 121c-84 139-4 149-64 269L446 488H820l127 95A812 812 0 00803 920H498L220 544l45-31c-90-92 75-88 55-33 64-105-5-202 59-355Z"
        // gold flag in hand
        + "M1163 465c-23-1-52 9-73 25-40 30-80 15-75-25-70 30-5 140 65 95 42-27 105-40 115-5 32-65 6-90-32-90Z"
        // gold half circle right on coat
        + "M1300 985v-31c-86-24-149-113-149-219v-2l-25-17-1 20c0 123 75 226 175 249Z"
        // gold under arches middle chest, partly covered by red
        + "M833 802l-30 101 51 256 67 88c58-68 81-159 64-246-17-83-73-158-152-199Z"

      ], // <<< end Jack court GOLD
      [
        /* 0,1 = Jack court_RED color */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 0,1,1 Jack court_red 1 Hearts */
        // red crown + 3 parts optimized
        "M200 0 356 159c128-37 303-61 459-9L960 0H874l-72 88-111-15 7-73H630V71l-122 8L493 0H415l33 88-92 21L284 0Zm96 0 65 97 74-16L405 0Z"
        + "M503 0l13 68 104-7V0Zm205 0-6 64 96 13L861 0Z"
        // red axe
        + "M0 102v594l60-42V175Z"
        // red triangle on chest
        + "M470 600l185 240q25-127 85-240Z"
        // red curve middle chest
        + "M803 907l-1 79c42 40 29 85 16 130l36 47c54-85 32-198-51-256Z"
      ], // <<< end Jack court RED
      [
        /* 0,2 = Jack court_BLUE color */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 0,2,1 Jack court_BLUE 1 Hearts */
        // blue on coat
        "M1011 1310l-48-64A320 320 0 00945 865l84-190c1 183 54 292 137 358-39 100-95 200-156 277Z"
        // moustache
        + "M748 366l48-33 14 14-62 19"
        // eye 
        + "M687 224c2 3 66-39 77-43 14-5 27 7 26 6v11s-14-12-23-9-79 40-80 35m81 10a12 12 0 0124 0 12 12 0 01-24 0Z"

      ], // <<< end Jack court BLUE
      [
        /* 0,3 = Jack court_BLACK color */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 0,3,1 Jack court_BLACK 1 Hearts */
        // black lines around blue/purple areas // straightened: vertical stripe ends (v12), l15 30 7 18 merged into l22 48
        "M977 799l-13 30h66v12h-71l-7 31 17 17h80v12h-72l22 48h79v12h-74l16 87a321 321 0 01-57 198l48 63c60-77 116-174 154-275l23 18c-46 116-115 226-186 304l-81-105c92-109 92-269 0-378q41-118 118-222Z"
        // diagonal wiggles  AI made the path shorter... not 100% matching the original path
        + "M315 542l-14 45 56 9-12 52 57 4-12 56 56 5-16 49 61 5-16 50 61 13-15 51 83-2-9-14H544l15-42-60-13 16-52-61-5 16-50-57-5 12-56-57-4 12-51-56-8 15-46-11-13-45-5Zm578 1-53 19 13 56-55 26 14 51-51 34 16 52-42 39 17 37-43 35 19 11 43-47-18-37 42-39-17-50 56-34-20-49 61-24-13-55 53-8Z"
      ], // <<< end Jack court BLACK
      [
        /* 0,4 = Jack court_BLACK_DETAIL color */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 0,4,1 Jack court_BLACK_DETAIL 1 Hearts */
        // 3 hairlines
        "M507 447c59-35 66-42 73-57 60-120-20-130 65-269M350 475c49 6 133 0 145-25 60-120-14-189 69-328M265 480c5 25 45 16 55 0 64-105-5-202 36-321"
        // eyelid
        + "M803 254c-17-9-70 11-58-17m57-22c-27-2-54 28-87 30"
        // mouth
        + "m784 374 41-10"
        // nostril
        // + "M800 295c-39 4-16 40 20 15"
        // face straithened lines
        + "M584 382l48 52s79 41 121 41 72-25 72-35c-1-32-47-27 5-60 0-7-5-15-5-15s5-10 5-15-5-25 0-25 25 0 25-20-40-85-40-90l5-20-13-48"
        // inner handflag line
        + "M1190 570l5-15c23-16-16-91-90-40-76 52-135 3-90-50"
        // hand
        + "M1086 686l9-46 50-60c4-7 35-10 40-10s27 10 30 25c10 45-10 75-35 10-10 10-15 10-30 10 43 34 29 60-15 80m50-125 20-15c31-24 77-8 30 30q-10 9-20 10m20-10c33-8 63 12 4 45-55 32-78 14-54-13m54 13c33-2 54 19-3 39-60 21-77-2-44-22m44 22c36-2 57 22 2 36-57 14-69-12-32-28"
        // axe outline
        + "M105 332c52 15 59 69 60 128 95-125 136-251-15-380 3 42 22 81-44 141"
        // black line right of 2 fleurs
        + "M1126 715l-1 20c0 123 75 226 175 250"
        // black line under axe
        + "M0 696 266 513"
        // outline coat
        + "M1300 843 820 490H380"
      ], // <<< end Jack court BLACK_DETAIL
    ], // <<< end court JACK

    [
      /* 2,1 = Queen */
      [
        /* 1,0 = Queen court_GOLD */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 1,0,1 Queen court_GOLD 1 Hearts */
        // gold in crown
        "M798 0l198 317 101-14c-32-92-68-184 10-303Z"
        // gold in hairdress and on dress center
        + "M495 59c-67 89-137 256-209 474l15-9-18 11q136 93 292 113c29 83 46 178 53 264l138 42c4-101 14-219 49-315h-2q95-19 188-64l-19-18a674 674 0 0 1-675-37l116-67q41-117 81-209c-5-37-9-76-9-84Z"
        // gold on sleeves
        // + "M245 569a207 207 0 00-54 95q-7-4-20-24l-11 32-32 10 27 25-24 5-82 53L0 838v193l22-57 23 25 11-32 31-10A76 76 0 0163 935l99-57 53-82 5-24 25 27 11-32 31-10q-19-13-24-21l16-4q23-6 45-22l66-61-31-13-20 23q-34 35-80 47c10-9 13-21 60-59l-40 2 1-41c-39 49-51 51-60 62l3-12a184 184 0 0147-72Z"
        + "M232 658a184 184 0 0048-50l39 39c-47 38-47 38 40-11l31 13-66 61q-22 16-61 26 5 8 24 21l-42 42-25-27-58 106-99 57a76 76 0 0024 22L45 999 22 974 0 1031V838l49-73 106-58-27-25 43-42 20 24a207 207 0 0154-95Z"
        // gold half circle on dress
        + "M1032 603c-26 50-30 145-43 251h-2l-10-3c-70-11-139 48-154 133-14 80 25 154 89 172l-2 56 24-45c55-107 72-231 83-337q8-81 17-141c6-23 8-48 18-69Z"
        // white inlay in gold on sleeve, curves replaced by straight lines to the same end points
        + "M152 738l-56 54 41-2-2 41 54-55-2 11-46 70-69 44-11 3 58-57-40 2 1-41-58 59 48-81Z"
      ], // <<< end Queen court RED
      [
        /* 1,0 = Queen court_RED */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 1,1,1 Queen court_red 1 Hearts */
        // red band line in crown
        "M746 0 952 341l44-24L798 0Z"
        // red flower shape minimized by hand
        + "M1170 340l-20-2c-60-7-60-7-47 48v38c-13 56-13 56 47 47l41-3c59 12 59 12 49-46V388c10-58 10-58-49-47Zv23c24 1 41 18 42 39-1 27-18 44-39 45-27-1-44-18-43-42-1-24 16-41 40-42Z"
        // red shapes on dress
        + "M391 650l-3 194 74 61 68-10 74 10-23-214Zm504 20-70 17-64 268 138-88ZM208 705a14 15 45 00-10 5 14 15 45 00-1 20 14 15 45 0021-1 14 15 45 001-20Z"
      ], // <<< end Queen court RED
      [
        /* 1,2 = Queen court_BLUE */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 1,2,1 Queen court_BLUE 1 Hearts */
        // eyes
        // blue curve around hand
        "M1300 788 1101 973l17-150c25 21 68 14 87 7 14-5 32-29 35-48 31-3 43-22 29-29l5-2Z"
        // blue curves in center of dress around gold simplified by AI
        + "M715 653c45 29 45 29 0 52 35 45 35 45-3 124 38 71 38 71-2 109l31 14q1-155 46-308Zm-113-2q44 133 52 270l39 16c-53-67-53-67-4-116-69-71-69-71-6-116-83-25-83-25-41-51z"
        // blue dress rectangle
        + "M965 850l-65 17-5-197q50-15 99-37Z"
        // blue collar simplified by hand
        + "M355 493c129 54 423 118 548-23l78 87A672 672 0 01307 521Z"
        // blue eyes simplified by AI
        + "M513 187a13 20 0 0026 0 13 20 0 00-26 0Zm153 2a13 20 0 0026 0 13 20 0 00-26 0Z"
      ], // <<< end Queen court BLUE
      [
        /* 1,3 = Queen court_BLACK*/
        /* paths:1,0,0 Queen court_BLACK 0 Spades */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 1,3,1 Queen court_BLACK 1 Hearts */
        // 3 black shapes simplified: cubics -> quadratics (max 2 units off), implicit closing line
        "M1032 603q-31 83-44 250l-22-13q9-122 28-207-84 38-169 54-33 128-34 264l-26 4q3-147 41-290 110-20 216-72ZM259 548A690 690 0 00584 674q36 118 44 238l-25-7q-9-106-38-208A722 722 0 01235 562ZM504 246l40 137-120 70q39-119 80-209ZM746 0l344 570-50 30L676 0Z"

      ], // <<< end Queen court BLACK
      [
        /* 1,4 = Queen court_BLACK_DETAIL */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 1,4,1 Queen court_BLACK_DETAIL 1 Hearts */
        // two flowers on chest original start
        "M570 1005c37 22 13-14 10-30 16 3 52 27 30-10 19-35-14-13-30-10 3-16 27-52-10-30-37-22-13 14-10 30-15-3-48-24-33 4-19 43 17 19 33 16-3 16-27 52 10 30"
        // 4 eyelids simplified: cubics -> quadratics (max 2 units off)
        + "M650 185q2 24 30 25l60-20m-110 0q29-9 45-20c30-5 50 20 65 20m-242 2q6 13 27 13 30-3 50-15m-75-5q7-15 25-17c20 0 35 22 50 22"
        // under mouth
        // lip // nostril // lefteyebrow // right eyebrow and nose bridge
        + "M595 375c13 16 29 11 45 0-14 8-29 5-45 0m-15-20 20-5c5 0 11 5 16 5s12-6 17-6l32 1m-35-80c30-1 25 35 10 35-7 0-13-8-19-9m-1-146c36-43 75-22 115 0-38-16-75-35-109 0h-6M605 330l-7-22s-28-2-28-17c0-10 24-82 15-141-27-19-56-30-90-10h5c30-10 58-10 85 10"
        // hairlines
        + "M495 102c70-39 75-70 84-102m44 0q28 84 107 89"
        // flower stems
        + "M1195 648c1-57-31-81-35-162m50 150c-4-48-30-74-34-145"
        // flower petals
        + "M880 438c24 13 54 28 84 36"
        // face neckline
        + "M690 433l137-85M495 0V160l20 155s55 140 110 140 105-55 105-55"
        // black lines in gold headdress
        + "M286 532C358 315 428 148 495 59"
        // decoration lines on white sleeve
        + "M61 663l66 51M94 926l82 70M0 746l39 30m128 98 55 43M10 1012l81 62"
        // black lines in gold half circle on dress
        + "M910 1095l10-180 20-35-20 35-33-5 3 40-35 15 15 40-23 30 33 20-10 40h40l5 35"
        // hand fingers and thumb
        + "M1235 753c55-13 49 25 6 29-48 3-59-17-6-29m1-38c54-29 58 12 14 29-49 18-67 0-14-29m0-35c52-37 61 4 18 26-49 25-69 10-18-26m-6-35c40-50 60-14 25 20-40 38-64 28-25-20m-88 33 18-18c5-5 28 2 39-13 17-23 35-6 18 13-14 15-37 27-37 27q15 52-10 98"
        // contour line inside crown
        + "M898 159L930 90L944 0"
        // outside contourline crown
        + "M951 340c50-24 88-57 144-35-30-94-66-186 12-305"
        // hair/dress contourline!
        + "M751 123a800 800 0 0 0 391 555"
        // contourlines gold line right of 3 hearts
        + "M158 1322c46-143 4-495 221-664l11-9"
        // lines edge white shoulder down 
        + "M541 384-5 700"
      ], // <<< end Queen court BLACK_DETAIL
    ], // <<< end court Queen
    [
      // 2026-10-25 - playing-card.min.js GZ = 9871 Bytes
      /* 2,2 = King */
      [
        /* 2,0 = King court_GOLD */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 2,0,1 King court_GOLD 1 Hearts */
        "M320 0 436 220l491 15L1066 0Zm880 335h-99l-22 47 88 16-34 105-30-101L987 530l313 374V864L1019 525l71-60 45 85 40-90 125 87-133-149 44-16ZM769 528 511 744l19 84ZL530 828l33 152 167 2ZM903 691c-46 98-66 181-44 309l55-45 29-131Zm227 50v289h105V868Zm-40 269-97 93v82l97 85-20-90 70-50-70-20Zm210 278-214 136 22 22 192-120Z"
      ], // <<< end King court RED
      [
        /* 2,0 = King court_RED */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 2,1,1 King court_red 1 Hearts */
        // red block lines ornaments on shoulder
        "M1300 1210Zl-33 23 33 43v1l-55 39-2-66-29 21 31 45-56 37v-66l-30 20 30 46-56 32 1-64-31 18 30 46-52 28-3-60-37 21-8-9 54-30 3 59 25-13-28-46 56-32 3 61 25-15-28-46 54-34 3 61 30-20-33-41 53-39 10 59 23-15-33-44 50-35Z"
        // 4 red triangle in sleeve/chest
        + "M731 768l-1 157H571Zm569 96-171-174h171Z"
        // red triangle under chin
        + "M547 553l67 56-112 109-50-131 49-10z"
        // crown curves replaced by straight lines to the same end points
        + "M667 61l44 77 179 13 127-85-79 140-514-16L359 62l100 78 163-8Z"
      ], // <<< end King court RED
      [
        /* 2,2 = King court_BLUE */
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 2,2,1 King court_BLUE 1 Hearts */
        // blue arrow #1 #2 and blue in coat // todo remove 2 spots
        "M936 1400l-107-98 91-35Zm364-263-295 193-76-116 371-175Z"
        // blue arrow #3
        + "M835 860l-81-4 47-108Z"
        // blue sleeve
        // + "M986 528a878 878 0 0 0 145 213l-1 289h-38l-2-20-20-15c-19 26-35 49-57 65l-4-1h-8c54-66 83-150 82-235 1-101-40-198-113-268zm189-68c28 55 77 71 125 87v143h-171q-71-83-110-165 36-10 71-60c7 33 26 59 45 85q30-45 40-90Zm25-125c-47 20-63 20-98 3l-1-35c11 8 28 17 44 17 17 0 39-8 55-20Z"
        + "M986 528l145 213-1 289-117 30h-12c54-67 83-151 82-236 1-101-40-198-113-268Zm189-68 125 87V690H1129L1019 525l71-60 45 85 40-90Zm25-125c-47 20-63 20-98 3l-1-35c11 8 28 17 44 17 17 0 39-8 55-20Z"
        // round circles r=12 at 480,295 and 603,294
        + "M468 295a12 12 0 0124 0 12 12 0 01-24 0Zm123-1a12 12 0 0124 0 12 12 0 01-24 0Z"
      ], // <<< end King court BLUE
      [
        /* 2,3 = King court_BLACK*/
        "" // STRIP_FIRST_ARRAY_ITEM
        ,
        /* 2,3,1 King court_BLACK 1 Hearts */
        // "M632 181c-66 0-134 3-207 10l11 29c187-17 340-9 491 15l11-29c-99-16-198-25-306-25Zm441 226-9 18c50 23 105 24 155 3l-8-18c-45 19-93 18-138-3ZM550 505c-12 40-59 53-110 57l12 24 95-33 67 56L502 717l9 27L679 580c-31 19-90 17-129-75Zm420 51-13 22a344 344 0 01101 245c0 77-23 150-67 208-18 24-42 47-68 65l88-50c47-63 71-141 71-222A369 369 0 00970 556Zm77 21 4 6h249v-6Zh253Zh253Zm60 86 12 15h181V663ZM734 730 551 909l5 30L731 768Zm516 132v168h20V880ZM570 960l-7 28H736l-4-26-2-2-20 20-20-20-20 20-20-20-20 20-20-20-20 20Zm512 127-3 6h155l7-6Zm218 50c-83 75-186 135-295 193l19 24c99-53 195-108 276-177Z"
        "M632 181c-66 0-134 3-207 10l11 29c187-17 340-9 491 15l11-29c-99-16-198-25-306-25Zm441 226-9 18c50 23 105 24 155 3l-8-18c-45 19-93 18-138-3ZM550 505c-12 40-59 53-110 57l12 24 95-33 67 56L502 717l9 27L679 580c-31 19-90 17-129-75Zm420 51-13 22a344 344 0 01101 245c0 77-23 150-67 208-18 24-42 47-68 65l88-50c47-63 71-141 71-222A369 369 0 00970 556Zm77 21 4 6h249v-6Zh253Zh253Zm60 86 12 15h181V663ZM734 730 551 909l5 30L731 768Zm516 150v168h20V880ZM570 960l-7 28H736l-6-28H690 650 610Zm512 127v6h158v-6Zm218 50-295 193 19 24 276-177Z"
      ], // <<< end King court BLACK
      [
        /* 2,4 = King court_BLACK_DETAIL */
        // SINGLE_COURT""
        ,
        /* 2,4,1 King court_BLACK_DETAIL 1 Hearts */
        // crown details lines curves replaced by straight lines to the same end points
        "M335 0 476 141m91-4L666 0m8 0 76 140m177 95L1065 1"
        // outline lines 
        + "M1107 1446A993 993 0 01929 1213m-51-121c-59-191 2-400 108-564 70 150 191 269 314 376"
        // dress outline lines
        + "M369 472C241 528 110 586 0 674m859 764a1348 1348 0 0 1-95-886m-17-4L519 771m212 179H558m-13-70 194-189m-8 77L558 950m127-400c-66 25 6-70 15 0-26 75-130 28-145-33 7 4-67 45-118 46-61 34-117-78-35-71 46 35-58 60-17 13m915 42c-33-11-67-22-93-46-28-35-35-49-47 4-17 75-53 15-67-28 19-2-87 83-144 46m70 2c66 133 173 240 281 339"
        // hair sword hand
        // + "M903 691c65 93 52 242-44 309m85-399c138 134 114 405-66 491m205-708c-24 53-49 110-97 144m314 16c-52-37-76-100-98-158m-95 1060 193-158m0-258h-208m-84 54q6 1 10 4c14 30 26 123-22 115 10-34-16-97 12-119m117 63c69-16 123-65 176-109m-461 82c-9 0-60-1-36-19 61-20 126-1 188-1m-99 105-92-1c-22-38 74-23 99-29m-90 5c-79-31 60-34 80-35m-85 5-12-3c-13-28 63-26 92-27m-5 85c-17-1-50 25-22 35q66-25 135-48m33-15c12 2 45 53 24 14-39-37 43-29 45-52-16-7-53-6-59-18 23-33 28-47-12-13m80-769-3-36v-3m-16-195c7 27 47 11 32-14-83-49-39 78-62 114 37 20 7 129 2 72-58-15-3 82 29 30 26-64-4-135-1-202m126 132c42 69-80 110-119 59m68-16c1-23-9-49-33-57 10 0-27-63 0-26 73 10 13-57-38-33m32 29c0 34 25 47 28 6m1-23c17-33-36-62-50-16m45 54 2 11c41 45 44-118-7-85m32 85c27 62 55-124-5-82m33 66c8 95 62-85-4-61m19 86c32 42 53-50 13-49m67 30q0-15-13-23c-68-10-3 93 13 23m-230-45H953m122 85H914m-6-23 54 116c44 63 36 166-44 195-74 26-179 27-233-36-41-84 123-72 53-1-67 37-21-99-3-21"
        + "M903 691c65 93 52 242-44 309m85-399c138 134 114 405-66 491m205-708-97 144m314 16-98-158m-95 1060 193-158m0-258H1092m-84 54c24 34 36 127-12 119 10-34-16-97 12-119m-168 36c-9 0-60-1-36-19 61-20 126-1 188-1M880 1205l-79-1c-22-38 74-23 99-29m-90 5c-79-31 60-34 80-35m-85 5-12-3c-13-28 63-26 92-27m-5 85c-17-1-50 25-22 35q66-25 135-48m33-15c12 2 45 53 24 14-39-37 43-29 45-52l-59-18c23-33 28-47-12-13m61-1003c7 27 47 11 32-14-83-49-39 78-62 114 37 20 7 129 2 72-58-15-3 82 29 30 26-64-4-135-1-202m126 132c42 69-80 110-119 59m68-16c1-23-9-49-33-57 10 0-27-63 0-26 73 10 13-57-38-33m38 33c-6 30 19 43 22 2m1-23c17-33-36-62-50-16m49 39-2 26c41 45 44-118-7-85m32 85c27 62 55-124-5-82m33 66c8 95 62-85-4-61m99 67q0-15 0-24c-81-30-100 39 0 24m-230-45H959m116 85H920m-12-23c98 179 90 282 10 311-74 26-179 27-233-36-41-84 123-72 53-1"

        // facial and hair details // face eyebrows // eyes mouth
        // + "M645 295c-25-29-111-1-44 14 19 7 27-16 44-14m-205 0c25-29 111-1 44 14-19 7-27-16-44-14m90 155c11 16 34 15 45 0m-75-10c31-26 59-14 99-6-40-8-92-5-99 6m65-75c40-2 16 54-10 20m-30-130c38 37-80 182 30 130m115-125c-32-32-87-9-235 5 12-34 107-8 108-13m-106-33c-17 26-12 57-12 129m0 0c-14 31-2 60 0 92m10-100c4 51 25 167-59 143-46-40 35-115 49-43-32 92-73-61-10 5m46 115 30-75m-98 78c72 0 82-103 42-223m250 210c-35 43-86-12-100-45m169-21c22-69-58-114-52-183q-4-44-2-88m90 345c96-67 65-150 22-234-30-47-12-70-42-107"
        + "M645 295c-25-29-111-1-44 14 19 7 27-16 44-14m-205 0c25-29 111-1 44 14-19 7-27-16-44-14m90 155h45m-75-10c31-26 59-14 99-6-40-8-92-5-99 6m65-75c40-2 16 54-10 20M525 255c38 37-80 182 30 130M670 260c-32-32-87-9-235 5 12-34 107-8 108-13M437 219c-17 26-12 57-12 129-14 31-2 60 0 92m10-100c4 51 25 167-59 143-46-40 35-115 49-43-32 92-73-61-10 5M393 563c72 0 82-103 42-223M685 550c-35 43-86-12-100-45m169-21c22-69-58-114-52-183l-2-88m90 345c96-67 65-150 22-234L770 217"
      ], // <<< end King court BLACK_DETAIL
    ], // <<< end court King
  ]; // <<< end embedded courts

  // #endregion Embedded court SVG paths

  // ************************************************************************** SVG Paths Full
  // #region Full court loading
  //! The full component supplies [court rank][color layer][suit] paths for all 12 courts
  let SVGpathsFull; // if not set use minimized SVG above
  // #endregion Full court loading

  // #region Custom element
  // ************************************************************************** define <playing-card>
  customElements.define(
    componentName,
    class extends HTMLElement {
      // ====================================================================== property accessors
      // Every defaultProperties key is a property reflecting its attribute, from define time on,
      // so card.remove = 0 works before the first draw too. A static block runs BEFORE
      // customElements.define, which upgrades existing elements and calls their connectedCallback.
      // Subclasses (and playing-card-methods.js, which installs face/flip) can override any of them.
      // The minimal build renames suitcolors to color; looping over defaultProperties follows that.
      static {
        for (let key of Object.keys(defaultProperties)) {
          if (Object.getOwnPropertyDescriptor(this.prototype, key)) continue; // keep explicit class members
          Object.defineProperty(this.prototype, key, {
            configurable: true, // playing-card-methods.js may replace face
            // the effective value: attribute, else the value drawn with (URL parameter or default)
            get() { return this.getAttribute(key) ?? this.data?.[key] ?? params.get(key) ?? defaultProperties[key]; },
            set(value) {
              value = String(value);
              if (this.getAttribute(key) !== value) this.setAttribute(key, value); // observedAttribute redraws
            },
          });
        }
      }
      // ======================================================================
      ranks = ",ace,two,three,four,five,six,seven,eight,nine,ten,jack,queen,king".split(",");
      suits = "spades,hearts,diamonds,clubs".split(",");

      // ======================================================================
      disconnectedCallback() {
      }

      // #region Batched property updates
      change = false;                       // indicating batched property updates in progress
      states = new Map();                   // Settings objects, keyed by state name.

      /** Save named settings, or restore a name; apply properties before drawing once. */
      state(statename, obj = this.states.get(statename)) {
        try {
          this.change = true;               // prevent redraw during multiple properties updates
          Object.assign(this, obj);         // apply the state object to this element
          this.states.set(statename, obj);  // save the state object keyed by its name
        } finally {                         // always reset the flag after state update or errors
          this.change = false;              // reset the change flag
        }
        // if (this.isConnected)            // REMOVE_IN_MINIMAL-VERSION todo?
        this.connectedCallback();           // trigger redraw if element is connected
        return this; // allow chaining of state() calls
      }
      // #endregion Batched property updates

      // #region Attribute observation
      // ====================================================================== observed attributes
      static observedAttributes = Object.keys(defaultProperties);

      // ====================================================================== attributeChangedCallback
      // immediately trigger connectedCallback on attribute change, because the whole card is drawn again
      // attributeChangedCallback(attr, oldValue, newValue) { //todo test user changing attrs
      attributeChangedCallback(attr, oldValue, newValue) {
        if (oldValue === newValue) return;
        // Getters read the attribute, while drawing reads this.data. Keep both in sync.
        // Removing an attribute restores its default rather than retaining the old setting.
        if (this.data)                      // if this.data exists, update the attribute value in it
          this.data[attr] = newValue === "" // if new value is empty string, 
            ? attr                          // use the attribute name itself
            : newValue                      // else use the new value
            ?? params.get(attr)             // OR get it from URL params
            ?? defaultProperties[attr];     // OR fallback to default properties
        if (attr === "face") return;        // CSS turns the card over, both sides are already drawn
        if (this.change) return;
        if (this.isConnected) this.connectedCallback(); // trigger redraw on attribute change after first init
      }
      // #endregion Attribute observation

      // ====================================================================== connectedCallback
      connectedCallback() {
        // A property set before this element was upgraded (or before the renderer was defined) is a
        // plain own property that hides the prototype accessor: re-assign it through the setter.
        // change=true: attributeChangedCallback must not redraw for each one, the draw below does that.
        this.change = true;
        for (let key of Object.keys(defaultProperties))
          if (Object.hasOwn(this, key)) {
            let value = this[key];
            delete this[key];
            this[key] = value;
          }
        this.change = false;
        // adopt the flip styles once in the document or shadowRoot this card lives in
        // built for this.localName, not componentName, so subclasses under another tag are styled too
        let root = this.getRootNode(), flipSheet = flipStyleSheet(this.localName);
        if (root.adoptedStyleSheets && !root.adoptedStyleSheets.includes(flipSheet))
          root.adoptedStyleSheets.push(flipSheet);
        SVGpathsFull = customElements.get(fullComponentName)?.paths || SVGpathsFull;

        // #region Draw card
        // ************************************************************************** main draw Card function
        let drawCard = this.drawCard = () => {
          if (this.change) return; // state() applies the whole object before drawing
          // ------------------------------------------------------------------------ 
          let cardPaths = this.hasAttribute("min") ? SVGpaths_onlyHeartsCourts : SVGpathsFull || SVGpaths_onlyHeartsCourts;

          // #region Resolve card values
          // ------------------------------------------------------------------------ declare variables inside drawCard function
          let {
            face,
            is, // card ID "ah" Ace of Hearts
            suit, rank, // suit:SHDC, rank: A23456789TJQK
            letters, // false or String "ABVK"- optional AJQK letters for other countries

            suitsize,   // size of Suit under rank and inside court cards
            pipsize,    // size of the suit symbols (pips) on the Numbercard

            suitcolors,
            courtflip, norank,
            backcolor, cardcolor, opacity,
            bordercolor, borderwidth,
            courtcolors, courtstroke,
            backtext, backtextcolor,
            template,
            //remove
          } = this.data = this.data || Object.entries(defaultProperties).reduce((acc, [key, value]) => {
            // property accessors live on the prototype (see after customElements.define)
            // Element attributes override script URL parameters, then built-in defaults.
            // Bare element attributes use their name as a truthy flag; URL empties stay empty.
            acc[key] = this.hasAttribute(key)
              ? this.getAttribute(key) || key
              : params.get(key) ?? value;
            return acc;
          }, {});

          // ==================================================================
          // rank (0?13) and suit (0?3) are numeric settings.
          // if (~~face === 0) is = "0"; //todo
          // ------------------------------------------------------------------
          // is attribute takes precedence: rank letter/digit followed by S/H/D/C.
          if (is) [rank, suit] = String(is).toLowerCase().replace("10", "t");
          // Names and shorthand letters are case insensitive; is still overrides both.
          rank = String(rank).toLowerCase();
          suit = String(suit).toLowerCase();
          // ------------------------------------------------------------------
          if (rank[0] === "f") {
            rank = 1;   // force Ace card for foundation display
            norank = 1; // true, no rank/suit on card corners

            // An explicit element/URL opacity overrides the foundation default. // todo
            // if (!this.hasAttribute("opacity") && !params.has("opacity"))
            opacity = .3;
          }
          // ------------------------------------------------------------------ get rank/suit Integers
          // Reuse the accessible-name tables for full rank/suit names.
          rank = this.ranks.indexOf(rank) > 0   // is rank found in this.ranks string?
            ? this.ranks.indexOf(rank)          // then use index value
            : isNaN(rank)                       // if rank is not a number
              ? "0a23456789tjqk".indexOf(rank)  // look it up in the default rank string
              : +rank;                          // else use the numeric value as-is
          suit = this.suits.indexOf(suit) !== -1
            ? this.suits.indexOf(suit)           // then use index value
            : isNaN(suit)                        // if suit is not a number
              ? "shdc".indexOf(suit)             // look it up in the default suit string
              : +suit;                           // else use the numeric value as-is
          // console.log(this.id, is, "rank:", rank, "suit:", suit, "suitin:");
          // if (rank < 0 || suit < 0) rank = suit = 0;
          // ------------------------------------------------------------------
          // is = rank ? "0a23456789tjqk"[rank] + ("shdc"[suit] || suit) : "bs";

          // ==================================================================
          courtcolors = courtcolors.split(",");
          suitcolors = suitcolors.split(",")[suit];
          // todo: if the full SVG for all 12 courts is not defined, 
          // change display colors for court cards slightly, just to distract the user
          if (!SVGpathsFull) { // SINGLE_COURT2
            // only one court image SVG path defined for all court cards
            if (suit == 0 || suit == 3) courtcolors[2] = "#0303ff";// SINGLE_COURT2
            if (suit == 2) courtcolors[1] = "#dc143c"; //crimson// SINGLE_COURT2
          }// SINGLE_COURT2

          // #endregion Resolve card values

          // ************************************************************************ SVG for one side of the card
          // cardSVG(rank) draws the face, cardSVG(0, 1) draws the back; returns an IMG src data URI
          // (body not indented, to keep the diff small)
          let cardSVG = (rank, isBack) => {
          // ======================================================================== helper functions
          // #region SVG Helper functions
          // ------------------------------------------------------------------------ SVG viewBox
          let SVG_viewbox = w => -w + " -" + w + " " + w * 2 + " " + w * 2;
          // ------------------------------------------------------------------------ SVG rect
          // All card rectangles are centered in the SVG viewBox.
          // Derive x/y once here instead of repeating them at each call site.
          let SVG_rect = (w, h, radius, attrs) =>
            `<rect  width='${w || h}' height='${h}' x='${-w / 2}' y='${-h / 2}' rx='${radius}' ry='${radius}' ${attrs}/>`;
          // ------------------------------------------------------------------------ SVG text
          let SVG_text = (
            text,
            x = 0,
            y = 0,
            stroke = "",
            fill = "",
            size = 20,
            letterspacing = -7,
            textanchor = "middle"
          ) =>
            `<text x='${x}' y='${y}' stroke='${stroke}' text-anchor='${textanchor}' style='` +
            `font-weight:600;` + // REMOVE_IN_MINIMAL-VERSION
            `stroke:none;` + // REMOVE_IN_MINIMAL-VERSION
            `font-family:arial;letter-spacing:${letterspacing}px;fill:${fill};font-size:${size}px;'` +
            `>` + text +
            `</text>`;
          // ======================================================================== SVG use_symbol function
          let SVG_use_symbol = (
            symbolID,
            w,
            h,
            x,
            y,
            transform = ""
          ) => `<use href='#${symbolID}' width='${w || h}' height='${h}' x='${x}' y='${y}' ${transform}/>`; //xlink:href removed

          // ======================================================================== SVG symbol function
          let SVG_symbol = (
            symbolID,
            viewbox,
            path,
            attr,
            symbol_uses = []
          ) =>
            `<symbol id='${symbolID}' viewBox='${viewbox}' preserveAspectRatio='xMinYMid'>` +

            // draw symbol path d-path and attrs
            `<path d='${path}' ${attr} ` +
            // if the symbol is a Spade, apply shadow filter
            (symbolID[0] == "S" ? `style='filter:url(#Shadow);'` : "") +
            `/>` + // end path

            // draw pips on courts
            symbol_uses.map((d) => SVG_use_symbol(...d)).join("") +
            `</symbol>`;
          // #endregion SVG Helper functions

          // #region Corner rank and pip layout
          // ======================================================================== draw rank and suit in corners
          let cardCorner_SuitRank =
            // ------------------------------------------------------ rank on corner
            SVG_use_symbol(
            /* symbolID */ norank ? "" : "rank", //rankStr, // rank Symbol id 
            /* w */ 0,
            /* h */ letters ? 37 : 37,
            /* x */ letters ? -116 : -120,
            /* y */ -158,
              /* transform */
            )
            // ------------------------------------------------------ position suit under rank on corner
            + SVG_use_symbol(
            /* symbolID */ norank ? "" : "suit", // display suit under rank
            /* w */ 0, // suit under rank size
            /* h */ 37,
            /* x */ -120,
              /* y */ -120,
              /* transform */
            );
          // ======================================================================== draw all pips on cards
          // ------------------------------------------------------------------------ pips
          // One array of SVG strings: all pips, followed by the mirrored bottom subset.
          let pipsOnCardTop = "", pipsOnCardBottom = "";
          // let pips_labels_Array = []; // removed 2026
          // ------------------------------------------------------------------------ rank
          if (rank > 0 && rank < 11) {
            for (let pip_idx = 0; pip_idx < 11; pip_idx++) {

              pipsize = suitsize / 10;

              let pip_char = // BITWISE pips definition locations on the card
                // Each bit selects one of the eleven pip positions, in the original order.
                // Keeping the layout masks numeric avoids splitting eleven-character strings.
                // SHDC are 0123 =  Spades , Hearts , Diamonds , Clubs
                // "" // STRIP_FIRST_ARRAY_ITEM
                // "00p000000p0", // rank 3 - 3 pips diagonal
                [
                  512, // "000000000p0" // rank 1/Ace
                  32, // "00000p00000" // rank 2
                  514, // "0p0000000p0" // rank 3 - 3 pips inline
                  5, // "p0p00000000" // rank 4
                  517, // "p0p000000p0" // rank 5
                  1285, // "p0p00000p0p" // rank 6
                  1413, // "p0p0000pp0p" // rank 7
                  1349, // "p0p000p0p0p" // rank 8 3+2+3
                  541, // "p0ppp0000p0" // rank 9
                  61, // "p0pppp00000" // rank 10
                ][rank - 1] >> pip_idx & 1;
              //! --------------------------------------------------------------- dynamic calculation pips
              //! todo: replace calculated values for SVG development with hardcoded values for shorter code
              let pipXcenter = -pipsize / 2; // -35
              let pipXright = -pipXcenter / 2; // -17.5
              let pipXleft = -pipsize - pipXright; // -87.5
              let pipYtop = rank == 9 || rank == 10 ? -130 : -122;
              let pipY10center = -102; // 38 /2 19
              let pipY78center = -90; //-85; //-85.25;                              // 16.75
              // let pipY910center = -68; // 16.75
              // let pipy = 0; // NO_DEVELOP more spaces bewteen pips on 2-10 cards
              // pipYtop -= pipy; //NO_DEVELOP
              // if (pipy) pipY910center -= pipYtop / 2.2; //NO_DEVELOP
              // let pipYcenter = pipXcenter; // 23.5

              // 0 and lowercase letters are NOT pips
              // let x, y;
              // let location; //location for this pip;
              // let location = piplocations[idx];
              let x = [
                // locations below rotate 180deg to bottom of card
                pipXleft, //  [0] in 10000000000 in card: 4,5,6,7,8,9,10
                pipXcenter, //  [1] in 01000000000 in card: 2,3
                pipXright, //  [2] in 00100000000 in card: 4,5,6,7,8,9,10
                pipXleft, //  [3] in 00010000000 in card: 9,10
                pipXright, //  [4] in 00001000000 in card: 9,10
                pipXcenter, //  [5] in 00000100000 in card: 10
                pipXcenter, //  [6] in 00000010000 in card: 8
                // locations below do NOT rotate 180deg to bottom of card
                pipXcenter, //  [7] in 00000001000 in card: 7
                // [pipXleft, pipYcenter], //  [8] in 00000000100 in card: 6,7,8
                // [pipXcenter, pipYcenter], //  [9] in 00000000010 in card: 3,5,9 // half suit size
                // [pipXright, pipYcenter], // [10] in 00000000001 in card: 6,7,8
                pipXleft, //  [8] in 00000000100 in card: 6,7,8
                pipXcenter, //  [9] in 00000000010 in card: 3,5,9 // half suit size
                pipXright, // [10] in 00000000001 in card: 6,7,8
              ][pip_idx];
              // Y coordinates share the same index as the X positions above.
              let y = [pipYtop, pipYtop, pipYtop, -68, -68, pipY10center,
                pipY78center, pipY78center, pipXcenter, pipXcenter, pipXcenter][pip_idx];

              // if a pip needs to be displayed on the card
              if (pip_char) {

                // Number 4 card gets extra top margin
                if (rank == 4) y += 30; // DANNY_DETAIL

                if /* Ace */(rank == 1) /* set 100% bigger pip */ {
                  x = y = -pipsize; // replacing [x, y] = [-pipsize, -pipsize];
                  pipsize *= 2;
                }

                pipsOnCardTop += SVG_use_symbol(
                    /* symbol ID*/ "suit",
                    /* width    */ 0,
                    /* height   */ pipsize,
                    /* x        */ x,
                    /* y        */ y,
                    /* transform */''
                ); // end if(pip_char!="0")
                // -------------------------------------------------------------- bottom mirrored pips
                if (pip_idx < 7) pipsOnCardBottom += SVG_use_symbol(
                    /* symbol ID*/ "suit",
                    /* width    */ 0,
                    /* height   */ pipsize,
                    /* x        */ x,
                    /* y        */ y,
                    /* transform */''
                );
              }
            }
          }


          // #endregion Corner rank and pip layout
          // ================================================================== start creating SVG output
          // ================================================================== start creating SVG output
          // #region create SVG output
          //! create SVG Data URI, xmlns required for use in IMG or CSS background
          // The component's optional template style contains SVG-root declarations, not selectors.
          // template is an observed ID setting; keep its DOM node in a separate property.
          this.templateElementContent = document.getElementById(template)?.content;
          // ================================================================== start creating SVG output
          let style = this.templateElementContent?.querySelector("style");

          let svgOutput = `<svg style="opacity:${opacity}" xmlns='http://www.w3.org/2000/svg' viewBox='-120 -167 240 334'>`
            // ---------------------------------------------------------------- add style from DOM template if available
            // + style?.outerHTML || "<style>svg{border:1px solid red}</style>"
            // .replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")
            // ---------------------------------------------------------------- draw outer border
            + SVG_rect(
              /* width */ 240 - borderwidth,
              /* height*/ 334 - borderwidth,
              /* radius*/ 12,
              /* attrs */ `stroke='${bordercolor}' fill='${cardcolor}' stroke-width='${borderwidth}'`
            )

            // ********************************************************************** drop shadow effect on suits/pips
            + `<filter id='Shadow'><feDropShadow dx='15' dy='15' stdDeviation='15'/></filter>`;

          // #region Card face and back
          // ********************************************************************** rank > 0
          if (rank) {
            // draw rank and suit on every card
            if (letters) {
              // ****************************************************************** user overruled letters
              //! user overruled courts letters with 'AJQK' - Ace, Jack , Queen , King : 'ABVK' 
              letters = letters.includes(",") ? letters.split(",") : [...letters];
              svgOutput += `<symbol id='rank' viewbox='${SVG_viewbox(500)}'>` +
                SVG_text([
                  letters.shift(),            // get Ace (first) letter 
                  2, 3, 4, 5, 6, 7, 8, 9, 10, // 2-10 ranks
                  ...letters,                 // remaining Jack,Queen,King letters 
                ][rank - 1],
                  /* x             */ 1,
                  /* y             */ 33,
                  /* stroke        */ "",
                  /* fill          */ suitcolors,
                  // ----------------------------------------------------------------
                  /* letterspacing */ -7,   //letterspacing 
                  /* textanchor    */ "left"//align //textanchor 
                ) +
                `</symbol>`;
            } else { //! no custom letters provided, use standard rank symbols 
              // ==================================================================== standard A-10,JQK - RANKS
              // add SVG for standard rank numbers/letters:
              svgOutput += SVG_symbol(
            /* symbolID */ "rank",
            /* viewbox  */ SVG_viewbox(555), // smaller value is larger size
            /* path RANK*/[
            // rank start at 1, not 0, so rank is the correct value
            /* 1 (Ace) */ "M-270 460h160m380 0H110m90-10L0-460-200 450m80-320H120",
            /* 2 (two) */ "M-225-225c-20-40 25-235 225-235S225-325 225-225c0 200-450 385-450 685H225V300",
            /* 3 (three)*/"M-260 300s30 160 230 160S250 350 250 150C250 0 200-120 0-120c-50 0-100 30-110 40L200-460H-250v140",
            /* 4 (four) */"M270 200H-300V175L150-460V460m100 0H50",
            /* 5 (five) */"M-255 285s35 175 235 175S255 320 255 120 100-200 0-200c-200 0-210 85-210 85l35-345H170",
            /* 6 (six) */ "M-250 100a250 250 0 01500 0V210a250 250 0 01-500 0V-210A250 250 0 010-460c150 0 180 60 200 85",
            /* 7 (seven)*/"M-90 460c0-360 225-660 355-920H-265v140",
            /* 8 (eight)*/"M-1-50a205 205 0 112 0H-1a255 255 0 102 0z",
            /* 9 (nine) */"M250-100a250 250 0 01-500 0V-210a250 250 0 01500 0V210A250 250 0 010 460c-150 0-180-60-200-85",
            /* 10 (ten) */"M-50 310a150 150 0 00300 0V-310a150 150 0 00-300 0V0Z" + "M-260-430V430",
            /* 11 (Jack)*/"M-250 220v30a100 100 0 00400 0V-460m100 0H50",
            /* 12 (Quee)*/"M-175 0V-285a175 175 0 01350 0V285a175 175 0 01-350 0Zm-85 100C90 100-40 460 260 460",
            /* 13 (King)*/"M-10-70 185 440m0-880-355 595m85 305H-285m0-920H-85m370 0H85m-270 0V460m470 0H85"
                ][rank - 1],
            /* attr     */ `stroke='${suitcolors}' fill='none' stroke-width='125'` // rank symbol stroke width thickness

                /* no symbol_uses */
              );
            } // end if (letters)
            // ==================================================================== add all 4 suits to each card - SUITS
            // so cards can have multiple suits and colors
            svgOutput += [0, 1, 2, 3].map(
              suitNr =>
                suitNr == suit
                  ? SVG_symbol(
              // id, viewbox, path, attr, symbol_uses
              /* symbolID */ "suit",
              /* viewbox  */ SVG_viewbox(suitsize), // larger value is smaller suit size
              /* path SUIT*/[
              /* 0 = Spades*/ "M0-500C-100-250-355-100-355 185a150 150 0 00300 0 10 10 0 0120 0c0 200-50 215-95 315H130C85 400 35 385 35 185a10 10 0 0120 0 150 150 0 00300 0C355-100 100-250 0-500",
              /* 1 = Hearts*/ "M0-300c0-100 100-200 200-200S400-400 400-250C400 0 0 400 0 500 0 400-400 0-400-250c0-150 100-250 200-250S0-400 0-300",
              /* 2 = Diamond*/"M-400 0C-350 0 0-450 0-500 0-450 350 0 400 0 350 0 0 450 0 500 0 450-350 0-400 0",
              /* 3 = Clubs*/   "M40 150a10 10 0 0120 0a210 210 0 1075-200a10 10 0 01-15-15a210 210 0 10-220 0a10 10 0 01-15 15a210 210 0 1075 200a10 10 0 0120 0c0 250 0 250-100 350H130C30 400 30 400 30 150"
                    ][suitNr], // SVG path for the suit symbol
              /* attr     */ `fill='${suitcolors}'`
                    /* no symbold_uses */
                  )
                  : ""
            ).join("") +
              // ==================================================================== draw rank and pips on card
              cardCorner_SuitRank +
              pipsOnCardTop +
              `<g transform='rotate(180)'>` + cardCorner_SuitRank + pipsOnCardBottom + `</g>`;
            // svgOutput += pips_labels_Array.join(""); // removed 2026
          } else {
            // =================================================================== card backside
            // card diamond shaped backside pattern in rect
            svgOutput +=
              `<pattern patternUnits='userSpaceOnUse' id='pattern' width='10' height='10'>` +
              `<path d='M5 0L10 5L5 10L0 5Z' fill='${backcolor}'/>` +
              `</pattern>` +
              SVG_rect( /* w */ 216, /* h */ 310, /* r */ 12, /* attrs  */ `fill='url(#pattern)'`) +
              // -------------------------------------------------------------------- back text
              // if (backtext)
              SVG_text(
                /* text          */ backtext,
                /* x             */ 0,
                /* y             */ 10,
                /* stroke        */ "",
                /* fill          */ backtextcolor,
                /* size          */ 40,
                /* letterspacing */ -2, //default letterspacing -7 
                /* textanchor    */ // default: middle
              );
          } // end card backside 00

          // #endregion Card face and back

          // #region Court artwork and decorations
          // ====================================================================== draw rank 11,12,13  Jack, Queen, King
          if (rank > 10) {

            // -------------------------------------------------------------------- JQK blue <rect>
            //! drawing the <rect> after all courts so it overlapses the edges of court drawings

            // -------------------------------------------------------------------- JQK courts
            // todo move to top:
            let twoUseSymbols_oneRotated = (...arg) => SVG_use_symbol(...arg) + SVG_use_symbol(...arg, "transform='rotate(180)'");

            // Minimal serves only 1 = Hearts suit
            let court_suitimage = 1; // Hearts
            if (cardPaths !== SVGpaths_onlyHeartsCourts) court_suitimage = suit; // REMOVE_IN_MINIMAL-VERSION

            // -------------------------------------------------------------------- Suit orientation
            // I altered.mirrored the orientation for some cards 
            // so the Suit inside a court is always displayed on the right
            // My default courtflip = "1000,0100,1111"
            // display 0 original orientation, or 1 mirrored orientation
            let courtflippedGroup = `<g ${~~(courtflip.split(",")[rank - 11][court_suitimage]) ? "transform='scale(-1,1)'" : ""}>`;
            svgOutput += courtflippedGroup;

            // -------------------------------------------------------------------- create <use> pips on courts
            let court_pip__size_x_y_rotate = (
              size, // pip size
              x, // x
              y, // y
              rotate = 0 // rotation in degrees
            ) =>
              // calls: SVG use_symbol = (symbolID, w, h, x, y, transform = "")
              ["suit", 0, size, x, y, `transform='rotate(${rotate})'`];
            // --------------------------------------------------------------------

            //! don't do svgOutput += [].map because the man function itself also does svgOutput += thisSymbol
            // save one let statement below: write each symbol directly to svgOutput.
            let court_symbols = [
              "gold", // gold //! set xo (>2 chars) to disable createing SVG
              "red", // red
              "blue", // blue
              "black", // black
              "detail", // details black
            ]
              .map((symbolId, idx) => {
                svgOutput += SVG_symbol(
            /* symbolID */ symbolId,
            /* viewbox  */ "0 0 1300 2000", // 2e3 is 1 byte more GZipped
            /* path     */ cardPaths[rank - 11][idx][court_suitimage],
                  /* attr */
                  idx < 4 // not DT-detail
                    ? `fill='${courtcolors[idx]}'`
                    : `stroke='${courtcolors[4]}' fill='none' stroke-width='${courtstroke}'`, //detail stroke-linecap='round' stroke-linejoin='round'
                  /* symbol_uses */
                  //add suit decorations in last symbol (in original SVG there was a sixt SVG symbol with more minor details)
                  idx < 4 // not DT-detail
                    ? []
                    : [
                      [
                        /*  JACK */
                        [ // SINGLE_COURT remove SPADES details, keep HEARTS at idx:1
                          /* JACK of SPADES at idx:0 */
                          //Spades on sleave  `rotate(${x})`
                          court_pip__size_x_y_rotate(90, 1016, -78, 33), // SINGLE_COURT
                          court_pip__size_x_y_rotate(100, 1010, 24, 33), // SINGLE_COURT
                          court_pip__size_x_y_rotate(100, 1004, 140, 33), // SINGLE_COURT
                          //extra 2 spades on sleave
                          court_pip__size_x_y_rotate(130, 332, 492), // SINGLE_COURT
                          court_pip__size_x_y_rotate(130, 334, 610), // SINGLE_COURT
                        ] // SINGLE_COURT remove SPADES details, keep HEARTS at idx:1
                        , [ // Keep the Hearts array opener when Spades is stripped.
                          /* JACK of HEARTS at idx:1 */
                          //2 pips in center on chest
                          court_pip__size_x_y_rotate(114, 520, 939),
                          // big pip on jack sleeve
                          court_pip__size_x_y_rotate(160, 370, 560, 30), // 

                          //on robe near hand
                          court_pip__size_x_y_rotate(100, 1100, 60, 30), // SINGLE_COURT
                          court_pip__size_x_y_rotate(100, 1100, 160, 30), // SINGLE_COURT
                          // small pip under axe on robe
                          court_pip__size_x_y_rotate(100, 440, 430, 30), // SINGLE_COURT
                        ]
                        , [ // SINGLE_COURT  remove diamonds & clubs at idx:2 & idx:3
                          /* JACK of DIAMONDS at idx:2 */
                          court_pip__size_x_y_rotate(200, 550, 903), // SINGLE_COURT
                          court_pip__size_x_y_rotate(200, 60, 903), // SINGLE_COURT
                          court_pip__size_x_y_rotate(50, 681, 631), // SINGLE_COURT
                        ]// SINGLE_COURT  remove diamonds & clubs
                        , [ // SINGLE_COURT  remove diamonds & clubs
                          /* JACK of CLUBS */
                          court_pip__size_x_y_rotate(100, 460, 680), // SINGLE_COURT
                          court_pip__size_x_y_rotate(100, 460, 800), // SINGLE_COURT
                          court_pip__size_x_y_rotate(140, 760, 580), // SINGLE_COURT
                        ], // SINGLE_COURT
                      ],
                      [
                        /*  QUEEN */
                        [ // SINGLE_COURT  remove diamonds & clubs
                          /* SPADES */
                          court_pip__size_x_y_rotate(130, 300, 1080, -33), // SINGLE_COURT
                          court_pip__size_x_y_rotate(140, 254, 1250, -33), // SINGLE_COURT
                          court_pip__size_x_y_rotate(200, 330, 1380, -33), // SINGLE_COURT
                        ] // SINGLE_COURT  remove diamonds & clubs
                        ,
                        [
                          /* HEARTS */
                          // suits_deco(70, 1208, 234, "rotate(20)"),
                          court_pip__size_x_y_rotate(80, 1140, 552, 10), // SINGLE_COURT
                          court_pip__size_x_y_rotate(80, 1155, 660, 11),
                          court_pip__size_x_y_rotate(85, 1240, 660, 17),
                          court_pip__size_x_y_rotate(95, 1310, 660, 23), // SINGLE_COURT
                        ]
                        , [// SINGLE_COURT  remove diamonds & clubs
                          /* DIAMONDS */
                          court_pip__size_x_y_rotate(200, 550, 903), // SINGLE_COURT
                          court_pip__size_x_y_rotate(180, 399, 420, 35), // SINGLE_COURT
                        ]// SINGLE_COURT  remove diamonds & clubs
                        , [// SINGLE_COURT  remove diamonds & clubs
                          /* CLUBS */
                          court_pip__size_x_y_rotate(150, 25, 1320, -45), // SINGLE_COURT
                          court_pip__size_x_y_rotate(150, 44, 1480, -45), // SINGLE_COURT
                        ],// SINGLE_COURT  remove diamonds & clubs
                      ],
                      [
                        /*  KING */
                        [ // SINGLE_COURT  remove diamonds & clubs
                          /* SPADES */
                          court_pip__size_x_y_rotate(100, 960, 250, 20), // SINGLE_COURT
                          court_pip__size_x_y_rotate(100, 955, 380, 20), // SINGLE_COURT
                          court_pip__size_x_y_rotate(100, 180, 820, -20), // SINGLE_COURT
                          court_pip__size_x_y_rotate(100, 200, 680, -20), // SINGLE_COURT
                        ] // SINGLE_COURT  remove diamonds & clubs
                        ,
                        [
                          /* HEARTS */
                          court_pip__size_x_y_rotate(100, 694, 870, -15),
                          court_pip__size_x_y_rotate(113, 932, 798, 0),
                          court_pip__size_x_y_rotate(100, 1280, 230, 35), // SINGLE_COURT
                        ]
                        , [// SINGLE_COURT  remove diamonds & clubs
                          /* DIAMONDS */
                          court_pip__size_x_y_rotate(200, 550, 903), // SINGLE_COURT
                          court_pip__size_x_y_rotate(130, 300, 760, -5), // SINGLE_COURT
                          court_pip__size_x_y_rotate(140, 90, 680, -20), // SINGLE_COURT
                        ]// SINGLE_COURT  remove diamonds & clubs
                        , [// SINGLE_COURT  remove diamonds & clubs
                          /* CLUBS */
                          court_pip__size_x_y_rotate(100, 1110, 10, 30), // SINGLE_COURT
                          court_pip__size_x_y_rotate(115, 1025, 420, 15), // SINGLE_COURT
                          court_pip__size_x_y_rotate(130, 823, 820), // SINGLE_COURT
                        ] // SINGLE_COURT  remove diamonds & clubs 
                      ],
                    ][rank - 11][court_suitimage] //add suit decoration when drawing the detail symbol
                ); // SVG symbol

                return twoUseSymbols_oneRotated( //position whole court symbol in card
                  /* symbolId */ symbolId,
                  /* x        */ 165,
                  /* y        */ 261,
                  /* rotation */ -82,
                  /* offset   */ -130
                );

              }).join(""); // end .map(symolId,idx)

            // ====================================================================
            // Add court symbols to the SVG output
            svgOutput += `<g id='court_symbols'>${court_symbols}</g>`;

            // My Initials on King of Hearts Suicide King
            if (/* King of Hearts*/ rank - 11 == 2 && court_suitimage == 1) {
              svgOutput += SVG_text(
                /* text          */ "DE",
                /* x             */ -45,
                /* y             */ 102,
                /* stroke        */ "",
                /* fill          */ "#44f", // #777 grey
                /* size          */ 7,
                /* letterspacing */ -1
                /* textanchor    */
              );
            }

            svgOutput += "</g>" // end original group

              + courtflippedGroup // open new <g transform="scale(-1,1)">

              // Large suits are 52 units wide: x=-82 mirrors to x=30 (-x - width).
              // Keep matching left/right offsets so loading full courts does not shift them.
              + twoUseSymbols_oneRotated(
              /* symbolID */ "suit",
              /* x        */ 0,
              /* y        */ 52,
              /* rotation below */
              /* offset   below */
              /* x positions for the court suit */[
                  /* in the minimal versions all 12 courts are displayed with the Hearts suit */
                  [      // =========================================== Jack SHDC
                    -85   // Jack of Spades   // SINGLE_COURT 
                    ,     // keep comma so Hearts is idx:1
                    35,   // Jack of Hearts 
                    35,   // Jack of Diamonds // SINGLE_COURT  
                    35,   // Jack of Clubs    // SINGLE_COURT
                  ],
                  [      // =========================================== Queen SHDC
                    35    // Queen of Spades  // SINGLE_COURT 
                    ,     // keep comma so Hearts is idx:1
                    -85,  // Queen of Hearts
                    35,   // Queen of Diamonds // SINGLE_COURT
                    35,   // Queen of Clubs    // SINGLE_COURT
                  ],
                  [      // =========================================== King SHDC
                    -85   // King of Spades   // SINGLE_COURT 
                    ,     // keep comma so Hearts is idx:1
                    -85,  // King of Hearts
                    -85,  // King of Diamonds // SINGLE_COURT
                    -85,  // King of Clubs    // SINGLE_COURT
                  ], // King SHDC
                ][rank - 11][court_suitimage],
              /* y */  -124 
              ) // end twoUseSymbols_oneRotated

              // EYES in Queen of Hearts, but not transformed
              // svgOutput += `<circle cy='-102' r='1.5' fill='#44f' cx='5'/>`;
              // svgOutput += `<circle cy='-102' r='1.5' fill='#44f' cx='-15' />`;
              
              + "</g>" // end court 
              // -------------------------------------------------------------------- JQK blue <rect>
              //! drawing the <rect> after all courts so it overlapses the edges of court drawings
              + SVG_rect( /* w */ 166, /* h */ 254, /* r */ 3,
                        /* attrs  */ `stroke='#44f' fill='none' stroke-width='3'` // todo courtborder
              )

          } // end if (rank > 10)

          // #endregion Court artwork and decorations

          //ACE of Spades decoration with company label name // todo add in minimal too
          if (!norank && rank == 1 && suit == 0)  // REMOVE_IN_MINIMAL-VERSION
            svgOutput += SVG_text(                // REMOVE_IN_MINIMAL-VERSION
                /* text          */ backtext,     // REMOVE_IN_MINIMAL-VERSION
                /* x             */ 1,            // REMOVE_IN_MINIMAL-VERSION
                /* y             */ 14,           // REMOVE_IN_MINIMAL-VERSION
                /* fill          */ "#fff",       // REMOVE_IN_MINIMAL-VERSION
                /* stroke        */ "#ddd",       // REMOVE_IN_MINIMAL-VERSION
                /* fontSize      */ 11,           // REMOVE_IN_MINIMAL-VERSION
                /* letterspacing */ 0,            // REMOVE_IN_MINIMAL-VERSION
                /* textanchor    */ "middle"      // REMOVE_IN_MINIMAL-VERSION
            );                                    // REMOVE_IN_MINIMAL-VERSION

          // ================================================================== end svgOutput
          // ================================================================== end svgOutput
          if (!isBack) svgOutput += (this.templateElementContent?.querySelector("svg")?.innerHTML || "");
          svgOutput += "</svg>";
          // #endregion create SVG output
          return `data:image/svg+xml,` + svgOutput.replace(/#/g, "%23"); // replace # make SVG work
          }; // end of cardSVG function

          // #region Create face and back IMG elements from SVG
          let createIMG = (src, side) => {
            let img = Object.assign(document.createElement("img"), { src, className: side });
            img.setAttribute("part", "image card-image " + side);
            return img;
          };
          let newcard = createIMG(cardSVG(rank), "face");
          this.alt = newcard.alt = this.ranks[rank] + " of " + this.suits[suit]        // alternative behavior for the card

          // the back only depends on these settings, so all cards with the same back share one data URI
          let backKey = [backcolor, backtext, backtextcolor, cardcolor, bordercolor, borderwidth, opacity].join("|");
          let backSrc = backCache.get(backKey);
          if (!backSrc) backCache.set(backKey, backSrc = cardSVG(0, 1));
          // #endregion Create face and back IMG elements from SVG

          // ------------------------------------------------------------------------
          // #region Replace old card if necessary
          // existing face IMG element (if any)
          let oldCard = this.IMG;
          // (this.shadowRoot || this).prepend(newcard);
          this.prepend(newcard);
          this.IMG = newcard;
          if (this.replace) {
            this.replaceWith(newcard);
          } else if (!this.BACK) {
            // first draw: add the back IMG once, flips never redraw it
            this.append(this.BACK = createIMG(backSrc, "back"));
            this.BACK.alt = "card back";
            // a face=0 default from the script URL has no attribute for CSS to match, so reflect it once
            if (~~face === 0 && !this.hasAttribute("face")) this.setAttribute("face", 0);
          } else if (this.BACK.getAttribute("src") !== backSrc) this.BACK.src = backSrc;
          if (!this.replace && oldCard) {
            // if old card exists, fade it out and remove it after a short delay
            // if (getComputedStyle(card).position == "static") // required
            if (!this.shadowRoot) this.style.position = "relative";
            Object.assign(oldCard.style, { // force old card to be absolutely positioned for fade out
              position: "absolute",
              top: 0,
              left: 0,
              transition: `opacity ${this.data.remove}ms`,
              opacity: 0
            });
            setTimeout(() => oldCard.remove(), this.data.remove); // fade out ms
          } // oldcard exists
          // #endregion
          // console.log("replace", this.replace, this.hasAttribute("replace"), this.svg, this.IMG);

        }; // end of draw Card function

        // #endregion Draw card

        // ======================================================================
        if (!this.shadowRoot) this.style.display = "inline-block";  // force display state
        // --------------------------------------------------------------------
        drawCard(); // the min attribute forces embedded Hearts courts inside drawCard
        // --------------------------------------------------------------------

        this.once();

      } // connectedCallback()

      // ======================================================================
      // ! ONCE for EACH <playing-card> instance
      once = () => {
        // set this.once to a no-op function after the first call
        this.once = () => { };
        // the first call will execute this function and then replace it with a no-op

        // Initialize page-defined behavior after the first image exists. Mark first,
        // because the script may set properties/state and synchronously redraw the card.
        let templateScript = this.templateElementContent?.querySelector("script");
        if (templateScript) new Function(templateScript.textContent).call(this);
        // --------------------------------------------------------------------
        customElements
          .whenDefined(fullComponentName)
          .then(Full => {
            this.drawCard(SVGpathsFull = Full.paths);
          });

        observeSharedStyles(this); // WITH_SHADOWDOM ensure shared styles are applied (no shared sheet in the minimal build)
        // ======================================================================
      };
      // ======================================================================
      constructor() { // WITH_SHADOWDOM
        super() // WITH_SHADOWDOM
          .attachShadow({ mode: "open" }) // WITH_SHADOWDOM
          .adoptedStyleSheets = [sharedStyleSheet]; // WITH_SHADOWDOM
        this.shadowRoot.innerHTML = `<slot></slot>`; // WITH_SHADOWDOM
      } // WITH_SHADOWDOM
      // ======================================================================
    } // end of class
  ); // end of customElements.define()
  // #endregion Custom element

  // ======================================================================
  function observeSharedStyles(element) {
    let elementName = element.localName;
    let observeStyle = () => {
      let template = document.querySelector(`template[id="${elementName}"]`);
      if (template) {
        let styles = template.content.querySelectorAll(`style[id*="adopt"]`);
        let updateSharedStyles = () => {
          let stylesText = Array.from(styles, style => style.textContent).join("\n");
          // console.log("Updating shared styles", element.is);
          sharedStyleSheet.replaceSync(stylesText);
        };
        styles.forEach(style => {
          if (!style.shared) {
            style.shared = true;
            new MutationObserver(updateSharedStyles).observe(style, {
              childList: true,
              characterData: true,
              subtree: true
            });
            //! CSSOM changes are NOT captured
            //! style.sheet.insertRule("div { color: green }");
            //! https://chatgpt.com/s/t_6aeb4a45b53c8191b16b1923daa7e463
          }
        });
        updateSharedStyles();
      }
    }
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", observeStyle, { once: true });
    else observeStyle();
  }
  // **************************************************************************
  // Install shared methods/accessors once per renderer registration. Existing cards
  // inherit them immediately; lifecycle hooks stay registered in the core class.
  customElements.whenDefined("playing-card-methods").then(Methods => {
    let {
      constructor, // remove constructor, keep only methods
      ...methods
    } = Object.getOwnPropertyDescriptors(Methods.prototype);
    Object.defineProperties(
      customElements.get(componentName).prototype,
      methods
    );
  });
  // **************************************************************************

  // **************************************************************************

})(); // end of IIFE

// Joker
{/* <path xmlns="http://www.w3.org/2000/svg" d="m 449.99996,868 q 73,-79 108,-148 35,-69 35,-116 0,-40 -22,-56 10,-50 32,-77.5 22,-27.5 47,-27.5 21,0 36.5,19.5 15.5,19.5 19.5,56.5 -29,7 -29,32 0,14 11,24.5 11,10.5 28,10.5 1,0 6,-1 h 5 q 19,-4 28.5,-14.5 9.5,-10.5 9.5,-23.5 0,-13 -8.5,-23 -8.5,-10 -22.5,-10 -5,0 -10,2 -3,-39 -26.5,-69 -23.5,-30 -57.5,-30 -26,0 -54.5,21.5 -28.5,21.5 -56.5,67.5 v -5 q -1,-3 -1,-5 0,-20 8.5,-44.5 8.5,-24.5 23,-47 14.5,-22.5 33.5,-37 19,-14.5 39,-14.5 28,0 52,28 -3,6 -3,12 0,11 8.5,19.5 8.5,8.5 20.5,8.5 20,0 29,-28 4,-10 4,-19 0,-13 -7.5,-21.5 -7.5,-8.5 -17.5,-8.5 -18,0 -26,22 -12,-15 -35,-25.5 -23,-10.5 -49,-10.5 -43,0 -79.5,33 -36.5,33 -54.5,107 6,-48 6,-85 0,-109 -55,-154 24,-7 24,-27 0,-23 -27,-23 -16,0 -36,10 -25,10 -25,28 0,11 8.5,19 8.5,8 22.5,8 9,0 19,-5 9,3 14.5,35 5.5,32 5.5,77 0,31 -3,62 -3,31 -9,54 -14,-73 -48.5,-106 -34.5,-33 -76.5,-33 -26,0 -49,10.5 -23,10.5 -35,25.5 -7,-22 -26,-22 -10,0 -17.5,8.5 -7.5,8.5 -7.5,21.5 0,9 4,19 9,28 30,28 11,0 19.5,-8.5 8.5,-8.5 8.5,-19.5 0,-6 -3,-12 24,-28 52,-28 20,0 39,14.5 19,14.5 33.5,37 14.5,22.5 23,47 8.5,24.5 8.5,44.5 0,2 -1,5 v 5 q -28,-46 -56.5,-67.5 -28.5,-21.5 -54.5,-21.5 -33,0 -57,30 -24,30 -27,69 -5,-2 -10,-2 -13,0 -22,10 -9,10 -9,23 0,13 9.5,23.5 9.5,10.5 28.5,14.5 h 6 q 4,1 5,1 17,0 28,-10.5 11,-10.5 11,-24.5 0,-25 -29,-32 4,-37 19.5,-56.5 15.5,-19.5 36.5,-19.5 25,0 47,27.5 22,27.5 32,77.5 -22,16 -22,56 0,48 35,116.5 35,68.5 106,147.5 z m 0,-14 q -20,-24 -40.5,-55 -20.5,-31 -38.5,-65 -18,-34 -29,-66 -11,-32 -11,-57 0,-29 16.5,-45 16.5,-16 51.5,-16 24,0 56,8 32,-8 56,-8 35,0 51,15.5 16,15.5 16,43.5 0,25 -12,57.5 -12,32.5 -31,66.5 -19,34 -41.5,65.5 -22.5,31.5 -43.5,55.5 z m 70,-158 q -32,56 -68,56 -35,0 -66,-54 10,47 27.5,72.5 17.5,25.5 38.5,25.5 19,0 37.5,-25.5 18.5,-25.5 30.5,-74.5 z m -83,-79 q -20,3 -32,3 -21,0 -34.5,-9 -13.5,-9 -19.5,-32 2,38 18,61 16,23 34,23 29,0 34,-46 z m 35,0 q 5,46 34,46 19,0 34.5,-22.5 15.5,-22.5 17.5,-61.5 -6,23 -19.5,32 -13.5,9 -34.5,9 -12,0 -32,-3 z" /> */ }

