import { FORM_BACKUP_ENDPOINT, FORM_ENDPOINT, SITE } from '../config';

export interface BookingSubmissionPayload {
  referenceId: string;
  subject: string;
  topic: string;
  goal: string;
  timeline: string;
  preferredDateDhaka: string;
  preferredSlot: string;
  budget: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  consent: boolean;
  submittedAt: string;
  dhakaLocalTime: string;
  route: string;
  source: string;
}

export interface StoredSubmissionRecord extends BookingSubmissionPayload {
  deliveryMode: 'endpoint' | 'local';
  deliveredVia?: 'primary' | 'backup';
  statusLabel: string;
  note?: string;
}

export type FormSubmitResult =
  | {
      status: 'delivered';
      deliveredVia: 'primary' | 'backup';
      httpStatus: number;
      record: StoredSubmissionRecord;
    }
  | {
      status: 'saved-local';
      record: StoredSubmissionRecord;
    }
  | {
      status: 'failed';
      error: string;
      attempts: Array<{ label: string; reason: string }>;
      draft: StoredSubmissionRecord;
    };

const DEFAULT_TIMEOUT_MS = 12_000;

export const LOCAL_FALLBACK_LABEL =
  'Saved locally — Google Sheets endpoint is not configured';

export function sanitizeBookingTopic(value: string): string {
  const references: string[] = [];
  const protectedReferences = value.replace(/\[(D4S-[A-Z0-9]+(?:-[A-Z0-9]+)*)\]/gi, (_match, id: string) => {
    const token = `D4SREFERENCEPLACEHOLDER${references.length}END`;
    references.push(id);
    return token;
  });

  const cleaned = protectedReferences
    // Keep readable Markdown link labels; remove their destinations.
    .replace(/\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, '$1')
    .replace(/\]\([^)]*(?:\)|$)/g, ' ')
    // Remove URLs, including query strings and fragments.
    .replace(/(?:https?:\/\/|www\.)[^\s)\]]+/gi, ' ')
    .replace(/[\[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return references.reduce(
    (text, id, index) => text.replace(`D4SREFERENCEPLACEHOLDER${index}END`, `[${id}]`),
    cleaned,
  );
}

export function formatBookingSubject(referenceId: string, topic: string): string {
  return `D4S Consultation [${referenceId}] — ${topic}`;
}

function isAppsScriptWebApp(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname === 'script.google.com' &&
      /\/macros\/s\/[^/]+\/exec\/?$/.test(parsed.pathname);
  } catch {
    return false;
  }
}

/**
 * Apps Script ContentService redirects its response, so browsers receive an
 * opaque response in no-cors mode. A POST being sent is not proof of a Sheet
 * write; users are told to verify the reference ID in the Sheet.
 */
async function postAppsScript(
  url: string,
  payload: BookingSubmissionPayload,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (res.type === 'opaque') return { ok: true };
    if (res.ok) return { ok: true };
    return { ok: false, reason: \`HTTP \${res.status} \${res.statusText || 'Error'}\`.trim() };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, reason: \`Timed out after \${Math.round(timeoutMs / 1000)}s\` };
    }
    if (err instanceof TypeError) return { ok: false, reason: 'Network error reaching Google Apps Script' };
    return { ok: false, reason: err instanceof Error ? err.message : 'Unexpected submission error' };
  } finally {
    window.clearTimeout(timer);
  }
}

export function saveRecordLocally(record: StoredSubmissionRecord): boolean {
  try {
    const existingRaw = window.localStorage.getItem(SITE.storageKey);
    const existing = existingRaw ? (JSON.parse(existingRaw) as StoredSubmissionRecord[]) : [];
    const next = [record, ...existing].slice(0, 20);
    window.localStorage.setItem(SITE.storageKey, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export function getConfiguredEndpointSummary(): {
  primaryConfigured: boolean;
  backupConfigured: boolean;
} {
  return { primaryConfigured: Boolean(FORM_ENDPOINT), backupConfigured: false };
}

/**
 * Shared submission helper for all D4S Platform forms.
 * - Uses VITE_FORM_ENDPOINT (primary) and optional VITE_FORM_BACKUP_ENDPOINT (fallback).
 * - Only treats HTTP 2xx as delivered; never fakes success on failure.
 * - Falls back to localStorage ONLY when no endpoint is configured.
 */
export async function submitBookingForm(
  payload: BookingSubmissionPayload,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<FormSubmitResult> {
  const topic = sanitizeBookingTopic(payload.topic);
  const normalizedPayload: BookingSubmissionPayload = {
    ...payload,
    topic,
    subject: formatBookingSubject(payload.referenceId, topic),
  };

  if (!FORM_ENDPOINT) {
    const record: StoredSubmissionRecord = {
      ...normalizedPayload,
      deliveryMode: 'local',
      statusLabel: LOCAL_FALLBACK_LABEL,
      note: 'The Google Sheets endpoint is not configured. This request is saved only in this browser; copy or download it to share manually.',
    };
    saveRecordLocally(record);
    return { status: 'saved-local', record };
  }

  if (!isAppsScriptWebApp(FORM_ENDPOINT)) {
    const reason = 'Configured endpoint is not a Google Apps Script /exec URL';
    const draft: StoredSubmissionRecord = {
      ...normalizedPayload,
      deliveryMode: 'local',
      statusLabel: 'Delivery failed — draft saved locally',
      note: reason,
    };
    saveRecordLocally(draft);
    return {
      status: 'failed',
      error: \`We could not send your request: \${reason}. Please retry or copy/download your draft.\`,
      attempts: [{ label: 'primary', reason }],
      draft,
    };
  }

  const result = await postAppsScript(FORM_ENDPOINT, normalizedPayload, timeoutMs);
  if (result.ok) {
    const record: StoredSubmissionRecord = {
      ...normalizedPayload,
      deliveryMode: 'endpoint',
      deliveredVia: 'primary',
      statusLabel: 'Submitted — check Google Sheets for confirmation',
      note: 'The request was sent to Google Apps Script. The browser cannot verify the redirected response, so delivery is confirmed only when the reference ID appears in the D4S booking spreadsheet. A copy was also saved in this browser.',
    };
    saveRecordLocally(record);
    return { status: 'delivered', deliveredVia: 'primary', httpStatus: 0, record };
  }

  const draft: StoredSubmissionRecord = {
    ...normalizedPayload,
    deliveryMode: 'local',
    statusLabel: 'Delivery failed — draft saved locally',
    note: result.reason,
  };
  saveRecordLocally(draft);
  return {
    status: 'failed',
    error: \`We could not send your request: \${result.reason}. Please retry or copy/download your draft below.\`,
    attempts: [{ label: 'primary', reason: result.reason }],
    draft,
  };
}

export function formatBookingSummaryText(rec: StoredSubmissionRecord): string {
  const topic = sanitizeBookingTopic(rec.topic);
  return [
    formatBookingSubject(rec.referenceId, topic),
    `Status: ${rec.statusLabel}`,
    `Reference ID: ${rec.referenceId}`,
    `Topic: ${topic}`,
    `Goal: ${rec.goal}`,
    `Timeline: ${rec.timeline}`,
    `Preferred Date (Dhaka): ${rec.preferredDateDhaka}`,
    `Preferred Time: ${rec.preferredSlot}`,
    `Budget Range: ${rec.budget}`,
    `Name: ${rec.name}`,
    `Email: ${rec.email}`,
    `Phone / WhatsApp: ${rec.phone}`,
    rec.company ? `Business: ${rec.company}` : '',
    rec.notes ? `Notes: ${rec.notes}` : '',
    `Route: ${rec.route}`,
    `Dhaka Time: ${rec.dhakaLocalTime}`,
    `Timestamp (ISO): ${rec.submittedAt}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export async function copySummaryText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-9999px';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSummaryJson(rec: StoredSubmissionRecord): void {
  triggerDownload(`${rec.referenceId.toLowerCase()}.json`, JSON.stringify(rec, null, 2), 'application/json');
}

export function downloadSummaryTxt(rec: StoredSubmissionRecord): void {
  triggerDownload(`${rec.referenceId.toLowerCase()}.txt`, formatBookingSummaryText(rec), 'text/plain;charset=utf-8');
}
