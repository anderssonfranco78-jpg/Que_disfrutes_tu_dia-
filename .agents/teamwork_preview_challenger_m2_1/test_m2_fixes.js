/**
 * EMPIRICAL TEST SUITE FOR MILESTONE 2 WEB AUDIO API FIXES IN SCRIPT.JS
 */

const fs = require("fs");
const path = require("path");

// Simple DOM & Web Audio API Mock Environment
function createMockEnvironment() {
  const elements = {};

  function createElement(id, tags = {}) {
    elements[id] = {
      id,
      textContent: "",
      disabled: false,
      hidden: false,
      classList: {
        classes: new Set(),
        add(c) { this.classes.add(c); },
        remove(...cs) { cs.forEach(c => this.classes.delete(c)); },
        contains(c) { return this.classes.has(c); },
        toggle(c, val) { if (val) this.classes.add(c); else this.classes.delete(c); }
      },
      setAttribute(k, v) {},
      removeAttribute(k) {},
      addEventListener(evt, fn) { this.listeners = this.listeners || {}; this.listeners[evt] = fn; },
      click() { if (this.listeners && this.listeners.click) this.listeners.click(); },
      ...tags
    };
    return elements[id];
  }

  // Pre-create required DOM elements
  createElement("micStatusIcon");
  createElement("micStatusText");
  createElement("micStatus");
  createElement("blowButton");
  createElement("celebrationCake");
  createElement("app");
  createElement("wishFulfilled");
  createElement("confetti", {
    getContext: () => ({
      setTransform() {}, clearRect() {}, save() {}, restore() {},
      translate() {}, rotate() {}, scale() {}, fillRect() {},
      beginPath() {}, arc() {}, fill() {}, fillText() {}
    }),
    width: 800, height: 600, style: {}
  });

  const documentMock = {
    documentElement: { style: { setProperty() {} } },
    getElementById(id) { return elements[id] || null; },
    querySelector(sel) {
      if (sel === ".scene--wishes") return { classList: { add() {} } };
      if (sel === ".scene--flowers") return { appendChild() {} };
      if (sel === "#cakeWish" || sel === ".cake-wish") return { classList: { contains: () => false, add() {}, remove() {} }, scrollIntoView() {} };
      return null;
    },
    querySelectorAll() { return []; },
    createElement(tag) { return { textContent: "", style: { setProperty() {} }, appendChild() {} }; }
  };

  class MockMediaStreamTrack {
    constructor() { this.stopped = false; }
    stop() { this.stopped = true; }
  }

  class MockMediaStream {
    constructor() { this.tracks = [new MockMediaStreamTrack()]; }
    getTracks() { return this.tracks; }
  }

  let audioContextState = "suspended";
  class MockAudioContext {
    constructor() {
      this.state = audioContextState;
    }
    async resume() {
      if (this.state === "closed") throw new Error("Cannot resume closed context");
      this.state = "running";
    }
    async close() {
      this.state = "closed";
    }
    createAnalyser() {
      return {
        fftSize: 256,
        smoothingTimeConstant: 0.3,
        frequencyBinCount: 128,
        getByteFrequencyData(arr) {
          if (MockAudioContext.mockData) {
            arr.set(MockAudioContext.mockData);
          } else {
            arr.fill(0);
          }
        }
      };
    }
    createMediaStreamSource(stream) {
      if (!stream) throw new TypeError("Failed to execute 'createMediaStreamSource': parameter 1 is not of type 'MediaStream'");
      if (this.state === "closed") throw new Error("AudioContext is closed");
      return { connect() {} };
    }
  }

  let getUserMediaBehavior = "resolve";
  let getUserMediaPromise = null;
  let getUserMediaResolveFn = null;
  let getUserMediaRejectFn = null;

  const navigatorMock = {
    mediaDevices: {
      getUserMedia(constraints) {
        if (getUserMediaBehavior === "resolve_immediate") {
          return Promise.resolve(new MockMediaStream());
        }
        if (getUserMediaBehavior === "reject_immediate") {
          return Promise.reject(new Error("Permission denied"));
        }
        getUserMediaPromise = new Promise((resolve, reject) => {
          getUserMediaResolveFn = () => resolve(new MockMediaStream());
          getUserMediaRejectFn = () => reject(new Error("Permission denied"));
        });
        return getUserMediaPromise;
      }
    }
  };

  return {
    elements,
    documentMock,
    navigatorMock,
    MockAudioContext,
    MockMediaStream,
    setAudioContextState(st) { audioContextState = st; },
    setGetUserMediaBehavior(b) { getUserMediaBehavior = b; },
    resolveGetUserMedia() { if (getUserMediaResolveFn) getUserMediaResolveFn(); },
    rejectGetUserMedia() { if (getUserMediaRejectFn) getUserMediaRejectFn(); }
  };
}

async function runTests() {
  console.log("=== EMPIRICAL VERIFICATION OF MILESTONE 2 FIXES ===");

  const scriptPath = path.resolve(__dirname, "../../script.js");
  const scriptCode = fs.readFileSync(scriptPath, "utf8");

  // TEST 1: AudioContext Suspended Resume Check
  console.log("\n--- TEST 1: AudioContext Suspended State Handling ---");
  {
    const env = createMockEnvironment();
    env.setAudioContextState("suspended");
    env.setGetUserMediaBehavior("resolve_immediate");

    let evalContext = `
      const window = {
        SURPRISE_CONFIG: {},
        location: { protocol: "http:" },
        AudioContext: env.MockAudioContext,
        webkitAudioContext: env.MockAudioContext
      };
      const document = env.documentMock;
      const navigator = env.navigatorMock;
      const matchMedia = () => ({ matches: false });
      const history = { replaceState() {} };
      const setTimeout = (fn) => fn();
      const clearTimeout = () => {};
      const requestAnimationFrame = () => 1;
      const cancelAnimationFrame = () => {};
      const innerWidth = 1024, innerHeight = 768, devicePixelRatio = 1;
      const Date = global.Date;

      ${scriptCode}

      return { initMicrophoneBlowDetection, extinguishCandle };
    `;

    const runScript = new Function("env", evalContext);
    const scope = runScript(env);

    await scope.initMicrophoneBlowDetection();

    const statusText = env.elements["micStatusText"].textContent;
    const isListening = env.elements["micStatus"].classList.contains("is-listening");
    console.log("  Status Text:", statusText);
    console.log("  Is Listening Class:", isListening);

    if (statusText.includes("¡Micrófono activo!") && isListening) {
      console.log("  RESULT: PASS — AudioContext successfully resumed and mic activated.");
    } else {
      console.log("  RESULT: FAIL — AudioContext did not activate properly.");
    }
  }

  // TEST 2: Race Condition Scenario A (Fallback clicked while getUserMedia pending, getUserMedia resolves)
  console.log("\n--- TEST 2: Race Condition A (Fallback clicked while getUserMedia pending -> resolves) ---");
  {
    const env = createMockEnvironment();
    env.setGetUserMediaBehavior("pending");

    let evalContext = `
      const window = {
        SURPRISE_CONFIG: {},
        location: { protocol: "http:" },
        AudioContext: env.MockAudioContext,
        webkitAudioContext: env.MockAudioContext
      };
      const document = env.documentMock;
      const navigator = env.navigatorMock;
      const matchMedia = () => ({ matches: false });
      const history = { replaceState() {} };
      const setTimeout = (fn) => fn();
      const clearTimeout = () => {};
      const requestAnimationFrame = () => 1;
      const cancelAnimationFrame = () => {};
      const innerWidth = 1024, innerHeight = 768, devicePixelRatio = 1;

      ${scriptCode}

      return { initMicrophoneBlowDetection, extinguishCandle };
    `;

    const runScript = new Function("env", evalContext);
    const scope = runScript(env);

    const initPromise = scope.initMicrophoneBlowDetection();
    scope.extinguishCandle("button");
    const textAfterBlow = env.elements["micStatusText"].textContent;
    console.log("  Status Text after extinguishCandle('button'):", textAfterBlow);

    env.resolveGetUserMedia();
    await initPromise;

    const textAfterResolve = env.elements["micStatusText"].textContent;
    const isListening = env.elements["micStatus"].classList.contains("is-listening");
    console.log("  Status Text after getUserMedia resolves:", textAfterResolve);
    console.log("  Is Listening Class:", isListening);

    if (textAfterResolve === "¡Vela apagada! 🎉" && !isListening) {
      console.log("  RESULT: PASS — Line 456 candleBlown check prevented state corruption & stream leak on resolve.");
    } else {
      console.log("  RESULT: FAIL — State corrupted after getUserMedia resolved! Text: " + textAfterResolve);
    }
  }

  // TEST 3: Race Condition Scenario C (Fallback clicked while getUserMedia pending -> REJECTS)
  console.log("\n--- TEST 3: Race Condition C (Fallback clicked while getUserMedia pending -> REJECTS) ---");
  {
    const env = createMockEnvironment();
    env.setGetUserMediaBehavior("pending");

    let evalContext = `
      const window = {
        SURPRISE_CONFIG: {},
        location: { protocol: "http:" },
        AudioContext: env.MockAudioContext,
        webkitAudioContext: env.MockAudioContext
      };
      const document = env.documentMock;
      const navigator = env.navigatorMock;
      const matchMedia = () => ({ matches: false });
      const history = { replaceState() {} };
      const setTimeout = (fn) => fn();
      const clearTimeout = () => {};
      const requestAnimationFrame = () => 1;
      const cancelAnimationFrame = () => {};
      const innerWidth = 1024, innerHeight = 768, devicePixelRatio = 1;

      ${scriptCode}

      return { initMicrophoneBlowDetection, extinguishCandle };
    `;

    const runScript = new Function("env", evalContext);
    const scope = runScript(env);

    const initPromise = scope.initMicrophoneBlowDetection();
    scope.extinguishCandle("button");
    const textAfterBlow = env.elements["micStatusText"].textContent;
    console.log("  Status Text after extinguishCandle('button'):", textAfterBlow);

    env.rejectGetUserMedia();
    await initPromise.catch(() => {});

    const textAfterReject = env.elements["micStatusText"].textContent;
    const isDenied = env.elements["micStatus"].classList.contains("is-denied");
    console.log("  Status Text after getUserMedia rejects:", textAfterReject);
    console.log("  Is Denied Class:", isDenied);

    if (textAfterReject === "¡Vela apagada! 🎉" && !isDenied) {
      console.log("  RESULT: PASS — Rejection after extinguish did not corrupt UI.");
    } else {
      console.log("  RESULT: FAIL [BUG DETECTED] — Rejection overwritten UI post-extinguish!");
      console.log("          Expected '¡Vela apagada! 🎉', got '" + textAfterReject + "'. is-denied=" + isDenied);
    }
  }

  // TEST 4: Race Condition Scenario B (Fallback clicked while AudioContext.resume() is pending)
  console.log("\n--- TEST 4: Race Condition B (Fallback clicked while AudioContext.resume() pending) ---");
  {
    const env = createMockEnvironment();
    env.setGetUserMediaBehavior("resolve_immediate");
    env.setAudioContextState("suspended");

    let resumePromiseResolve;
    class DeferredMockAudioContext extends env.MockAudioContext {
      resume() {
        return new Promise(res => { resumePromiseResolve = res; }).then(() => { this.state = "running"; });
      }
    }

    let evalContext = `
      const window = {
        SURPRISE_CONFIG: {},
        location: { protocol: "http:" },
        AudioContext: DeferredMockAudioContext,
        webkitAudioContext: DeferredMockAudioContext
      };
      const document = env.documentMock;
      const navigator = env.navigatorMock;
      const matchMedia = () => ({ matches: false });
      const history = { replaceState() {} };
      const setTimeout = (fn) => fn();
      const clearTimeout = () => {};
      const requestAnimationFrame = () => 1;
      const cancelAnimationFrame = () => {};
      const innerWidth = 1024, innerHeight = 768, devicePixelRatio = 1;

      ${scriptCode}

      return { initMicrophoneBlowDetection, extinguishCandle };
    `;

    const runScript = new Function("env", evalContext);
    const scope = runScript(env);

    const initPromise = scope.initMicrophoneBlowDetection();
    scope.extinguishCandle("button");
    const textAfterBlow = env.elements["micStatusText"].textContent;
    console.log("  Status Text after extinguishCandle('button'):", textAfterBlow);

    if (resumePromiseResolve) resumePromiseResolve();
    await initPromise.catch(() => {});

    const textAfterResume = env.elements["micStatusText"].textContent;
    const isDenied = env.elements["micStatus"].classList.contains("is-denied");
    console.log("  Status Text after resume() resolves:", textAfterResume);
    console.log("  Is Denied Class:", isDenied);

    if (textAfterResume === "¡Vela apagada! 🎉" && !isDenied) {
      console.log("  RESULT: PASS — Resume completion after extinguish did not corrupt UI.");
    } else {
      console.log("  RESULT: FAIL [BUG DETECTED] — Resume completion corrupted UI post-extinguish!");
      console.log("          Expected '¡Vela apagada! 🎉', got '" + textAfterResume + "'. is-denied=" + isDenied);
    }
  }

  // TEST 5: FFT Bin 0 Skip Verification
  console.log("\n--- TEST 5: FFT Bin 0 Skip & Energy Threshold Verification ---");
  {
    const env = createMockEnvironment();
    env.setGetUserMediaBehavior("resolve_immediate");

    let animationFrameCb = null;
    let evalContext = `
      const window = {
        SURPRISE_CONFIG: {},
        location: { protocol: "http:" },
        AudioContext: env.MockAudioContext,
        webkitAudioContext: env.MockAudioContext
      };
      const document = env.documentMock;
      const navigator = env.navigatorMock;
      const matchMedia = () => ({ matches: false });
      const history = { replaceState() {} };
      const setTimeout = (fn) => fn();
      const clearTimeout = () => {};
      const requestAnimationFrame = (cb) => { animationFrameCb = cb; return 1; };
      const cancelAnimationFrame = () => {};
      const innerWidth = 1024, innerHeight = 768, devicePixelRatio = 1;

      ${scriptCode}

      return { initMicrophoneBlowDetection, extinguishCandle };
    `;

    const runScript = new Function("env", evalContext);
    const scope = runScript(env);

    await scope.initMicrophoneBlowDetection();

    const testDataBin0Only = new Uint8Array(128);
    testDataBin0Only[0] = 255;
    env.MockAudioContext.mockData = testDataBin0Only;

    for (let k = 0; k < 10; k++) {
      if (animationFrameCb) animationFrameCb();
    }

    const isBlownBin0 = env.elements["celebrationCake"].classList.contains("is-blown");
    console.log("  Is Blown after 10 frames of Bin 0 = 255:", isBlownBin0);

    const testDataBlow = new Uint8Array(128);
    for (let b = 1; b < 25; b++) testDataBlow[b] = 120;
    env.MockAudioContext.mockData = testDataBlow;

    for (let k = 0; k < 5; k++) {
      if (animationFrameCb) animationFrameCb();
    }

    const isBlownBlowSound = env.elements["celebrationCake"].classList.contains("is-blown");
    console.log("  Is Blown after 4+ frames of Bins 1-24 = 120:", isBlownBlowSound);

    if (!isBlownBin0 && isBlownBlowSound) {
      console.log("  RESULT: PASS — Bin 0 correctly ignored; high energy in Bins 1-24 triggers blow.");
    } else {
      console.log("  RESULT: FAIL — Bin 0 filtering or blow detection failed.");
    }
  }

  // TEST 6: Retained `is-denied` class cleanup on extinguish
  console.log("\n--- TEST 6: Retained 'is-denied' Class Cleanup on Extinguish ---");
  {
    const env = createMockEnvironment();
    env.setGetUserMediaBehavior("reject_immediate");

    let evalContext = `
      const window = {
        SURPRISE_CONFIG: {},
        location: { protocol: "http:" },
        AudioContext: env.MockAudioContext,
        webkitAudioContext: env.MockAudioContext
      };
      const document = env.documentMock;
      const navigator = env.navigatorMock;
      const matchMedia = () => ({ matches: false });
      const history = { replaceState() };
      const setTimeout = (fn) => fn();
      const clearTimeout = () => {};
      const requestAnimationFrame = () => 1;
      const cancelAnimationFrame = () => {};
      const innerWidth = 1024, innerHeight = 768, devicePixelRatio = 1;

      ${scriptCode}

      return { initMicrophoneBlowDetection, extinguishCandle };
    `;

    const runScript = new Function("env", evalContext);
    const scope = runScript(env);

    await scope.initMicrophoneBlowDetection();

    const isDeniedBefore = env.elements["micStatus"].classList.contains("is-denied");
    console.log("  Is Denied before extinguish:", isDeniedBefore);

    scope.extinguishCandle("button");

    const isDeniedAfter = env.elements["micStatus"].classList.contains("is-denied");
    const isListeningAfter = env.elements["micStatus"].classList.contains("is-listening");
    console.log("  Is Denied after extinguish:", isDeniedAfter);
    console.log("  Is Listening after extinguish:", isListeningAfter);

    if (isDeniedBefore && !isDeniedAfter && !isListeningAfter) {
      console.log("  RESULT: PASS — 'is-denied' class successfully removed when candle is extinguished.");
    } else {
      console.log("  RESULT: FAIL — 'is-denied' class retained post-extinguish.");
    }
  }
}

runTests().catch(err => console.error("Test Harness Error:", err));
