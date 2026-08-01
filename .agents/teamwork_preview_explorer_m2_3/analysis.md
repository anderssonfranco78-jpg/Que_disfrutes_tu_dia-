# Milestone 2 Technical Analysis: Cake & Candle Massive Confetti Rain & Integration

## 1. Executive Summary
Milestone 2 aims to transform the culmination of the surprise experience into an enchanting, interactive moment. When the user extinguishes the candle—either by blowing into their device's microphone or clicking the fallback button—the application must seamlessly execute a synchronized sequence:
1. **Extinguish Candle Flame**: Extinguish flame animation (`.is-blown` class on `#celebrationCake`) and emit realistic rising smoke.
2. **Lights-Off Global Darkening**: Smoothly darken the ambient viewport to create a romantic, nighttime candlelight atmosphere.
3. **Cake Spotlight Glow**: Illuminate the birthday cake with a warm radial glowing halo.
4. **Massive, Dense & Prolonged Confetti Rain**: Launch a continuous, high-density stream of fluttering confetti particles falling gracefully from the top of the viewport for 5–6 seconds.
5. **Fulfilled Wish Message**: Fade in the celebratory message ("¡Que se cumpla! ✨").

---

## 2. Current Implementation Assessment

### 2.1 Canvas Confetti System (`script.js` lines 437–519)
- **Current Behavior**:
  - `launchConfetti(originX, originY, options)` creates a single-frame radial burst from a single coordinate point (defaults to screen center `innerWidth / 2`, `innerHeight * 0.66`).
  - Spawns ~105 particles all at once (`count = 105`).
  - Particles move upward initially (`vy = -7 to -19`), then fall due to gravity.
  - Life cycle: 180–240 frames (~3–4 seconds). Once particles leave the screen or exceed `maxLife`, they are deleted. The animation loop stops when `activeConfettiPieces.length === 0`.
- **Gaps for Milestone 2**:
  - Spawns as a single point burst instead of top-viewport rain.
  - Short duration (~2–3s) and low particle count for a "massive rain" effect.
  - Basic 2D rectangular rendering; lacks 3D tumbling (flip around X/Y axes), sway, wave emission, and variety in shapes (circles, ribbons, hearts).

### 2.2 Microphone Blow Detection (`script.js` lines 131–154)
- **Current Behavior**:
  - `setupAudioAnalysis()` creates an `AudioContext` and `AnalyserNode` connected exclusively to the HTML5 `<audio id="backgroundMusic">` element.
  - Used solely for pulsating balloon scale effects (`sampleAudioEnergy()`).
  - No `navigator.mediaDevices.getUserMedia({ audio: true })` call exists to capture microphone audio input.
- **Gaps for Milestone 2**:
  - Complete absence of microphone audio stream capture.
  - No low-frequency audio energy threshold detector for wind/blow detection.
  - No stream lifecycle management (requesting mic permissions, handling denials, closing media streams post-extinguish).

### 2.3 Visual Sequence & Darkening (`style.css` lines 444–504)
- **Current Behavior**:
  - `#celebrationCake.is-blown` triggers scale animation (`scale(1.04)`), flame fade (`flame-out`), and smoke puff (`smoke`).
  - `#wishFulfilled` turns visible via opacity transition.
- **Gaps for Milestone 2**:
  - No `.lights-off` CSS overlay or backdrop darkening effect.
  - No radial spotlight or glowing halo effect on `#celebrationCake`.
  - Sequential orchestration is missing: candle extinguish, darkening, cake glow, and confetti rain occur instantaneously or not at all.

---

## 3. Technical Strategy & Architecture

### 3.1 Module A: High-Density Prolonged Confetti Rain Engine

To achieve an epic, prolonged confetti rain that maintains 60 FPS performance across desktop and mobile, the confetti engine must be refactored to support continuous top-emission with 3D physics.

#### Physics & Rendering Enhancements
- **Top Emission Spawning**: Particles spawn across the full width of the screen above the top fold (`x: 0` to `innerWidth`, `y: -30px` to `-10px`).
- **3D Tumbling & Flutter**:
  - `rotationX`: Pitch rotation angle incremented by `spinX`.
  - `rotationY`: Yaw rotation angle incremented by `spinY`.
  - Sway: Horizontal drift calculated with sinusoids `x += vx + Math.sin(life * 0.08 + phase) * wobble`.
  - Render transform: `context.scale(Math.cos(piece.rotationX), Math.sin(piece.rotationY))` for realistic 3D paper flipping.
- **Particle Shapes**:
  - Rectangles (classic foil strips).
  - Circles/Dots (glitter sparkles).
  - Mini Hearts (`♥` or custom SVG path rendering).
- **Continuous Emitter Loop**:
  - Maintain an emission window of 5,000 ms – 6,000 ms.
  - Emit 8–15 new particles per animation frame during the active emission period until a density cap (~400 active particles) is reached.
  - Particles float down gracefully at `vy: 1.8 to 4.2 px/frame` with light air resistance (`gravity: 0.05 to 0.12`).
- **Color Palette**:
  - Deep Wine (`#741a32`), Soft Rose (`#f4bfd0`), Blush (`#fff1f5`), Warm Gold (`#d7a65d`), Lilac (`#c7bfd4`), Metallic Gold (`#ffd700`), Champagne (`#fadb7f`).

#### Function Signature Proposal
```javascript
function launchConfettiRain(options = {}) {
  const durationMs = options.durationMs || 5500;
  const maxParticles = reduceMotion ? 80 : (options.maxParticles || 450);
  const spawnRate = reduceMotion ? 2 : 12; // particles per frame
  // Continuous frame loop until duration expires and all active particles exit screen
}
```

---

### 3.2 Module B: Web Audio API Microphone Blow Listener & Fallback Integration

#### Microphone Stream Capture & Analysis
1. **Permission & Initialization**:
   - Call `navigator.mediaDevices.getUserMedia({ audio: true })` when the Cake section unlocks (`unlockCakeSection()`) or when user enters the Wishes scene.
   - Create `MicAudioContext`, `MediaStreamAudioSourceNode`, and `AnalyserNode` with `fftSize = 512`.
2. **Frequency Bin Analysis for Blow Detection**:
   - Blowing into a microphone produces turbulent, high-amplitude low-frequency noise (typically 20 Hz – 250 Hz).
   - Sample frequency bins 0 through 8 (low frequencies) and calculate average energy:
     ```javascript
     analyser.getByteFrequencyData(dataArray);
     let lowFreqSum = 0;
     for (let i = 0; i < 8; i++) lowFreqSum += dataArray[i];
     let blowEnergy = lowFreqSum / 8 / 255;
     ```
   - Trigger blow action when `blowEnergy > THRESHOLD` (e.g., `0.65`) for 3 consecutive analysis frames (~50ms) to filter out brief clicks or speech peaks.
3. **Stream Lifecycle & Cleanup**:
   - Once candle is blown (or user navigates away from `scene--wishes`), stop all audio tracks (`track.stop()`) and close the mic `AudioContext` to release device resources and privacy indicators.
4. **Fallback Mechanism**:
   - Keep `#blowButton` fully functional at all times. Clicking the button immediately executes the extinguish sequence regardless of mic status.
   - If mic access is denied, unsupported (e.g. unsecure context HTTP), or fails, update hint text: `"Presiona el botón para soplar 🎂"`.

---

### 3.3 Module C: Visual Sequence & Darkening Orchestration

#### CSS Specification
1. **Global Darkening (`.lights-off`)**:
   ```css
   .scene--wishes.lights-off {
     background-color: #1a0812 !important;
     background-image: radial-gradient(circle at 50% 60%, rgba(217, 87, 125, 0.15), rgba(15, 3, 9, 0.92)) !important;
     transition: background-color 1.2s ease, background-image 1.2s ease;
   }
   ```
2. **Cake Spotlight Glow (`.is-glowing`)**:
   ```css
   .celebrationCake.is-glowing {
     animation: cake-glow-pulse 2.5s ease-in-out infinite alternate;
   }

   @keyframes cake-glow-pulse {
     0% { filter: drop-shadow(0 0 25px rgba(255, 203, 110, 0.75)) drop-shadow(0 14px 25px rgba(0, 0, 0, 0.5)); }
     100% { filter: drop-shadow(0 0 50px rgba(255, 215, 130, 0.95)) drop-shadow(0 18px 35px rgba(0, 0, 0, 0.7)); }
   }
   ```

#### Timeline Breakdown (Extinguish Sequence)
| Time Offset | Action / Effect |
|-------------|-----------------|
| `0 ms`      | Mic blow detected OR `#blowButton` clicked. Disable button, change text to `"Listo ♥"`. Stop mic stream. |
| `50 ms`     | Add `.is-blown` to `#celebrationCake` (candle flame extinguishes, smoke rises). |
| `200 ms`    | Add `.lights-off` class to `.scene--wishes` (background darkens smoothly). |
| `350 ms`    | Add `.is-glowing` class to `#celebrationCake` (warm radial spotlight activates). |
| `500 ms`    | Make `#wishFulfilled` visible ("¡Que se cumpla! ✨" fades in). |
| `600 ms`    | Trigger `launchConfettiRain({ durationMs: 5500 })` (epic top-down confetti rain begins). |

---

## 4. Architectural File Impact Summary

| File | Proposed Changes |
|------|------------------|
| `index.html` | Add accessible helper text or status indicator for mic/blow status if desired. Ensure `#cakeWish` and `#celebrationCake` structure supports glowing. |
| `style.css` | Add `.scene--wishes.lights-off`, `.celebration-cake.is-glowing`, `@keyframes cake-glow-pulse`, enhanced confetti z-index rules. |
| `script.js` | Refactor/extend confetti engine with `launchConfettiRain()`, implement Web Audio API `getUserMedia` blow detection, assemble orchestrated `extinguishCandleSequence()`. |

---

## 5. Summary of Recommended Implementation Steps for Worker

1. **Implement `launchConfettiRain` in `script.js`**:
   - Add top-spawning, 3D rotating, fluttering particle rain logic with density capping and 5.5-second duration.
2. **Implement Mic Blow Detection in `script.js`**:
   - Create audio analyser for `getUserMedia` stream targeting low frequencies (20-250 Hz).
   - Handle permission states and device cleanup.
3. **Add CSS Darkening and Glow Styles in `style.css`**:
   - Define `.lights-off` for `.scene--wishes` and `.is-glowing` for `#celebrationCake`.
4. **Wire Orchestrated Sequence**:
   - Connect mic blow trigger and `#blowButton` click to unified `extinguishCandleSequence()`.
5. **Verify Edge Cases**:
   - Test fallback button when mic permission is denied.
   - Test continuous 60 FPS performance on mobile layout.
