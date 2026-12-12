// Shared behavior provider. No <playing-card-methods> element needs to be inserted.
// playing-card.js copies these descriptors onto each registered card prototype.
if (!customElements.get("playing-card-methods")) {
  customElements.define("playing-card-methods", class extends HTMLElement {
    // #region Face presentation
    get face() { return String(this.getAttribute("face") ?? this.data?.face ?? 1) === "0" ? 0 : 1; }
    set face(value) { this.setAttribute("face", value); }

    /**
     * Turn the card over: flip() toggles, flip(true) = face up, flip(false) = face down.
     * Only the face attribute changes; the flip stylesheet in playing-card.js rotates
     * the face and back IMG, so nothing is redrawn.
     */
    flip(up = !this.face) {
      this.face = up ? 1 : 0;
      return this; // allow chaining
    }
    // #endregion Face presentation
  });
}
