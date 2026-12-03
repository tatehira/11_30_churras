(() => {
  "use strict";

  const FAKE_TOTAL_QUESTIONS = 12;

  const QUIZ_QUESTIONS = [
    {
      category: "Programação Oficial • 05 e 06 de Dezembro",
      question: "Ideia principal para fazer no aniversário do Moto Clube:",
      options: [
        "Churrascão com costela no fogo de chão e som no talo os dois dias",
        "Rolê noturno de moto às 11:30 da noite antes de abrir a resenha",
        "Campeonato de truco, sinuca e escape mais barulhento da turma",
        "Acampamento na área do evento com café reforçado no dia 06",
        "Open de carne nobre, cerveja trincando e banda de rock ao vivo"
      ]
    },
    {
      category: "Churrasco • Dia 05 de Dezembro",
      question: "Qual corte não pode faltar na grelha de jeito nenhum?",
      options: [
        "Picanha na brasa cortada na hora",
        "Costela assada lentamente por 8 horas",
        "Cupim na manteiga derretendo no alumínio",
        "Linguiça artesanal apimentada e pão de alho",
        "Fraldinha, alcatra e coraçãozinho na entrada"
      ]
    },
    {
      category: "Sobrevivência • Madrugada do 11:30",
      question: "O que garante que a galera aguente firme os dias 05 e 06/12?",
      options: [
        "Cerveja absurdamente gelada desde o meio-dia",
        "Gelo infinito, água e energético para a madrugada",
        "Churrasqueiro oficial focado sem largar a pinça",
        "Caixa de som potente tocando até o sol nascer",
        "Espaço estratégico pra quem cair antes das 3:00"
      ]
    },
    {
      category: "Estatuto da Resenha",
      question: "Qual regra de ouro deve valer no aniversário do clube?",
      options: [
        "Proibido ir embora cedo sem autorização da diretoria",
        "Quem chegar atrasado paga o primeiro saco de gelo",
        "Motos alinhadas na entrada para a foto oficial",
        "Zero mimimi na hora de rachar a conta do churrasco",
        "Respeito máximo à irmandade e zero vacilo no rolê"
      ]
    },
    {
      category: "Trilha Sonora • Etapa Final da 1ª Fase",
      question: "Qual estilo de som precisa estourar na caixa quando bater 11:30 da noite?",
      options: [
        "Rock clássico pesado pra tremer os copos da mesa",
        "Modão bruto e sertanejo raiz no último volume",
        "Eletrofunk automotivo testando o grave do paredão",
        "Pagode e samba de mesa pra cantar abraçado",
        "Mix aleatório da galera até o vizinho chamar a polícia"
      ]
    }
  ];

  const LETTERS = ["A", "B", "C", "D", "E"];

  const screens = {
    intro: document.getElementById("screen-intro"),
    quiz: document.getElementById("screen-quiz"),
    troll: document.getElementById("screen-troll")
  };

  const startBtn = document.getElementById("start-btn");
  const nextBtn = document.getElementById("next-btn");
  const trollAudioLink = document.getElementById("troll-audio-link");

  const questionCounter = document.getElementById("question-counter");
  const progressPercent = document.getElementById("progress-percent");
  const progressBarContainer = document.getElementById("progress-bar-container");
  const progressFill = document.getElementById("progress-fill");
  const questionCategory = document.getElementById("question-category");
  const questionText = document.getElementById("question-text");
  const optionsList = document.getElementById("options-list");
  const trollSummary = document.getElementById("troll-summary");

  let currentIndex = 0;
  let selectedAnswers = [];
  let activeAudio = null;
  let activeBufferSource = null;
  let audioCtx = null;
  let fallbackOscillators = [];
  let preloadedAudio = null;
  let preloadedArrayBuffer = null;
  let preloadStarted = false;

  function showScreen(targetKey) {
    Object.keys(screens).forEach((key) => {
      const el = screens[key];
      const isTarget = key === targetKey;
      el.hidden = !isTarget;
      el.classList.toggle("is-active", isTarget);
    });
  }

  function sanitizeHref(rawHref) {
    if (typeof rawHref !== "string") {
      return null;
    }
    const trimmed = rawHref.trim();
    if (!trimmed) {
      return null;
    }
    try {
      const parsed = new URL(trimmed, window.location.href);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.href;
      }
      return null;
    } catch {
      return null;
    }
  }

  function setActionState(hasSelection) {
    const isLastQuestion = currentIndex === QUIZ_QUESTIONS.length - 1;
    if (isLastQuestion) {
      nextBtn.hidden = true;
      trollAudioLink.hidden = false;
      trollAudioLink.classList.toggle("is-disabled", !hasSelection);
      trollAudioLink.setAttribute("aria-disabled", String(!hasSelection));
      trollAudioLink.tabIndex = hasSelection ? 0 : -1;
    } else {
      trollAudioLink.hidden = true;
      nextBtn.hidden = false;
      nextBtn.disabled = !hasSelection;
    }
  }

  function renderQuestion() {
    const item = QUIZ_QUESTIONS[currentIndex];
    const displayNumber = currentIndex + 1;
    const pct = Math.round((displayNumber / FAKE_TOTAL_QUESTIONS) * 100);

    questionCounter.textContent = `Pergunta ${displayNumber} de ${FAKE_TOTAL_QUESTIONS}`;
    progressPercent.textContent = `${pct}%`;
    progressFill.style.width = `${pct}%`;
    progressBarContainer.setAttribute("aria-valuenow", String(pct));

    questionCategory.textContent = item.category;
    questionText.textContent = item.question;

    optionsList.replaceChildren();
    const currentSelection = selectedAnswers[currentIndex];

    item.options.forEach((optionText, optionIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.setAttribute("role", "radio");
      const isSelected = currentSelection === optionIdx;
      btn.setAttribute("aria-checked", String(isSelected));
      if (isSelected) {
        btn.classList.add("is-selected");
      }

      const letterSpan = document.createElement("span");
      letterSpan.className = "option-letter";
      letterSpan.textContent = LETTERS[optionIdx] || String(optionIdx + 1);

      const labelSpan = document.createElement("span");
      labelSpan.className = "option-label";
      labelSpan.textContent = optionText;

      btn.appendChild(letterSpan);
      btn.appendChild(labelSpan);

      btn.addEventListener("click", () => {
        selectedAnswers[currentIndex] = optionIdx;
        Array.from(optionsList.children).forEach((child, idx) => {
          const selected = idx === optionIdx;
          child.classList.toggle("is-selected", selected);
          child.setAttribute("aria-checked", String(selected));
        });
        setActionState(true);
      });

      optionsList.appendChild(btn);
    });

    setActionState(typeof currentSelection === "number");
  }

  function stopTrollEffects() {
    document.documentElement.classList.remove("is-trolling");
    document.body.classList.remove("is-trolling");
    if (activeBufferSource) {
      try {
        activeBufferSource.stop();
        activeBufferSource.disconnect();
      } catch {
      }
      activeBufferSource = null;
    }
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio = null;
    }
    if (fallbackOscillators.length > 0) {
      fallbackOscillators.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
        }
      });
      fallbackOscillators = [];
    }
    if (audioCtx && audioCtx.state !== "closed") {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    if (typeof navigator.vibrate === "function") {
      navigator.vibrate(0);
    }
  }

  function createSaturationCurve(drive) {
    const samples = 44100;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i += 1) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * drive);
    }
    return curve;
  }

  function buildLoudestChain(ctx) {
    const preGain = ctx.createGain();
    preGain.gain.setValueAtTime(14.0, ctx.currentTime);

    const shaper = ctx.createWaveShaper();
    shaper.curve = createSaturationCurve(18);
    shaper.oversample = "4x";

    const presenceBoost = ctx.createBiquadFilter();
    presenceBoost.type = "peaking";
    presenceBoost.frequency.setValueAtTime(2200, ctx.currentTime);
    presenceBoost.Q.setValueAtTime(1.0, ctx.currentTime);
    presenceBoost.gain.setValueAtTime(12, ctx.currentTime);

    const lowBoost = ctx.createBiquadFilter();
    lowBoost.type = "lowshelf";
    lowBoost.frequency.setValueAtTime(240, ctx.currentTime);
    lowBoost.gain.setValueAtTime(6, ctx.currentTime);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-38, ctx.currentTime);
    compressor.knee.setValueAtTime(0, ctx.currentTime);
    compressor.ratio.setValueAtTime(20, ctx.currentTime);
    compressor.attack.setValueAtTime(0.001, ctx.currentTime);
    compressor.release.setValueAtTime(0.04, ctx.currentTime);

    const postGain = ctx.createGain();
    postGain.gain.setValueAtTime(4.5, ctx.currentTime);

    preGain.connect(shaper);
    shaper.connect(lowBoost);
    lowBoost.connect(presenceBoost);
    presenceBoost.connect(compressor);
    compressor.connect(postGain);
    postGain.connect(ctx.destination);

    return preGain;
  }

  function preloadAudioAsset() {
    if (preloadStarted) {
      return;
    }
    const safeUrl = sanitizeHref(trollAudioLink.getAttribute("href"));
    if (!safeUrl) {
      return;
    }
    preloadStarted = true;

    const audio = new Audio();
    audio.preload = "auto";
    audio.volume = 1.0;
    audio.loop = true;
    audio.src = safeUrl;
    audio.load();
    preloadedAudio = audio;

    fetch(safeUrl, { mode: "cors" })
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buffer) => {
        if (buffer) {
          preloadedArrayBuffer = buffer;
        }
      })
      .catch(() => {});
  }

  function playFallbackHorn() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }
    try {
      if (!audioCtx || audioCtx.state === "closed") {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      const inputNode = buildLoudestChain(audioCtx);
      const frequencies = [440, 554.37, 659.25];
      frequencies.forEach((freq) => {
        const osc = audioCtx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        osc.connect(inputNode);
        osc.start();
        fallbackOscillators.push(osc);
      });
    } catch {
    }
  }

  function renderTrollSummary() {
    const lastAnswerIdx = selectedAnswers[QUIZ_QUESTIONS.length - 1];
    const chosenIdea = QUIZ_QUESTIONS[0].options[selectedAnswers[0]] || "";
    const chosenSound = QUIZ_QUESTIONS[4].options[lastAnswerIdx] || "";

    trollSummary.replaceChildren();

    const lineOne = document.createElement("div");
    const strongOne = document.createElement("strong");
    strongOne.textContent = "Seu voto registrado na zoeira:";
    lineOne.appendChild(strongOne);

    const lineTwo = document.createElement("div");
    lineTwo.textContent = `• Ideia escolhida: ${chosenIdea}`;

    const lineThree = document.createElement("div");
    lineThree.textContent = `• Som pedido às 11:30: ${chosenSound}`;

    trollSummary.appendChild(lineOne);
    trollSummary.appendChild(lineTwo);
    trollSummary.appendChild(lineThree);
  }

  function activateTrollReveal() {
    renderTrollSummary();
    showScreen("troll");
    document.documentElement.classList.add("is-trolling");
    document.body.classList.add("is-trolling");
    if (typeof navigator.vibrate === "function") {
      navigator.vibrate([300, 100, 300, 100, 500]);
    }
  }

  function isLikelyDirectAudio(urlString) {
    return /\.(mp3|wav|ogg|m4a|aac|flac|opus)(\?.*)?$/i.test(urlString);
  }

  function playBoostedBuffer(ctx, arrayBuffer) {
    return ctx.decodeAudioData(arrayBuffer.slice(0)).then((decodedBuffer) => {
      const inputNode = buildLoudestChain(ctx);
      const source = ctx.createBufferSource();
      source.buffer = decodedBuffer;
      source.loop = true;
      source.connect(inputNode);
      source.start(0);
      activeBufferSource = source;
      if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio = null;
      }
      activateTrollReveal();
    });
  }

  function handleFinalStepClick(event) {
    if (typeof selectedAnswers[currentIndex] !== "number") {
      event.preventDefault();
      return;
    }

    const rawHref = trollAudioLink.getAttribute("href");
    const safeUrl = sanitizeHref(rawHref);
    event.preventDefault();

    if (!safeUrl) {
      activateTrollReveal();
      playFallbackHorn();
      return;
    }

    stopTrollEffects();

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
    }

    if (audioCtx && preloadedArrayBuffer) {
      playBoostedBuffer(audioCtx, preloadedArrayBuffer).catch(() => {
        playDirectFallback(safeUrl);
      });
      return;
    }

    playDirectFallback(safeUrl);

    if (audioCtx) {
      fetch(safeUrl, { mode: "cors" })
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buffer) => {
          if (buffer && audioCtx && audioCtx.state !== "closed") {
            preloadedArrayBuffer = buffer;
            return playBoostedBuffer(audioCtx, buffer);
          }
          return null;
        })
        .catch(() => {});
    }
  }

  function playDirectFallback(safeUrl) {
    const audio = preloadedAudio || new Audio(safeUrl);
    audio.volume = 1.0;
    audio.loop = true;
    audio.currentTime = 0;
    activeAudio = audio;

    audio.play().then(() => {
      activateTrollReveal();
    }).catch(() => {
      activeAudio = null;
      if (!isLikelyDirectAudio(safeUrl) && !safeUrl.startsWith(window.location.origin)) {
        window.location.assign(safeUrl);
        return;
      }
      activateTrollReveal();
      playFallbackHorn();
    });
  }

  startBtn.addEventListener("click", () => {
    currentIndex = 0;
    selectedAnswers = [];
    preloadAudioAsset();
    renderQuestion();
    showScreen("quiz");
  });

  nextBtn.addEventListener("click", () => {
    if (typeof selectedAnswers[currentIndex] !== "number") {
      return;
    }
    if (currentIndex < QUIZ_QUESTIONS.length - 1) {
      currentIndex += 1;
      renderQuestion();
    }
  });

  trollAudioLink.addEventListener("click", handleFinalStepClick);
})();
