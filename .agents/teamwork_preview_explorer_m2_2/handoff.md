# Handoff Report: Milestone 2 — Cake & Candle Lights Off & Glow Visuals

## 1. Observation

- **File Paths Inspected**:
  - `index.html` (Lines 13-15, 138-149)
  - `style.css` (Lines 460-498)
  - `script.js` (Lines 425-435)
  - `assets/images/cake.svg` (Lines 107-126)

- **Observed HTML Structure (`index.html` lines 138-142)**:
  ```html
  <div class="celebration-cake" id="celebrationCake" aria-hidden="true">
    <img src="assets/images/cake.svg" alt="Pastel de cumpleaños" class="cake__image">
    <i class="candle"></i>
  </div>
  ```

- **Observed CSS Styling (`style.css` lines 460-495)**:
  ```css
  .candle::before {
    content: "";
    position: absolute;
    left: 50%;
    top: -18px;
    width: 14px;
    height: 22px;
    transform: translateX(-50%);
    border-radius: 70% 30% 60% 40%;
    background: #ffc25b;
    box-shadow: 0 0 22px #ffcb6e, 0 0 10px #ff9900;
    animation: flame 1.1s ease-in-out infinite alternate;
  }
  .celebration-cake.is-blown .candle::before { animation: flame-out .38s ease-out forwards; }
  .celebration-cake.is-blown .candle::after {
    content: "";
    position: absolute;
    left: 50%;
    top: -24px;
    width: 8px;
    height: 18px;
    border-radius: 50%;
    border: 2px solid rgba(90,75,85,.55);
    border-bottom: 0;
    animation: smoke 1.5s ease-out forwards;
  }
  ```

- **Observed JS Logic (`script.js` lines 425-435)**:
  ```javascript
  function blowCandle() {
    const button = document.getElementById("blowButton");
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = "Listo ♥";
    document.getElementById("celebrationCake").classList.add("is-blown");
    const fulfilledMessage = document.getElementById("wishFulfilled");
    fulfilledMessage.hidden = false;
    requestAnimationFrame(() => fulfilledMessage.classList.add("is-visible"));
    launchConfetti();
  }
  ```

- **Absence Observations**:
  1. No global darkness overlay (`.lights-off-overlay` or `.is-lights-off`) exists in `index.html` or `style.css`.
  2. No candle wick element (`.candle-wick`) or ember element (`.candle-ember`) exists.
  3. No cake aura layer (`.cake-aura`), body drop-shadow shimmer, or floating sparkles (`.cake-sparkles`) exist.

---

## 2. Logic Chain

1. **Premise 1 (From Observation 1 & 2)**: The current `.candle` relies on basic `::before` and `::after` pseudo-elements. `.candle::after` is rendered as a thin single loop (`border: 2px solid...`), which creates an unrealistic smoke line instead of atmospheric smoke puffs.
2. **Premise 2 (From Observation 3)**: `blowCandle()` in `script.js` currently only toggles `.is-blown` on `#celebrationCake`, which triggers a basic flame fade and scale `1.04` without background dimming or magical cake illumination.
3. **Reasoning Step 1**: To achieve an impressive extinguishing flame effect (Scope Item 1), the DOM structure of `#celebrationCake` must be upgraded to include explicit wick, ember tip, flame, and a multi-span smoke puff container (`.smoke-container`).
4. **Reasoning Step 2**: To implement global "Lights Off" darkening (Scope Item 2), a fixed background overlay `.lights-off-overlay` must be added to `index.html`, controlled by an `.is-lights-off` class on the `#app` container. Elevating `#cakeWish` to `z-index: 30` while dimming background elements creates a dramatic, romantic dark-room focus.
5. **Reasoning Step 3**: To achieve magical cake lighting (Scope Item 3), adding a `.cake-aura` radial glow element, multi-layered CSS `drop-shadow` filters on `.cake__image`, and 5 floating star sparkles (`.cake-sparkle`) produces a enchanted birthday visual effect when the candle is blown.
6. **Conclusion**: Implementation of the provided diffs in `analysis.md` will satisfy all 3 objectives of Milestone 2 Visual Effects with zero disruption to existing balloon or letter functionalities.

---

## 3. Caveats

- **Scope Boundary**: Web Audio microphone frequency threshold detection and permission handling are owned by Explorer 1. Epic prolonged confetti rain is owned by Explorer 3. Explorer 2 focuses strictly on visual DOM/CSS/JS extinguish, lights-off overlay, and cake glow effects.
- **Assumptions**: Assumes the browser supports standard CSS transitions, CSS radial gradients, and CSS drop-shadow filters (supported across all modern desktop/mobile browsers).
- **Reduced Motion**: If `prefers-reduced-motion` is active, smoke puff drift and sparkle floating animations should gracefully reduce motion while retaining static glow visibility.

---

## 4. Conclusion

The visual design and code strategy for Milestone 2 (Cake & Candle Lights Off & Glow Visuals) is complete. Complete HTML, CSS, and JS code diff proposals are documented in `c:/Users/ander/OneDrive/Documentos/Codex/sorpresa-romantica/.agents/teamwork_preview_explorer_m2_2/analysis.md`. The Worker can directly apply these diffs.

---

## 5. Verification Method

1. **File Inspection**:
   - Inspect `index.html` to confirm `.lights-off-overlay` is added under `.app`, and `#celebrationCake` contains `.candle-assembly` and `.cake-sparkles`.
   - Inspect `style.css` to confirm `.lights-off-overlay`, `@keyframes flame-extinguish`, `@keyframes ember-cooldown`, `@keyframes smoke-puff-rise`, `.cake-aura`, and `@keyframes sparkle-float` are present.
   - Inspect `script.js` to confirm `blowCandle()` triggers `app.classList.add("is-lights-off")` and `celebrationCake.classList.add("is-glowing")`.

2. **Visual & Interaction Verification**:
   - Open `index.html` in browser.
   - Click balloons until cake unlocks.
   - Click "Soplar 🎂" button.
   - Verify flame flickers and vanishes, wick ember glows red-orange before fading out, 3 smoke puffs rise and blur into the air.
   - Verify screen darkens smoothly into romantic midnight darkness (`.is-lights-off`).
   - Verify cake glows with golden radial halo (`.cake-aura`), body shimmer, and floating sparkles.
