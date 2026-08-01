# Implementation Strategy: Milestone 2 (Cake & Candle Web Audio API & Fallback)

## Overview
Milestone 2 adds the Web Audio API microphone blow detection feature to extinguish the birthday candle, accompanied by a discrete fallback button ("Soplar vela 💨"), global darkening ("lights off"), a glowing cake effect, and an epic celebration confetti rain.

---

## 1. Architectural Components & State Flow

```
[Balloon 6 Popped] ---> [Unlock Cake Section & Scroll Into View]
                                   |
              +--------------------+--------------------+
              |                                         |
     [Web Audio API Mic Input]                 [Fallback Blow Button]
  (getUserMedia -> AnalyserNode)               (Click Event Listener)
              |                                         |
    (RMS / FFT Blow Threshold)                          |
              |                                         |
              +--------------------+--------------------+
                                   |
                      [extinguishCandle(source)]
                                   |
   +-------------------------------+-------------------------------+
   |                               |                               |
[Candle Flame Off]       [Lights Off Overlay]             [Cake Spotlight Glow]
   |                               |                               |
   +-------------------------------+-------------------------------+
                                   |
                      [Epic Confetti Rain Burst]
                                   |
                       [Show Wish Fulfilled UI]
```

---

## 2. Detailed HTML Changes (`index.html`)

In `index.html`, locate the `#cakeWish` section (lines 138-150):

```html
<div class="cake-wish is-locked" id="cakeWish">
  <div class="celebration-cake" id="celebrationCake" aria-hidden="true">
    <img src="assets/images/cake.svg" alt="Pastel de cumpleaños" class="cake__image">
    <i class="candle"></i>
  </div>
  <div class="cake-wish__copy">
    <p class="eyebrow">Un último deseo</p>
    <h3>Pide tu deseo</h3>

    <!-- Mic Status Indicator -->
    <div class="mic-status" id="micStatus" aria-live="polite">
      <span class="mic-status__icon" id="micStatusIcon" aria-hidden="true">🎙️</span>
      <span class="mic-status__text" id="micStatusText">Soplale al micrófono o presiona el botón</span>
    </div>

    <button class="celebrate-button" id="blowButton" type="button">Soplar vela 💨</button>
    <p class="wish-fulfilled" id="wishFulfilled" role="status" hidden>¡Que se cumpla tu deseo! ✨</p>
  </div>
</div>
```

---

## 3. Detailed CSS Changes (`style.css`)

### A. Global Darkening ("Lights Off" Mode)
Add rules for `body.lights-off` to dim the ambient background and highlight the cake:
```css
/* Lights Off Darkening Overlay */
body.lights-off {
  background: #0a0206 !important;
  transition: background 1.2s ease;
}
body.lights-off .app {
  background: radial-gradient(circle at 50% 60%, rgba(255, 190, 110, 0.18), rgba(8, 2, 6, 0.96) 72%);
}
body.lights-off .scene--wishes {
  background: transparent !important;
}
body.lights-off .wishes-heading,
body.lights-off .wish-arena,
body.lights-off .sound-button,
body.lights-off .back-button {
  opacity: 0.2;
  filter: brightness(0.4) blur(1px);
  transition: opacity 1.2s ease, filter 1.2s ease;
  pointer-events: none;
}
```

### B. Cake Glow & Spotlight Effect
Enhance `.celebration-cake.is-blown` to emit a magical spotlight glow when extinguished:
```css
.celebration-cake {
  transition: transform 0.45s var(--ease-out), filter 0.8s ease;
}
.celebration-cake.is-blown {
  transform: scale(1.08);
  filter: drop-shadow(0 0 45px rgba(255, 215, 120, 0.85)) drop-shadow(0 16px 32px rgba(0,0,0,0.7));
}
```

### C. Mic Status Indicator Styles
```css
.mic-status {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding: 6px 12px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.25);
  font: 600 0.76rem/1.2 system-ui, sans-serif;
  color: var(--wine-dark);
  transition: all 0.3s ease;
}
.mic-status.is-listening .mic-status__icon {
  animation: mic-pulse 1.2s ease-in-out infinite alternate;
}
.mic-status.is-denied {
  opacity: 0.75;
  background: rgba(116, 26, 50, 0.1);
}
@keyframes mic-pulse {
  0% { transform: scale(1); opacity: 0.8; }
  100% { transform: scale(1.25); opacity: 1; filter: drop-shadow(0 0 6px var(--gold)); }
}
```

---

## 4. Detailed JavaScript Logic (`script.js`)

### State Variables
```javascript
let micStream = null;
let micAudioContext = null;
let micAnalyser = null;
let micDataArray = null;
let micFrameId = 0;
let candleBlown = false;
let blowConsecutiveFrames = 0;
const BLOW_RMS_THRESHOLD = 45; // RMS threshold in 0-255 byte domain
const REQUIRED_BLOW_FRAMES = 5; // Sustained frame count to avoid false triggers
```

### A. Microphone Initialization & Fallback Handler
```javascript
async function initMicrophoneBlowDetection() {
  if (candleBlown || micStream) return;

  const micStatusIcon = document.getElementById("micStatusIcon");
  const micStatusText = document.getElementById("micStatusText");
  const micStatus = document.getElementById("micStatus");

  // Check Web API support & secure context / local file restrictions
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setMicFallbackState("Sopla con el botón 💨 (Micrófono no soportado)");
    return;
  }

  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    micAudioContext = new AudioCtx();
    micAnalyser = micAudioContext.createAnalyser();
    micAnalyser.fftSize = 256;
    micAnalyser.smoothingTimeConstant = 0.3; // Fast reaction time for blow detection

    const micSource = micAudioContext.createMediaStreamSource(micStream);
    micSource.connect(micAnalyser);
    micDataArray = new Uint8Array(micAnalyser.frequencyBinCount);

    if (micStatus) micStatus.classList.add("is-listening");
    if (micStatusText) micStatusText.textContent = "¡Micrófono activo! Sopla fuerte a la pantalla 💨";
    
    startMicAnalysisLoop();
  } catch (err) {
    console.warn("Microphone access denied or failed:", err);
    setMicFallbackState("Sopla con el botón 💨");
  }
}

function setMicFallbackState(message) {
  const micStatus = document.getElementById("micStatus");
  const micStatusText = document.getElementById("micStatusText");
  const micStatusIcon = document.getElementById("micStatusIcon");

  if (micStatus) {
    micStatus.classList.remove("is-listening");
    micStatus.classList.add("is-denied");
  }
  if (micStatusText) micStatusText.textContent = message;
  if (micStatusIcon) micStatusIcon.textContent = "💨";
}
```

### B. Audio Blow Analysis Loop (RMS Calculation)
```javascript
function startMicAnalysisLoop() {
  if (candleBlown || !micAnalyser) return;

  micAnalyser.getByteFrequencyData(micDataArray);

  // Focus on low-to-mid frequency bins where blowing produces turbulence noise
  let sumSquares = 0;
  const binCount = micDataArray.length;
  for (let i = 0; i < binCount; i++) {
    sumSquares += micDataArray[i] * micDataArray[i];
  }
  const rms = Math.sqrt(sumSquares / binCount);

  if (rms > BLOW_RMS_THRESHOLD) {
    blowConsecutiveFrames++;
    if (blowConsecutiveFrames >= REQUIRED_BLOW_FRAMES) {
      extinguishCandle("mic");
      return;
    }
  } else {
    blowConsecutiveFrames = Math.max(0, blowConsecutiveFrames - 1);
  }

  micFrameId = requestAnimationFrame(startMicAnalysisLoop);
}
```

### C. Unified Extinguish Candle Handler (`extinguishCandle`)
```javascript
function extinguishCandle(source = "button") {
  if (candleBlown) return;
  candleBlown = true;

  // 1. Stop audio loop & release mic stream
  if (micFrameId) cancelAnimationFrame(micFrameId);
  if (micStream) {
    micStream.getTracks().forEach(track => track.stop());
    micStream = null;
  }
  if (micAudioContext && micAudioContext.state !== "closed") {
    micAudioContext.close().catch(() => {});
  }

  // 2. Extinguish flame & update cake visual state
  const cake = document.getElementById("celebrationCake");
  if (cake) cake.classList.add("is-blown");

  // 3. Global Darkening ("Lights Off")
  document.body.classList.add("lights-off");

  // 4. Update Button & Status
  const button = document.getElementById("blowButton");
  if (button) {
    button.disabled = true;
    button.textContent = "¡Deseo pedido! ✨";
  }

  const micStatusText = document.getElementById("micStatusText");
  if (micStatusText) {
    micStatusText.textContent = source === "mic" ? "¡Soplaste la vela! 🎉" : "¡Vela apagada! 🎉";
  }

  const fulfilledMessage = document.getElementById("wishFulfilled");
  if (fulfilledMessage) {
    fulfilledMessage.hidden = false;
    requestAnimationFrame(() => fulfilledMessage.classList.add("is-visible"));
  }

  // 5. Epic Confetti Rain Burst
  launchConfetti(null, null, {
    count: reduceMotion ? 60 : 180,
    colors: ["#ffd700", "#d7a65d", "#ff69b4", "#ffffff", "#8d2342", "#c7bfd4"]
  });

  // Second confetti burst after 400ms for continuous rain feel
  setTimeout(() => {
    launchConfetti(null, null, {
      count: reduceMotion ? 40 : 120,
      colors: ["#ffffff", "#ffd700", "#f4bfd0"]
    });
  }, 400);
}
```

### D. Triggering Microphone Access
Hook `initMicrophoneBlowDetection()` into:
1. `unlockCakeSection()` when the 6th balloon is popped.
2. `goTo("wishes")` if cake is already unlocked.

---

## 5. Verification Checklist for Implementer

1. **Permission Granted**: Mic listening active -> blow into mic -> candle flame disappears, lights go off, cake glows, double confetti burst triggers, text updates to "¡Soplaste la vela! 🎉".
2. **Permission Denied / Protocol Restricted (`file://`)**: Indicator transitions discreetly to "Sopla con el botón 💨", manual button click cleanly extinguishes candle with identical lights-off and confetti effects.
3. **Resource Cleanup**: Mic stream tracks stopped (`track.stop()`) and `AudioContext` closed upon extinguishing candle.
