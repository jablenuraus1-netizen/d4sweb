import { useEffect, useRef, useState } from 'react';
import { answerAgentQuery } from '../agent/agentEngine';

type ChatMessage = { id: number; role: 'user' | 'ai'; text: string; links?: Array<{ label: string; href: string }> };
type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<SpeechResult> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechLike;
  webkitSpeechRecognition?: new () => SpeechLike;
};

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(true);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'bn-BD' | 'en-US'>('bn-BD');
  const [recording, setRecording] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, role: 'ai', text: 'হ্যালো / Hello! D4S Platform-এ স্বাগতম। বাংলা, Banglish বা English-এ প্রশ্ন করুন।' },
  ]);
  const nextId = useRef(2);
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognition = useRef<SpeechLike | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: 'auto' });
  }, [messages, busy]);

  useEffect(() => () => {
    try { recognition.current?.stop(); } catch { /* recognition may already be closed */ }
  }, []);

  const addMessage = (message: Omit<ChatMessage, 'id'>) => {
    setMessages((old) => [...old, { ...message, id: nextId.current++ }]);
  };

  const sendMessage = (raw: string) => {
    const question = raw.trim();
    if (!question || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    addMessage({ role: 'user', text: question });
    setInput('');

    // This assistant uses the published D4S site catalogue locally. It does not
    // download a model or depend on a third-party AI service to answer.
    window.setTimeout(() => {
      try {
        const reply = answerAgentQuery(question, window.location.hash || '#/');
        addMessage({ role: 'ai', text: reply.text, links: reply.links });
      } catch {
        addMessage({
          role: 'ai',
          text: /[\u0980-\u09FF]/.test(question)
            ? 'দুঃখিত, এই প্রশ্নের নির্ভরযোগ্য উত্তর ওয়েবসাইটের প্রকাশিত তথ্য থেকে পাওয়া যায়নি। Services বা About পেজ দেখুন।'
            : 'I could not find a reliable answer in the published D4S information. Try asking about services, pricing, delivery timelines, outcomes, or booking.',
        });
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    }, 0);
  };

  const toggleMic = () => {
    if (recording) {
      try { recognition.current?.stop(); } catch { /* ignore */ }
      recognition.current = null;
      setRecording(false);
      return;
    }
    const speechWindow = window as SpeechWindow;
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      addMessage({
        role: 'ai',
        text: voiceLang === 'bn-BD'
          ? 'এই ব্রাউজারে voice typing সমর্থিত নয়। কিবোর্ডের microphone ব্যবহার করে লিখুন।'
          : 'Voice typing is not supported in this browser. Use your keyboard microphone to dictate.',
      });
      return;
    }
    try {
      const instance = new SpeechRecognition();
      recognition.current = instance;
      instance.lang = voiceLang;
      instance.interimResults = true;
      instance.onresult = (event) => {
        const transcript = Array.from(event.results).map((item) => item[0].transcript).join(' ').trim();
        setInput(transcript);
        const last = event.results[event.results.length - 1];
        if (last?.isFinal && transcript) {
          recognition.current = null;
          setRecording(false);
          sendMessage(transcript);
        }
      };
      instance.onerror = () => { recognition.current = null; setRecording(false); };
      instance.onend = () => { recognition.current = null; setRecording(false); };
      instance.start();
      setRecording(true);
    } catch {
      recognition.current = null;
      setRecording(false);
    }
  };

  return (
    <div className={`d4s-agent-root ${dark ? 'is-dark' : 'is-light'}`}>
      <style>{AGENT_STYLES}</style>
      {open && (
        <section className="d4s-agent-panel" role="dialog" aria-modal="true" aria-label="D4S AI Assistant">
          <header className="d4s-agent-header">
            <div className="d4s-agent-brand">
              <span className="d4s-agent-mini-logo" aria-hidden="true"><i /><b /><em /></span>
              <span><strong>D4S AI Assistant</strong><small>Instant answers from D4S website information</small></span>
            </div>
            <div className="d4s-agent-header-actions">
              <button type="button" className={voiceLang === 'bn-BD' ? 'active' : ''} onClick={() => setVoiceLang('bn-BD')} aria-pressed={voiceLang === 'bn-BD'}>BN</button>
              <button type="button" className={voiceLang === 'en-US' ? 'active' : ''} onClick={() => setVoiceLang('en-US')} aria-pressed={voiceLang === 'en-US'}>EN</button>
              <button type="button" className="d4s-agent-close" aria-label="Close chat" onClick={() => { try { recognition.current?.stop(); } catch { /* ignore */ } setRecording(false); setOpen(false); }}>×</button>
            </div>
          </header>
          <div id="agent-messages" className="d4s-agent-messages" aria-live="polite" ref={messagesRef}>
            {messages.map((message) => (
              <div key={message.id} className={`d4s-agent-message ${message.role === 'user' ? 'from-user' : 'from-ai'}`}>
                <div>
                  {message.text}
                  {message.links?.length ? (
                    <nav className="d4s-agent-reply-links" aria-label="Related D4S pages">
                      {message.links.map((link) => <a key={link.href + link.label} href={link.href}>{link.label} →</a>)}
                    </nav>
                  ) : null}
                </div>
              </div>
            ))}
            {busy && <div className="d4s-agent-message from-ai"><div className="d4s-agent-typing" aria-label="Preparing answer"><i /><i /><i /></div></div>}
          </div>
          <form className="d4s-agent-compose" onSubmit={(event) => { event.preventDefault(); sendMessage(input); }}>
            <button type="button" id="mic-btn" className={recording ? 'is-recording' : ''} aria-label={recording ? 'Stop recording' : 'Start voice input'} aria-pressed={recording} onClick={toggleMic}>{recording ? '■' : '🎙'}</button>
            <input
              id="chat-input"
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={voiceLang === 'bn-BD' ? 'বাংলা, Banglish বা English লিখুন' : 'Write in Bangla or English'}
              autoComplete="off"
              enterKeyHint="send"
              aria-label="Message D4S AI Assistant"
            />
            <button type="submit" disabled={!input.trim() || busy}>Send</button>
          </form>
        </section>
      )}
      <button
        type="button"
        className="d4s-agent-launcher"
        aria-label={open ? 'Close AI assistant' : 'Open AI assistant'}
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          if (!open) window.setTimeout(() => inputRef.current?.focus(), 120);
        }}
      >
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
.d4s-agent-panel{position:fixed;right:22px;bottom:96px;display:flex;flex-direction:column;width:min(400px,calc(100vw - 40px));height:min(640px,calc(100dvh - 40px));min-height:300px;overflow:hidden;border:1px solid var(--agent-border);border-radius:20px;background:var(--agent-panel);color:var(--agent-text);box-shadow:0 22px 70px #000a;backdrop-filter:blur(18px);overscroll-behavior:contain}
.d4s-agent-header{display:flex;flex:0 0 auto;align-items:center;justify-content:space-between;gap:8px;padding:13px 14px;padding-top:max(13px,env(safe-area-inset-top));background:var(--agent-bg);border-bottom:1px solid var(--agent-border)}
.d4s-agent-brand{display:flex;align-items:center;gap:10px;min-width:0}.d4s-agent-brand strong,.d4s-agent-brand small{display:block}.d4s-agent-brand strong{font-size:14px;letter-spacing:.02em}.d4s-agent-brand small{margin-top:2px;color:var(--agent-muted);font-size:11px}
.d4s-agent-mini-logo{position:relative;display:grid;place-items:center;width:34px;height:34px;border:1px solid var(--agent-gold);border-radius:50%;background:#17130d;flex:0 0 auto}.d4s-agent-mini-logo i{width:20px;height:15px;border:2px solid #e7d4ad;border-radius:7px;background:#111}.d4s-agent-mini-logo b{position:absolute;top:12px;left:11px;width:3px;height:3px;border-radius:50%;background:#f3d58d;box-shadow:8px 0 #f3d58d}.d4s-agent-mini-logo em{position:absolute;top:4px;width:4px;height:4px;border-radius:50%;background:#e5bd70;box-shadow:0 0 7px #e5bd70}
.d4s-agent-header-actions{display:flex;align-items:center;gap:5px;flex:0 0 auto}.d4s-agent-header-actions button{min-width:42px;min-height:40px;border:1px solid #514631;border-radius:999px;background:#211d15;color:var(--agent-text);font-size:12px;font-weight:700;cursor:pointer;touch-action:manipulation}.d4s-agent-header-actions button.active{background:var(--agent-gold);border-color:var(--agent-gold);color:#17140e}.d4s-agent-header-actions .d4s-agent-close{min-width:40px;font-size:23px;line-height:1}
.d4s-agent-messages{display:flex;flex:1 1 auto;flex-direction:column;gap:11px;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:15px;background:var(--agent-panel)}
.d4s-agent-message{display:flex;min-width:0}.d4s-agent-message>div{max-width:90%;min-width:0;padding:10px 13px;border:1px solid var(--agent-border);border-radius:14px;background:var(--agent-bg);font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word}.d4s-agent-message.from-user{justify-content:flex-end}.d4s-agent-message.from-user>div{background:#292216;border-color:#8e7548;color:#fff5df;border-bottom-right-radius:5px}.d4s-agent-message.from-ai>div{border-bottom-left-radius:5px}
.d4s-agent-reply-links{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}.d4s-agent-reply-links a{display:inline-flex;align-items:center;min-height:34px;padding:5px 9px;border:1px solid var(--agent-border);border-radius:9px;color:var(--agent-gold);font-size:12px;text-decoration:none;overflow-wrap:anywhere}
.d4s-agent-typing{display:flex;gap:5px;align-items:center;min-width:40px}.d4s-agent-typing i{width:6px;height:6px;border-radius:50%;background:var(--agent-gold);animation:d4s-agent-dot .75s ease-in-out infinite alternate}.d4s-agent-typing i:nth-child(2){animation-delay:.18s}.d4s-agent-typing i:nth-child(3){animation-delay:.36s}
.d4s-agent-compose{display:flex;flex:0 0 auto;align-items:center;gap:7px;padding:10px;padding-bottom:max(10px,env(safe-area-inset-bottom));border-top:1px solid var(--agent-border);background:var(--agent-bg)}.d4s-agent-compose input{flex:1;min-width:0;width:0;min-height:46px;padding:0 11px;border:1px solid var(--agent-border);border-radius:11px;outline:none;background:var(--agent-panel);color:var(--agent-text);font:inherit;font-size:16px}.d4s-agent-compose input:focus{border-color:var(--agent-gold);box-shadow:0 0 0 2px #b9975b22}.d4s-agent-compose button{min-width:48px;min-height:46px;padding:0 12px;border:1px solid var(--agent-gold);border-radius:11px;background:var(--agent-gold);color:#17140e;font-weight:800;cursor:pointer;touch-action:manipulation}.d4s-agent-compose button:disabled{opacity:.5;cursor:not-allowed}.d4s-agent-compose #mic-btn{min-width:46px;padding:0;background:#211d15;color:#f2d18a}.d4s-agent-compose #mic-btn.is-recording{background:#8e3028;color:#fff}
@media(max-width:768px){.d4s-agent-root{inset:0;right:auto;bottom:auto;pointer-events:none}.d4s-agent-launcher{position:fixed;right:12px;bottom:max(12px,env(safe-area-inset-bottom));pointer-events:auto;width:58px;height:58px}.d4s-agent-panel{inset:0;width:100vw;height:100dvh;height:100svh;min-height:0;max-height:none;right:auto;bottom:auto;border:0;border-radius:0;pointer-events:auto;padding-bottom:env(safe-area-inset-bottom)}.d4s-agent-compose{padding-left:max(10px,env(safe-area-inset-left));padding-right:max(10px,env(safe-area-inset-right))}.d4s-agent-header{padding-left:max(12px,env(safe-area-inset-left));padding-right:max(12px,env(safe-area-inset-right))}.d4s-agent-messages{padding:14px 12px}}
@media(prefers-reduced-motion:reduce){.d4s-agent-orbit,.d4s-agent-typing i{animation:none}}
`;
