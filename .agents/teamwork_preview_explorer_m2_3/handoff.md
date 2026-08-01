# Milestone 2 Investigation Handoff Report

## 1. Observation

Direct code examination of project files (`script.js`, `style.css`, `index.html`, `PROJECT.md`) revealed the following baseline state:

1. **Confetti Function in `script.js` (lines 437–519)**:
   ```javascript
   function launchConfetti(originX, originY, options = {}) {
     ...
     const targetX = isExplosion ? originX : innerWidth / 2;
     const targetY = isExplosion ? originY : innerHeight * 0.66;
     const count = options.count || (reduceMotion ? (isExplosion ? 25 : 36) : (isExplosion ? 55 : 105));
     ...
   ```
   - Standard execution uses a single radial burst of 105 particles from screen center-bottom (`innerWidth / 2`, `innerHeight * 0.66`).
   - Particles move upwards (`vy = -7 to -19`) and fall offscreen within 2–3 seconds. No top-down continuous rain stream or 3D fluttering physics exists.

2. **Web Audio Analysis in `script.js` (lines 131–154, 195–218)**:
   ```javascript
   function setupAudioAnalysis() {
     ...
     audioSource = audioContext.createMediaElementSource(music);
     audioSource.connect(analyser);
     ...
   }
   ```
   - `AudioContext` and `AnalyserNode` are currently attached ONLY to background music `<audio id="backgroundMusic">`.
   - Zero implementation of `navigator.mediaDevices.getUserMedia({ audio: true })` exists in the codebase for microphone input audio analysis.

3. **Candle Blow Handler in `script.js` (lines 425–435)**:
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
   - Direct click handler on `#blowButton` triggers immediate `is-blown` class on cake, shows fulfilled message, and launches single-burst `launchConfetti()`.

4. **Cake Styles in `style.css` (lines 444–504)**:
   - `#celebrationCake.is-blown` applies `flame-out` animation to flame and `smoke` animation to wick.
   - There are no CSS definitions for `.lights-off` (global viewport darkening overlay) or `.is-glowing` (cake spotlight halo).

---

## 2. Logic Chain

1. **Observation 1** shows that `launchConfetti()` is restricted to point bursts. To satisfy Milestone 2's requirement of a "massive, dense, and prolonged confetti rain across top of viewport", a specialized `launchConfettiRain()` continuous emission engine must be created that spawns particles from `y: -30px` across `x: 0..innerWidth` continuously over a 5.5-second duration with 3D rotation (`rotationX`, `rotationY`).
2. **Observation 2** shows that current audio analysis only tracks background music. To fulfill the Mic blow detection requirement, `navigator.mediaDevices.getUserMedia({ audio: true })` must be instantiated when the cake section is unlocked, analyzing low-frequency energy bins (20–250 Hz) via an `AnalyserNode` to detect wind blow bursts.
3. **Observation 3 & 4** show that candle blowing currently executes an instantaneous flame extinguish without atmospheric lighting or orchestrated timing. A unified `extinguishCandleSequence()` function must be constructed to sequence: Extinguish flame (0ms) -> Lights Off darkening (200ms) -> Cake spotlight glow (350ms) -> Wish fulfilled text (500ms) -> Prolonged confetti rain (600ms).
4. Therefore, the implementation plan detailed in `analysis.md` addresses all core requirements and architectural gaps cleanly without breaking existing Milestone 1 balloon mechanics.

---

## 3. Caveats

- **Browser Audio Permissions**: Mobile Safari and Chrome on iOS require user interaction before opening `AudioContext` or requesting microphone permissions. The mic listener should be initiated upon user interaction (e.g. when popping balloons or tapping the blow section) and must fail gracefully to the fallback button `#blowButton` if permission is denied.
- **`file://` Protocol Limitations**: `getUserMedia` requires a secure context (`https://` or `localhost`). Testing microphone functionality requires serving via a local server (e.g. `npx serve` or Python `http.server`).

---

## 4. Conclusion

Milestone 2 requires four primary implementation tasks:
1. **Refactor/Add Confetti Rain Engine**: Implement `launchConfettiRain()` in `script.js` featuring top-spawning, 3D paper rotation, high density (capped at ~450 particles), and 5.5-second continuous emission.
2. **Implement Web Audio Mic Blow Detection**: Implement `initMicBlowDetection()` using `navigator.mediaDevices.getUserMedia` and low-frequency FFT analysis with automatic stream cleanup.
3. **Add CSS Darkening & Glow**: Add `.scene--wishes.lights-off` and `.celebration-cake.is-glowing` in `style.css`.
4. **Unify Orchestrated Sequence**: Unify mic blow detection and `#blowButton` click to trigger a timed sequence: flame out -> lights off -> cake glow -> wish text -> epic confetti rain.

Detailed strategy and pseudo-code are documented in `analysis.md`.

---

## 5. Verification Method

To independently verify the implementation once complete:

1. **Static Inspection**:
   - Inspect `script.js` to ensure `launchConfettiRain`, `initMicBlowDetection`, and `extinguishCandleSequence` are defined.
   - Inspect `style.css` to confirm `.scene--wishes.lights-off` and `.celebration-cake.is-glowing` exist.

2. **Functional / Manual Verification**:
   - Start local HTTP server: `python -m http.server 8000` or `npx serve`.
   - Open browser at `http://localhost:8000/#wishes`.
   - Pop 6 balloons to unlock the cake section.
   - Test Mic blow: Blow into microphone -> verify candle flame extinguishes, background darkens, cake glows, and confetti rain falls from top of viewport for ~5.5s.
   - Test Fallback: Block mic permission -> click `#blowButton` -> verify identical extinguish, darkening, cake glow, and confetti rain sequence occurs.
