// Runs the scripts of stale-claim-check.yml against a fake GitHub: node scripts/test-stale-claim-check.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const yaml = readFileSync(new URL('../.github/workflows/stale-claim-check.yml', import.meta.url), 'utf8');
const AsyncFunction = (async () => {}).constructor;
const [sweep, board] = yaml
  .split('          script: |\n')
  .slice(1)
  .map((part) => part.split(/\n(?=\n? {0,11}\S)/)[0].replace(/^ {12}/gm, ''))
  .map((script) => new AsyncFunction('github', 'context', 'core', 'process', script));

const context = { repo: { owner: 'org', repo: 'repo' } };
const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
const ping = (days) => ({ user: { type: 'Bot' }, body: '<!-- stale-claim-check:ping -->', created_at: ago(days) });
const pull = (login, { state = 'OPEN', draft = false, updated = 0, closedAt = null, owner = 'org' } = {}) => ({
  state,
  isDraft: draft,
  updatedAt: ago(updated),
  closedAt,
  author: { login },
  repository: { owner: { login: owner } },
});
const pr = (login, { closes = false, ...rest } = {}) => ({ willCloseTarget: closes, source: pull(login, rest) });

async function run({
  assignees = ['dev'],
  labels = ['status: ready'],
  quiet = 0,
  comments = [],
  refs = [],
  closing = [],
}) {
  const calls = { comments: [], unassigned: [] };
  let moves;
  const github = {
    graphql: async () => ({
      repository: {
        issues: {
          pageInfo: { hasNextPage: false },
          nodes: [
            {
              number: 1,
              updatedAt: ago(quiet),
              assignees: { nodes: assignees.map((login) => ({ login })) },
              labels: { nodes: labels.map((name) => ({ name })) },
              closedByPullRequestsReferences: { nodes: closing },
              timelineItems: { nodes: [...refs, { willCloseTarget: false, source: {} }] },
            },
          ],
        },
      },
    }),
    paginate: async () => comments,
    rest: {
      issues: {
        listComments: {},
        createComment: async ({ body }) => calls.comments.push(body),
        removeAssignees: async (args) => calls.unassigned.push(...args.assignees),
      },
    },
  };
  await sweep(github, context, { setOutput: (_, value) => (moves = JSON.parse(value)) });
  return { ...calls, moves };
}

const claimed = [[1, 'Ready', 'In Progress']];

test('a quiet claim is pinged, then unassigned and freed', async () => {
  const pinged = await run({ quiet: 11 });
  assert.equal(pinged.comments.length, 1);
  assert.deepEqual(pinged.moves, claimed);
  const freed = await run({ quiet: 5, comments: [ping(5)] });
  assert.deepEqual(freed.unassigned, ['dev']);
  assert.deepEqual(freed.moves, [[1, 'In Progress', 'Ready']]);
});

test('an open pull request keeps the claim', async () => {
  for (const waiting of [
    { refs: [pr('dev')] },
    { refs: [pr('dev', { closes: true })] },
    { closing: [pull('dev')] },
  ]) {
    const result = await run({ quiet: 30, comments: [ping(20)], ...waiting });
    assert.deepEqual([result.comments, result.unassigned, result.moves], [[], [], claimed]);
  }
});

test("another person's mention or a closed pull request does not keep it", async () => {
  for (const ref of [pr('other'), pr('dev', { state: 'CLOSED', closedAt: ago(20) })]) {
    assert.deepEqual((await run({ quiet: 30, comments: [ping(20)], refs: [ref] })).unassigned, ['dev']);
  }
  const recent = await run({ quiet: 30, refs: [pr('dev', { state: 'CLOSED', closedAt: ago(1) })] });
  assert.deepEqual(recent.comments, []);
});

test('a foreign, draft or stale pull request does not keep the claim', async () => {
  for (const [options, moves] of [
    [{ owner: 'elsewhere' }, [[1, 'In Progress', 'Ready']]],
    [{ draft: true }, []],
    [{ updated: 31 }, []],
  ]) {
    for (const held of [{ refs: [pr('dev', { closes: true, ...options })] }, { closing: [pull('dev', options)] }]) {
      const result = await run({ quiet: 30, comments: [ping(20)], ...held });
      assert.deepEqual([result.unassigned, result.moves], [['dev'], moves]);
    }
  }
});

test("a stranger's closing pull request keeps the card but not the claim", async () => {
  for (const held of [{ refs: [pr('other', { closes: true })] }, { closing: [pull('other')] }]) {
    const pinged = await run({ quiet: 11, ...held });
    assert.equal(pinged.comments.length, 1);
    const freed = await run({ quiet: 30, comments: [ping(20)], ...held });
    assert.deepEqual([freed.unassigned, freed.moves], [['dev'], []]);
  }
});

test('an unassigned issue leaves In Progress unless a pull request closes it', async () => {
  const assignees = [];
  assert.deepEqual((await run({ assignees })).moves, [[1, 'In Progress', 'Ready']]);
  assert.deepEqual((await run({ assignees, labels: [] })).moves, [[1, 'In Progress', 'Backlog']]);
  assert.deepEqual((await run({ assignees, refs: [pr('x', { closes: true })] })).moves, []);
  assert.deepEqual((await run({ assignees, labels: ['epic'] })).moves, []);
});

test('only cards of this repository still in the expected column move', async () => {
  const item = (id, number, status, nameWithOwner = 'org/repo', isArchived = false) => ({
    id,
    isArchived,
    status: status && { name: status },
    content: { number, repository: { nameWithOwner } },
  });
  const items = [
    item('a', 1, 'Ready'),
    item('b', 2, 'In Review'),
    item('c', 2, 'Done'),
    item('d', 1, 'Ready', 'org/other'),
    item('e', 1, 'Ready', 'org/repo', true),
    { id: 'f', content: {}, status: null },
    item('g', 2, 'In Progress'),
  ];
  const changed = [];
  const github = {
    graphql: async (query, args) => {
      if (query.startsWith('mutation')) return changed.push([args.item, args.option]);
      const names = ['Backlog', 'Ready', 'In Progress'];
      return {
        organization: {
          projectV2: {
            id: 'p',
            field: { id: 'f', options: names.map((name) => ({ id: name, name })) },
            items: { pageInfo: { hasNextPage: false }, nodes: items },
          },
        },
      };
    },
  };
  const MOVES = JSON.stringify([
    [1, 'Ready', 'In Progress'],
    [2, 'In Progress', 'Backlog'],
  ]);
  await board(github, context, { info: () => {} }, { env: { MOVES, PROJECT_NUMBER: '4' } });
  assert.deepEqual(changed, [
    ['a', 'In Progress'],
    ['g', 'Backlog'],
  ]);
});
