import { lookup } from './lib/dictionary.js';

const input = document.querySelector('#key');
const status = document.querySelector('#status');
const submit = document.querySelector('button');

const { apiKey } = await chrome.storage.local.get('apiKey');
if (apiKey) {
  input.value = apiKey;
  status.textContent = '已保存 API key。';
}

document.querySelector('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const key = input.value.trim();
  if (!key) return;
  submit.disabled = true;
  status.textContent = '验证中…';
  const { type } = await lookup('test', key);
  if (type === 'entries') {
    await chrome.storage.local.set({ apiKey: key });
    status.textContent = '验证通过，已保存。';
  } else if (type === 'invalid-key') {
    status.textContent = 'key 无效，或没有开通 Collegiate Dictionary。未保存。';
  } else {
    status.textContent = '暂时无法验证，请检查网络后重试。未保存。';
  }
  submit.disabled = false;
});
