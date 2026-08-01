/**
 * Empirical Verification Harness for Milestone 2 (Web Audio API & Fallback)
 * Project: sorpresa-romantica
 */

const fs = require('fs');
const path = require('path');

// Read source files
const projectRoot = path.resolve(__dirname, '../../');
const htmlSource = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');
const cssSource = fs.readFileSync(path.join(projectRoot, 'style.css'), 'utf8');
const jsSource = fs.readFileSync(path.join(projectRoot, 'script.js'), 'utf8');

console.log("=== EMPIRICAL TEST SUITE: MILESTONE 2 WEB AUDIO & FALLBACK ===");

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const testResults = [];

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`[PASS] ${testName}`);
    testResults.push({ name: testName, status: 'PASS', details });
  } else {
    failedTests++;
    console.log(`[FAIL] ${testName}`);
    if (details) console.log(`       Details: ${details}`);
    testResults.push({ name: testName, status: 'FAIL', details });
  }
}

// ----------------------------------------------------
// TEST 1: Code Structure & AST Analysis of Web Audio API & AudioContext
// ----------------------------------------------------

console.log("\n--- Category 1: AudioContext Lifecycle & Mic Initialization ---");

// Check 1.1: Is micAudioContext.resume() called in initMicrophoneBlowDetection or startMicAnalysisLoop?
const hasMicAudioContextResume = /micAudioContext\.resume\s*\(/i.test(jsSource);
assert(
  hasMicAudioContextResume,
  "Mic AudioContext resume check",
  hasMicAudioContextResume
    ? "micAudioContext.resume() is present."
    : "CRITICAL FINDING: micAudioContext is initialized without calling .resume() or checking if state === 'suspended'. When AudioContext starts suspended (browser autoplay policy), micAnalyser.getByteFrequencyData returns zeros, rendering blow detection non-functional!"
);

// Check 1.2: Is candleBlown checked AFTER getUserMedia resolves in initMicrophoneBlowDetection?
// Let's analyze lines between getUserMedia and startMicAnalysisLoop in initMicrophoneBlowDetection
const initMicMatch = jsSource.match(/async\s+function\s+initMicrophoneBlowDetection[\s\S]*?catch/);
let hasPostAwaitCandleCheck = false;
if (initMicMatch) {
  const code = initMicMatch[0];
  const postAwait = code.split(/await\s+navigator\.mediaDevices\.getUserMedia/)[1] || '';
  hasPostAwaitCandleCheck = /if\s*\(\s*candleBlown\s*\)/.test(postAwait);
}
assert(
  hasPostAwaitCandleCheck,
  "Post-await candleBlown guard check in initMicrophoneBlowDetection",
  hasPostAwaitCandleCheck
    ? "candleBlown check exists after await getUserMedia."
    : "CRITICAL FINDING: Race condition detected! If user clicks blowButton while getUserMedia is pending, candleBlown becomes true. When getUserMedia finishes, initMicrophoneBlowDetection resumes WITHOUT checking candleBlown, re-enabling mic analysis, keeping stream open, and overwriting blown UI state!"
);

// Check 1.3: Track cleanup in extinguishCandle
const extinguishMatch = jsSource.match(/function\s+extinguishCandle[\s\S]*?}/);
let stopsTracks = false;
let closesContext = false;
if (extinguishMatch) {
  const code = extinguishMatch[0];
  stopsTracks = /track\.stop\(\)/.test(code);
  closesContext = /micAudioContext\.close\(\)/.test(code);
}
assert(
  stopsTracks && closesContext,
  "Microphone stream tracks stop and AudioContext close on extinguish",
  `stopsTracks=${stopsTracks}, closesContext=${closesContext}`
);

// Check 1.4: FFT Bins calculation & frequency range
const binSampleMatch = jsSource.match(/const\s+sampleBins\s*=\s*Math\.min\((\d+),\s*micDataArray\.length\)/);
const binCount = binSampleMatch ? parseInt(binSampleMatch[1], 10) : 0;
const startsFromZero = /for\s*\(\s*let\s+i\s*=\s*0;\s*i\s*<\s*sampleBins;\s*i\+\+\s*\)/.test(jsSource);
assert(
  startsFromZero && binCount > 0,
  "FFT Bin Sampling Loop Analysis",
  `Bin loop starts at i=0 (DC offset bin included), sampling ${binCount} bins. Including Bin 0 makes blow detection susceptible to DC rumble/background mains hum.`
);

// ----------------------------------------------------
// TEST 2: Discrete Fallback Button (#blowButton) Behavior
// ----------------------------------------------------

console.log("\n--- Category 2: Discrete Fallback Button (#blowButton) ---");

// Check 2.1: Element presence in HTML
const hasBlowButton = /<button[^>]*id="blowButton"[^>]*>/.test(htmlSource);
assert(hasBlowButton, "#blowButton presence in index.html", "Element exists in DOM structure.");

// Check 2.2: Event listener attached in JS
const hasBlowButtonListener = /document\.getElementById\("blowButton"\)\.addEventListener\("click",\s*blowCandle\)/.test(jsSource);
assert(hasBlowButtonListener, "#blowButton click event listener binding", "EventListener registered.");

// Check 2.3: Button state disabled on blow
const disablesButton = /button\.disabled\s*=\s*true;/.test(jsSource);
const updatesButtonText = /button\.textContent\s*=\s*"¡Deseo pedido! ✨"/.test(jsSource);
assert(
  disablesButton && updatesButtonText,
  "#blowButton disabling and label change on extinguish",
  `disablesButton=${disablesButton}, updatesButtonText=${updatesButtonText}`
);

// Check 2.4: file:// protocol check in Web Audio music vs mic
const fileProtocolMusicCheck = /window\.location\.protocol\s*===\s*"file:"/.test(jsSource);
assert(
  fileProtocolMusicCheck,
  "file:// protocol check for background music Web Audio API",
  "Music Web Audio context bypasses CORS issue on file:// protocol."
);

// ----------------------------------------------------
// TEST 3: Mic Status Feedback Indicator (#micStatus) & State Transitions
// ----------------------------------------------------

console.log("\n--- Category 3: Mic Status Indicator (#micStatus) State Transitions ---");

// Check 3.1: Element presence in HTML
const hasMicStatus = /id="micStatus"/.test(htmlSource);
const hasMicStatusIcon = /id="micStatusIcon"/.test(htmlSource);
const hasMicStatusText = /id="micStatusText"/.test(htmlSource);
assert(hasMicStatus && hasMicStatusIcon && hasMicStatusText, "#micStatus DOM structure", `status=${hasMicStatus}, icon=${hasMicStatusIcon}, text=${hasMicStatusText}`);

// Check 3.2: Removal of is-denied class on extinguishCandle
let removesIsDeniedOnExtinguish = false;
if (extinguishMatch) {
  removesIsDeniedOnExtinguish = /micStatus\.classList\.remove\([^)]*is-denied[^)]*\)/.test(extinguishMatch[0]);
}
assert(
  removesIsDeniedOnExtinguish,
  "Removal of 'is-denied' CSS class when candle is extinguished",
  removesIsDeniedOnExtinguish
    ? "is-denied class is removed."
    : "MINOR FINDING: extinguishCandle removes 'is-listening' but leaves 'is-denied' class intact if mic was previously denied, keeping the red denied status background active after extinguishing."
);

// Summary of empirical findings
console.log("\n====================================================");
console.log(`TOTAL TESTS: ${totalTests}`);
console.log(`PASSED: ${passedTests}`);
console.log(`FAILED: ${failedTests}`);
console.log("====================================================");

// Write results log to file
fs.writeFileSync(
  path.join(__dirname, 'test_summary.json'),
  JSON.stringify({ totalTests, passedTests, failedTests, testResults }, null, 2)
);
