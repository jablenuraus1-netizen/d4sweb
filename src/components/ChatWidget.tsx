import { useEffect, useRef, useState } from 'react';
import { BUILDS } from '../data';
import { SITE } from '../config';

type ChatMessage = { id: number; role: 'user' | 'ai'; text: string };
type ChatLanguage = 'bn-BD' | 'en-US';
type SpeechRecognitionResultLike = { isFinal: boolean; 0: { transcript: string } };
type D4SSpeechRecognitionLike = {
  lang: string; interimResults: boolean; onresult: ((event: { results: ArrayLike<SpeechRecognitionResultLike> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void;
};
type AgentWindow = Window & { puter?: { ai?: { chat: (prompt: Array<{ role: string; content: string }>, options?: { model?: string }) => Promise<unknown> } }; SpeechRecognition?: new () => D4SSpeechRecognitionLike; webkitSpeechRecognition?: new () => D4SSpeechRecognitionLike };
function agentWindow(): AgentWindow { return window as AgentWindow; }
type TransformersModule = { pipeline: (task: string, model: string, options?: Record<string, unknown>) => Promise<any>; env: { useBrowserCache: boolean } };

const MOBILE_MODEL = 'onnx-community/Qwen3-0.6B-ONNX';
const DESKTOP_MODEL = 'onnx-community/Qwen3-1.7B-ONNX';
const WHISPER_MODEL = 'onnx-community/whisper-tiny';
const SITE_INFO = {
  brand: SITE.brand,
  fullName: SITE.fullName,
  city: SITE.city,
  email: SITE.email,
  hours: SITE.hours,
  consultation: SITE.consultationDuration,
  services: BUILDS.map((item) => ({ name: item.name, description: item.shortDescription, timeline: item.timeline })),
  pricing: 'No fixed prices are published. Projects are scoped individually after a free 30-minute consultation.',
};
const RULES: Array<{ words: string[]; answer: (lang: string) => string }> = [
  { words: ['price', 'pricing', 'cost', 'dam', 'dām', 'দাম', 'কত টাকা', 'koto taka'], answer: (l) => l === 'bn' ? 'D4S নির্দিষ্ট/প্রকাশিত কোনো fixed price দেয় না। কাজের scope বুঝে quotation দেওয়া হয়। বিনামূল্যে ৩০ মিনিটের consultation বুক করুন।' : l === 'banglish' ? 'D4S er kono fixed/published price nei. Project scope bujhe quotation deya hoy. Free 30-minute consultation book korun.' : 'D4S does not publish fixed prices. Each project is scoped individually. Book a free 30-minute consultation for a quote.' },
  { words: ['service', 'services', 'what do you do', 'ki ki kaj', 'ki service', 'সার্ভিস', 'সেবা', 'কী কী কাজ'], answer: (l) => l === 'bn' ? 'আমাদের সার্ভিস ও বিল্ডগুলো: ' + SITE_INFO.services.map((s) => s.name).join('، ') + '। বিস্তারিত দেখতে Services পেজ দেখুন।' : l === 'banglish' ? 'Amader services/builds: ' + SITE_INFO.services.map((s) => s.name).join(', ') + '. Details er jonno Services page dekhun.' : 'Our services and builds include: ' + SITE_INFO.services.map((s) => s.name).join(', ') + '. Visit the Services page for details.' },
  { words: ['contact', 'email', 'যোগাযোগ', 'ইমেইল', 'mail'], answer: (l) => l === 'bn' ? 'যোগাযোগ: ' + SITE_INFO.email + '। অবস্থান: ' + SITE_INFO.city + '। ওয়েবসাইটের Book পেজ থেকে inquiry পাঠাতে পারেন।' : l === 'banglish' ? 'Contact: ' + SITE_INFO.email + '. Location: ' + SITE_INFO.city + '. Website er Book page diye inquiry pathate paren.' : 'Contact: ' + SITE_INFO.email + '. Location: ' + SITE_INFO.city + '. You can also send an inquiry from the Book page.' },
  { words: ['location', 'address', 'where are you', 'ঠিকানা', 'কোথায়', 'kothay'], answer: (l) => l === 'bn' ? 'D4S-এর প্রকাশিত অবস্থান: ' + SITE_INFO.city + '।' : l === 'banglish' ? 'D4S er listed location: ' + SITE_INFO.city + '.' : 'D4S listed location: ' + SITE_INFO.city + '.' },
  { words: ['working hours', 'opening hours', 'office hours', 'সময়', 'কখন খোলা'], answer: (l) => l === 'bn' ? 'প্রকাশিত সময়সূচি: ' + SITE_INFO.hours + '।' : l === 'banglish' ? 'Listed working hours: ' + SITE_INFO.hours + '.' : 'Published working hours: ' + SITE_INFO.hours + '.' },
];

let transformersPromise: Promise<TransformersModule> | null = null;
let qwenPromise: Promise<any> | null = null;
let whisperPromise: Promise<any> | null = null;
let puterPromise: Promise<void> | null = null;
let puterDisabled = false;
function detectLanguage(text: string): 'bn' | 'banglish' | 'en' {
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/\b(dam|koto|chai|lagbe|kivabe|ase|ache|nai|hobe|korbo|korben|apni|amar|amake|ki|keno|kothay|valo|bhalo)\b/i.test(text)) return 'banglish';
  return 'en';
}
function localRule(text: string): string | null {
  const q = text.toLocaleLowerCase();
  const lang = detectLanguage(text);
  if (/^(hi|hello|hey|assalamu alaikum|আসসালামু আলাইকুম|হ্যালো|হাই)[!., ]*$/i.test(q)) {
    return lang === 'bn' ? 'হ্যালো! D4S Platform-এ স্বাগতম। কী জানতে চান?' : lang === 'banglish' ? 'Hello! D4S Platform e welcome. Ki jante chan?' : 'Hello! Welcome to D4S Platform. What would you like to know?';
  }
  for (const rule of RULES) if (rule.words.some((word) => q.includes(word))) return rule.answer(lang);
  if (/^(dark mode|light mode)$/i.test(q)) return q === 'dark mode' ? '__DARK__' : '__LIGHT__';
  const math = q.match(/^(?:what is )?([\d\s()+*/.%\-]+)\??$/i);
  if (math && /\d/.test(math[1])) {
    const expression = math[1].replace(/\s/g, '');
    if (/^[\d()+*/.%\-]+$/.test(expression)) {
      try {
        const value = Function('"use strict";return (' + expression + ')')();
        if (typeof value === 'number' && Number.isFinite(value)) return String(value);
      } catch { /* not a valid calculation */ }
    }
  }
  return null;
}
function loadTransformers(): Promise<TransformersModule> {
  if (!transformersPromise) {
    const url = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2';
    transformersPromise = import(/* @vite-ignore */ url).then((module: TransformersModule) => {
      module.env.useBrowserCache = true;
      return module;
    });
  }
  return transformersPromise;
}
function canDownload(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !connection?.saveData && connection?.effectiveType !== '2g' && connection?.effectiveType !== 'slow-2g';
}
function isMobileDevice(): boolean {
  return window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 820;
}
async function loadWhisper(): Promise<any> {
  if (whisperPromise) return whisperPromise;
  if (!canDownload()) return null;
  whisperPromise = (async () => {
    try {
      const { pipeline } = await loadTransformers();
      const devices = (navigator as Navigator & { gpu?: unknown }).gpu ? ['webgpu', 'wasm'] : ['wasm'];
      for (const device of devices) {
        try {
          return await pipeline('automatic-speech-recognition', WHISPER_MODEL, { device, dtype: 'q8', progress_callback: () => undefined });
        } catch { /* try the next supported runtime */ }
      }
      return null;
    } catch { whisperPromise = null; return null; }
  })();
  const result = await whisperPromise;
  if (!result) whisperPromise = null;
  return result;
}
async function loadQwen(): Promise<any> {
  if (qwenPromise) return qwenPromise;
  if (!canDownload()) return null;
  qwenPromise = (async () => {
    try {
      const { pipeline } = await loadTransformers();
      const model = isMobileDevice() ? MOBILE_MODEL : DESKTOP_MODEL;
      const devices = (navigator as Navigator & { gpu?: unknown }).gpu ? ['webgpu', 'wasm'] : ['wasm'];
      for (const device of devices) {
        try {
          return await pipeline('text-generation', model, {
            device, dtype: device === 'webgpu' ? 'q4' : 'q8',
            progress_callback: () => undefined,
          });
        } catch { /* try the next supported runtime */ }
      }
      return null;
    } catch { qwenPromise = null; return null; }
  })();
  const result = await qwenPromise;
  if (!result) qwenPromise = null;
  return result;
}
function scheduleModelDownloads(): void {
  if (!canDownload()) return;
  const start = async () => { await loadWhisper(); await loadQwen(); };
  const idleWindow = window as Window & { requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number };
  if (idleWindow.requestIdleCallback) idleWindow.requestIdleCallback(() => { void start(); }, { timeout: 12000 });
  else window.setTimeout(() => { if (document.visibilityState === 'visible') void start(); }, 8000);
}
function loadPuterScript(): Promise<void> {
  if (agentWindow().puter?.ai?.chat) return Promise.resolve();
  if (puterPromise) return puterPromise;
  puterPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://js.puter.com/v2/';
    script.async = true;
    script.onload = () => agentWindow().puter?.ai?.chat ? resolve() : reject(new Error('Puter unavailable'));
    script.onerror = () => reject(new Error('Puter load failed'));
    document.head.appendChild(script);
  }).catch((error) => { puterDisabled = true; throw error; });
  return puterPromise;
}
function extractPuterText(value: unknown): string | null {
  const result = value as { message?: { content?: unknown }; text?: unknown; content?: unknown };
  const content = result?.message?.content ?? result?.text ?? result?.content;
  if (typeof content === 'string' && content.trim()) return content.trim();
  if (Array.isArray(content)) {
    const text = content.map((part) => typeof part === 'string' ? part : (part as { text?: string }).text ?? '').join('').trim();
    return text || null;
  }
  return null;
}
async function askPuter(question: string): Promise<string | null> {
  if (puterDisabled) return null;
  try {
    await loadPuterScript();
    const puter = agentWindow().puter;
    if (!puter?.ai?.chat) { puterDisabled = true; return null; }
    const system = 'You are the concise D4S Platform website assistant. Reply in the same language and script style as the visitor. Use only the verified website information below. Never invent prices, phone numbers, addresses, guarantees, or features. If information is not listed, say you do not have it. Pricing: no fixed prices are published; recommend the free consultation.\n' + JSON.stringify(SITE_INFO);
    const response = await Promise.race([
      puter.ai.chat([{ role: 'system', content: system }, { role: 'user', content: question }], { model: 'gpt-5.4-nano' }),
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 45000)),
    ]);
    if (!response) { puterDisabled = true; return null; }
    const answer = extractPuterText(response);
    if (!answer) puterDisabled = true;
    return answer;
  } catch { puterDisabled = true; return null; }
}
async function askLocalQwen(question: string): Promise<string | null> {
  try {
    const model = await Promise.race([loadQwen(), new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 90000))]);
    if (!model) return null;
    const lang = detectLanguage(question);
    const languageName = lang === 'bn' ? 'Bangla' : lang === 'banglish' ? 'Banglish (Bangla written in Latin letters)' : 'English';
    const messages = [
      { role: 'system', content: 'You are D4S Platform website assistant. Reply in ' + languageName + '. Keep answers short. Use only these verified facts: ' + JSON.stringify(SITE_INFO) + '. Never invent prices, phone numbers, addresses, or services. If unknown, say you do not know. /no_think' },
      { role: 'user', content: question },
    ];
    const output = await model(messages, { max_new_tokens: 180, do_sample: false });
    const generated = output?.[0]?.generated_text;
    const answer = Array.isArray(generated) ? generated[generated.length - 1]?.content : generated;
    return typeof answer === 'string' ? answer.split('</think>').pop()?.trim() || null : null;
  } catch { return null; }
}
async function answerQuestion(question: string): Promise<string> {
  const rule = localRule(question);
  if (rule === '__DARK__' || rule === '__LIGHT__') return rule;
  if (rule) return rule;
  const puterAnswer = await askPuter(question);
  if (puterAnswer) return puterAnswer;
  const localAnswer = await askLocalQwen(question);
  if (localAnswer) return localAnswer;
  const lang = detectLanguage(question);
  return lang === 'bn' ? 'মডেল এখনো প্রস্তুত নয় বা ডাউনলোড হচ্ছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।' : lang === 'banglish' ? 'Model ekhono ready/download hocche. Kichukhon pore abar try korun.' : 'The local model is still downloading or is not supported by this browser. Please try again shortly.';
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(true);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [voiceLang, setVoiceLang] = useState<ChatLanguage>('bn-BD');
  const [recording, setRecording] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 1, role: 'ai', text: 'হ্যালো / Hello! D4S Platform-এ স্বাগতম। বাংলা, Banglish বা English-এ প্রশ্ন করুন।' }]);
  const nextId = useRef(2);
  const recognition = useRef<D4SSpeechRecognitionLike | null>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);
  const fallbackStarting = useRef(false);
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);

  useEffect(() => { scheduleModelDownloads(); }, []);
  useEffect(() => { messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: 'smooth' }); }, [messages, busy]);
  useEffect(() => { busyRef.current = busy; }, [busy]);
  useEffect(() => () => { try { recognition.current?.stop(); } catch { /* ignore */ } try { mediaRecorder.current?.stop(); } catch { /* ignore */ } }, []);

  const addMessage = (role: ChatMessage['role'], text: string) => setMessages((old) => [...old, { id: nextId.current++, role, text }]);
  const sendMessage = async (raw: string) => {
    const question = raw.trim();
    if (!question || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    addMessage('user', question);
    setInput('');
    try {
      const answer = await answerQuestion(question);
      if (answer === '__DARK__') { setDark(true); addMessage('ai', 'Dark theme enabled.'); }
      else if (answer === '__LIGHT__') { setDark(false); addMessage('ai', 'Light theme enabled.'); }
      else addMessage('ai', answer);
    } catch {
      addMessage('ai', detectLanguage(question) === 'bn' ? 'দুঃখিত, উত্তর তৈরি করা যায়নি। আবার চেষ্টা করুন।' : 'Sorry, I could not answer that. Please try again.');
    } finally { busyRef.current = false; setBusy(false); }
  };
  const stopRecording = () => {
    if (recognition.current) { try { recognition.current.stop(); } catch { /* ignore */ } recognition.current = null; }
    if (mediaRecorder.current?.state === 'recording') mediaRecorder.current.stop();
    setRecording(false);
  };
  const startWhisperRecording = async () => {
    if (fallbackStarting.current) return;
    fallbackStarting.current = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorder.current = recorder;
      audioChunks.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) audioChunks.current.push(event.data); };
      recorder.onstop = async () => {
        setRecording(false);
        stream.getTracks().forEach((track) => track.stop());
        try {
          const blob = new Blob(audioChunks.current, { type: recorder.mimeType || 'audio/webm' });
          const context = new AudioContext();
          const decoded = await context.decodeAudioData(await blob.arrayBuffer());
          const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
          const source = offline.createBufferSource();
          source.buffer = decoded;
          source.connect(offline.destination);
          source.start();
          const rendered = await offline.startRendering();
          const whisper = await loadWhisper();
          if (whisper) {
            const result = await whisper(rendered.getChannelData(0), { language: voiceLang === 'bn-BD' ? 'bengali' : 'english', task: 'transcribe', chunk_length_s: 30, stride_length_s: 5 });
            if (result?.text?.trim()) void sendMessage(result.text.trim());
          }
          await context.close();
        } catch { /* voice fallback is optional */ }
      };
      recorder.start();
      setRecording(true);
    } catch { setRecording(false); }
    finally { fallbackStarting.current = false; }
  };
  const toggleMic = () => {
    if (recording) { stopRecording(); return; }
    const SpeechRecognition = agentWindow().SpeechRecognition || agentWindow().webkitSpeechRecognition;
    if (!SpeechRecognition) { void startWhisperRecording(); return; }
    try {
      const rec = new SpeechRecognition();
      recognition.current = rec;
      rec.lang = voiceLang;
      rec.interimResults = true;
      rec.onresult = (event) => {
        const transcript = Array.from(event.results).map((item) => item[0].transcript).join(' ').trim();
        setInput(transcript);
        const last = event.results[event.results.length - 1];
        if (last?.isFinal && transcript) {
          recognition.current = null;
          setRecording(false);
          void sendMessage(transcript);
        }
      };
      rec.onerror = (event) => {
        recognition.current = null;
        setRecording(false);
        if (event.error !== 'not-allowed' && event.error !== 'service-not-allowed') void startWhisperRecording();
      };
      rec.onend = () => { recognition.current = null; setRecording(false); };
      rec.start();
      setRecording(true);
    } catch { recognition.current = null; setRecording(false); void startWhisperRecording(); }
  };

  return (
    <div className={`d4s-agent-root ${dark ? 'is-dark' : 'is-light'}`}>
      <style>{AGENT_STYLES}</style>
      {open && <section className="d4s-agent-panel" role="dialog" aria-label="D4S AI Assistant">
        <header className="d4s-agent-header">
          <div className="d4s-agent-brand"><span className="d4s-agent-mini-logo" aria-hidden="true"><i /><b /><em /></span><span><strong>D4S AI Agent</strong><small>Website assistant</small></span></div>
          <div className="d4s-agent-header-actions">
            <button type="button" className={voiceLang === 'bn-BD' ? 'active' : ''} onClick={() => setVoiceLang('bn-BD')} aria-pressed={voiceLang === 'bn-BD'}>BN</button>
            <button type="button" className={voiceLang === 'en-US' ? 'active' : ''} onClick={() => setVoiceLang('en-US')} aria-pressed={voiceLang === 'en-US'}>EN</button>
            <button type="button" className="d4s-agent-close" aria-label="Close chat" onClick={() => { stopRecording(); setOpen(false); }}>×</button>
          </div>
        </header>
        <div id="agent-messages" className="d4s-agent-messages" aria-live="polite" ref={messagesRef}>
          {messages.map((message) => <div key={message.id} className={`d4s-agent-message ${message.role === 'user' ? 'from-user' : 'from-ai'}`}><div>{message.text}</div></div>)}
          {busy && <div className="d4s-agent-message from-ai"><div className="d4s-agent-typing"><i /><i /><i /></div></div>}
        </div>
        <form className="d4s-agent-compose" onSubmit={(event) => { event.preventDefault(); void sendMessage(input); }}>
          <button type="button" id="mic-btn" className={recording ? 'is-recording' : ''} aria-label={recording ? 'Stop recording' : 'Start voice input'} aria-pressed={recording} onClick={toggleMic}>{recording ? '■' : '🎙'}</button>
          <input id="chat-input" ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} placeholder={voiceLang === 'bn-BD' ? 'বাংলা, Banglish বা English লিখুন' : 'Write in Bangla or English'} autoComplete="off" />
          <button type="submit" disabled={!input.trim() || busy}>Send</button>
        </form>
      </section>}
      <button type="button" className="d4s-agent-launcher" aria-label={open ? 'Close AI agent' : 'Open AI agent'} aria-expanded={open} onClick={() => { setOpen((value) => !value); if (!open) window.setTimeout(() => inputRef.current?.focus(), 80); }}>
        <span className="d4s-agent-orbit" /><span className="d4s-agent-launcher-face"><i /><i /><b /></span>
      </button>
    </div>
  );
}

const AGENT_STYLES = `
.d4s-agent-root{--agent-bg:#08080f;--agent-panel:#101018;--agent-text:#f2efe6;--agent-muted:#cfc9bb;--agent-gold:#b9975b;--agent-border:rgba(185,151,91,.55);position:fixed;right:22px;bottom:22px;z-index:2147483000;color:var(--agent-text);font-family:inherit}
.d4s-agent-root.is-light{--agent-bg:#f2efe6;--agent-panel:#fffdf8;--agent-text:#24221d;--agent-muted:#6e685c;--agent-border:rgba(139,112,62,.45)}
.d4s-agent-launcher{position:relative;display:grid;place-items:center;width:62px;height:62px;border:1px solid var(--agent-gold);border-radius:50%;background:radial-gradient(circle at 35% 25%,#29251d,#08080f 70%);color:var(--agent-gold);box-shadow:0 8px 32px #0009,0 0 22px #b9975b33;cursor:pointer;isolation:isolate;touch-action:manipulation}
.d4s-agent-orbit{position:absolute;inset:5px;border:1px solid #b9975b99;border-radius:50%;animation:d4s-agent-spin 8s linear infinite}
.d4s-agent-orbit:before{content:'';position:absolute;top:3px;left:8px;width:6px;height:6px;border-radius:50%;background:#f2d18a;box-shadow:0 0 12px #f2d18a}
.d4s-agent-launcher-face{position:relative;width:34px;height:27px;border:2px solid #e8d7b4;border-radius:13px 13px 11px 11px;background:linear-gradient(145deg,#fff4d9,#bca77f);box-shadow:0 0 13px #b9975b77}
.d4s-agent-launcher-face:before{content:'';position:absolute;inset:5px 4px 6px;border-radius:8px;background:#101018}
.d4s-agent-launcher-face i{position:absolute;z-index:1;top:10px;width:5px;height:4px;border-radius:50%;background:#f7d78b;box-shadow:0 0 6px #f7d78b}.d4s-agent-launcher-face i:first-child{left:9px}.d4s-agent-launcher-face i:nth-child(2){right:9px}
.d4s-agent-launcher-face b{position:absolute;z-index:2;left:14px;bottom:-7px;width:7px;height:6px;border-radius:0 0 4px 4px;background:#b9975b}
.d4s-agent-panel{position:fixed;right:22px;bottom:96px;display:flex;flex-direction:column;width:min(390px,calc(100vw - 28px));height:min(590px,calc(100dvh - 118px));min-height:330px;overflow:hidden;border:1px solid var(--agent-border);border-radius:20px;background:var(--agent-panel);color:var(--agent-text);box-shadow:0 22px 70px #000a;backdrop-filter:blur(18px)}
.d4s-agent-header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:13px 14px;background:var(--agent-bg);border-bottom:1px solid var(--agent-border)}
.d4s-agent-brand{display:flex;align-items:center;gap:10px;min-width:0}.d4s-agent-brand strong,.d4s-agent-brand small{display:block}.d4s-agent-brand strong{font-size:14px;letter-spacing:.02em}.d4s-agent-brand small{margin-top:2px;color:var(--agent-muted);font-size:11px}
.d4s-agent-mini-logo{position:relative;display:grid;place-items:center;width:34px;height:34px;border:1px solid var(--agent-gold);border-radius:50%;background:#17130d}.d4s-agent-mini-logo i{width:20px;height:15px;border:2px solid #e7d4ad;border-radius:7px;background:#111}.d4s-agent-mini-logo b{position:absolute;top:12px;left:11px;width:3px;height:3px;border-radius:50%;background:#f3d58d;box-shadow:8px 0 #f3d58d}.d4s-agent-mini-logo em{position:absolute;top:4px;width:4px;height:4px;border-radius:50%;background:#e5bd70;box-shadow:0 0 7px #e5bd70}
.d4s-agent-header-actions{display:flex;align-items:center;gap:5px}.d4s-agent-header-actions button{min-width:42px;min-height:38px;border:1px solid #514631;border-radius:999px;background:#211d15;color:var(--agent-text);font-size:12px;font-weight:700;cursor:pointer}.d4s-agent-header-actions button.active{background:var(--agent-gold);border-color:var(--agent-gold);color:#17140e}.d4s-agent-header-actions .d4s-agent-close{min-width:38px;font-size:23px;line-height:1}
.d4s-agent-messages{display:flex;flex:1;flex-direction:column;gap:11px;overflow-y:auto;overscroll-behavior:contain;padding:15px;background:var(--agent-panel)}
.d4s-agent-message{display:flex}.d4s-agent-message>div{max-width:88%;padding:10px 13px;border:1px solid var(--agent-border);border-radius:14px;background:var(--agent-bg);font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}.d4s-agent-message.from-user{justify-content:flex-end}.d4s-agent-message.from-user>div{background:#292216;border-color:#8e7548;color:#fff5df;border-bottom-right-radius:5px}.d4s-agent-message.from-ai>div{border-bottom-left-radius:5px}
.d4s-agent-typing{display:flex;gap:5px;align-items:center;min-width:40px}.d4s-agent-typing i{width:6px;height:6px;border-radius:50%;background:var(--agent-gold);animation:d4s-agent-dot .75s ease-in-out infinite alternate}.d4s-agent-typing i:nth-child(2){animation-delay:.18s}.d4s-agent-typing i:nth-child(3){animation-delay:.36s}
.d4s-agent-compose{display:flex;align-items:center;gap:7px;padding:10px;border-top:1px solid var(--agent-border);background:var(--agent-bg)}.d4s-agent-compose input{flex:1;min-width:0;width:0;min-height:46px;padding:0 11px;border:1px solid var(--agent-border);border-radius:11px;outline:none;background:var(--agent-panel);color:var(--agent-text);font:inherit;font-size:14px}.d4s-agent-compose input:focus{border-color:var(--agent-gold);box-shadow:0 0 0 2px #b9975b22}.d4s-agent-compose button{min-width:46px;min-height:46px;padding:0 12px;border:1px solid var(--agent-gold);border-radius:11px;background:var(--agent-gold);color:#17140e;font-weight:800;cursor:pointer;touch-action:manipulation}.d4s-agent-compose button:disabled{opacity:.5;cursor:not-allowed}.d4s-agent-compose #mic-btn{min-width:46px;padding:0;background:#211d15;color:#f2d18a}.d4s-agent-compose #mic-btn.is-recording{background:#8e3028;color:#fff}
@keyframes d4s-agent-spin{to{transform:rotate(360deg)}}@keyframes d4s-agent-dot{to{opacity:.25;transform:translateY(-3px)}}
@media(max-width:600px){.d4s-agent-root{right:12px;bottom:max(12px,env(safe-area-inset-bottom))}.d4s-agent-launcher{width:58px;height:58px}.d4s-agent-panel{inset:max(8px,env(safe-area-inset-top)) 8px max(8px,env(safe-area-inset-bottom));width:auto;height:auto;min-height:0;max-height:none;border-radius:16px}.d4s-agent-compose{padding:9px}.d4s-agent-header-actions button{min-width:44px;min-height:42px}.d4s-agent-compose input{font-size:16px}}
@media(prefers-reduced-motion:reduce){.d4s-agent-orbit,.d4s-agent-typing i{animation:none}}
`;
