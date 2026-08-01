## 2026-08-01T03:35:28Z

Fix the bugs in `script.js` identified during the M2 gate re-evaluation:
1. Stream Leak & Hardware Mic Lock on Post-`getUserMedia` Failures: In `initMicrophoneBlowDetection()`, inside the `catch (err)` block, stop `micStream` tracks (`if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }`).
2. Denied Mic Permission Overwrites Extinguished Candle UI State: In `setMicFallbackState()`, add `if (candleBlown) return;` at the very beginning to prevent overwriting the victory UI state.
3. Re-entry Race Condition During Pending `getUserMedia`: Add a module-level variable `let isMicSetupPending = false;`. At the start of `initMicrophoneBlowDetection()`, `if (isMicSetupPending) return;`. Then set `isMicSetupPending = true;` before `getUserMedia()` and reset it to `false` in both the success path and the `finally` / `catch` blocks.

Test `script.js` to ensure syntax is valid and deliver a handoff report when complete.

## 2026-08-01T03:39:58Z

Add a secondary `if (candleBlown) return;` guard immediately after `await micAudioContext.resume();` in `initMicrophoneBlowDetection()` inside `script.js`. This fixes a critical async race condition where clicking the fallback button while `resume()` is pending corrupts the UI and throws a TypeError. Test the script syntax and provide a handoff report.
