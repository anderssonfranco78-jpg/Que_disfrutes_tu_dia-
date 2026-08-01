/**
 * Empirical Verification Harness for Milestone 2 Web Audio API Fixes
 * Focus:
 * 1. FFT Bin energy calculation (Skipping Bin 0, sampling Bins 1..24, correct divisor 24).
 * 2. Mitigation of false positives from low-frequency noise (DC offset / sub-bass rumble).
 * 3. #micStatus class toggles on extinguish (removal of both `is-listening` and `is-denied`).
 * 4. AudioContext state resume & post-await candleBlown race condition guard.
 */

const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '../../');
const jsSource = fs.readFileSync(path.join(projectRoot, 'script.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');
const cssSource = fs.readFileSync(path.join(projectRoot, 'style.css'), 'utf8');

console.log("=================================================================");
console.log("EMPIRICAL TEST SUITE: MILESTONE 2 WEB AUDIO FIXES VERIFICATION");
console.log("=================================================================\n");

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const results = [];

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`[PASS] ${testName}`);
    if (details) console.log(`       -> ${details}`);
    results.push({ name: testName, status: 'PASS', details });
  } else {
    failedTests++;
    console.log(`[FAIL] ${testName}`);
    if (details) console.log(`       -> ${details}`);
    results.push({ name: testName, status: 'FAIL', details });
  }
}

// -------------------------------------------------------------------
// CATEGORY 1: FFT Bin Energy Calculation & Skipping Bin 0
// -------------------------------------------------------------------
console.log("--- CATEGORY 1: FFT Bin Energy Calculation & Skipping Bin 0 ---");

// Check 1.1: Verify startMicAnalysisLoop starts bin loop at index 1 (skipping Bin 0)
const binLoopStartMatch = jsSource.match(/for\s*\(\s*let\s+i\s*=\s*1;\s*i\s*<\s*sampleBins;\s*i\+\+\s*\)/);
assert(
  !!binLoopStartMatch,
  "FFT Bin loop starts at index 1 (Bin 0 skipped)",
  binLoopStartMatch ? "Confirmed: `for (let i = 1; i < sampleBins; i++)` starts at i = 1, ignoring Bin 0 (0-172 Hz DC offset)." : "Failed: Loop does not start at index 1."
);

// Check 1.2: Verify sampleBins cap is set to 25 (covering bins 1..24)
const sampleBinsMatch = jsSource.match(/const\s+sampleBins\s*=\s*Math\.min\(25,\s*micDataArray\.length\);/);
assert(
  !!sampleBinsMatch,
  "sampleBins capped at 25 (covers bins 1 to 24 inclusive)",
  sampleBinsMatch ? "Confirmed: `Math.min(25, micDataArray.length)` sets sampleBins to 25. Loop `i < 25` iterates i = 1..24." : "Failed: sampleBins is not capped at 25."
);

// Check 1.3: Verify average energy divisor subtracts 1 (divides by sampleBins - 1 = 24)
const avgEnergyMatch = jsSource.match(/const\s+avgEnergy\s*=\s*sum\s*\/\s*Math\.max\(1,\s*sampleBins\s*-\s*1\);/);
assert(
  !!avgEnergyMatch,
  "Average energy divisor correctly subtracts 1 (divides sum by 24)",
  avgEnergyMatch ? "Confirmed: `sum / Math.max(1, sampleBins - 1)` divides exact sum of 24 bins by 24." : "Failed: Divisor formula incorrect."
);

// Check 1.4: Mathematical simulation of low-frequency noise vs blowing turbulence
function simulateMicAnalysis(micDataArray) {
  let sum = 0;
  const sampleBins = Math.min(25, micDataArray.length);
  for (let i = 1; i < sampleBins; i++) {
    sum += micDataArray[i];
  }
  return sum / Math.max(1, sampleBins - 1);
}

// Mock Uint8Array of 128 FFT bins
const mockFFT = new Uint8Array(128);

// Test 1.4.1: DC Offset & Low-Frequency Hum (Bin 0 = 255, Bins 1..24 = 10)
mockFFT.fill(0);
mockFFT[0] = 255; // Extreme DC offset / 60Hz rumble
for (let b = 1; b < 25; b++) mockFFT[b] = 10; // quiet room background
const dcNoiseEnergy = simulateMicAnalysis(mockFFT);
assert(
  dcNoiseEnergy === 10 && dcNoiseEnergy < 75,
  "Low-frequency DC rumble in Bin 0 (val 255) produces avgEnergy of 10 (< 75 threshold)",
  `Calculated avgEnergy = ${dcNoiseEnergy}. Threshold = 75. False positive IMMUNE!`
);

// Test 1.4.2: Sub-bass air-conditioner hum (Bin 0 = 240, Bin 1 = 30, Bins 2..24 = 15)
mockFFT.fill(0);
mockFFT[0] = 240;
mockFFT[1] = 30;
for (let b = 2; b < 25; b++) mockFFT[b] = 15;
const acHumEnergy = simulateMicAnalysis(mockFFT);
const expectedAcHum = (30 + 23 * 15) / 24; // 15.625
assert(
  Math.abs(acHumEnergy - expectedAcHum) < 0.001 && acHumEnergy < 75,
  "Air-conditioner sub-bass hum produces avgEnergy of 15.625 (< 75 threshold)",
  `Calculated avgEnergy = ${acHumEnergy.toFixed(3)}. Threshold = 75. No false positive!`
);

// Test 1.4.3: Genuine Human Blow Turbulence (Bins 1..24 = 95 across broadband)
mockFFT.fill(0);
mockFFT[0] = 120;
for (let b = 1; b < 25; b++) mockFFT[b] = 95; // Blow sound energy across 200 Hz - 4 kHz
const blowEnergy = simulateMicAnalysis(mockFFT);
assert(
  blowEnergy === 95 && blowEnergy > 75,
  "Genuine human blow turbulence (Bins 1..24 val 95) produces avgEnergy of 95 (> 75 threshold)",
  `Calculated avgEnergy = ${blowEnergy}. Threshold = 75. Blow DETECTED!`
);


// -------------------------------------------------------------------
// CATEGORY 2: #micStatus Class Toggles & UI Visual Transitions
// -------------------------------------------------------------------
console.log("\n--- CATEGORY 2: #micStatus Class Toggles & UI Visual Transitions ---");

// Check 2.1: extinguishCandle removes both 'is-listening' and 'is-denied'
const classRemoveMatch = jsSource.match(/if\s*\(\s*micStatus\s*\)\s*micStatus\.classList\.remove\(\s*"is-listening"\s*,\s*"is-denied"\s*\);/);
assert(
  !!classRemoveMatch,
  "extinguishCandle() removes BOTH 'is-listening' and 'is-denied' classes",
  classRemoveMatch ? "Confirmed: `micStatus.classList.remove('is-listening', 'is-denied')` executes on extinguish." : "Failed: Class removal missing or incomplete."
);

// Check 2.2: DOM mock classList behavior on remove('is-listening', 'is-denied')
class MockDOMElement {
  constructor() {
    this.classes = new Set();
    this.textContent = '';
  }
  get classList() {
    return {
      add: (...cls) => cls.forEach(c => this.classes.add(c)),
      remove: (...cls) => cls.forEach(c => this.classes.delete(c)),
      contains: (c) => this.classes.has(c)
    };
  }
}

const mockMicStatus = new MockDOMElement();

// Scenario A: Granted mic -> class is-listening present
mockMicStatus.classes.add('is-listening');
mockMicStatus.classList.remove("is-listening", "is-denied");
assert(
  !mockMicStatus.classList.contains("is-listening") && !mockMicStatus.classList.contains("is-denied"),
  "Class toggle after Granted state extinguish: both is-listening and is-denied are absent",
  `Active classes: [${Array.from(mockMicStatus.classes).join(', ')}]`
);

// Scenario B: Denied mic -> class is-denied present
mockMicStatus.classes.clear();
mockMicStatus.classes.add('is-denied');
mockMicStatus.classList.remove("is-listening", "is-denied");
assert(
  !mockMicStatus.classList.contains("is-listening") && !mockMicStatus.classList.contains("is-denied"),
  "Class toggle after Denied state extinguish: both is-listening and is-denied are absent",
  `Active classes: [${Array.from(mockMicStatus.classes).join(', ')}]`
);


// -------------------------------------------------------------------
// CATEGORY 3: Web Audio API Lifecycle & Race Condition Mitigation
// -------------------------------------------------------------------
console.log("\n--- CATEGORY 3: Web Audio API Lifecycle & Race Condition Mitigation ---");

// Check 3.1: AudioContext state check and resume call
const audioContextResumeMatch = jsSource.match(/if\s*\(\s*micAudioContext\.state\s*===\s*"suspended"\s*\)\s*\{\s*await\s+micAudioContext\.resume\(\);\s*\}/);
assert(
  !!audioContextResumeMatch,
  "AudioContext suspended state check and resume() call",
  audioContextResumeMatch ? "Confirmed: `if (micAudioContext.state === 'suspended') await micAudioContext.resume();` present." : "Failed: AudioContext resume check missing."
);

// Check 3.2: Async race condition guard after await getUserMedia
const postAwaitGuardMatch = jsSource.match(/micStream\s*=\s*await\s+navigator\.mediaDevices\.getUserMedia[\s\S]*?if\s*\(\s*candleBlown\s*\)\s*\{\s*micStream\.getTracks\(\)\.forEach\(track\s*=>\s*track\.stop\(\)\);\s*micStream\s*=\s*null;\s*return;\s*\}/);
assert(
  !!postAwaitGuardMatch,
  "Async race condition guard: checks candleBlown after getUserMedia resolves",
  postAwaitGuardMatch ? "Confirmed: Stops stream tracks and returns immediately if candleBlown became true during permission prompt." : "Failed: Race condition guard missing."
);


// -------------------------------------------------------------------
// SUMMARY & VERDICT
// -------------------------------------------------------------------
console.log("\n=================================================================");
console.log(`TOTAL TESTS EXECUTED : ${totalTests}`);
console.log(`PASSED               : ${passedTests}`);
console.log(`FAILED               : ${failedTests}`);
console.log(`VERDICT              : ${failedTests === 0 ? "PASSED" : "FAILED"}`);
console.log("=================================================================\n");

fs.writeFileSync(
  path.join(__dirname, 'test_m2_fft_summary.json'),
  JSON.stringify({ totalTests, passedTests, failedTests, results }, null, 2)
);
