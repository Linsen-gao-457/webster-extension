const API = 'https://www.dictionaryapi.com/api/v3/references/collegiate/json/';
const AUDIO = 'https://media.merriam-webster.com/audio/prons/en/us/mp3/';

export function audioUrl(file) {
  let dir = file[0];
  if (file.startsWith('bix')) dir = 'bix';
  else if (file.startsWith('gg')) dir = 'gg';
  else if (!/^[a-z]/i.test(file)) dir = 'number';
  return `${AUDIO}${dir}/${encodeURIComponent(file)}.mp3`;
}

function toEntry(raw) {
  const prs = raw.hwi?.prs ?? [];
  const pron = prs.find((p) => p.sound?.audio) ?? prs[0];
  const crossRefs = (raw.cxs ?? []).map((cx) =>
    [cx.cxl, (cx.cxtis ?? []).map((t) => t.cxt).join(', ')].filter(Boolean).join(' '),
  );
  const shortdef = raw.shortdef ?? [];
  return {
    word: (raw.hwi?.hw ?? raw.meta.id.replace(/:\d+$/, '')).replaceAll('*', '·'),
    pronunciation: pron?.mw ?? null,
    audio: pron?.sound?.audio ?? null,
    partOfSpeech: raw.fl ?? null,
    definitions: shortdef.length ? shortdef : crossRefs,
  };
}

// The API reports a bad key as HTTP 200 with a plain-text body, so this takes text.
export function parseResponse(text, query) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { type: /invalid api key|key is required/i.test(text) ? 'invalid-key' : 'error' };
  }
  if (!Array.isArray(data)) return { type: 'error' };
  if (data.length === 0) return { type: 'not-found' };
  if (typeof data[0] === 'string') return { type: 'suggestions', words: data.slice(0, 8) };

  const matched = data.filter((e) =>
    e.meta.stems?.some((stem) => stem.toLowerCase() === query),
  );
  const entries = (matched.length ? matched : data.slice(0, 1))
    .map(toEntry)
    .filter((e) => e.definitions.length);
  return entries.length ? { type: 'entries', entries } : { type: 'not-found' };
}

export async function lookup(query, key) {
  try {
    const res = await fetch(`${API}${encodeURIComponent(query)}?key=${encodeURIComponent(key)}`);
    if (!res.ok) return { type: 'error' };
    return parseResponse(await res.text(), query);
  } catch {
    return { type: 'network-error' };
  }
}
