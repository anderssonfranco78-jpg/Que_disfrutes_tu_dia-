# Milestone 2 Implementation Changes

## Summary of Modifications

Milestone 2 enhances the Birthday Cake & Candle experience with Web Audio API microphone blow detection, discrete fallback button, ambient "lights-off" darkening, ember cooldown & multi-puff smoke visual effects, dual gold/rose cake glow, continuous 3D epic confetti rain, and Web Audio API bug fixes as identified by Challenger 1 M2.

### 1. `index.html`
- **Lights-Off Overlay**: Added `<div class="lights-off-overlay" id="lightsOffOverlay" aria-hidden="true"></div>` directly inside `.app`.
- **Enhanced Cake Structure**:
  - Added pedestal glow pool `<div class="cake-aura" id="cakeAura" aria-hidden="true"></div>`.
  - Replaced single `<i class="candle"></i>` with `<div class="candle-assembly" id="candleAssembly">` containing `.candle-stem`, `.candle-wick`, `.candle-ember`, `.candle-flame`, and `.smoke-container` with 3 distinct `.smoke-puff` elements.
  - Added floating cake sparkles `<div class="cake-sparkles" id="cakeSparkles">` containing 5 sparkle elements (`.cake-sparkle--1` to `--5`).
- **Microphone Status Indicator**:
  - Added `<div class="mic-status" id="micStatus" aria-live="polite">` with `#micStatusIcon` and `#micStatusText` inside `.cake-wish__copy`.
- **Fallback Button**:
  - Enhanced `#blowButton` text to `"Soplar vela 💨"`.

### 2. `style.css`
- **Global Darkness Overlay & UI Dimming**:
  - Styled `.lights-off-overlay` with a smooth radial dark gradient (`rgba(26, 4, 18, 0.88)` to `rgba(8, 1, 6, 0.96)`) and 1.4s opacity transition.
  - Added `.is-lights-off` ambient dimming rule for non-cake UI elements (`.wishes-heading`, `.wish-arena`, `.back-button`, `.sound-button`) with opacity blur.
  - Elevated `#cakeWish` card (`z-index: 30`) with frosted glass backdrop filter and warm gold box-shadow halo under `.is-lights-off`.
- **Mic Status Indicator**:
  - Styled `.mic-status`, `.mic-status.is-listening` with `@keyframes mic-pulse`, and `.mic-status.is-denied`.
- **Candle Assembly & Extinguish Animations**:
  - Styled `.candle-assembly`, `.candle-stem`, `.candle-wick`, `.candle-ember`, and `.candle-flame`.
  - Implemented `@keyframes flame-extinguish` (wobble, scale down, slide up fade out over 400ms).
  - Implemented `@keyframes ember-cooldown` (glowing orange-red ember fading out to charcoal over 1.6s).
  - Implemented `@keyframes smoke-puff-rise` for `.smoke-puff--1`, `--2`, `--3` (staggered expansion, horizontal drift wave, and blur dispersion over 1.6s–2.0s).
- **Magical Cake Glow & Sparkles**:
  - Styled `.cake-aura` with radial gold/rose gradient and `@keyframes aura-pulse`.
  - Styled `.celebration-cake.is-glowing .cake__image` with dual gold/rose drop-shadow shimmer (`@keyframes cake-shimmer`).
  - Styled `.cake-sparkles` and 5 floating sparkle stars with `@keyframes sparkle-float` (ascent, rotation, pop scale, and twinkle).

### 3. `script.js` - Web Audio API Bug Fixes (Challenger 1 M2)
- **AudioContext Suspended State Fix**: Added `if (micAudioContext.state === "suspended") { await micAudioContext.resume(); }` immediately after `micAudioContext` creation in `initMicrophoneBlowDetection` to ensure the audio context resumes if initially suspended by browser autoplay policies.
- **Async Race Condition & Stream Leak Fix**: Added `if (candleBlown) { micStream.getTracks().forEach(track => track.stop()); micStream = null; return; }` immediately after `await navigator.mediaDevices.getUserMedia(...)` in `initMicrophoneBlowDetection` to immediately stop audio tracks and prevent stream leaks if the user extinguished the candle during the permission prompt.
- **FFT Bin 0 Skip & Frequency Bounds Fix**: Modified `startMicAnalysisLoop()` to skip bin 0 (`for (let i = 1; i < sampleBins; i++)`), expand bin sampling to bin 24 (`Math.min(25, micDataArray.length)`), and calculate `avgEnergy` across bins 1..24 to avoid low-frequency DC offset noise while capturing mid-frequency blowing turbulence.
- **Retained `is-denied` Class Fix**: Modified `extinguishCandle()` to remove both `is-listening` and `is-denied` classes from `#micStatus` (`micStatus.classList.remove("is-listening", "is-denied")`) so denied state styles are correctly cleared upon candle extinction.
