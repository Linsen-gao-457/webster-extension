import './lib/query.js';
import { audioUrl, lookup } from './lib/dictionary.js';

// Keep the API key out of reach of content scripts.
chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.runtime.openOptionsPage();
});

async function define(text) {
  const query = normalizeQuery(text);
  if (!query) return { type: 'not-found' };

  const { apiKey } = await chrome.storage.local.get('apiKey');
  if (!apiKey) return { type: 'missing-key' };

  const cacheKey = `word:${query}`;
  const cached = (await chrome.storage.session.get(cacheKey))[cacheKey];
  if (cached) return cached;

  const result = await lookup(query, apiKey);
  if (['entries', 'suggestions', 'not-found'].includes(result.type)) {
    // A full cache must not break the lookup itself.
    await chrome.storage.session.set({ [cacheKey]: result }).catch(() => {});
  }
  return result;
}

let creating = null;
async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen
    .createDocument({
      url: 'offscreen.html',
      reasons: ['AUDIO_PLAYBACK'],
      justification: 'Play word pronunciations',
    })
    .finally(() => (creating = null));
  await creating;
}

async function play(file) {
  await ensureOffscreen();
  return chrome.runtime.sendMessage({ target: 'offscreen', url: audioUrl(file) });
}

const handlers = {
  define: (msg) => define(msg.text),
  play: (msg) => play(msg.audio),
  options: () => chrome.runtime.openOptionsPage(),
};

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  const handler = msg.target === 'background' && handlers[msg.action];
  if (!handler) return;
  handler(msg).then(sendResponse, (err) => {
    console.error(err);
    sendResponse({ type: 'error' });
  });
  return true;
});
