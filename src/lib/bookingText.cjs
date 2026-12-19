function sanitizeBookingTopic(value) {
  const references = [];
  const protectedReferences = value.replace(/\\[(D4S-[A-Z0-9]+(?:-[A-Z0-9]+)*)\\]/gi, (_match, id) => {
    const token = 'D4SREFERENCEPLACEHOLDER' + references.length + 'END';
    references.push(id);
    return token;
  });
  const cleaned = protectedReferences
    .replace(/\\[([^\\]]+)\\]\\((?:[^()]|\\([^()]*\\))*\\)/g, '$1')
    .replace(/\\]\\([^)]*(?:\\)|$)/g, ' ')
    .replace(/(?:https?:\\/\\/|www\\.)[^\\s)\\]]+/gi, ' ')
    .replace(/[\\[\\]]/g, ' ')
    .replace(/\\s+/g, ' ')
    .trim();
  return references.reduce((text, id, index) => text.replace('D4SREFERENCEPLACEHOLDER' + index + 'END', '[' + id + ']'), cleaned);
}

function formatBookingSubject(referenceId, topic) {
  return 'D4S Consultation [' + referenceId + '] — ' + topic;
}

module.exports = { sanitizeBookingTopic, formatBookingSubject };
