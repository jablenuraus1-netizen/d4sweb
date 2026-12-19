import { FORM_ENDPOINT, SITE } from '../config';
import { formatBookingSubject, sanitizeBookingTopic } from './bookingText.cjs';
export { formatBookingSubject, sanitizeBookingTopic } from './bookingText.cjs';

export interface BookingSubmissionPayload {
  referenceId: string; subject: string; topic: string; goal: string; timeline: string;
  preferredDateDhaka: string; preferredSlot: string; budget: string; name: string;
  email: string; phone: string; company: string; notes: string; consent: boolean;
  submittedAt: string; dhakaLocalTime: string; route: string; source: string;
}
export interface StoredSubmissionRecord extends BookingSubmissionPayload {
  deliveryMode: 'endpoint' | 'local'; statusLabel: string; note?: string;
}
export type FormSubmitResult =
  | { status: 'attempted'; record: StoredSubmissionRecord }
  | { status: 'saved-local'; record: StoredSubmissionRecord }
  | { status: 'failed'; error: string; attempts: Array<{ label: string; reason: string }>; draft: StoredSubmissionRecord };

const DEFAULT_TIMEOUT_MS = 12_000;
export const LOCAL_FALLBACK_LABEL = 'Saved locally — Google Sheets endpoint is not configured';

// Invalidated when the visitor leaves the booking route, preventing an in-flight
// request from writing personal booking data back into sessionStorage afterward.
let submissionGeneration = 0;

function isAppsScriptWebApp(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname === 'script.google.com' && /\/macros\/s\/[^/]+\/exec\/?$/.test(parsed.pathname);
  } catch { return false; }
}
async function postAppsScript(url: string, payload: BookingSubmissionPayload, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<{ ok: true } | { ok: false; reason: string }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST', mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(payload), signal: controller.signal,
    });
    if (response.type === 'opaque' || response.ok) return { ok: true };
    return { ok: false, reason: ('HTTP ' + response.status + ' ' + (response.statusText || 'Error')).trim() };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return { ok: false, reason: 'Timed out after ' + Math.round(timeoutMs / 1000) + 's' };
    if (error instanceof TypeError) return { ok: false, reason: 'Network error reaching Google Apps Script' };
    return { ok: false, reason: error instanceof Error ? error.message : 'Unexpected submission error' };
  } finally { window.clearTimeout(timer); }
}
export function clearStoredRecord(): void {
  submissionGeneration += 1;
  try { window.sessionStorage.removeItem(SITE.storageKey); } catch { /* Storage may be unavailable. */ }
}

export function saveRecordLocally(record: StoredSubmissionRecord): boolean {
  try {
    // Keep only the latest draft for this tab session; avoid indefinite PII retention.
    window.sessionStorage.setItem(SITE.storageKey, JSON.stringify(record));
    return true;
  } catch { return false; }
}
export function getConfiguredEndpointSummary(): { primaryConfigured: boolean; backupConfigured: boolean } {
  return { primaryConfigured: Boolean(FORM_ENDPOINT), backupConfigured: false };
}
export async function submitBookingForm(payload: BookingSubmissionPayload, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<FormSubmitResult> {
  const generationAtStart = submissionGeneration;
  const topic = sanitizeBookingTopic(payload.topic);
  const normalizedPayload: BookingSubmissionPayload = { ...payload, topic, subject: formatBookingSubject(payload.referenceId, topic) };
  if (!FORM_ENDPOINT) {
    const record: StoredSubmissionRecord = { ...normalizedPayload, deliveryMode: 'local', statusLabel: LOCAL_FALLBACK_LABEL,
      note: 'Google Sheets is not configured. This request is saved only in this browser.' };
    if (!saveRecordLocally(record)) {
      record.statusLabel = 'Not sent — browser storage unavailable';
      record.note = 'Google Sheets is not configured and this browser could not save a local copy. Copy or download this draft before leaving this page.';
      return { status: 'failed', error: record.note, attempts: [], draft: record };
    }
    return { status: 'saved-local', record };
  }
  if (!isAppsScriptWebApp(FORM_ENDPOINT)) {
    const reason = 'Configured endpoint is not a Google Apps Script /exec URL';
    const draft: StoredSubmissionRecord = { ...normalizedPayload, deliveryMode: 'local', statusLabel: 'Delivery failed — draft saved locally', note: reason };
    saveRecordLocally(draft);
    return { status: 'failed', error: 'We could not send your request: ' + reason + '. Please retry or copy/download your draft.', attempts: [{ label: 'primary', reason }], draft };
  }
  const result = await postAppsScript(FORM_ENDPOINT, normalizedPayload, timeoutMs);
  // Navigation may have cleared the draft while fetch was pending. Do not
  // persist the payload again after the user has left the booking flow.
  if (generationAtStart !== submissionGeneration) {
    const cancelledDraft: StoredSubmissionRecord = { ...normalizedPayload, deliveryMode: 'local',
      statusLabel: 'Submission finished after leaving the booking page — not retained in this browser' };
    return { status: 'failed', error: 'The booking page was left before submission finished. No local copy was retained.', attempts: [], draft: cancelledDraft };
  }
  if (result.ok) {
    const record: StoredSubmissionRecord = { ...normalizedPayload, deliveryMode: 'endpoint',
      statusLabel: 'Submission attempted — Google Sheets receipt not verified',
      note: 'The browser cannot verify the Apps Script response. This does not confirm that Google Sheets accepted the booking. Check the reference ID in the D4S booking spreadsheet before treating it as received.' };
    if (!saveRecordLocally(record)) record.note += ' A temporary local copy could not be saved; copy or download this summary before leaving.';
    else record.note += ' A temporary copy was saved in this browser tab.';
    return { status: 'attempted', record };
  }
  const draft: StoredSubmissionRecord = { ...normalizedPayload, deliveryMode: 'local', statusLabel: 'Delivery failed — draft saved locally', note: result.reason };
  saveRecordLocally(draft);
  return { status: 'failed', error: 'We could not send your request: ' + result.reason + '. Please retry or copy/download your draft.', attempts: [{ label: 'primary', reason: result.reason }], draft };
}
export function formatBookingSummaryText(rec: StoredSubmissionRecord): string {
  const topic = sanitizeBookingTopic(rec.topic);
  return [
    formatBookingSubject(rec.referenceId, topic), 'Status: ' + rec.statusLabel, 'Reference ID: ' + rec.referenceId,
    'Topic: ' + topic, 'Goal: ' + rec.goal, 'Timeline: ' + rec.timeline,
    'Preferred Date (Dhaka): ' + rec.preferredDateDhaka, 'Preferred Time: ' + rec.preferredSlot,
    'Budget Range: ' + rec.budget, 'Name: ' + rec.name, 'Email: ' + rec.email,
    'Phone / WhatsApp: ' + rec.phone, rec.company ? 'Business: ' + rec.company : '',
    rec.notes ? 'Notes: ' + rec.notes : '', 'Route: ' + rec.route, 'Dhaka Time: ' + rec.dhakaLocalTime,
    'Timestamp (ISO): ' + rec.submittedAt,
  ].filter(Boolean).join('\n');
}
export async function copySummaryText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') { await navigator.clipboard.writeText(text); return true; }
  } catch { /* Use the fallback below. */ }
  try {
    const area = document.createElement('textarea');
    area.value = text; area.setAttribute('readonly', ''); area.style.position = 'fixed'; area.style.top = '-9999px';
    document.body.appendChild(area); area.select();
    const ok = document.execCommand('copy'); document.body.removeChild(area); return ok;
  } catch { return false; }
}
function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(url);
}
export function downloadSummaryJson(rec: StoredSubmissionRecord): void {
  triggerDownload(rec.referenceId.toLowerCase() + '.json', JSON.stringify(rec, null, 2), 'application/json');
}
export function downloadSummaryTxt(rec: StoredSubmissionRecord): void {
  triggerDownload(rec.referenceId.toLowerCase() + '.txt', formatBookingSummaryText(rec), 'text/plain;charset=utf-8');
}
