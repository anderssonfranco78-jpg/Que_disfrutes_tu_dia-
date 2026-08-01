const fs = require('fs');
const path = require('path');

// Simulated minimal DOM and browser environment for Node execution
function createTestEnvironment() {
  const elements = {};
  const elementsByClass = {};

  function createElement(tag) {
    const el = {
      tagName: tag.toUpperCase(),
      children: [],
      classList: {
        classes: new Set(),
        add: function(...cls) { cls.forEach(c => this.classes.add(c)); },
        remove: function(...cls) { cls.forEach(c => this.classes.delete(c)); },
        contains: function(c) { return this.classes.has(c); },
        toggle: function(c, val) { if (val) this.classes.add(c); else this.classes.delete(c); }
      },
      style: { setProperty: () => {} },
      setAttribute: () => {},
      removeAttribute: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      getBoundingClientRect: () => ({ top: 0, left: 0, width: 100, height: 100 }),
      textContent: '',
      innerHTML: '',
      hidden: false,
      disabled: false,
      focus: () => {},
      click: function() {
        if (this.onclick) this.onclick();
        if (listeners[this.id]) listeners[this.id].forEach(fn => fn({ target: this, currentTarget: this }));
      }
    };
    return el;
  }

  const listeners = {};

  const doc = {
    documentElement: createElement('html'),
    getElementById: (id) => {
      if (!elements[id]) {
        elements[id] = createElement('div');
        elements[id].id = id;
      }
      return elements[id];
    },
    querySelector: (sel) => {
      if (sel.startsWith('#')) return doc.getElementById(sel.slice(1));
      return createElement('div');
    },
    querySelectorAll: (sel) => {
      if (sel === '.wish-balloon') {
        return [0, 1, 2, 3, 4, 5].map(i => {
          const el = createElement('div');
          el.dataset = { wishIndex: String(i) };
          el.classList.add('wish-balloon');
          return el;
        });
      }
      if (sel === '.scene') return [createElement('div')];
      return [];
    },
    createElement: createElement
  };

  // Add event listener mocking
  doc.getElementById('startButton');
  doc.getElementById('soundButton');
  doc.getElementById('blowButton');
  doc.getElementById('wishClose');
  doc.getElementById('wishModal');
  doc.getElementById('backgroundMusic');
  doc.getElementById('toast');
  doc.getElementById('wishArena');
  doc.getElementById('cakeWish');
  doc.getElementById('micStatus');
  doc.getElementById('micStatusIcon');
  doc.getElementById('micStatusText');
  doc.getElementById('celebrationCake');
  doc.getElementById('wishFulfilled');
  const confettiCanvas = doc.getElementById('confetti');
  confettiCanvas.getContext = () => ({ setTransform: () => {}, clearRect: () => {}, save: () => {}, restore: () => {}, translate: () => {}, rotate: () => {}, scale: () => {}, fill: () => {}, beginPath: () => {}, arc: () => {}, fillRect: () => {} });

  return { doc, elements, listeners };
}

async function runEmpiricalNodeTests() {
  console.log("=================================================");
  console.log("Running Empirical Node.js Verification for M2 Iteration 3");
  console.log("=================================================");

  const scriptPath = path.join(__dirname, 'script.js');
  if (!fs.existsSync(scriptPath)) {
    console.error("script.js not found at " + scriptPath);
    return;
  }
  const scriptCode = fs.readFileSync(scriptPath, 'utf8');

  let passedTests = 0;
  let totalTests = 8;

  // Test 1: Post-getUserMedia AudioContext Constructor Failure
  {
    console.log("\n--- Test 1: Post-getUserMedia AudioContext Constructor Failure ---");
    let trackStopped = false;
    const mockTrack = { stop: () => { trackStopped = true; } };
    const mockStream = { getTracks: () => [mockTrack] };

    global.window = {
      SURPRISE_CONFIG: {},
      location: { protocol: 'http:' },
      AudioContext: class {
        constructor() {
          throw new Error("AudioContext creation denied");
        }
      }
    };
    global.document = createTestEnvironment().doc;
    global.navigator = {
      mediaDevices: {
        getUserMedia: async () => mockStream
      }
    };
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    // Trigger mic setup via popping all balloons
    const balloons = global.document.querySelectorAll('.wish-balloon');
    balloons.forEach(b => b.click());

    await new Promise(r => setTimeout(r, 100));

    const micStatusText = global.document.getElementById('micStatusText').textContent;
    console.log("Stream track stopped:", trackStopped);
    console.log("micStatusText:", micStatusText);

    if (trackStopped && micStatusText.includes("Sopla con el botón")) {
      console.log("RESULT: PASSED ✅");
      passedTests++;
    } else {
      console.log("RESULT: FAILED ❌");
    }
  }

  // Test 2: Post-getUserMedia AudioContext.resume Rejection
  {
    console.log("\n--- Test 2: Post-getUserMedia AudioContext.resume Rejection ---");
    let trackStopped = false;
    const mockTrack = { stop: () => { trackStopped = true; } };
    const mockStream = { getTracks: () => [mockTrack] };

    global.window = {
      SURPRISE_CONFIG: {},
      location: { protocol: 'http:' },
      AudioContext: class {
        constructor() { this.state = "suspended"; }
        resume() { return Promise.reject(new Error("Resume hardware error")); }
        close() { return Promise.resolve(); }
      }
    };
    global.document = createTestEnvironment().doc;
    global.navigator = {
      mediaDevices: {
        getUserMedia: async () => mockStream
      }
    };
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    const balloons = global.document.querySelectorAll('.wish-balloon');
    balloons.forEach(b => b.click());

    await new Promise(r => setTimeout(r, 100));

    const micStatusText = global.document.getElementById('micStatusText').textContent;
    console.log("Stream track stopped:", trackStopped);
    console.log("micStatusText:", micStatusText);

    if (trackStopped && micStatusText.includes("Sopla con el botón")) {
      console.log("RESULT: PASSED ✅");
      passedTests++;
    } else {
      console.log("RESULT: FAILED ❌");
    }
  }

  // Test 3: Post-getUserMedia createMediaStreamSource Failure
  {
    console.log("\n--- Test 3: Post-getUserMedia createMediaStreamSource Failure ---");
    let trackStopped = false;
    const mockTrack = { stop: () => { trackStopped = true; } };
    const mockStream = { getTracks: () => [mockTrack] };

    global.window = {
      SURPRISE_CONFIG: {},
      location: { protocol: 'http:' },
      AudioContext: class {
        constructor() { this.state = "running"; }
        createAnalyser() { return { fftSize: 256, smoothingTimeConstant: 0.3, frequencyBinCount: 128 }; }
        createMediaStreamSource() { throw new Error("Invalid MediaStream parameter"); }
        close() { return Promise.resolve(); }
      }
    };
    global.document = createTestEnvironment().doc;
    global.navigator = {
      mediaDevices: {
        getUserMedia: async () => mockStream
      }
    };
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    const balloons = global.document.querySelectorAll('.wish-balloon');
    balloons.forEach(b => b.click());

    await new Promise(r => setTimeout(r, 100));

    const micStatusText = global.document.getElementById('micStatusText').textContent;
    console.log("Stream track stopped:", trackStopped);
    console.log("micStatusText:", micStatusText);

    if (trackStopped && micStatusText.includes("Sopla con el botón")) {
      console.log("RESULT: PASSED ✅");
      passedTests++;
    } else {
      console.log("RESULT: FAILED ❌");
    }
  }

  // Test 4: Race condition - Fallback clicked while getUserMedia pending
  {
    console.log("\n--- Test 4: Fallback Clicked While getUserMedia Pending ---");
    let trackStopped = false;
    let resolveGetUserMedia;
    const mockTrack = { stop: () => { trackStopped = true; } };
    const mockStream = { getTracks: () => [mockTrack] };

    global.window = {
      SURPRISE_CONFIG: {},
      location: { protocol: 'http:' },
      AudioContext: class {
        constructor() { this.state = "running"; }
        createAnalyser() { return { fftSize: 256, smoothingTimeConstant: 0.3, frequencyBinCount: 128 }; }
        createMediaStreamSource() { return { connect: () => {} }; }
        close() { return Promise.resolve(); }
      }
    };
    const env = createTestEnvironment();
    global.document = env.doc;
    global.navigator = {
      mediaDevices: {
        getUserMedia: () => new Promise(r => { resolveGetUserMedia = () => r(mockStream); })
      }
    };
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    const balloons = global.document.querySelectorAll('.wish-balloon');
    balloons.forEach(b => b.click());

    await new Promise(r => setTimeout(r, 20));

    // Blow candle (fallback click)
    global.document.getElementById('blowButton').click();

    // Now getUserMedia resolves
    resolveGetUserMedia();

    await new Promise(r => setTimeout(r, 50));

    const micStatusText = global.document.getElementById('micStatusText').textContent;
    console.log("Stream track stopped:", trackStopped);
    console.log("micStatusText:", micStatusText);

    if (trackStopped && micStatusText.includes("Vela apagada")) {
      console.log("RESULT: PASSED ✅");
      passedTests++;
    } else {
      console.log("RESULT: FAILED ❌");
    }
  }

  // Test 5: Fallback Clicked While AudioContext.resume Pending
  {
    console.log("\n--- Test 5: Fallback Clicked While AudioContext.resume Pending ---");
    let trackStopped = false;
    let resolveResume;
    let sourceCreated = false;
    const mockTrack = { stop: () => { trackStopped = true; } };
    const mockStream = { getTracks: () => [mockTrack] };

    global.window = {
      SURPRISE_CONFIG: {},
      location: { protocol: 'http:' },
      AudioContext: class {
        constructor() { this.state = "suspended"; }
        resume() { return new Promise(r => { resolveResume = r; }); }
        createAnalyser() { return { fftSize: 256, smoothingTimeConstant: 0.3, frequencyBinCount: 128 }; }
        createMediaStreamSource() {
          sourceCreated = true;
          return { connect: () => {} };
        }
        close() { return Promise.resolve(); }
      }
    };
    const env = createTestEnvironment();
    global.document = env.doc;
    global.navigator = {
      mediaDevices: {
        getUserMedia: async () => mockStream
      }
    };
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    const balloons = global.document.querySelectorAll('.wish-balloon');
    balloons.forEach(b => b.click());

    await new Promise(r => setTimeout(r, 20));

    // Blow candle
    global.document.getElementById('blowButton').click();

    // Resolve resume
    resolveResume();

    await new Promise(r => setTimeout(r, 50));

    const micStatusText = global.document.getElementById('micStatusText').textContent;
    console.log("Stream track stopped:", trackStopped);
    console.log("MediaStreamSource created:", sourceCreated);
    console.log("micStatusText:", micStatusText);

    if (trackStopped && !sourceCreated && micStatusText.includes("Vela apagada")) {
      console.log("RESULT: PASSED ✅");
      passedTests++;
    } else {
      console.log("RESULT: FAILED ❌");
    }
  }

  // Test 6: Re-entry protection
  {
    console.log("\n--- Test 6: Re-entry Protection Under Concurrent Calls ---");
    let getUserMediaCalls = 0;
    const mockTrack = { stop: () => {} };
    const mockStream = { getTracks: () => [mockTrack] };

    global.window = {
      SURPRISE_CONFIG: {},
      location: { protocol: 'http:' },
      AudioContext: class {
        constructor() { this.state = "running"; }
        createAnalyser() { return { fftSize: 256, smoothingTimeConstant: 0.3, frequencyBinCount: 128 }; }
        createMediaStreamSource() { return { connect: () => {} }; }
        close() { return Promise.resolve(); }
      }
    };
    const env = createTestEnvironment();
    global.document = env.doc;
    global.navigator = {
      mediaDevices: {
        getUserMedia: () => {
          getUserMediaCalls++;
          return new Promise(r => setTimeout(() => r(mockStream), 60));
        }
      }
    };
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    const balloons = global.document.querySelectorAll('.wish-balloon');
    balloons.forEach(b => b.click());
    balloons.forEach(b => b.click());
    balloons.forEach(b => b.click());

    await new Promise(r => setTimeout(r, 100));

    console.log("Total getUserMedia calls:", getUserMediaCalls);
    if (getUserMediaCalls === 1) {
      console.log("RESULT: PASSED ✅");
      passedTests++;
    } else {
      console.log("RESULT: FAILED ❌");
    }
  }

  // Test 7: Normal success path & cleanup
  {
    console.log("\n--- Test 7: Normal Success & Cleanup on Extinguish ---");
    let trackStopped = false;
    let contextClosed = false;
    const mockTrack = { stop: () => { trackStopped = true; } };
    const mockStream = { getTracks: () => [mockTrack] };

    global.window = {
      SURPRISE_CONFIG: {},
      location: { protocol: 'http:' },
      AudioContext: class {
        constructor() { this.state = "running"; }
        createAnalyser() { return { fftSize: 256, smoothingTimeConstant: 0.3, frequencyBinCount: 128, getByteFrequencyData: () => {} }; }
        createMediaStreamSource() { return { connect: () => {} }; }
        close() { contextClosed = true; return Promise.resolve(); }
      }
    };
    const env = createTestEnvironment();
    global.document = env.doc;
    global.navigator = {
      mediaDevices: {
        getUserMedia: async () => mockStream
      }
    };
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    const balloons = global.document.querySelectorAll('.wish-balloon');
    balloons.forEach(b => b.click());

    await new Promise(r => setTimeout(r, 50));

    global.document.getElementById('blowButton').click();

    await new Promise(r => setTimeout(r, 20));

    console.log("Stream track stopped:", trackStopped);
    console.log("AudioContext closed:", contextClosed);

    if (trackStopped && contextClosed) {
      console.log("RESULT: PASSED ✅");
      passedTests++;
    } else {
      console.log("RESULT: FAILED ❌");
    }
  }

  // Test 8: Fallback when mediaDevices is unsupported
  {
    console.log("\n--- Test 8: Fallback when mediaDevices is Unsupported ---");
    global.window = {
      SURPRISE_CONFIG: {},
      location: { protocol: 'http:' }
    };
    const env = createTestEnvironment();
    global.document = env.doc;
    global.navigator = {};
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    const balloons = global.document.querySelectorAll('.wish-balloon');
    balloons.forEach(b => b.click());

    await new Promise(r => setTimeout(r, 50));

    const micStatusText = global.document.getElementById('micStatusText').textContent;
    console.log("micStatusText:", micStatusText);

    if (micStatusText.includes("Micrófono no disponible")) {
      console.log("RESULT: PASSED ✅");
      passedTests++;
    } else {
      console.log("RESULT: FAILED ❌");
    }
  }

  console.log("\n=================================================");
  console.log(`SUMMARY: ${passedTests}/${totalTests} tests passed.`);
  console.log("=================================================");
}

runEmpiricalNodeTests().catch(console.error);
