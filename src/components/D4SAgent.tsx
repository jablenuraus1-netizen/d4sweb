import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { answerAgentQuery } from '../agent/agentEngine';
import { loadAgentMessages, saveAgentMessages } from '../agent/agentStorage';
import type { AgentMessage } from '../agent/types';
import { NeuroIcon } from './neurons';

const WELCOME: AgentMessage = {
  id: 'd4s-agent-welcome',
  role: 'assistant',
  text: 'I am the D4S offline agent. Ask about services, software, outcomes, timelines, or booking. Answers are grounded in the information published on this website.',
  suggestions: ['Show all services', 'What is the delivery process?', 'How do I book a consultation?'],
  timestamp: 0,
};

type SpeechRecognitionResultLike = { transcript: string };
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<SpeechRecognitionResultLike>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

function makeId(): string {
  return 'agent-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function safeMessage(value: unknown): value is AgentMessage {
  if (!value || typeof value !== 'object') return false;
  const item = value as AgentMessage;
  return typeof item.id === 'string' &&
    (item.role === 'assistant' || item.role === 'user') &&
    typeof item.text === 'string' &&
    typeof item.timestamp === 'number';
}

function renderAgentText(value: string) {
  return value.split('\n').map((line, index) => (
    <span key={index} className="d4s-agent-line">{line.replace(/\*\*/g, '')}</span>
  ));
}

export function D4SAgent() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [input, setInput] = useState('');
  const [ready, setReady] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [selectionPoint, setSelectionPoint] = useState({ x: 0, y: 0 });
  const [attachedText, setAttachedText] = useState('');
  const [attachedName, setAttachedName] = useState('');
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [currentHash, setCurrentHash] = useState(window.location.hash || '#/');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const historyMarkerRef = useRef(false);

  const SpeechRecognitionCtor = useMemo(() => {
    const speechWindow = window as SpeechWindow;
    return speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
  }, []);

  useEffect(() => {
    let active = true;
    void loadAgentMessages().then((stored) => {
      if (!active) return;
      setMessages(stored.length ? stored.filter(safeMessage).slice(-80) : [WELCOME]);
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    void saveAgentMessages(messages.slice(-80));
    try {
      channelRef.current?.postMessage({ type: 'messages', messages: messages.slice(-80) });
    } catch {
      // BroadcastChannel is an enhancement; persistence remains local.
    }
  }, [messages, ready]);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('d4s-agent-sync-v1');
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; messages?: unknown };
      if (data?.type !== 'messages' || !Array.isArray(data.messages)) return;
      const incoming = data.messages.filter(safeMessage).slice(-80);
      if (incoming.length) setMessages((current) => {
        const merged = new Map(current.map((item) => [item.id, item]));
        let changed = false;
        for (const item of incoming) {
          const existing = merged.get(item.id);
          if (!existing || JSON.stringify(existing) !== JSON.stringify(item)) {
            merged.set(item.id, item);
            changed = true;
          }
        }
        return changed
          ? Array.from(merged.values()).sort((a, b) => a.timestamp - b.timestamp).slice(-80)
          : current;
      });
    };
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, []);

  useEffect(() => {
    const updateHash = () => setCurrentHash(window.location.hash || '#/');
    window.addEventListener('hashchange', updateHash);
    return () => window.removeEventListener('hashchange', updateHash);
  }, []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 80);
      window.setTimeout(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }, 100);
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      } else if (event.key === 'Escape') {
        setOpen(false);
        setSelectedText('');
      }
    };
    const onAltClick = (event: MouseEvent) => {
      if (!event.altKey || (event.target as HTMLElement).closest('.d4s-agent')) return;
      const target = event.target as HTMLElement;
      const element = target.closest('section, article, .glass-panel, .build-card, main, header, footer') as HTMLElement | null;
      const text = (element?.innerText || target.innerText || target.getAttribute('aria-label') || '').trim();
      if (!text) return;
      event.preventDefault();
      setSelectedText(text.slice(0, 1400));
      setOpen(true);
      setNotice('Element context captured locally.');
    };
    const onMouseUp = (event: MouseEvent) => {
      if ((event.target as HTMLElement).closest('.d4s-agent')) return;
      const selection = window.getSelection()?.toString().trim() || '';
      if (selection.length < 8) {
        setSelectedText('');
        return;
      }
      setSelectedText(selection.slice(0, 1400));
      setSelectionPoint({ x: Math.min(event.clientX, window.innerWidth - 190), y: Math.max(12, event.clientY - 48) });
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('click', onAltClick, true);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('click', onAltClick, true);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    try {
      window.history.pushState({ d4sAgent: true }, '', window.location.href);
      historyMarkerRef.current = true;
    } catch { /* browser history may be restricted */ }
    const onPopState = () => {
      historyMarkerRef.current = false;
      setOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (historyMarkerRef.current) {
        historyMarkerRef.current = false;
        window.history.back();
      }
    };
  }, [open]);

  const addMessage = useCallback((message: AgentMessage) => {
    setMessages((current) => [...current, message].slice(-80));
  }, []);

  const send = useCallback((raw?: string) => {
    const query = (raw ?? input).trim();
    if (!query) return;
    const previousContext = [...messages].reverse().find((message) => message.contextBuildId)?.contextBuildId;
    addMessage({ id: makeId(), role: 'user', text: query, timestamp: Date.now() });
    const reply = answerAgentQuery(query, currentHash, previousContext, attachedText || selectedText);
    addMessage({
      id: makeId(),
      role: 'assistant',
      text: reply.text,
      links: reply.links,
      suggestions: reply.suggestions,
      timestamp: Date.now() + 1,
      contextBuildId: reply.contextBuildId,
    });
    setInput('');
    setSelectedText('');
    setNotice('');
  }, [addMessage, attachedText, currentHash, input, messages, selectedText]);

  const attachFile = useCallback(async (file?: File) => {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setNotice('Files over 1 MB are not read. Choose a smaller text-based file.');
      return;
    }
    const allowed = /\.(txt|md|csv|json|html|xml)$/i.test(file.name) || ['text/plain', 'text/markdown', 'text/csv', 'application/json', 'text/html', 'application/xml'].includes(file.type);
    if (!allowed) {
      setNotice('This offline agent reads text, Markdown, CSV, JSON, and HTML files only. Other formats stay on your device and are not uploaded.');
      return;
    }
    try {
      const content = await file.text();
      setAttachedText(content.slice(0, 12000));
      setAttachedName(file.name);
      setNotice('Attached locally: ' + file.name + '. Ask a question about its extracted text.');
    } catch {
      setNotice('Could not read that file in this browser.');
    }
  }, []);

  const exportConversation = () => {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), messages }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'd4s-agent-conversation.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importConversation = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { messages?: unknown };
      if (!Array.isArray(parsed.messages) || !parsed.messages.every(safeMessage)) throw new Error('Invalid conversation export');
      setMessages(parsed.messages.slice(-80));
      setNotice('Conversation imported into this browser.');
    } catch {
      setNotice('That JSON file is not a valid D4S Agent conversation export.');
    }
  };

  const startVoice = () => {
    if (!SpeechRecognitionCtor) {
      setNotice('Voice input is not supported by this browser. You can still type.');
      return;
    }
    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'en-BD';
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        if (transcript) setInput((value) => value ? value + ' ' + transcript : transcript);
      };
      recognition.onerror = () => {
        setVoiceBusy(false);
        setNotice('Voice input was unavailable or permission was denied.');
      };
      recognition.onend = () => setVoiceBusy(false);
      recognitionRef.current = recognition;
      setVoiceBusy(true);
      recognition.start();
    } catch {
      setVoiceBusy(false);
      setNotice('Voice input could not start in this browser.');
    }
  };

  const askSelection = () => {
    setOpen(true);
    setInput('Explain this page content');
    setNotice('Selected text is available as local context. Press send to ask about it.');
    setSelectedText((value) => value || window.getSelection()?.toString().trim().slice(0, 1400) || '');
  };

  return (
    <div
      className="d4s-agent"
      onDragOver={(event) => { if (open) event.preventDefault(); }}
      onDrop={(event) => {
        if (!open) return;
        event.preventDefault();
        void attachFile(event.dataTransfer.files[0]);
      }}
      onPaste={(event) => {
        const file = event.clipboardData.files[0];
        if (file) void attachFile(file);
      }}
    >
      {selectedText && !open && (
        <button
          type="button"
          className="d4s-agent-selection"
          style={{ left: selectionPoint.x, top: selectionPoint.y }}
          onClick={askSelection}
        >
          <NeuroIcon size={14} /> Ask D4S Agent
        </button>
      )}

      {open && (
        <section className="d4s-agent-panel" role="dialog" aria-modal="false" aria-label="D4S offline agent">
          <header className="d4s-agent-header">
            <div className="d4s-agent-brand">
              <span className="d4s-agent-mark"><NeuroIcon variant="cluster" size={20} /></span>
              <span><strong>D4S Agent</strong><small>Offline · Site-grounded</small></span>
            </div>
            <div className="d4s-agent-tools">
              <button type="button" title="Export conversation" aria-label="Export conversation" onClick={exportConversation}>↓</button>
              <button type="button" title="Import conversation" aria-label="Import conversation" onClick={() => importRef.current?.click()}>↑</button>
              <button type="button" title="Close agent" aria-label="Close agent" onClick={() => setOpen(false)}>×</button>
            </div>
          </header>

          <div className="d4s-agent-status"><span className="d4s-agent-live-dot" /> Local intent engine · No API key · No remote chat requests</div>

          <div className="d4s-agent-messages" ref={scrollRef} aria-live="polite">
            {messages.map((message) => (
              <article key={message.id} className={'d4s-agent-message is-' + message.role}>
                <div className="d4s-agent-message-label">{message.role === 'assistant' ? 'D4S Agent' : 'You'}</div>
                <div className="d4s-agent-message-text">{renderAgentText(message.text)}</div>
                {message.links?.length ? (
                  <div className="d4s-agent-links">
                    {message.links.map((link) => <a key={link.href + link.label} href={link.href}>{link.label} <span aria-hidden="true">↗</span></a>)}
                  </div>
                ) : null}
                {message.suggestions?.length ? (
                  <div className="d4s-agent-suggestions">
                    {message.suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => send(suggestion)}>{suggestion}</button>)}
                  </div>
                ) : null}
              </article>
            ))}
            {!ready && <div className="d4s-agent-loading">Loading local conversation…</div>}
          </div>

          {attachedName && (
            <div className="d4s-agent-attachment">
              <span><NeuroIcon size={14} /> {attachedName}</span>
              <button type="button" onClick={() => { setAttachedName(''); setAttachedText(''); }}>Remove</button>
            </div>
          )}
          {notice && <p className="d4s-agent-notice" role="status">{notice}</p>}

          <form className="d4s-agent-composer" onSubmit={(event) => { event.preventDefault(); send(); }}>
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about D4S…"
              aria-label="Ask the D4S Agent"
              autoComplete="off"
            />
            <button type="button" className="d4s-agent-tool-button" title="Attach a text file" aria-label="Attach a text file" onClick={() => fileRef.current?.click()}>＋</button>
            <button type="button" className="d4s-agent-tool-button" title="Voice input" aria-label="Voice input" disabled={!SpeechRecognitionCtor || voiceBusy} onClick={startVoice}>{voiceBusy ? '…' : '◉'}</button>
            <button type="submit" className="d4s-agent-send" disabled={!input.trim()}>Send</button>
          </form>
          <footer className="d4s-agent-footer">
            <span>Ctrl/⌘ + K to toggle · Alt + click an element to ask about it</span>
            <span>Answers use published site data only</span>
          </footer>
          <input ref={fileRef} type="file" accept=".txt,.md,.csv,.json,.html,.xml,text/plain,text/markdown,text/csv,application/json" hidden onChange={(event) => { void attachFile(event.target.files?.[0]); event.currentTarget.value = ''; }} />
          <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={(event) => { void importConversation(event.target.files?.[0]); event.currentTarget.value = ''; }} />
        </section>
      )}

      <button
        type="button"
        className={'d4s-agent-fab' + (open ? ' is-open' : '')}
        aria-label={open ? 'Close D4S Agent' : 'Open D4S Agent'}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <span className="d4s-agent-close-icon">×</span> : <><NeuroIcon variant="cluster" size={22} /><span>Agent</span></>}
      </button>
    </div>
  );
}
