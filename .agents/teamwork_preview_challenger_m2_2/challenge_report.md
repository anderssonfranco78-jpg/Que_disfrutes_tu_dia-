# CHALLENGE REPORT — Milestone 2 Iteration 2 (Web Audio API & Async Race Conditions)

## Challenge Summary

**Overall risk assessment**: CRITICAL (A high-severity async race condition defect was uncovered in `script.js` during Web Audio API initialization).

**Verdict**: **FAILED**

---

## Technical Stress-Testing & Challenge Analysis

### 1. Fallback Button Clicked While `getUserMedia` Promise is Pending

- **Assumption challenged**: If the user clicks the fallback button (`#blowButton`) while `navigator.mediaDevices.getUserMedia()` is waiting for browser permissions or user input, the resolved stream might leak or overwrite the blown candle state.
- **Attack Scenario**:
  1. `initMicrophoneBlowDetection()` is invoked, setting `isMicSetupPending = true`.
  2. `getUserMedia()` returns a pending promise.
  3. User clicks `#blowButton` (`extinguishCandle("button")`). `candleBlown` becomes `true`, UI updates to `"¡Vela apagada! 🎉"`, button disabled.
  4. `getUserMedia()` resolves with a live `MediaStream`.
- **Empirical Test Results**:
  - Line 458 checks `if (candleBlown)` immediately after `await navigator.mediaDevices.getUserMedia()`.
  - When true, it stops all tracks (`track.stop()`), resets `micStream = null`, and returns early.
  - UI remains in `"¡Vela apagada! 🎉"` state, and stream resources are cleanly released.
  - **Verdict**: **[PASS]**

---

### 2. Fallback Button Clicked While `micAudioContext.resume()` Promise is Pending

- **Assumption challenged**: All async pause points in `initMicrophoneBlowDetection()` are guarded against user state changes (`candleBlown`).
- **Attack Scenario**:
  1. `initMicrophoneBlowDetection()` is invoked.
  2. `getUserMedia()` resolves immediately with a live `MediaStream`.
  3. Code checks line 458 (`if (candleBlown)` -> `false`).
  4. Code instantiates `micAudioContext = new AudioContextClass()`. Since context is suspended by default in modern browsers, line 465 executes: `await micAudioContext.resume();`.
  5. WHILE `micAudioContext.resume()` is in-flight / suspended, the user clicks `#blowButton` (`extinguishCandle("button")`).
  6. `extinguishCandle()` sets `candleBlown = true`, stops `micStream` tracks, sets `micStream = null`, closes `micAudioContext`, and sets `micStatusText` to `"¡Vela apagada! 🎉"`.
  7. `micAudioContext.resume()` NOW resolves.
  8. Code resumes execution at line 468 **WITHOUT checking `if (candleBlown)`**.
- **Empirical Test Results**:
  - Line 472 calls `micAudioContext.createMediaStreamSource(micStream)` where `micStream` was set to `null` by `extinguishCandle()`.
  - **Exception**: Throws `TypeError: Failed to execute 'createMediaStreamSource' on 'BaseAudioContext': parameter 1 is not of type 'MediaStream'`.
  - **DOM UI Corruption**: Before/during exception handling, lines 476-481 execute:
    - `micStatus.classList.add("is-listening")`
    - `micStatusIcon.textContent = "🎙️"`
    - `micStatusText.textContent = "¡Micrófono activo! Sopla fuerte a la pantalla 💨"`
  - Result: The DOM UI is corrupted, displaying `"¡Micrófono activo!..."` and `"🎙️"` on a cake whose candle was already blown and extinguished!
  - **Verdict**: **[FAIL - CRITICAL REGRESSION]**

---

### 3. Re-entry Race Conditions (`initMicrophoneBlowDetection` Invocations)

- **Assumption challenged**: Rapid scene transitions or balloon pops calling `initMicrophoneBlowDetection()` repeatedly could create multiple `AudioContext` instances or duplicate `getUserMedia()` permission prompts.
- **Attack Scenario**:
  1. User pops all 6 balloons in rapid succession, triggering multiple events.
  2. Scene switches to `wishes` repeatedly while `getUserMedia()` is pending.
- **Empirical Test Results**:
  - Line 444 guards entry with `if (candleBlown || micStream || isMicSetupPending) return;`.
  - `isMicSetupPending = true` is set synchronously at line 455 before entering `try`.
  - `isMicSetupPending = false` is cleared strictly in `finally` at line 492.
  - All duplicate invocations during setup return early immediately.
  - Once active, `micStream !== null` blocks duplicate setups.
  - **Verdict**: **[PASS]**

---

### 4. Audio Stream Track & AudioContext Teardown / Resource Leak

- **Assumption challenged**: Calling `extinguishCandle()` closes audio hardware resources and prevents memory/listener leaks.
- **Attack Scenario**:
  1. Extinguishing candle via mic threshold blow.
  2. Extinguishing candle via fallback button while mic is active.
- **Empirical Test Results**:
  - In normal active mic state, `extinguishCandle()` calls `cancelAnimationFrame(micFrameId)`, iterates tracks calling `track.stop()`, sets `micStream = null`, and invokes `micAudioContext.close()`. **[PASS]**
  - However, in Race Condition 2 (clicking fallback during `micAudioContext.resume()`), `createMediaStreamSource` fails on a closed context, and state desynchronization occurs. **[FAIL]**

---

## Detailed Failure Mode & Reproduction Code

### Unresolved Bug in `script.js` (lines 463-483)

```javascript
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      micAudioContext = new AudioContextClass();
      if (micAudioContext.state === "suspended") {
        await micAudioContext.resume(); // <--- ASYNC PAUSE POINT
      }
      // MISSING GUARD HERE: if (candleBlown) { ... cleanup & return; }
      micAnalyser = micAudioContext.createAnalyser();
      micAnalyser.fftSize = 256;
      micAnalyser.smoothingTimeConstant = 0.3;

      const micSource = micAudioContext.createMediaStreamSource(micStream); // <--- THROWS TYPEERROR (micStream is null)
      micSource.connect(micAnalyser);
      micDataArray = new Uint8Array(micAnalyser.frequencyBinCount);

      if (micStatus) {
        micStatus.classList.remove("is-denied");
        micStatus.classList.add("is-listening");
      }
      if (micStatusIcon) micStatusIcon.textContent = "🎙️";
      if (micStatusText) micStatusText.textContent = "¡Micrófono activo! Sopla fuerte a la pantalla 💨"; // <--- CORRUPTS DOM UI

      startMicAnalysisLoop();
```

---

## Required Mitigation / Code Patch

To make `initMicrophoneBlowDetection()` completely bulletproof against all async race conditions, a secondary `if (candleBlown)` guard must be placed immediately after `await micAudioContext.resume()`:

```javascript
      if (micAudioContext.state === "suspended") {
        await micAudioContext.resume();
      }
      if (candleBlown) {
        if (micStream) {
          micStream.getTracks().forEach(track => track.stop());
          micStream = null;
        }
        if (micAudioContext && micAudioContext.state !== "closed") {
          micAudioContext.close().catch(() => {});
        }
        return;
      }
```

---

## Verdict

**VERDICT: FAILED**

While `getUserMedia()` pending fallback and re-entry guards are correctly implemented, the async pause point at `micAudioContext.resume()` lacks a `candleBlown` guard, resulting in unhandled `TypeError` exceptions and severe DOM UI corruption when the fallback button is clicked during context resumption.
