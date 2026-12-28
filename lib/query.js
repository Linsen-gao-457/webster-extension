// Shared by the content script (classic script) and the service worker (module),
// so it attaches to globalThis instead of exporting.
globalThis.normalizeQuery = (text) => {
  const query = text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u00ad/g, '')
    .trim()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
  const word = "\\p{Script=Latin}+(?:['-]\\p{Script=Latin}+)*";
  const valid = new RegExp(`^${word}(?: ${word}){0,2}$`, 'u');
  return query.length <= 60 && valid.test(query) ? query : null;
};
