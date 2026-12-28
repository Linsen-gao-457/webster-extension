const audio = new Audio();

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.target !== 'offscreen') return;
  audio.src = msg.url;
  audio.play().then(
    () => sendResponse({ ok: true }),
    // AbortError only means a newer click replaced this one.
    (err) => sendResponse({ ok: err.name === 'AbortError' }),
  );
  return true;
});
