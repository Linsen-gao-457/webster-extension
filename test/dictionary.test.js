import assert from 'node:assert/strict';
import test from 'node:test';
import '../lib/query.js';
import { audioUrl, parseResponse } from '../lib/dictionary.js';

const entry = (id, stems, extra = {}) => ({
  meta: { id, stems },
  hwi: { hw: id.replace(/:\d+$/, '') },
  shortdef: [`def of ${id}`],
  ...extra,
});
const parse = (data, query) => parseResponse(JSON.stringify(data), query);

test('normalizeQuery accepts words and short phrases', () => {
  assert.equal(normalizeQuery(' “Voluminous,” '), 'voluminous');
  assert.equal(normalizeQuery('don’t'), "don't");
  assert.equal(normalizeQuery('well-known'), 'well-known');
  assert.equal(normalizeQuery('naïve'), 'naïve');
  assert.equal(normalizeQuery('in  spite of'), 'in spite of');
});

test('normalizeQuery rejects everything else', () => {
  for (const text of ['', '...', '中文', 'word 中文', 'abc123', 'one two three four', 'a@b.com', 'a'.repeat(61)]) {
    assert.equal(normalizeQuery(text), null, text);
  }
});

test('audioUrl picks the documented subdirectory', () => {
  const dir = (f) => audioUrl(f).split('/').at(-2);
  assert.equal(audioUrl('pajama02'), 'https://media.merriam-webster.com/audio/prons/en/us/mp3/p/pajama02.mp3');
  assert.equal(dir('bixabc'), 'bix');
  assert.equal(dir('ggabc'), 'gg');
  assert.equal(dir('3d000001'), 'number');
  assert.equal(dir('_abc'), 'number');
});

test('keeps entries whose stems match, including inflections', () => {
  const data = [entry('run:1', ['run', 'ran', 'running']), entry('run:2', ['run', 'runs']), entry('run-in', ['run-in'])];
  assert.equal(parse(data, 'run').entries.length, 2);
  assert.deepEqual(parse(data, 'running').entries.map((e) => e.word), ['run']);
  assert.equal(parse(data, 'zzz').entries.length, 1);
});

test('formats headword and picks a pronunciation that has audio', () => {
  const data = [entry('voluminous', ['voluminous'], {
    fl: 'adjective',
    hwi: { hw: 'vo*lu*mi*nous', prs: [{ mw: 'x' }, { mw: 'və-ˈlü-mə-nəs', sound: { audio: 'volumi02' } }] },
  })];
  assert.deepEqual(parse(data, 'voluminous').entries[0], {
    word: 'vo·lu·mi·nous',
    pronunciation: 'və-ˈlü-mə-nəs',
    audio: 'volumi02',
    partOfSpeech: 'adjective',
    definitions: ['def of voluminous'],
  });
});

test('uses cross-references when there is no short definition', () => {
  const data = [entry('ran', ['ran'], { shortdef: [], cxs: [{ cxl: 'past tense of', cxtis: [{ cxt: 'run' }] }] })];
  assert.deepEqual(parse(data, 'ran').entries[0].definitions, ['past tense of run']);
});

test('non-entry responses', () => {
  assert.deepEqual(parse(['test', 'text'], 'tset'), { type: 'suggestions', words: ['test', 'text'] });
  assert.equal(parse([], 'x').type, 'not-found');
  assert.equal(parseResponse('Invalid API key. Not subscribed for this reference.', 'x').type, 'invalid-key');
  assert.equal(parseResponse('<html>', 'x').type, 'error');
});
