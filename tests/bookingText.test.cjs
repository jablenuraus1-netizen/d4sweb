const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeBookingTopic, formatBookingSubject } = require('../src/lib/bookingText.cjs');

test('removes raw URLs while retaining surrounding topic text', () => {
  assert.equal(
    sanitizeBookingTopic('Automate reporting at https://example.com/private?token=abc please'),
    'Automate reporting at please',
  );
});

test('keeps the readable label from Markdown links', () => {
  assert.equal(
    sanitizeBookingTopic('Build a [client portal](https://example.com/portal) for customers'),
    'Build a client portal for customers',
  );
});

test('preserves D4S reference IDs while removing other square-bracket markup', () => {
  assert.equal(
    sanitizeBookingTopic('Review [D4S-261219-AB12] and [remove this]'),
    'Review [D4S-261219-AB12] and remove this',
  );
});

test('normalizes repeated whitespace and trims the result', () => {
  assert.equal(sanitizeBookingTopic('  workflow   automation  for   finance  '), 'workflow automation for finance');
});

test('removes malformed trailing Markdown URL syntax safely', () => {
  assert.equal(sanitizeBookingTopic('Project update](https://example.com/path'), 'Project update');
});

test('formats a consultation subject with the reference and sanitized topic', () => {
  assert.equal(
    formatBookingSubject('D4S-261219-AB12', 'Client portal'),
    'D4S Consultation [D4S-261219-AB12] — Client portal',
  );
});
