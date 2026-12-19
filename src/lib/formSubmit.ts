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
  'Saved locally (connect VITE_FORM_ENDPOINT to receive emails/sheets)';

export function sanitizeBookingTopic(value: string): string {
  const references: string[] = [];
  const protectedReferences = value.replace(/\[(D4S-[A-Z0-9]+(?:-[A-Z0-9]+)*)\]/gi, (_match, id: string) => {
    const token = \`D4SREFERENCEPLACEHOLDER\${references.length}END\`;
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
    (text, id, index) => text.replace(\`D4SREFERENCEPLACEHOLDER\${index}END\`, \`[\${id}]\`),
    cleaned,
  );
}

export function formatBookingSubject(referenceId: string, topic: string): string {
  return `D4S Consultation [${referenceId}] — ${topic}`;
}

function isValidHttpEndpoint(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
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
 * Apps Script ContentService redirects its response to googleusercontent.
 * text/plain avoids a CORS preflight. no-cors permits the POST, but its opaque
 * response cannot prove server-side success; the Sheet must be checked.
 */
async function postAppsScriptNoCors(
  url: string,
  payload: BookingSubmissionPayload,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<{ ok: true; status: number; verified: boolean } | { ok: false; reason: string }> {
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

    if (res.type === 'opaque') return { ok: true, status: 0, verified: false };
    if (res.ok) return { ok: true, status: res.status, verified: true };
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

async function postJsonWithTimeout(
  url: string,
  payload: BookingSubmissionPayload,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<{ ok: true; status: number } | { ok: false; reason: string }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (res.status >= 200 && res.status < 300) {
      return { ok: true, status: res.status };
    }

    let detail = '';
    try {
      const text = (await res.text()).trim();
      if (text) detail = text.slice(0, 140);
    } catch {
      // Ignore unreadable body
    }

    return {
      ok: false,
      reason: detail
        ? `HTTP ${res.status} (${detail})`
        : `HTTP ${res.status} ${res.statusText || 'Error'}`.trim(),
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, reason: `Timed out after ${Math.round(timeoutMs / 1000)}s` };
    }
    if (err instanceof TypeError) {
      return { ok: false, reason: 'Network or CORS error reaching endpoint' };
    }
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'Unexpected submission error',
    };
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
  return {
    primaryConfigured: Boolean(FORM_ENDPOINT),
    backupConfigured: Boolean(FORM_BACKUP_ENDPOINT),
  };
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
  const endpoints: Array<{ label: 'primary' | 'backup'; url: string }> = [];
  if (FORM_ENDPOINT) endpoints.push({ label: 'primary', url: FORM_ENDPOINT });
  if (FORM_BACKUP_ENDPOINT && FORM_BACKUP_ENDPOINT !== FORM_ENDPOINT) {
    endpoints.push({ label: 'backup', url: FORM_BACKUP_ENDPOINT });
  }

  // No endpoint configured -> explicit local browser fallback
  if (endpoints.length === 0) {
    const record: StoredSubmissionRecord = {
      ...normalizedPayload,
      deliveryMode: 'local',
      statusLabel: LOCAL_FALLBACK_LABEL,
      note: 'No external form endpoint is configured yet, so your request was saved in this browser. Copy or download it below to share anytime.',
    };
    saveRecordLocally(record);
    return { status: 'saved-local', record };
  }

  const attempts: Array<{ label: string; reason: string }> = [];

  for (const ep of endpoints) {
    if (!isValidHttpEndpoint(ep.url)) {
      attempts.push({
        label: ep.label,
        reason: `Configured ${ep.label} endpoint is not a valid http(s) URL`,
      });
      continue;
    }

    const result =
      ep.label === 'backup' && isAppsScriptWebApp(ep.url)
        ? await postAppsScriptNoCors(ep.url, normalizedPayload, timeoutMs)
        : await postJsonWithTimeout(ep.url, normalizedPayload, timeoutMs);
    if (result.ok) {
      const record: StoredSubmissionRecord = {
        ...normalizedPayload,
        deliveryMode: 'endpoint',
        deliveredVia: ep.label,
        statusLabel:
          result.status === 0
            ? 'Backup submitted — receipt unverified'
            : ep.label === 'primary'
              ? 'Request sent'
              : 'Request sent via backup endpoint',
        note:
          result.status === 0
            ? 'The primary endpoint failed. The backup POST was sent to Google Apps Script, but the browser cannot read its redirected response, so delivery must be confirmed in the Google Sheet. A copy was saved in this browser.'
            : ep.label === 'primary'
              ? 'Your inquiry was delivered to the configured D4S form endpoint and a copy was saved in this browser.'
              : 'The primary endpoint was unavailable, so your inquiry was delivered to the backup endpoint and saved in this browser.',
      };
      saveRecordLocally(record);
      return {
        status: 'delivered',
        deliveredVia: ep.label,
        httpStatus: result.status,
        record,
      };
    }

    attempts.push({ label: ep.label, reason: result.reason });
  }

  // All configured endpoints failed — surface explicit error, never fake success
  const draft: StoredSubmissionRecord = {
    ...normalizedPayload,
    deliveryMode: 'local',
    statusLabel: 'Delivery failed — draft saved locally',
    note: attempts.map((a) => `${a.label}: ${a.reason}`).join(' · '),
  };
  saveRecordLocally(draft);

  const errorDetail = attempts
    .map((a) => `${a.label === 'primary' ? 'Primary' : 'Backup'} endpoint (${a.reason})`)
    .join('; ');

  return {
    status: 'failed',
    error: `We could not deliver your request: ${errorDetail}. Please retry or copy/download your draft below.`,
    attempts,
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
