const DEFAULT_GREETING = 'Hello sir, मैं आपकी क्या मदद कर सकता हूँ?';

const chatLogEl = document.getElementById('chat-log');
const formEl = document.getElementById('command-form');
const inputEl = document.getElementById('command-input');
const micBtn = document.getElementById('mic-btn');
const wakeBtn = document.getElementById('wake-btn');
const stopBtn = document.getElementById('stop-btn');
const installBtn = document.getElementById('install-btn');
const orbEl = document.getElementById('ultron-orb');
const statusPillEl = document.getElementById('status-pill');

let deferredInstallPrompt = null;
let recognition = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installBtn.classList.remove('hidden');
});

installBtn.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installBtn.classList.add('hidden');
});

function appendMessage(role, text) {
  const bubble = document.createElement('div');
  bubble.className = `msg ${role}`;
  bubble.textContent = text;
  chatLogEl.appendChild(bubble);
  chatLogEl.scrollTop = chatLogEl.scrollHeight;
}

function speakText(text) {
  if (!('speechSynthesis' in window) || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  utterance.lang = hasDevanagari ? 'hi-IN' : 'en-IN';
  utterance.pitch = 0.78;
  utterance.rate = 0.96;

  utterance.onstart = () => {
    orbEl.classList.add('speaking');
    statusPillEl.textContent = 'SPEAKING • FREE VOICE MODE';
    stopBtn.classList.remove('hidden');
  };
  utterance.onend = () => {
    orbEl.classList.remove('speaking');
    statusPillEl.textContent = 'ONLINE • READY';
    stopBtn.classList.add('hidden');
  };
  utterance.onerror = () => {
    orbEl.classList.remove('speaking');
    statusPillEl.textContent = 'ONLINE • READY';
    stopBtn.classList.add('hidden');
  };

  window.speechSynthesis.speak(utterance);
}

function stopVoice() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (recognition) {
    try { recognition.stop(); } catch (_) {}
  }
  orbEl.classList.remove('listening', 'speaking');
  statusPillEl.textContent = 'ONLINE • READY';
  stopBtn.classList.add('hidden');
}

function handleUserCommand(rawText) {
  const text = rawText.trim();
  if (!text) return;

  appendMessage('user', text);
  const lower = text.toLowerCase();

  if (['stop', 'stop speaking', 'रुको', 'चुप'].includes(lower)) {
    stopVoice();
    appendMessage('ultron', 'जी सर, मैंने बोलना रोक दिया है।');
    return;
  }

  if (lower.includes('अल्ट्रॉन उठो') || lower.includes('ultron utho') || lower === 'hey ultron') {
    appendMessage('ultron', DEFAULT_GREETING);
    speakText(DEFAULT_GREETING);
    return;
  }

  const reply = 'PWA shell active in Free Voice Mode. Full Gemini AI, Wake Word service, and Android device integration run inside the native ULTRON Android app.';
  appendMessage('ultron', reply);
  speakText(reply);
}

formEl.addEventListener('submit', (event) => {
  event.preventDefault();
  handleUserCommand(inputEl.value);
  inputEl.value = '';
});

wakeBtn.addEventListener('click', () => handleUserCommand('अल्ट्रॉन उठो'));
stopBtn.addEventListener('click', stopVoice);

micBtn.addEventListener('click', () => {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    appendMessage('ultron', 'Speech recognition is unavailable in this browser. Please type your command below.');
    return;
  }
  stopVoice();
  recognition = new SpeechRec();
  recognition.lang = 'hi-IN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    orbEl.classList.add('listening');
    statusPillEl.textContent = 'LISTENING • बोलिए सर';
    stopBtn.classList.remove('hidden');
  };
  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    handleUserCommand(transcript);
  };
  recognition.onerror = () => {
    orbEl.classList.remove('listening');
    statusPillEl.textContent = 'ONLINE • READY';
    stopBtn.classList.add('hidden');
  };
  recognition.onend = () => {
    orbEl.classList.remove('listening');
  };

  recognition.start();
});

appendMessage('ultron', DEFAULT_GREETING);
