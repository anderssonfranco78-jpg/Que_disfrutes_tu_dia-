/**
 * Empirical Verification Harness for M2 Iteration 2 Web Audio API Fixes
 * Focus: Stream leak prevention and MediaStream Track cleanup on post-getUserMedia setup failures & race conditions.
 */

const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '../../');
const jsSource = fs.readFileSync(path.join(projectRoot, 'script.js'), 'utf8');

console.log("=================================================================");
console.log("EMPIRICAL TEST SUITE: STREAM LEAK & TRACK CLEANUP VERIFICATION");
console.log("=================================================================\n");

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const testResults = [];

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`[PASS] ${testName}`);
    if (details) console.log(`       -> ${details}`);
    testResults.push({ name: testName, status: 'PASS', details });
  } else {
    failedTests++;
    console.log(`[FAIL] ${testName}`);
    if (details) console.log(`       -> ${details}`);
    testResults.push({ name: testName, status: 'FAIL', details });
  }
}

// Helper: Mock environment for testing script.js functions
function createMockEnvironment() {
  const domElements = {};
  const createElementMock = (id) => {
    if (!domElements[id]) {
      const classes = new Set();
      domElements[id] = {
        id,
        classes,
        classList: {
          add: (...cls) => cls.forEach(c => classes.add(c)),
          remove: (...cls) => cls.forEach(c => classes.delete(c)),
          contains: (c) => classes.has(c),
          toggle: (c, force) => {
            if (force === undefined) {
              if (classes.has(c)) classes.delete(c); else classes.add(c);
            } else if (force) classes.add(c); else classes.delete(c);
          }
        },
        textContent: '',
        hidden: false,
        disabled: false,
        setAttribute: () => {},
        getAttribute: () => null,
        scrollIntoView: () => {}
      };
    }
    return domElements[id];
  };

  // Pre-create required DOM nodes
  ['micStatus', 'micStatusIcon', 'micStatusText', 'blowButton', 'celebrationCake', 'wishFulfilled', 'app', 'specialDate', 'finaleDate', 'mainMessage', 'letterPreview', 'letterBody', 'signature', 'startButton', 'soundButton', 'toast', 'wishArena', 'wishModal', 'confetti'].forEach(createElementMock);

  const documentMock = {
    documentElement: { style: { setProperty: () => {} } },
    getElementById: (id) => createElementMock(id),
    querySelector: () => createElementMock('genericQuery'),
    querySelectorAll: () => [],
    createElement: () => ({ setProperty: () => {}, appendChild: () => {} }),
    hidden: false
  };

  let animationFrameCounter = 0;
  const activeFrames = new Set();
  const requestAnimationFrameMock = (cb) => {
    const id = ++animationFrameCounter;
    activeFrames.add(id);
    return id;
  };
  const cancelAnimationFrameMock = (id) => {
    activeFrames.delete(id);
  };

  const windowMock = {
    SURPRISE_CONFIG: {},
    location: { protocol: 'https:' },
    matchMedia: () => ({ matches: false }),
    addEventListener: () => {},
    setTimeout: (fn) => { fn(); return 1; },
    clearTimeout: () => {},
    requestAnimationFrame: requestAnimationFrameMock,
    cancelAnimationFrame: cancelAnimationFrameMock,
    devicePixelRatio: 1,
    innerWidth: 1024,
    innerHeight: 768
  };

  return {
    document: documentMock,
    window: windowMock,
    domElements,
    activeFrames
  };
}

// Mock MediaStream Track creation helper
function createMockTrack() {
  let stopped = false;
  return {
    kind: 'audio',
    enabled: true,
    readyState: 'live',
    stop: () => { stopped = true; },
    isStopped: () => stopped
  };
}

function createMockStream(trackCount = 1) {
  const tracks = Array.from({ length: trackCount }, () => createMockTrack());
  return {
    getTracks: () => tracks,
    getAudioTracks: () => tracks,
    mockTracks: tracks
  };
}

// Run test suite
async function runEmpiricalTests() {

  // -------------------------------------------------------------------
  // TEST 1: Post-getUserMedia AudioContext Constructor Failure
  // -------------------------------------------------------------------
  console.log("--- TEST 1: AudioContext Constructor Throws After getUserMedia ---");
  {
    const mockEnv = createMockEnvironment();
    const mockStream = createMockStream(2);

    let getUserMediaCalled = false;
    const mockNavigator = {
      mediaDevices: {
        getUserMedia: async (constraints) => {
          getUserMediaCalled = true;
          return mockStream;
        }
      }
    };

    // AudioContext throws in constructor
    function MockFailingAudioContext() {
      throw new Error("AudioContext Prohibited by Security Policy");
    }

    // Context execution context setup
    const scope = {
      window: mockEnv.window,
      document: mockEnv.document,
      navigator: mockNavigator,
      AudioContext: MockFailingAudioContext,
      webkitAudioContext: MockFailingAudioContext,
      setTimeout: mockEnv.window.setTimeout,
      clearTimeout: mockEnv.window.clearTimeout,
      requestAnimationFrame: mockEnv.window.requestAnimationFrame,
      cancelAnimationFrame: mockEnv.window.cancelAnimationFrame,
      console: { warn: () => {}, log: () => {} }
    };

    // Extract initMicrophoneBlowDetection logic directly from script.js
    const evalCode = `
      ${jsSource}
      window._testInitMic = initMicrophoneBlowDetection;
      window._testExtinguish = extinguishCandle;
      window._testGetState = () => ({ micStream, micAudioContext, isMicSetupPending, candleBlown });
    `;

    const fn = new Function('window', 'document', 'navigator', 'AudioContext', 'webkitAudioContext', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'console', evalCode);
    fn(scope.window, scope.document, scope.navigator, scope.AudioContext, scope.webkitAudioContext, scope.setTimeout, scope.clearTimeout, scope.requestAnimationFrame, scope.cancelAnimationFrame, scope.console);

    await scope.window._testInitMic();

    const state = scope.window._testGetState();
    const tracksStopped = mockStream.mockTracks.every(t => t.isStopped());

    assert(
      tracksStopped,
      "All MediaStream tracks stopped on AudioContext constructor failure",
      `Track 1 stopped: ${mockStream.mockTracks[0].isStopped()}, Track 2 stopped: ${mockStream.mockTracks[1].isStopped()}`
    );
    assert(
      state.micStream === null,
      "micStream set to null after cleanup",
      `micStream value: ${state.micStream}`
    );
    assert(
      state.isMicSetupPending === false,
      "isMicSetupPending reset to false in finally block",
      `isMicSetupPending: ${state.isMicSetupPending}`
    );
  }

  // -------------------------------------------------------------------
  // TEST 2: Post-getUserMedia AudioContext.resume() Rejection
  // -------------------------------------------------------------------
  console.log("\n--- TEST 2: AudioContext.resume() Rejects After getUserMedia ---");
  {
    const mockEnv = createMockEnvironment();
    const mockStream = createMockStream(1);

    const mockNavigator = {
      mediaDevices: {
        getUserMedia: async () => mockStream
      }
    };

    class MockResumefailingAudioContext {
      constructor() {
        this.state = "suspended";
      }
      async resume() {
        throw new Error("AudioContext resume failed / interrupted");
      }
      createAnalyser() { return {}; }
      createMediaStreamSource() { return { connect: () => {} }; }
    }

    const scope = {
      window: mockEnv.window,
      document: mockEnv.document,
      navigator: mockNavigator,
      AudioContext: MockResumefailingAudioContext,
      webkitAudioContext: MockResumefailingAudioContext,
      setTimeout: mockEnv.window.setTimeout,
      clearTimeout: mockEnv.window.clearTimeout,
      requestAnimationFrame: mockEnv.window.requestAnimationFrame,
      cancelAnimationFrame: mockEnv.window.cancelAnimationFrame,
      console: { warn: () => {}, log: () => {} }
    };

    const fn = new Function('window', 'document', 'navigator', 'AudioContext', 'webkitAudioContext', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'console', `${jsSource}\nwindow._testInitMic = initMicrophoneBlowDetection;\nwindow._testGetState = () => ({ micStream, isMicSetupPending });`);
    fn(scope.window, scope.document, scope.navigator, scope.AudioContext, scope.webkitAudioContext, scope.setTimeout, scope.clearTimeout, scope.requestAnimationFrame, scope.cancelAnimationFrame, scope.console);

    await scope.window._testInitMic();

    const state = scope.window._testGetState();
    const tracksStopped = mockStream.mockTracks.every(t => t.isStopped());

    assert(
      tracksStopped,
      "All MediaStream tracks stopped on AudioContext.resume() rejection",
      `Track stopped: ${mockStream.mockTracks[0].isStopped()}`
    );
    assert(
      state.micStream === null,
      "micStream set to null after resume rejection cleanup",
      `micStream value: ${state.micStream}`
    );
    assert(
      state.isMicSetupPending === false,
      "isMicSetupPending reset to false",
      `isMicSetupPending: ${state.isMicSetupPending}`
    );
  }

  // -------------------------------------------------------------------
  // TEST 3: Post-getUserMedia createMediaStreamSource Throws
  // -------------------------------------------------------------------
  console.log("\n--- TEST 3: createMediaStreamSource() Throws Exception ---");
  {
    const mockEnv = createMockEnvironment();
    const mockStream = createMockStream(1);

    const mockNavigator = {
      mediaDevices: {
        getUserMedia: async () => mockStream
      }
    };

    class MockSourceFailingAudioContext {
      constructor() {
        this.state = "running";
      }
      createAnalyser() {
        return { fftSize: 256, smoothingTimeConstant: 0.3, frequencyBinCount: 128 };
      }
      createMediaStreamSource() {
        throw new Error("InvalidStateError: MediaStream has no active audio track");
      }
    }

    const scope = {
      window: mockEnv.window,
      document: mockEnv.document,
      navigator: mockNavigator,
      AudioContext: MockSourceFailingAudioContext,
      webkitAudioContext: MockSourceFailingAudioContext,
      setTimeout: mockEnv.window.setTimeout,
      clearTimeout: mockEnv.window.clearTimeout,
      requestAnimationFrame: mockEnv.window.requestAnimationFrame,
      cancelAnimationFrame: mockEnv.window.cancelAnimationFrame,
      console: { warn: () => {}, log: () => {} }
    };

    const fn = new Function('window', 'document', 'navigator', 'AudioContext', 'webkitAudioContext', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'console', `${jsSource}\nwindow._testInitMic = initMicrophoneBlowDetection;\nwindow._testGetState = () => ({ micStream, isMicSetupPending });`);
    fn(scope.window, scope.document, scope.navigator, scope.AudioContext, scope.webkitAudioContext, scope.setTimeout, scope.clearTimeout, scope.requestAnimationFrame, scope.cancelAnimationFrame, scope.console);

    await scope.window._testInitMic();

    const state = scope.window._testGetState();
    const tracksStopped = mockStream.mockTracks.every(t => t.isStopped());

    assert(
      tracksStopped,
      "MediaStream tracks stopped on createMediaStreamSource failure",
      `Track stopped: ${mockStream.mockTracks[0].isStopped()}`
    );
    assert(
      state.micStream === null,
      "micStream set to null",
      `micStream value: ${state.micStream}`
    );
    assert(
      state.isMicSetupPending === false,
      "isMicSetupPending reset to false",
      `isMicSetupPending: ${state.isMicSetupPending}`
    );
  }

  // -------------------------------------------------------------------
  // TEST 4: Async Race Condition - candleBlown set during getUserMedia
  // -------------------------------------------------------------------
  console.log("\n--- TEST 4: Async Race Condition during getUserMedia permission prompt ---");
  {
    const mockEnv = createMockEnvironment();
    const mockStream = createMockStream(1);

    let resolveGetUserMedia;
    const getUserMediaPromise = new Promise((resolve) => {
      resolveGetUserMedia = resolve;
    });

    const mockNavigator = {
      mediaDevices: {
        getUserMedia: async () => getUserMediaPromise
      }
    };

    const scope = {
      window: mockEnv.window,
      document: mockEnv.document,
      navigator: mockNavigator,
      AudioContext: class {},
      webkitAudioContext: class {},
      setTimeout: mockEnv.window.setTimeout,
      clearTimeout: mockEnv.window.clearTimeout,
      requestAnimationFrame: mockEnv.window.requestAnimationFrame,
      cancelAnimationFrame: mockEnv.window.cancelAnimationFrame,
      console: { warn: () => {}, log: () => {} }
    };

    const fn = new Function('window', 'document', 'navigator', 'AudioContext', 'webkitAudioContext', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'console', `${jsSource}\nwindow._testInitMic = initMicrophoneBlowDetection;\nwindow._testExtinguish = extinguishCandle;\nwindow._testGetState = () => ({ micStream, isMicSetupPending, candleBlown });`);
    fn(scope.window, scope.document, scope.navigator, scope.AudioContext, scope.webkitAudioContext, scope.setTimeout, scope.clearTimeout, scope.requestAnimationFrame, scope.cancelAnimationFrame, scope.console);

    // Start mic setup
    const micPromise = scope.window._testInitMic();

    // User clicks fallback button while getUserMedia is pending!
    scope.window._testExtinguish('button');

    // getUserMedia resolves now
    resolveGetUserMedia(mockStream);
    await micPromise;

    const state = scope.window._testGetState();
    const tracksStopped = mockStream.mockTracks.every(t => t.isStopped());

    assert(
      tracksStopped,
      "Stream tracks stopped when candleBlown becomes true during getUserMedia await",
      `Track stopped: ${mockStream.mockTracks[0].isStopped()}`
    );
    assert(
      state.micStream === null,
      "micStream set to null",
      `micStream value: ${state.micStream}`
    );
    assert(
      state.isMicSetupPending === false,
      "isMicSetupPending reset to false",
      `isMicSetupPending: ${state.isMicSetupPending}`
    );
  }

  // -------------------------------------------------------------------
  // TEST 5: Async Race Condition - candleBlown set during AudioContext.resume()
  // -------------------------------------------------------------------
  console.log("\n--- TEST 5: Async Race Condition during AudioContext.resume() ---");
  {
    const mockEnv = createMockEnvironment();
    const mockStream = createMockStream(1);

    const mockNavigator = {
      mediaDevices: {
        getUserMedia: async () => mockStream
      }
    };

    let resolveResume;
    let contextClosed = false;

    class MockPendingAudioContext {
      constructor() {
        this.state = "suspended";
      }
      async resume() {
        return new Promise((resolve) => { resolveResume = resolve; });
      }
      async close() {
        contextClosed = true;
      }
      createAnalyser() {
        return { fftSize: 256, smoothingTimeConstant: 0.3, frequencyBinCount: 128 };
      }
      createMediaStreamSource() {
        return { connect: () => {} };
      }
    }

    const scope = {
      window: mockEnv.window,
      document: mockEnv.document,
      navigator: mockNavigator,
      AudioContext: MockPendingAudioContext,
      webkitAudioContext: MockPendingAudioContext,
      setTimeout: mockEnv.window.setTimeout,
      clearTimeout: mockEnv.window.clearTimeout,
      requestAnimationFrame: mockEnv.window.requestAnimationFrame,
      cancelAnimationFrame: mockEnv.window.cancelAnimationFrame,
      console: { warn: () => {}, log: () => {} }
    };

    const fn = new Function('window', 'document', 'navigator', 'AudioContext', 'webkitAudioContext', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'console', `${jsSource}\nwindow._testInitMic = initMicrophoneBlowDetection;\nwindow._testExtinguish = extinguishCandle;\nwindow._testGetState = () => ({ micStream, isMicSetupPending, candleBlown });`);
    fn(scope.window, scope.document, scope.navigator, scope.AudioContext, scope.webkitAudioContext, scope.setTimeout, scope.clearTimeout, scope.requestAnimationFrame, scope.cancelAnimationFrame, scope.console);

    // Start mic setup
    const micPromise = scope.window._testInitMic();

    // User triggers extinguish while AudioContext.resume() is pending
    scope.window._testExtinguish('button');

    // Resume resolves now
    if (resolveResume) resolveResume();
    await micPromise;

    const state = scope.window._testGetState();
    const tracksStopped = mockStream.mockTracks.every(t => t.isStopped());

    assert(
      tracksStopped,
      "Stream tracks stopped when extinguish occurs during AudioContext.resume()",
      `Track stopped: ${mockStream.mockTracks[0].isStopped()}`
    );
    assert(
      state.micStream === null,
      "micStream set to null",
      `micStream: ${state.micStream}`
    );
    assert(
      contextClosed,
      "AudioContext closed by extinguish",
      `contextClosed: ${contextClosed}`
    );
  }

  // -------------------------------------------------------------------
  // TEST 6: Normal Extinguish While Listening
  // -------------------------------------------------------------------
  console.log("\n--- TEST 6: Extinguish Candle While Listening (Normal Cleanup) ---");
  {
    const mockEnv = createMockEnvironment();
    const mockStream = createMockStream(1);

    const mockNavigator = {
      mediaDevices: {
        getUserMedia: async () => mockStream
      }
    };

    let contextClosed = false;
    class MockNormalAudioContext {
      constructor() { this.state = "running"; }
      async close() { contextClosed = true; }
      createAnalyser() { return { fftSize: 256, smoothingTimeConstant: 0.3, frequencyBinCount: 128 }; }
      createMediaStreamSource() { return { connect: () => {} }; }
    }

    const scope = {
      window: mockEnv.window,
      document: mockEnv.document,
      navigator: mockNavigator,
      AudioContext: MockNormalAudioContext,
      webkitAudioContext: MockNormalAudioContext,
      setTimeout: mockEnv.window.setTimeout,
      clearTimeout: mockEnv.window.clearTimeout,
      requestAnimationFrame: mockEnv.window.requestAnimationFrame,
      cancelAnimationFrame: mockEnv.window.cancelAnimationFrame,
      console: { warn: () => {}, log: () => {} }
    };

    const fn = new Function('window', 'document', 'navigator', 'AudioContext', 'webkitAudioContext', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'console', `${jsSource}\nwindow._testInitMic = initMicrophoneBlowDetection;\nwindow._testExtinguish = extinguishCandle;\nwindow._testGetState = () => ({ micStream, isMicSetupPending, candleBlown, micFrameId });`);
    fn(scope.window, scope.document, scope.navigator, scope.AudioContext, scope.webkitAudioContext, scope.setTimeout, scope.clearTimeout, scope.requestAnimationFrame, scope.cancelAnimationFrame, scope.console);

    await scope.window._testInitMic();
    scope.window._testExtinguish('mic');

    const state = scope.window._testGetState();
    const tracksStopped = mockStream.mockTracks.every(t => t.isStopped());

    assert(
      tracksStopped,
      "Stream tracks stopped upon extinguishCandle('mic')",
      `Track stopped: ${mockStream.mockTracks[0].isStopped()}`
    );
    assert(
      state.micStream === null,
      "micStream set to null",
      `micStream: ${state.micStream}`
    );
    assert(
      contextClosed,
      "AudioContext closed",
      `contextClosed: ${contextClosed}`
    );
    assert(
      state.micFrameId === 0,
      "micFrameId animation frame cancelled and reset to 0",
      `micFrameId: ${state.micFrameId}`
    );
  }

  // -------------------------------------------------------------------
  // TEST 7: Code Pattern Verification via Regex / AST Inspection
  // -------------------------------------------------------------------
  console.log("\n--- TEST 7: Code Pattern Verification for Stream Leak Mitigation ---");
  {
    // Check post-await race guard
    const postAwaitGuard = /micStream\s*=\s*await\s+navigator\.mediaDevices\.getUserMedia[\s\S]*?if\s*\(\s*candleBlown\s*\)\s*\{\s*micStream\.getTracks\(\)\.forEach\(track\s*=>\s*track\.stop\(\)\);\s*micStream\s*=\s*null;\s*return;\s*\}/.test(jsSource);
    assert(
      postAwaitGuard,
      "script.js contains post-getUserMedia candleBlown race guard with track.stop()",
      postAwaitGuard ? "Pattern match confirmed." : "Pattern match failed."
    );

    // Check catch block track cleanup
    const catchBlockCleanup = /catch\s*\(\s*err\s*\)\s*\{[\s\S]*?if\s*\(\s*micStream\s*\)\s*\{\s*micStream\.getTracks\(\)\.forEach\(t\s*=>\s*t\.stop\(\)\);\s*micStream\s*=\s*null;\s*\}/.test(jsSource);
    assert(
      catchBlockCleanup,
      "script.js catch block checks micStream and executes track.stop() on all tracks",
      catchBlockCleanup ? "Catch block cleanup confirmed." : "Catch block cleanup missing."
    );

    // Check extinguishCandle track cleanup
    const extinguishCleanup = /function\s+extinguishCandle[\s\S]*?if\s*\(\s*micStream\s*\)\s*\{\s*micStream\.getTracks\(\)\.forEach\(track\s*=>\s*track\.stop\(\)\);\s*micStream\s*=\s*null;\s*\}/.test(jsSource);
    assert(
      extinguishCleanup,
      "extinguishCandle() checks micStream and executes track.stop() on all tracks",
      extinguishCleanup ? "Extinguish cleanup confirmed." : "Extinguish cleanup missing."
    );

    // Check finally block isMicSetupPending reset
    const finallyBlockReset = /finally\s*\{\s*isMicSetupPending\s*=\s*false;\s*\}/.test(jsSource);
    assert(
      finallyBlockReset,
      "finally block resets isMicSetupPending to false unconditionally",
      finallyBlockReset ? "Finally block reset confirmed." : "Finally block reset missing."
    );
  }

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
    path.join(__dirname, 'test_m2_stream_leak_summary.json'),
    JSON.stringify({ totalTests, passedTests, failedTests, testResults }, null, 2)
  );
}

runEmpiricalTests().catch(err => {
  console.error("Error executing empirical stream leak test suite:", err);
});
