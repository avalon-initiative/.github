// Tests thank-contributors.mjs: node scripts/test-thank-contributors.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { classify, compose, cycleStart, parseRanges, plan, releases, send, split } from './thank-contributors.mjs';

const tag = (name, day) => ({ name, date: new Date(`2026-01-${String(day).padStart(2, '0')}T00:00:00Z`) });
const pull = (number, login, commit, type = 'User') => ({
  number,
  url: `https://example.test/${number}`,
  mergedAt: `2026-01-01T00:00:${String(number % 60).padStart(2, '0')}Z`,
  commit,
  author: { login, type },
});

test('release tags order by version, with suffixes', () => {
  const tags = [tag('v1.0.0-hotfix', 3), tag('v0.10.0', 4), tag('v1.0.0-Title', 2), tag('v0.9.0', 5), tag('nightly', 6)];
  assert.deepEqual(releases(tags, 'v').map((t) => t.name), ['v0.9.0', 'v0.10.0', 'v1.0.0-Title', 'v1.0.0-hotfix']);
});

test('the cycle starts at the given date or the PYN release before the newest', () => {
  const tags = [tag('v0.1.0', 1), tag('v0.2.0', 2), tag('v0.3.0', 3)];
  assert.deepEqual(cycleStart('', tags), tag('', 2).date);
  assert.deepEqual(cycleStart('2026-01-03', tags), tag('', 3).date);
  assert.throws(() => cycleStart('last week', tags));
});

test('a range runs from the last release before the cycle to the newest one', () => {
  const families = { vscode: 'vscode-v', godot: 'godot-v', unity: 'unity-v' };
  const tags = [tag('vscode-v0.1.0', 1), tag('vscode-v0.1.1', 4), tag('vscode-v0.1.2', 6), tag('godot-v0.1.0', 5)];
  assert.deepEqual(plan(families, tags, tag('', 3).date, {}), [
    { family: 'vscode', base: 'vscode-v0.1.0', head: 'vscode-v0.1.2' },
    { family: 'godot', base: 'vscode-v0.1.0', head: 'godot-v0.1.0' },
  ]);
  assert.deepEqual(plan(families, tags, tag('', 7).date, {}), []);
  assert.deepEqual(plan(families, tags, tag('', 7).date, parseRanges('unity=v1..main')), [
    { family: 'unity', base: 'v1', head: 'main' },
  ]);
  assert.throws(() => parseRanges('nothing=a..b'));
});

test('first timers are welcomed, others thanked, bots and the maintainer left out', () => {
  const pulls = [
    pull(1, 'regular', 'old'),
    pull(2, 'regular', 'a'),
    pull(3, 'first', 'b'),
    pull(4, 'gone', 'old2'),
    pull(5, 'dependabot', 'c', 'Bot'),
    pull(6, 'LunarVagabond', 'd'),
    { ...pull(7, 'x', 'e'), author: null },
  ];
  const people = classify(pulls, new Set(['a', 'b', 'c', 'd', 'e']));
  assert.deepEqual(people.map((p) => [p.login, p.isNew, p.pulls.map((l) => l.number)]), [
    ['regular', false, [2]],
    ['first', true, [3]],
  ]);
  const text = compose([{ repo: 'pyn', releases: ['pyn v1'], people }]).join('\n');
  const [welcome, thanks] = text.split('### Thank you, returning contributors');
  assert.match(welcome, /\[first\]\(<https:\/\/github.com\/first>\).*pyn \[#3\]/);
  assert.match(thanks, /\[regular\].*pyn \[#2\]\(<https:\/\/example.test\/2>\)/);
  assert.deepEqual(compose([{ repo: 'pyn', releases: ['pyn v1'], people: [] }]), []);
});

test('a long message is split within the limit and keeps every link', () => {
  const pulls = Array.from({ length: 120 }, (_, i) => pull(i + 100, 'busy', 'a'));
  const parts = split(compose([{ repo: 'pyn', releases: ['pyn v1'], people: classify(pulls, new Set(['a'])) }]));
  assert.ok(parts.length > 1);
  assert.ok(parts.every((part) => part.length <= 2000));
  assert.equal(parts.join('\n').match(/\[#\d+\]/g).length, 120);
});

test('posting disables mentions and waits out a rate limit', async () => {
  const sent = [];
  const answers = [{ ok: false, status: 429, json: async () => ({ retry_after: 0 }) }, { ok: true }, { ok: true }];
  await send('https://hook.test', ['one', 'two'], async (url, { body }) => {
    sent.push(JSON.parse(body));
    return answers.shift();
  }, async () => {});
  assert.deepEqual(sent.map((m) => m.content), ['one', 'one', 'two']);
  assert.ok(sent.every((m) => m.allowed_mentions.parse.length === 0));
  await assert.rejects(send('https://hook.test', ['one'], async () => ({ ok: false, status: 500 })), /0 of 1/);
});
