import { lookup } from './lib/dictionary.js';

const input = document.querySelector('#key');
const status = document.querySelector('#status');
const submit = document.querySelector('button');

const { apiKey } = await chrome.storage.local.get('apiKey');
if (apiKey) {
  input.value = apiKey;
  status.textContent = 'API key saved.';
}

document.querySelector('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const key = input.value.trim();
  if (!key) return;
  submit.disabled = true;
  status.textContent = 'Verifying…';
  const { type } = await lookup('test', key);
  if (type === 'entries') {
    await chrome.storage.local.set({ apiKey: key });
    status.textContent = 'Key verified and saved.';
  } else if (type === 'invalid-key') {
    status.textContent = 'Not saved: this key is invalid or is not for the Collegiate Dictionary.';
  } else {
    status.textContent = 'Not saved: could not verify the key. Check your network and try again.';
  }
  submit.disabled = false;
});
