import type { AgentMessage } from './types';

const DB_NAME = 'd4s-agent';
const STORE_NAME = 'agent-state';
const STATE_KEY = 'conversation-v1';
const FALLBACK_KEY = 'd4s_agent_state_v1';

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
}

export async function loadAgentMessages(): Promise<AgentMessage[]> {
  const db = await openDatabase();
  if (db) {
    const value = await new Promise<unknown>((resolve) => {
      const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(STATE_KEY);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(undefined);
    });
    db.close();
    if (Array.isArray(value)) return value as AgentMessage[];
  }
  try {
    const value = localStorage.getItem(FALLBACK_KEY);
    return value ? JSON.parse(value) as AgentMessage[] : [];
  } catch {
    return [];
  }
}

export async function saveAgentMessages(messages: AgentMessage[]): Promise<void> {
  const db = await openDatabase();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(messages, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
    db.close();
  }
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(messages));
  } catch {
    // Private browsing or a full storage quota: the current session still works.
  }
}

export const AGENT_EXPORT_VERSION = 1;
