(() => {
  "use strict";

  const config = window.SURPRISE_CONFIG || {};
  const root = document.documentElement;
  const app = document.getElementById("app");
  const scenes = [...document.querySelectorAll(".scene")];
  const music = document.getElementById("backgroundMusic");
  const soundButton = document.getElementById("soundButton");
  const toast = document.getElementById("toast");
  const wishArena = document.getElementById("wishArena");
  const wishModal = document.getElementById("wishModal");
  const wishElements = [...document.querySelectorAll(".wish-balloon")];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const wishMessages = [
    "Que este nuevo año te sorprenda con más razones para sonreír.",
    "Que la vida te siga regalando días tan bonitos como te mereces.",
    "Que cada meta que te propongas se te vaya cumpliendo, una por una.",
    "Que nunca te falte gente que te celebre como hoy.",
    "Que este año esté lleno de momentos que valga la pena recordar.",
    "Que este cumpleaños sea el inicio de un año lleno de cosas buenas."
  ];

  let activeScene = "welcome";
  let isTransitioning = false;
  let musicWanted = false;
  let confettiFrame = 0;
  let activeConfettiPieces = [];
  let motionFrame = 0;
  let lastMotionTime = 0;
  let arenaSize = { width: 0, height: 0 };
  let balloonStates = [];
  let resizeFrame = 0;

  let audioContext = null;
  let audioSource = null;
  let analyser = null;
  let frequencyData = null;
  let audioAnalysisAttempted = false;
  let audioEnergy = 0;
  let renderedEnergy = -1;

  let micStream = null;
  let micAudioContext = null;
  let micAnalyser = null;
  let micDataArray = null;
  let micFrameId = 0;
  let isMicSetupPending = false;
  let candleBlown = false;
  let blowConsecutiveFrames = 0;
  let speechRecognizer = null;
  const BLOW_THRESHOLD = 115;
  const REQUIRED_BLOW_FRAMES = 6;
  let rainEndTime = 0;

  function applyConfig() {
    const colors = config.colors || {};
    Object.entries(colors).forEach(([key, value]) => {
      const cssName = key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
      root.style.setProperty(`--${cssName}`, value);
    });
    document.querySelectorAll("[data-name]").forEach(element => {
      element.textContent = config.personName || "ti";
    });
    document.querySelectorAll("[data-greeting]").forEach(element => {
      element.textContent = config.greeting || "¡Feliz cumpleaños!";
    });
    document.getElementById("specialDate").textContent = config.specialDate || "";
    document.getElementById("finaleDate").textContent = config.specialDate || "";
    document.getElementById("mainMessage").textContent = config.mainMessage || "Tengo una sorpresa para ti.";

    const letter = config.letter || "Cada momento contigo merece ser celebrado.";
    document.getElementById("letterPreview").textContent = `${letter.replace(/\s+/g, " ").slice(0, 105)}…`;
    document.getElementById("letterBody").innerHTML = letter
      .split(/\n\s*\n/)
      .map(paragraph => `<p>${escapeHtml(paragraph)}</p>`)
      .join("");
    document.getElementById("signature").textContent = config.signature || "Con cariño,";

    (config.flowerNotes || []).slice(0, 4).forEach((note, index) => {
      const element = document.getElementById(`flowerNote${index + 1}`);
      if (element) element.textContent = note;
    });
    if (config.song) music.src = config.song;
  }

  function escapeHtml(value) {
    const node = document.createElement("div");
    node.textContent = value;
    return node.innerHTML;
  }

  const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

  async function goTo(target) {
    if (!target || target === activeScene || isTransitioning) return;
    const current = document.querySelector(`[data-scene="${activeScene}"]`);
    const next = document.querySelector(`[data-scene="${target}"]`);
    if (!next) return;

    isTransitioning = true;

    // Reversión suave del sobre de la carta al presionar regresar
    const letterEnvelope = document.getElementById("letterEnvelope");
    const readFullButton = document.getElementById("readFullButton");
    if (letterEnvelope?.classList.contains("is-open") && (activeScene === "letter" || activeScene === "full-letter")) {
      letterEnvelope.classList.remove("is-open");
      if (readFullButton) readFullButton.hidden = true;
      const hint = document.getElementById("letterHint");
      if (hint) hint.textContent = "Toca el sobre";
      await wait(reduceMotion ? 20 : 450);
    }

    app.classList.add("is-changing");
    current?.classList.add("is-leaving");
    await wait(reduceMotion ? 20 : 360);
    current?.classList.remove("is-active", "is-leaving");
    next.classList.add("is-active", "is-entering");
    activeScene = target;
    history.replaceState(null, "", `#${target}`);
    await wait(reduceMotion ? 20 : 40);
    next.classList.remove("is-entering");

    if (target === "menu" || target === "welcome") {
      resetSurpriseState();
    }

    if (target === "wishes") {
      measureWishArena();
      startBalloonMotion();
    }

    await wait(reduceMotion ? 20 : 560);
    app.classList.remove("is-changing");
    isTransitioning = false;
    next.querySelector("button:not([disabled])")?.focus({ preventScroll: true });
  }

  async function startExperience() {
    document.getElementById("startButton").classList.add("is-opening");
    musicWanted = true;
    playMusic();
    await wait(reduceMotion ? 40 : 700);
    goTo("menu");
  }

  function setupAudioAnalysis() {
    if (audioAnalysisAttempted) return;
    audioAnalysisAttempted = true;
    
    // El protocolo file:// bloquea Web Audio API por CORS y silencia el <audio>
    if (window.location.protocol === "file:") return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      audioContext = new AudioContextClass();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.82;
      frequencyData = new Uint8Array(analyser.frequencyBinCount);
      audioSource = audioContext.createMediaElementSource(music);
      audioSource.connect(analyser);
      analyser.connect(audioContext.destination);
    } catch {
      analyser = null;
      frequencyData = null;
    }
  }

  function playMusic() {
    if (!music.src) return;
    music.volume = 0.38;
    musicWanted = true;
    
    // Call play() synchronously inside the user gesture event loop for Safari/iOS compatibility
    const playPromise = music.play();
    if (playPromise !== undefined) {
      playPromise.then(() => {
        setSoundState(true);
        try {
          setupAudioAnalysis();
          if (audioContext?.state === "suspended") audioContext.resume();
        } catch {
          // Audio WebAudio analysis fallback
        }
      }).catch(error => {
        // If autoplay is blocked, prompt sound button
        musicWanted = false;
        setSoundState(false);
      });
    }
  }

  function toggleMusic() {
    if (music.paused) playMusic();
    else {
      music.pause();
      musicWanted = false;
      setSoundState(false);
    }
  }

  function setSoundState(on) {
    soundButton.classList.toggle("is-playing", on);
    soundButton.setAttribute("aria-pressed", String(on));
    soundButton.setAttribute("aria-label", on ? "Pausar música" : "Activar música");
  }

  function sampleAudioEnergy() {
    if (!analyser || !frequencyData || music.paused) {
      audioEnergy *= 0.9;
      return audioEnergy;
    }
    try {
      analyser.getByteFrequencyData(frequencyData);
      const end = Math.min(18, frequencyData.length);
      let total = 0;
      for (let index = 1; index < end; index += 1) total += frequencyData[index];
      const average = total / Math.max(1, end - 1) / 255;
      const normalized = Math.max(0, (average - 0.06) * 1.45);
      audioEnergy = audioEnergy * 0.82 + normalized * 0.18;
      if (Math.abs(audioEnergy - renderedEnergy) > 0.015) {
        root.style.setProperty("--audio-energy", audioEnergy.toFixed(3));
        renderedEnergy = audioEnergy;
      }
    } catch {
      analyser = null;
      frequencyData = null;
      audioEnergy = 0;
    }
    return audioEnergy;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
  }

  function createAmbientStars() {
    const container = document.getElementById("ambientStars");
    if (!container) return;
    container.innerHTML = "";
    const count = reduceMotion ? 6 : 16;
    const starSymbols = ["✦", "✨", "★", "✧"];
    for (let index = 0; index < count; index += 1) {
      const star = document.createElement("i");
      star.textContent = starSymbols[index % starSymbols.length];
      star.style.setProperty("--x", `${3 + Math.random() * 94}%`);
      star.style.setProperty("--delay", `${Math.random() * -14}s`);
      star.style.setProperty("--duration", `${8 + Math.random() * 10}s`);
      star.style.setProperty("--size", `${12 + Math.random() * 14}px`);
      container.appendChild(star);
    }
  }

  function createBalloonStates() {
    const directionPairs = [[31, 24], [-27, 30], [34, -23], [-30, -26], [25, -32], [-33, 22]];
    balloonStates = wishElements.map((element, index) => ({
      element,
      index,
      x: 0,
      y: 0,
      width: element.offsetWidth || 64,
      height: element.offsetHeight || 84,
      vx: directionPairs[index][0],
      vy: directionPairs[index][1],
      popped: false
    }));
  }

  function measureWishArena() {
    if (!wishArena) return;
    const rect = wishArena.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      if (activeScene === "wishes") setTimeout(measureWishArena, 60);
      return;
    }
    const previous = arenaSize;
    arenaSize = { width: rect.width, height: rect.height };
    if (!balloonStates.length) createBalloonStates();

    const slots = [[.06,.08], [.38,.04], [.68,.10], [.12,.50], [.46,.48], [.76,.52]];
    balloonStates.forEach((state, index) => {
      state.width = state.element.offsetWidth || state.width || 64;
      state.height = state.element.offsetHeight || state.height || 84;
      const maxX = Math.max(0, arenaSize.width - state.width);
      const maxY = Math.max(0, arenaSize.height - state.height);
      if (!previous.width || !previous.height) {
        state.x = maxX * slots[index][0];
        state.y = maxY * slots[index][1];
      } else {
        state.x = Math.min(maxX, Math.max(0, state.x * arenaSize.width / previous.width));
        state.y = Math.min(maxY, Math.max(0, state.y * arenaSize.height / previous.height));
      }
      renderBalloon(state, 0);
    });
  }

  function renderBalloon(state, energy) {
    if (state.popped) return;
    const scale = 1 + Math.min(0.045, energy * 0.045);
    state.element.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
  }

  function resolveBalloonCollisions() {
    for (let first = 0; first < balloonStates.length; first += 1) {
      const a = balloonStates[first];
      if (a.popped) continue;
      for (let second = first + 1; second < balloonStates.length; second += 1) {
        const b = balloonStates[second];
        if (b.popped) continue;
        const ax = a.x + a.width / 2;
        const ay = a.y + a.height * 0.42;
        const bx = b.x + b.width / 2;
        const by = b.y + b.height * 0.42;
        const dx = bx - ax;
        const dy = by - ay;
        const minimumDistance = (a.width + b.width) * 0.41;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared >= minimumDistance * minimumDistance || distanceSquared === 0) continue;

        const distance = Math.sqrt(distanceSquared);
        const nx = dx / distance;
        const ny = dy / distance;
        const overlap = (minimumDistance - distance) / 2;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const aNormal = a.vx * nx + a.vy * ny;
        const bNormal = b.vx * nx + b.vy * ny;
        if (aNormal > bNormal) {
          a.vx += (bNormal - aNormal) * nx;
          a.vy += (bNormal - aNormal) * ny;
          b.vx += (aNormal - bNormal) * nx;
          b.vy += (aNormal - bNormal) * ny;
        }
      }
    }
  }

  function updateBalloons(deltaSeconds, energy) {
    balloonStates.forEach(state => {
      if (state.popped) return;
      state.x += state.vx * deltaSeconds;
      state.y += state.vy * deltaSeconds;
      const maxX = Math.max(0, arenaSize.width - state.width);
      const maxY = Math.max(0, arenaSize.height - state.height);
      if (state.x <= 0 || state.x >= maxX) {
        state.x = Math.min(maxX, Math.max(0, state.x));
        state.vx *= -1;
      }
      if (state.y <= 0 || state.y >= maxY) {
        state.y = Math.min(maxY, Math.max(0, state.y));
        state.vy *= -1;
      }
    });
    resolveBalloonCollisions();
    balloonStates.forEach(state => renderBalloon(state, energy));
  }

  function balloonMotion(time) {
    if (!lastMotionTime) lastMotionTime = time;
    const deltaSeconds = Math.min(0.034, (time - lastMotionTime) / 1000);
    lastMotionTime = time;
    if (activeScene === "wishes" && !document.hidden && arenaSize.width) {
      const energy = sampleAudioEnergy();
      if (!reduceMotion) updateBalloons(deltaSeconds, energy);
    }
    motionFrame = requestAnimationFrame(balloonMotion);
  }

  function startBalloonMotion() {
    if (!balloonStates.length) measureWishArena();
    if (!motionFrame) motionFrame = requestAnimationFrame(balloonMotion);
  }

  function popBalloon(index) {
    const state = balloonStates.find(item => item.index === index);
    if (!state || state.popped) return;
    state.popped = true;
    state.element.style.pointerEvents = "none";

    // Confetti burst directly at exact (x, y) coordinates of the popped balloon
    const rect = state.element.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    const balloonColor = getComputedStyle(state.element).getPropertyValue("--balloon-color").trim() || "#d9577d";

    launchConfetti(originX, originY, {
      colors: [balloonColor, "#d7a65d", "#ffffff", "#fff3f6"]
    });

    const position = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0)`;
    state.element.style.setProperty("--balloon-position", position);
    state.element.classList.add("is-popping");
    state.element.setAttribute("aria-hidden", "true");
    state.element.setAttribute("tabindex", "-1");

    setTimeout(() => {
      state.element.hidden = true;
      showWish(index);

      const totalPopped = balloonStates.filter(b => b.popped).length;
      if (totalPopped === 6) {
        unlockCakeSection();
      }
    }, reduceMotion ? 20 : 320);
  }

  function unlockCakeSection() {
    const cakeWish = document.getElementById("cakeWish") || document.querySelector(".cake-wish");
    if (!cakeWish || !cakeWish.classList.contains("is-locked")) return;

    cakeWish.classList.remove("is-locked");
    cakeWish.classList.add("is-unlocked");

    const wishesScene = document.querySelector(".scene--wishes");
    if (wishesScene) {
      wishesScene.classList.add("has-unlocked-cake");
    }

    initMicrophoneBlowDetection();

    setTimeout(() => {
      cakeWish.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      launchConfetti(); // Celebration burst when cake unlocks
    }, 400);
  }

  function showWish(index) {
    document.getElementById("wishMessage").textContent = wishMessages[index];
    if (typeof wishModal.showModal === "function") {
      if (!wishModal.open) wishModal.showModal();
    } else {
      wishModal.setAttribute("open", "");
    }
  }

  function closeWish() {
    if (typeof wishModal.close === "function") wishModal.close();
    else wishModal.removeAttribute("open");
  }

  async function initMicrophoneBlowDetection() {
    if (candleBlown || micStream || isMicSetupPending) return;

    const micStatusIcon = document.getElementById("micStatusIcon");
    const micStatusText = document.getElementById("micStatusText");
    const micStatus = document.getElementById("micStatus");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicFallbackState("Sopla con el botón 💨 (Micrófono no disponible)");
      return;
    }

    isMicSetupPending = true;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (candleBlown) {
        if (micStream) micStream.getTracks().forEach(track => track.stop());
        micStream = null;
        return;
      }
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      micAudioContext = new AudioContextClass();
      if (micAudioContext.state === "suspended") {
        await micAudioContext.resume();
        if (candleBlown) return;
      }
      micAnalyser = micAudioContext.createAnalyser();
      micAnalyser.fftSize = 256;
      micAnalyser.smoothingTimeConstant = 0.3;

      const micSource = micAudioContext.createMediaStreamSource(micStream);
      micSource.connect(micAnalyser);
      micDataArray = new Uint8Array(micAnalyser.frequencyBinCount);

      // Web Speech Recognition for phrase "Feliz Cumpleaños"
      const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognitionClass && !speechRecognizer) {
        try {
          speechRecognizer = new SpeechRecognitionClass();
          speechRecognizer.lang = "es-ES";
          speechRecognizer.continuous = true;
          speechRecognizer.interimResults = true;
          speechRecognizer.onresult = (event) => {
            if (candleBlown) return;
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const transcript = event.results[i][0].transcript.toLowerCase();
              if (transcript.includes("feliz") || transcript.includes("cumple") || transcript.includes("felicidades") || transcript.includes("cumpleaños")) {
                extinguishCandle("speech");
                if (speechRecognizer) {
                  try { speechRecognizer.stop(); } catch (e) {}
                }
                break;
              }
            }
          };
          speechRecognizer.start();
        } catch (e) {
          console.warn("Speech recognition error:", e);
        }
      }

      if (micStatus) {
        micStatus.classList.remove("is-denied");
        micStatus.classList.add("is-listening");
      }
      if (micStatusIcon) micStatusIcon.textContent = "🎙️";
      if (micStatusText) micStatusText.innerHTML = '¡Escuchando! Di <strong>"¡Feliz Cumpleaños!"</strong> 🗣️ o sopla fuerte al micrófono 💨';

      const micBtn = document.getElementById("micActivateButton");
      if (micBtn) {
        micBtn.disabled = true;
        micBtn.textContent = "Micrófono activo 🎙️";
      }

      startMicAnalysisLoop();
    } catch (err) {
      console.warn("Microphone access denied or failed:", err);
      if (micStream) {
        micStream.getTracks().forEach(t => t.stop());
        micStream = null;
      }
      setMicFallbackState("Sopla con el botón 💨");
    } finally {
      isMicSetupPending = false;
    }
  }

  function setMicFallbackState(message) {
    if (candleBlown) return;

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

  function startMicAnalysisLoop() {
    if (candleBlown || !micAnalyser || !micDataArray) return;

    micAnalyser.getByteFrequencyData(micDataArray);

    let sum = 0;
    const sampleBins = Math.min(25, micDataArray.length);
    for (let i = 1; i < sampleBins; i++) {
      sum += micDataArray[i];
    }
    const avgEnergy = sum / Math.max(1, sampleBins - 1);

    if (avgEnergy > BLOW_THRESHOLD) {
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

  function extinguishCandle(source = "button") {
    if (candleBlown) return;
    candleBlown = true;

    if (speechRecognizer) {
      try { speechRecognizer.stop(); } catch (e) {}
      speechRecognizer = null;
    }

    // Clean up audio stream tracks & cancel animation frame loop
    if (micFrameId) {
      cancelAnimationFrame(micFrameId);
      micFrameId = 0;
    }
    if (micStream) {
      micStream.getTracks().forEach(track => track.stop());
      micStream = null;
    }
    if (micAudioContext && micAudioContext.state !== "closed") {
      micAudioContext.close().catch(() => {});
    }

    // Disable fallback buttons & update status text
    const blowBtn = document.getElementById("blowButton");
    if (blowBtn) {
      blowBtn.disabled = true;
      blowBtn.textContent = "¡Deseo pedido! ✨";
    }
    const micBtn = document.getElementById("micActivateButton");
    if (micBtn) {
      micBtn.disabled = true;
      micBtn.textContent = "Micrófono activo 🎙️";
    }

    const micStatusText = document.getElementById("micStatusText");
    const micStatusIcon = document.getElementById("micStatusIcon");
    const micStatus = document.getElementById("micStatus");
    if (micStatus) micStatus.classList.remove("is-listening", "is-denied");
    if (micStatusIcon) micStatusIcon.textContent = "✨";
    if (micStatusText) {
      if (source === "speech") micStatusText.textContent = '¡Dijiste "¡Feliz Cumpleaños!"! 🎉';
      else if (source === "mic") micStatusText.textContent = "¡Soplaste la vela! 🎉";
      else micStatusText.textContent = "¡Vela apagada! 🎉";
    }

    // Candle extinguish & ember cooldown
    const celebrationCake = document.getElementById("celebrationCake");
    if (celebrationCake) {
      celebrationCake.classList.add("is-blown");
    }

    // Global Lights Off darkening
    if (app) {
      app.classList.add("is-lights-off");
    }

    // Cake spotlight glow aura, shimmer & sparkles
    setTimeout(() => {
      if (celebrationCake) {
        celebrationCake.classList.add("is-glowing");
      }
    }, 300);

    // Wish fulfilled banner & Return button reveal
    const fulfilledMessage = document.getElementById("wishFulfilled");
    if (fulfilledMessage) {
      fulfilledMessage.hidden = false;
      requestAnimationFrame(() => fulfilledMessage.classList.add("is-visible"));
    }

    const cakeReturnButton = document.getElementById("cakeReturnButton");
    if (cakeReturnButton) {
      cakeReturnButton.hidden = false;
      requestAnimationFrame(() => cakeReturnButton.classList.add("is-visible"));
    }

    // Launch continuous epic confetti rain (5.5s)
    launchConfettiRain();
  }

  function blowCandle() {
    extinguishCandle("button");
  }

  function launchConfettiRain(options = {}) {
    const durationMs = options.durationMs || 5500;
    rainEndTime = Date.now() + durationMs;
    launchConfetti(null, null, {
      count: reduceMotion ? 40 : 120,
      colors: ["#ffd700", "#f4bfd0", "#741a32", "#d7a65d", "#ffffff", "#c7bfd4", "#fadb7f"]
    });
  }

  function launchConfetti(originX, originY, options = {}) {
    const canvas = document.getElementById("confetti");
    const context = canvas.getContext("2d");
    if (!context) return;

    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(innerWidth * dpr) || canvas.height !== Math.round(innerHeight * dpr)) {
      canvas.width = Math.round(innerWidth * dpr);
      canvas.height = Math.round(innerHeight * dpr);
      canvas.style.width = `${innerWidth}px`;
      canvas.style.height = `${innerHeight}px`;
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const defaultColors = ["#f3bdc9", "#8d1538", "#d7a65d", "#fff3f6", "#c7bfd4", "#ffd700"];
    const colors = options.colors || defaultColors;
    const isExplosion = typeof originX === "number" && typeof originY === "number";

    const targetX = isExplosion ? originX : innerWidth / 2;
    const targetY = isExplosion ? originY : innerHeight * 0.66;
    const count = options.count || (reduceMotion ? (isExplosion ? 25 : 36) : (isExplosion ? 55 : 105));
    const shapes = ["rect", "circle", "heart"];

    const newPieces = Array.from({ length: count }, () => {
      const angle = isExplosion ? Math.random() * Math.PI * 2 : (Math.random() - 0.5) * Math.PI;
      const speed = isExplosion ? (3 + Math.random() * 9) : (7 + Math.random() * 10);
      const vx = isExplosion ? Math.cos(angle) * speed : (Math.random() - 0.5) * 13;
      const vy = isExplosion ? Math.sin(angle) * speed - 2 : -7 - Math.random() * 12;

      return {
        x: targetX + (Math.random() - 0.5) * 16,
        y: targetY + (Math.random() - 0.5) * 16,
        vx,
        vy,
        gravity: 0.22 + Math.random() * 0.12,
        size: 4 + Math.random() * 7,
        rotationX: Math.random() * Math.PI * 2,
        rotationY: Math.random() * Math.PI * 2,
        spinX: (Math.random() - 0.5) * 0.25,
        spinY: (Math.random() - 0.5) * 0.25,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.04 + Math.random() * 0.06,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0,
        maxLife: isExplosion ? (120 + Math.random() * 60) : (180 + Math.random() * 60)
      };
    });

    activeConfettiPieces.push(...newPieces);

    if (!confettiFrame) {
      const tick = () => {
        context.clearRect(0, 0, innerWidth, innerHeight);
        const beatScale = 1 + Math.min(0.12, audioEnergy * 0.12);
        const now = Date.now();

        // Continuous top-spawning emitter during active rain window (5.5s)
        if (now < rainEndTime) {
          const maxCap = reduceMotion ? 80 : 450;
          const spawnCount = reduceMotion ? 2 : 7;
          if (activeConfettiPieces.length < maxCap) {
            for (let k = 0; k < spawnCount; k++) {
              activeConfettiPieces.push({
                x: Math.random() * innerWidth,
                y: -20 - Math.random() * 20,
                vx: (Math.random() - 0.5) * 2.6,
                vy: 2.2 + Math.random() * 3.8,
                gravity: 0.04 + Math.random() * 0.06,
                size: 5 + Math.random() * 8,
                rotationX: Math.random() * Math.PI * 2,
                rotationY: Math.random() * Math.PI * 2,
                spinX: (Math.random() - 0.5) * 0.16,
                spinY: (Math.random() - 0.5) * 0.16,
                wobble: Math.random() * Math.PI * 2,
                wobbleSpeed: 0.04 + Math.random() * 0.06,
                shape: shapes[Math.floor(Math.random() * shapes.length)],
                color: colors[Math.floor(Math.random() * colors.length)],
                life: 0,
                maxLife: 240 + Math.random() * 120
              });
            }
          }
        }

        for (let i = activeConfettiPieces.length - 1; i >= 0; i--) {
          const piece = activeConfettiPieces[i];
          piece.life += 1;
          piece.x += piece.vx;
          piece.y += piece.vy;
          if (piece.wobble !== undefined) {
            piece.wobble += piece.wobbleSpeed || 0.05;
            piece.x += Math.sin(piece.wobble) * 0.8;
          }
          piece.vy += piece.gravity - audioEnergy * 0.012;
          if (piece.rotationX !== undefined) {
            piece.rotationX += piece.spinX || 0.05;
            piece.rotationY += piece.spinY || 0.05;
          } else if (piece.rotation !== undefined) {
            piece.rotation += piece.spin || 0.1;
          }

          if (piece.y >= innerHeight + 40 || piece.life >= piece.maxLife) {
            activeConfettiPieces.splice(i, 1);
            continue;
          }

          context.save();
          context.translate(piece.x, piece.y);
          if (piece.rotationX !== undefined) {
            context.rotate(piece.rotationX);
            const scaleY = Math.cos(piece.rotationY);
            context.scale(beatScale, beatScale * scaleY);
          } else {
            context.rotate(piece.rotation || 0);
            context.scale(beatScale, beatScale);
          }

          context.fillStyle = piece.color;

          if (piece.shape === "circle") {
            context.beginPath();
            context.arc(0, 0, piece.size / 2, 0, Math.PI * 2);
            context.fill();
          } else if (piece.shape === "heart" || piece.shape === "star") {
            context.font = `${Math.round(piece.size * 1.3)}px sans-serif`;
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText("✦", 0, 0);
          } else {
            context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
          }
          context.restore();
        }

        if (activeConfettiPieces.length > 0 || Date.now() < rainEndTime) {
          confettiFrame = requestAnimationFrame(tick);
        } else {
          context.clearRect(0, 0, innerWidth, innerHeight);
          confettiFrame = 0;
        }
      };
      confettiFrame = requestAnimationFrame(tick);
    }
  }

  function createPetals(count = 14) {
    const container = document.querySelector(".scene--flowers");
    if (!container) return;
    for (let i = 0; i < count; i += 1) {
      const petal = document.createElement("div");
      petal.className = "falling-petal";
      const startX = 15 + Math.random() * 70;
      petal.style.left = `${startX}%`;
      petal.style.top = `${12 + Math.random() * 20}%`;
      petal.style.setProperty("--size", `${14 + Math.random() * 10}px`);
      petal.style.setProperty("--duration", `${2.8 + Math.random() * 2}s`);
      petal.style.setProperty("--drift", `${(Math.random() - 0.5) * 130}px`);
      petal.style.setProperty("--spin", `${180 + Math.random() * 360}deg`);
      petal.style.animationDelay = `${Math.random() * 0.35}s`;
      container.appendChild(petal);
      setTimeout(() => petal.remove(), 5000);
    }
  }

  function triggerBouquetReveal() {
    const bouquetLarge = document.querySelector(".bouquet--large");
    if (!bouquetLarge) return;
    bouquetLarge.removeEventListener("click", triggerBouquetReveal);

    const hint = document.getElementById("bouquetHint");
    if (hint) hint.style.opacity = "0";

    bouquetLarge.classList.add("bouquet-bounce");
    createPetals(45);

    const notes = document.querySelectorAll(".flower-note");
    notes.forEach((note, index) => {
      setTimeout(() => {
        note.classList.add("is-revealed");
      }, 300 + (index * 250));
    });
  }

  function resetSurpriseState() {
    document.getElementById("startButton")?.classList.remove("is-opening");
    candleBlown = false;
    blowConsecutiveFrames = 0;

    if (speechRecognizer) {
      try { speechRecognizer.stop(); } catch (e) {}
      speechRecognizer = null;
    }
    if (micFrameId) {
      cancelAnimationFrame(micFrameId);
      micFrameId = 0;
    }
    if (micStream) {
      micStream.getTracks().forEach(track => track.stop());
      micStream = null;
    }
    if (micAudioContext && micAudioContext.state !== "closed") {
      micAudioContext.close().catch(() => {});
    }

    if (app) app.classList.remove("is-lights-off");

    const celebrationCake = document.getElementById("celebrationCake");
    if (celebrationCake) {
      celebrationCake.classList.remove("is-blown", "is-glowing");
    }

    const blowBtn = document.getElementById("blowButton");
    if (blowBtn) {
      blowBtn.disabled = false;
      blowBtn.textContent = "Soplar vela 💨";
    }
    const micBtn = document.getElementById("micActivateButton");
    if (micBtn) {
      micBtn.disabled = false;
      micBtn.textContent = "Usar micrófono 🎙️";
    }

    const micStatus = document.getElementById("micStatus");
    const micStatusText = document.getElementById("micStatusText");
    const micStatusIcon = document.getElementById("micStatusIcon");
    if (micStatus) micStatus.classList.remove("is-listening", "is-denied");
    if (micStatusIcon) micStatusIcon.textContent = "🎙️";
    if (micStatusText) micStatusText.innerHTML = 'Di <strong>"¡Feliz Cumpleaños!"</strong> 🗣️ o usa el micrófono';

    const fulfilledMessage = document.getElementById("wishFulfilled");
    if (fulfilledMessage) {
      fulfilledMessage.hidden = true;
      fulfilledMessage.classList.remove("is-visible");
    }

    const cakeReturnButton = document.getElementById("cakeReturnButton");
    if (cakeReturnButton) {
      cakeReturnButton.hidden = true;
      cakeReturnButton.classList.remove("is-visible");
    }

    balloonStates.forEach(state => {
      state.popped = false;
      state.element.hidden = false;
      state.element.classList.remove("is-popping");
      state.element.style.pointerEvents = "auto";
      state.element.removeAttribute("aria-hidden");
      state.element.removeAttribute("tabindex");
    });

    const cakeWish = document.getElementById("cakeWish") || document.querySelector(".cake-wish");
    if (cakeWish) {
      cakeWish.classList.add("is-locked");
      cakeWish.classList.remove("is-unlocked");
    }
    const wishesScene = document.querySelector(".scene--wishes");
    if (wishesScene) {
      wishesScene.classList.remove("has-unlocked-cake");
    }

    const bouquetLarge = document.querySelector(".bouquet--large");
    if (bouquetLarge) {
      bouquetLarge.classList.remove("bouquet-bounce");
      const hint = document.getElementById("bouquetHint");
      if (hint) hint.style.opacity = "1";
      bouquetLarge.removeEventListener("click", triggerBouquetReveal);
      bouquetLarge.addEventListener("click", triggerBouquetReveal);
    }
    document.querySelectorAll(".flower-note").forEach(note => {
      note.classList.remove("is-revealed");
    });
  }

  document.getElementById("startButton").addEventListener("click", startExperience);
  soundButton.addEventListener("click", toggleMusic);
  document.getElementById("blowButton").addEventListener("click", blowCandle);
  document.getElementById("micActivateButton")?.addEventListener("click", () => initMicrophoneBlowDetection());
  document.getElementById("cakeReturnButton")?.addEventListener("click", () => {
    resetSurpriseState();
    goTo("menu");
  });
  document.getElementById("wishClose").addEventListener("click", closeWish);
  wishModal.addEventListener("click", event => {
    if (event.target === event.currentTarget) closeWish();
  });
  wishElements.forEach(element => {
    const handlePop = (e) => {
      e.preventDefault();
      popBalloon(Number(element.dataset.wishIndex));
    };
    element.addEventListener("click", handlePop);
  });
  document.querySelectorAll("[data-target]").forEach(button => {
    button.addEventListener("click", () => goTo(button.dataset.target));
  });
  document.getElementById("letterEnvelope").addEventListener("click", async event => {
    const envelope = event.currentTarget;
    const readFullBtn = document.getElementById("readFullButton");
    if (!envelope.classList.contains("is-open")) {
      envelope.classList.add("is-open");
      document.getElementById("letterHint").textContent = "Toca la carta o el botón para leerla";
      if (readFullBtn) {
        readFullBtn.hidden = false;
        readFullBtn.style.display = "inline-block";
      }
      return;
    }
    goTo("full-letter");
  });
  document.getElementById("readFullButton")?.addEventListener("click", () => goTo("full-letter"));

  const bouquetLarge = document.querySelector(".bouquet--large");
  if (bouquetLarge) {
    bouquetLarge.addEventListener("click", triggerBouquetReveal);
  }

  addEventListener("resize", () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(measureWishArena);
  }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    lastMotionTime = 0;
    if (document.hidden && !music.paused) music.pause();
    else if (!document.hidden && musicWanted) playMusic();
  });
  music.addEventListener("play", () => setSoundState(true));
  music.addEventListener("pause", () => setSoundState(false));
  music.addEventListener("error", () => {
    musicWanted = false;
    setSoundState(false);
  });

  applyConfig();
  createAmbientStars();
  const requestedScene = location.hash.slice(1);
  if (scenes.some(scene => scene.dataset.scene === requestedScene)) {
    document.querySelector(".scene.is-active")?.classList.remove("is-active");
    document.querySelector(`[data-scene="${requestedScene}"]`)?.classList.add("is-active");
    activeScene = requestedScene;
  }
  if (activeScene === "wishes") requestAnimationFrame(() => {
    measureWishArena();
    startBalloonMotion();
  });

  // Reanudar música en cualquier interacción si hubo fallos de red o el dispositivo la pauso inesperadamente.
  const ensureMusicPlays = () => {
    if (musicWanted && music.paused && !document.hidden && activeScene !== "welcome") {
      playMusic();
    }
  };
  document.addEventListener("pointerdown", ensureMusicPlays, { passive: true });
  document.addEventListener("touchstart", ensureMusicPlays, { passive: true });
  document.addEventListener("keydown", ensureMusicPlays, { passive: true });

  if (activeScene !== "welcome") {
    playMusic();
  }
})();
