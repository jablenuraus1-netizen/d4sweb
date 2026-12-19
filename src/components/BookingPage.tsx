import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  formatDhakaFullTimestamp,
  getDhakaTodayISO,
  HAS_FORM_ENDPOINT,
} from '../config';
import { BUILDS } from '../data';
import {
  clearStoredRecord,
  copySummaryText,
  downloadSummaryJson,
  downloadSummaryTxt,
  formatBookingSubject,
  formatBookingSummaryText,
  LOCAL_FALLBACK_LABEL,
  sanitizeBookingTopic,
  submitBookingForm,
} from '../lib/formSubmit';
import type {
  BookingSubmissionPayload,
  StoredSubmissionRecord,
} from '../lib/formSubmit';
import { DustHeadline } from './DustHeadline';
import { NeuroIcon } from './neurons';

interface BookingPageProps {
  initialTopic: string;
  currentHash: string;
  onNavigate: (hash: string) => void;
}

interface BookingFormState {
  topic: string;
  goal: string;
  timeline: string;
  date: string;
  slot: string;
  budget: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  consent: boolean;
}

const TIME_SLOTS = [
  '10:30 AM BST',
  '12:00 PM BST',
  '03:00 PM BST',
  '05:00 PM BST',
  '07:30 PM BST',
  '09:00 PM BST',
];

const TIMELINES = [
  'As soon as possible',
  'Within 1 month',
  '1 – 3 months',
  'Exploring options',
];

const BUDGETS = [
  'Not sure yet',
  'Under $1,000 / BDT 1.2L',
  '$1,000 – $3,000',
  '$3,000 – $7,500',
  '$7,500+',
];

const STEPS = [
  { num: 1, label: 'Scope' },
  { num: 2, label: 'Schedule' },
  { num: 3, label: 'Details' },
];

const FIELD_DOM_IDS: Partial<Record<keyof BookingFormState, string>> = {
  topic: 'bk-topic',
  goal: 'bk-goal',
  timeline: 'bk-timeline',
  date: 'bk-date',
  slot: 'bk-slot-group',
  budget: 'bk-budget',
  name: 'bk-name',
  email: 'bk-email',
  phone: 'bk-phone',
  company: 'bk-company',
  notes: 'bk-notes',
  consent: 'bk-consent',
};

function generateReferenceId(): string {
  const datePart = getDhakaTodayISO().replace(/-/g, '').slice(2);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `D4S-${datePart}-${rand}`;
}

function focusFieldByKey(key: keyof BookingFormState) {
  const id = FIELD_DOM_IDS[key];
  if (!id) return;
  window.requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement || el instanceof HTMLButtonElement) {
      el.focus({ preventScroll: true });
    }
  });
}

export function BookingPage({ initialTopic, currentHash, onNavigate }: BookingPageProps) {
  const dhakaToday = getDhakaTodayISO();
  const cleanInitialTopic = sanitizeBookingTopic(initialTopic);
  const inFlightRef = useRef<boolean>(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const [step, setStep] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [failedDraft, setFailedDraft] = useState<StoredSubmissionRecord | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof BookingFormState, string>>>({});
  const [submitted, setSubmitted] = useState<StoredSubmissionRecord | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const [form, setForm] = useState<BookingFormState>({
    topic: cleanInitialTopic || BUILDS[0].name,
    goal: 'Automate manual work',
    timeline: TIMELINES[1],
    date: dhakaToday,
    slot: TIME_SLOTS[1],
    budget: BUDGETS[0],
    name: '',
    email: '',
    phone: '',
    company: '',
    notes: '',
    consent: false,
  });

  useEffect(() => {
    // A removed, empty, or malformed URL prefill must clear the previous topic.
    setForm((prev) => ({
      ...prev,
      topic: cleanInitialTopic || BUILDS[0].name,
    }));
    setSubmitted(null);
    setSubmitError('');
    setFailedDraft(null);
  }, [cleanInitialTopic]);

  const topicOptions = Array.from(
    new Set([
      ...(cleanInitialTopic ? [cleanInitialTopic] : []),
      ...BUILDS.map((b) => b.name),
      'General Consultation',
    ]),
  );

  const updateField = <K extends keyof BookingFormState>(key: K, value: BookingFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (submitError) {
      setSubmitError('');
      setFailedDraft(null);
    }
  };

  const collectStepErrors = (
    targetStep: number,
  ): Partial<Record<keyof BookingFormState, string>> => {
    const nextErrors: Partial<Record<keyof BookingFormState, string>> = {};
    const todayDhaka = getDhakaTodayISO();

    if (targetStep === 1) {
      if (!form.topic.trim()) nextErrors.topic = 'Please select what you want to build.';
      if (!form.goal.trim()) nextErrors.goal = 'Please share your primary goal.';
    }

    if (targetStep === 2) {
      if (!form.date) {
        nextErrors.date = 'Choose a preferred date.';
      } else if (form.date < todayDhaka) {
        nextErrors.date = `Please pick ${todayDhaka} (Dhaka date) or later.`;
      }
      if (!form.slot) nextErrors.slot = 'Select a preferred Dhaka time slot.';
    }

    if (targetStep === 3) {
      if (form.name.trim().length < 2) nextErrors.name = 'Enter your full name.';
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
      if (!emailOk) nextErrors.email = 'Enter a valid email address.';
      if (form.phone.trim().length < 7) {
        nextErrors.phone = 'Enter a reachable phone or WhatsApp number.';
      }
      if (!form.consent) {
        nextErrors.consent = 'Please confirm permission to contact you about this request.';
      }
    }

    return nextErrors;
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrors = collectStepErrors(targetStep);
    setErrors(nextErrors);
    const firstKey = Object.keys(nextErrors)[0] as keyof BookingFormState | undefined;
    if (firstKey) {
      focusFieldByKey(firstKey);
      return false;
    }
    return true;
  };

  const scrollPanelIntoView = () => {
    window.requestAnimationFrame(() => {
      if (!panelRef.current) return;
      const rect = panelRef.current.getBoundingClientRect();
      if (rect.top < 72 || rect.top > window.innerHeight * 0.5) {
        panelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((prev) => Math.min(3, prev + 1));
      scrollPanelIntoView();
    }
  };

  const handleStepClick = (target: number) => {
    if (target === step || submitting) return;
    if (target < step) {
      setErrors({});
      setStep(target);
      scrollPanelIntoView();
      return;
    }
    // Validate sequential steps up to target
    for (let s = step; s < target; s++) {
      if (!validateStep(s)) {
        setStep(s);
        return;
      }
    }
    setStep(target);
    scrollPanelIntoView();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || submitting) return;

    // Validate all 3 steps before sending
    for (const s of [1, 2, 3]) {
      const stepErrs = collectStepErrors(s);
      if (Object.keys(stepErrs).length > 0) {
        setStep(s);
        setErrors(stepErrs);
        const firstKey = Object.keys(stepErrs)[0] as keyof BookingFormState;
        focusFieldByKey(firstKey);
        return;
      }
    }

    inFlightRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    setFailedDraft(null);
    setCopied(false);

    const now = new Date();
    const referenceId = generateReferenceId();
    const topicClean = sanitizeBookingTopic(form.topic);
    const payload: BookingSubmissionPayload = {
      referenceId,
      subject: formatBookingSubject(referenceId, topicClean),
      topic: topicClean,
      goal: form.goal.trim(),
      timeline: form.timeline,
      preferredDateDhaka: form.date,
      preferredSlot: form.slot,
      budget: form.budget,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      company: form.company.trim(),
      notes: form.notes.trim(),
      consent: form.consent,
      submittedAt: now.toISOString(),
      dhakaLocalTime: formatDhakaFullTimestamp(now),
      route: currentHash || '#/book',
      source: 'd4s-platform-web',
    };

    try {
      const result = await submitBookingForm(payload);

      if (result.status === 'attempted' || result.status === 'saved-local') {
        setSubmitted(result.record);
        scrollPanelIntoView();
      } else {
        setSubmitError(result.error);
        setFailedDraft(result.draft);
        scrollPanelIntoView();
      }
    } catch {
      setSubmitError(
        'Unexpected error submitting your request. Please retry in a moment.',
      );
      scrollPanelIntoView();
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  const handleCopy = async (rec: StoredSubmissionRecord) => {
    const ok = await copySummaryText(formatBookingSummaryText(rec));
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const resetForm = () => {
    clearStoredRecord();
    setSubmitted(null);
    setFailedDraft(null);
    setStep(1);
    setErrors({});
    setSubmitError('');
    setCopied(false);
    setForm((prev) => ({
      ...prev,
      notes: '',
      consent: false,
      date: getDhakaTodayISO(),
    }));
    scrollPanelIntoView();
  };

  return (
    <section className="page-hero">
      <div className="container" ref={panelRef}>
        <p className="eyebrow">
          <NeuroIcon variant="synapse" size={15} />
          Free 30-Minute Session
        </p>
        <DustHeadline text="Book your 30 min consultation" />
        <p className="page-lead" style={{ marginBottom: 32 }}>
          Tell us what slows your team down or what you want to build. We will come prepared with practical options, realistic timelines, and clear next steps.
        </p>

        {submitted ? (
          <div className="glass-panel" style={{ maxWidth: 680 }} role="status" aria-live="polite">
            <p className="eyebrow">
              <NeuroIcon variant="single-node" size={15} />
              {submitted.deliveryMode === 'endpoint' ? 'Submission Attempted' : LOCAL_FALLBACK_LABEL}
            </p>
            <h2 className="section-title" style={{ marginBottom: 6 }}>
              {submitted.deliveryMode === 'endpoint' ? 'Submission attempt recorded' : 'Draft saved in this browser'}
            </h2>
            <p className="section-subtitle" style={{ marginBottom: 14 }}>
              {submitted.note ||
                (submitted.deliveryMode === 'endpoint'
                  ? 'The browser handed your inquiry to the Google endpoint, but cannot confirm that Google Sheets accepted it. Check the reference ID in the booking spreadsheet before treating it as received.'
                  : `${LOCAL_FALLBACK_LABEL}. Copy or download it below to share anytime.`)}
            </p>

            <div className="success-ref">Ref: {submitted.referenceId}</div>

            <div>
              <div className="summary-row">
                <span className="summary-label">Status</span>
                <span className="summary-value">{submitted.statusLabel}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Subject</span>
                <span className="summary-value">{submitted.subject}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Topic</span>
                <span className="summary-value">{submitted.topic}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Preferred slot</span>
                <span className="summary-value">
                  {submitted.preferredDateDhaka} · {submitted.preferredSlot}
                </span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Contact</span>
                <span className="summary-value">
                  {submitted.name} ({submitted.email})
                </span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Submitted (Dhaka)</span>
                <span className="summary-value">{submitted.dhakaLocalTime}</span>
              </div>
            </div>

            <div className="success-actions">
              <button type="button" className="btn-primary" onClick={() => handleCopy(submitted)}>
                {copied ? 'Copied summary' : 'Copy summary'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => downloadSummaryJson(submitted)}>
                Download JSON
              </button>
              <button type="button" className="btn-secondary" onClick={() => downloadSummaryTxt(submitted)}>
                Download TXT
              </button>
              <button type="button" className="btn-secondary" onClick={resetForm}>
                Book another
              </button>
              <button type="button" className="btn-secondary" onClick={() => { clearStoredRecord(); onNavigate('#/'); }}>
                Back home
              </button>
            </div>
          </div>
        ) : (
          <div className="booking-layout">
            <form className="glass-panel" onSubmit={handleSubmit} noValidate>
              <div className="step-indicator" role="tablist" aria-label="Booking steps">
                {STEPS.map((s) => {
                  const active = step === s.num;
                  const done = step > s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      disabled={submitting}
                      className={`step-pill${active ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                      onClick={() => handleStepClick(s.num)}
                    >
                      <span className="step-num">{done ? '✓' : s.num}</span>
                      <span>{s.label}</span>
                    </button>
                  );
                })}
              </div>

              {submitError ? (
                <div className="form-banner-error" role="alert">
                  <p style={{ margin: 0 }}>{submitError}</p>
                  {failedDraft ? (
                    <div className="error-recovery-actions">
                      <button
                        type="button"
                        className="btn-inline-recovery"
                        onClick={() => handleCopy(failedDraft)}
                      >
                        {copied ? 'Copied draft' : 'Copy draft summary'}
                      </button>
                      <button
                        type="button"
                        className="btn-inline-recovery"
                        onClick={() => downloadSummaryJson(failedDraft)}
                      >
                        Download JSON
                      </button>
                      <button
                        type="button"
                        className="btn-inline-recovery"
                        onClick={() => downloadSummaryTxt(failedDraft)}
                      >
                        Download TXT
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div key={step} className="booking-step-panel">
                {step === 1 && (
                  <div>
                    <div className="field">
                      <label className="field-label" htmlFor="bk-topic">
                        What would you like to discuss?
                      </label>
                      <select
                        id="bk-topic"
                        name="topic"
                        className="field-select"
                        value={form.topic}
                        aria-invalid={Boolean(errors.topic)}
                        aria-describedby={errors.topic ? 'bk-topic-err' : undefined}
                        onChange={(e) => updateField('topic', e.target.value)}
                      >
                        {topicOptions.map((topic) => (
                          <option key={topic} value={topic}>
                            {topic}
                          </option>
                        ))}
                      </select>
                      {errors.topic ? (
                        <span id="bk-topic-err" className="field-error" role="alert">
                          {errors.topic}
                        </span>
                      ) : null}
                    </div>

                    <div className="field">
                      <label className="field-label" htmlFor="bk-goal">
                        Primary goal
                      </label>
                      <input
                        id="bk-goal"
                        name="goal"
                        type="text"
                        className="field-input"
                        value={form.goal}
                        aria-invalid={Boolean(errors.goal)}
                        aria-describedby={errors.goal ? 'bk-goal-err' : undefined}
                        onChange={(e) => updateField('goal', e.target.value)}
                        placeholder="e.g. Automate monthly invoice follow-ups"
                      />
                      {errors.goal ? (
                        <span id="bk-goal-err" className="field-error" role="alert">
                          {errors.goal}
                        </span>
                      ) : null}
                    </div>

                    <div className="field">
                      <label className="field-label" htmlFor="bk-timeline">
                        Target timeline
                      </label>
                      <select
                        id="bk-timeline"
                        name="timeline"
                        className="field-select"
                        value={form.timeline}
                        onChange={(e) => updateField('timeline', e.target.value)}
                      >
                        {TIMELINES.map((tl) => (
                          <option key={tl} value={tl}>
                            {tl}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <div className="form-grid">
                      <div className="field">
                        <label className="field-label" htmlFor="bk-date">
                          Preferred date (Dhaka time)
                        </label>
                        <input
                          id="bk-date"
                          name="date"
                          type="date"
                          className="field-input"
                          min={dhakaToday}
                          value={form.date}
                          aria-invalid={Boolean(errors.date)}
                          aria-describedby={errors.date ? 'bk-date-err' : undefined}
                          onChange={(e) => updateField('date', e.target.value)}
                        />
                        {errors.date ? (
                          <span id="bk-date-err" className="field-error" role="alert">
                            {errors.date}
                          </span>
                        ) : null}
                      </div>

                      <div className="field">
                        <label className="field-label" htmlFor="bk-budget">
                          Estimated budget range
                        </label>
                        <select
                          id="bk-budget"
                          name="budget"
                          className="field-select"
                          value={form.budget}
                          onChange={(e) => updateField('budget', e.target.value)}
                        >
                          {BUDGETS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="field">
                      <span className="field-label">Preferred Dhaka time slot (BST)</span>
                      <div
                        id="bk-slot-group"
                        className="slot-grid"
                        role="group"
                        aria-label="Preferred Dhaka time slot"
                        aria-describedby={errors.slot ? 'bk-slot-err' : undefined}
                      >
                        {TIME_SLOTS.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            aria-pressed={form.slot === slot}
                            className={`slot-btn${form.slot === slot ? ' is-active' : ''}`}
                            onClick={() => updateField('slot', slot)}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                      {errors.slot ? (
                        <span id="bk-slot-err" className="field-error" role="alert">
                          {errors.slot}
                        </span>
                      ) : null}
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <div className="form-grid">
                      <div className="field">
                        <label className="field-label" htmlFor="bk-name">
                          Full name
                        </label>
                        <input
                          id="bk-name"
                          name="name"
                          type="text"
                          autoComplete="name"
                          className="field-input"
                          value={form.name}
                          aria-invalid={Boolean(errors.name)}
                          aria-describedby={errors.name ? 'bk-name-err' : undefined}
                          onChange={(e) => updateField('name', e.target.value)}
                          placeholder="Your name"
                        />
                        {errors.name ? (
                          <span id="bk-name-err" className="field-error" role="alert">
                            {errors.name}
                          </span>
                        ) : null}
                      </div>

                      <div className="field">
                        <label className="field-label" htmlFor="bk-email">
                          Email address
                        </label>
                        <input
                          id="bk-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          className="field-input"
                          value={form.email}
                          aria-invalid={Boolean(errors.email)}
                          aria-describedby={errors.email ? 'bk-email-err' : undefined}
                          onChange={(e) => updateField('email', e.target.value)}
                          placeholder="you@company.com"
                        />
                        {errors.email ? (
                          <span id="bk-email-err" className="field-error" role="alert">
                            {errors.email}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="form-grid">
                      <div className="field">
                        <label className="field-label" htmlFor="bk-phone">
                          Phone / WhatsApp
                        </label>
                        <input
                          id="bk-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          className="field-input"
                          value={form.phone}
                          aria-invalid={Boolean(errors.phone)}
                          aria-describedby={errors.phone ? 'bk-phone-err' : undefined}
                          onChange={(e) => updateField('phone', e.target.value)}
                          placeholder="+880 1XXX-XXXXXX"
                        />
                        {errors.phone ? (
                          <span id="bk-phone-err" className="field-error" role="alert">
                            {errors.phone}
                          </span>
                        ) : null}
                      </div>

                      <div className="field">
                        <label className="field-label" htmlFor="bk-company">
                          Business / Organization (optional)
                        </label>
                        <input
                          id="bk-company"
                          name="company"
                          type="text"
                          autoComplete="organization"
                          className="field-input"
                          value={form.company}
                          onChange={(e) => updateField('company', e.target.value)}
                          placeholder="Company name"
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label className="field-label" htmlFor="bk-notes">
                        Brief notes (optional)
                      </label>
                      <textarea
                        id="bk-notes"
                        name="notes"
                        className="field-textarea"
                        value={form.notes}
                        onChange={(e) => updateField('notes', e.target.value)}
                        placeholder="Current workflow, team size, or links we should review beforehand."
                      />
                    </div>

                    <label className="consent-row" htmlFor="bk-consent">
                      <input
                        id="bk-consent"
                        name="consent"
                        type="checkbox"
                        checked={form.consent}
                        aria-invalid={Boolean(errors.consent)}
                        aria-describedby={errors.consent ? 'bk-consent-err' : undefined}
                        onChange={(e) => updateField('consent', e.target.checked)}
                      />
                      <span>
                        I agree that Design For Solution (D4S Platform) may contact me regarding this consultation request.
                      </span>
                    </label>
                    {errors.consent ? (
                      <span id="bk-consent-err" className="field-error" role="alert">
                        {errors.consent}
                      </span>
                    ) : null}
                  </div>
                )}
              </div>

              <div className="form-actions">
                {step > 1 ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={submitting}
                    onClick={() => {
                      setStep(step - 1);
                      scrollPanelIntoView();
                    }}
                  >
                    Back
                  </button>
                ) : (
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Step {step} of 3
                  </span>
                )}

                {step < 3 ? (
                  <button type="button" className="btn-primary" onClick={handleNext}>
                    Continue
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={submitting}
                    aria-busy={submitting}
                  >
                    {submitting ? 'Submitting…' : 'Confirm Consultation Request'}
                  </button>
                )}
              </div>
            </form>

            <aside className="glass-panel" aria-label="Live booking summary">
              <h2 className="detail-section-title">Live summary</h2>
              <div className="summary-row">
                <span className="summary-label">Session</span>
                <span className="summary-value">30 min Free Call</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Topic</span>
                <span className="summary-value">{form.topic || '—'}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Goal</span>
                <span className="summary-value">{form.goal || '—'}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Timeline</span>
                <span className="summary-value">{form.timeline}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Date (Dhaka)</span>
                <span className="summary-value">{form.date || '—'}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Time slot</span>
                <span className="summary-value">{form.slot || '—'}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Budget</span>
                <span className="summary-value">{form.budget}</span>
              </div>
              {form.name && (
                <div className="summary-row">
                  <span className="summary-label">Name</span>
                  <span className="summary-value">{form.name}</span>
                </div>
              )}
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 16, marginBottom: 0 }}>
                {HAS_FORM_ENDPOINT
                  ? 'Connected to the configured form endpoint with automatic browser backup.'
                  : 'Saves locally in your browser (connect VITE_FORM_ENDPOINT to receive emails/sheets).'}
              </p>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
