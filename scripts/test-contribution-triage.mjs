// Runs the script of contribution-triage.yml against a fake GitHub: node scripts/test-contribution-triage.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const yaml = readFileSync(new URL('../.github/workflows/contribution-triage.yml', import.meta.url), 'utf8');
const script = yaml.split('          script: |\n')[1].replace(/^ {12}/gm, '');
const AsyncFunction = (async () => {}).constructor;
const run = new AsyncFunction('github', 'context', 'core', script);

const person = (login, type = 'User') => ({ login, type });
const permissions = { owner: 'admin', dev: 'write', stranger: 'read' };
const submitted = script.match(/const SUBMITTED = \{\s*name: '([^']+)'/)[1];
const sensitive = 'sensitive change';
const fail = (status) => Object.assign(new Error(`HTTP ${status}`), { status });

async function triage({ event = 'pull_request_target', action = 'opened', issues = {}, pr = {}, files = [], linked = [], changes, comment, comments = [] }) {
  const store = new Map(
    Object.entries(issues).map(([key, i]) => [key, { user: person('stranger'), labels: [], removed: [], ...i }])
  );
  const pull = { number: 100, title: 'x', body: '', user: person('stranger'), changed_files: files.length, labels: [], removed: [], ...pr };
  store.set('repo#100', { ...pull, pull_request: {} });
  const replies = [];
  const find = (name, number) => store.get(`${name}#${number}`) ?? assert.fail(`no ${name}#${number}`);
  const github = {
    paginate: async (call, args) => (await call(args)).data,
    graphql: async () => ({
      repository: {
        pullRequest: {
          closingIssuesReferences: {
            nodes: linked.map((number) => ({ number, repository: { name: 'repo', owner: { login: 'org' } } })),
          },
        },
      },
    }),
    rest: {
      repos: {
        getCollaboratorPermissionLevel: async ({ username }) => {
          if (!permissions[username]) throw fail(404);
          return { data: { permission: permissions[username] } };
        },
      },
      pulls: { listFiles: async () => ({ data: files.map((f) => (typeof f === 'string' ? { filename: f } : f)) }) },
      issues: {
        get: async ({ repo, issue_number }) => {
          const item = store.get(`${repo}#${issue_number}`);
          if (!item) throw fail(404);
          return { data: { ...item, number: issue_number, labels: item.labels.map((name) => ({ name })) } };
        },
        listEvents: async ({ repo, issue_number }) => ({
          data: find(repo, issue_number).removed.map((name) => ({ event: 'unlabeled', label: { name } })),
        }),
        createLabel: async () => {
          throw fail(422);
        },
        addLabels: async ({ repo, issue_number, labels }) => {
          const item = find(repo, issue_number);
          item.labels = [...new Set([...item.labels, ...labels])];
        },
        listComments: async () => ({ data: comments }),
        createComment: async ({ body }) => {
          replies.push(body);
        },
      },
    },
  };
  const context = {
    eventName: event,
    repo: { owner: 'org', repo: 'repo' },
    payload:
      event === 'pull_request_target'
        ? { action, changes, pull_request: pull }
        : { action, comment, issue: { number: 1, ...store.get('repo#1') } },
  };
  process.env.SENSITIVE_PATHS = '.github/**\nsrc/auth*.rs\n**/Cargo.toml\nDockerfile\n';
  process.env.MAINTAINER = 'maintainer';
  await run(github, context, { info: () => {} });
  return Object.assign((key) => store.get(key).labels, { replies });
}

const opened = async (issue) => (await triage({ event: 'issues', issues: { 'repo#1': issue } }))('repo#1');

test('an issue is flagged only when its author has no write access', async () => {
  assert.deepEqual(await opened({}), [submitted]);
  assert.deepEqual(await opened({ user: person('ghost') }), [submitted]);
  assert.deepEqual(await opened({ user: person('dev') }), []);
  assert.deepEqual(await opened({ user: person('owner') }), []);
  assert.deepEqual(await opened({ user: person('helper[bot]', 'Bot') }), []);
});

test('a removed label stays off the issue and off its pull request', async () => {
  assert.deepEqual(await opened({ removed: [submitted] }), []);
  const labels = await triage({ issues: { 'repo#1': { removed: [submitted] } }, pr: { body: 'Closes #1' } });
  assert.deepEqual(labels('repo#100'), []);
});

test('a label removed from a pull request is not put back', async () => {
  const labels = await triage({
    action: 'synchronize',
    issues: { 'repo#1': { labels: [submitted] } },
    pr: { body: 'Closes #1', removed: [submitted] },
  });
  assert.deepEqual(labels('repo#100'), []);
});

test('every way of naming the closed issue flags the pull request', async () => {
  const issues = { 'repo#1': { user: person('dev'), labels: [submitted] }, 'other#2': { labels: [submitted] } };
  for (const [pr, linked] of [
    [{ body: 'Fixes: #1' }, []],
    [{ body: 'resolves org/other#2' }, []],
    [{ title: '[#1] - x' }, []],
    [{}, [1]],
  ]) {
    assert.deepEqual((await triage({ issues, pr, linked }))('repo#100'), [submitted]);
  }
});

test('an unlabelled contributor issue is caught when the pull request arrives', async () => {
  const labels = await triage({ issues: { 'repo#1': {} }, pr: { body: 'Closes #7\nCloses #1', user: person('dev') } });
  assert.deepEqual(labels('repo#1'), [submitted]);
  assert.deepEqual(labels('repo#100'), [submitted]);
});

test('a maintainer issue closed by a contributor gets no contributor label', async () => {
  const labels = await triage({ issues: { 'repo#1': { user: person('owner') } }, pr: { body: 'Closes #1' } });
  assert.deepEqual(labels('repo#100'), []);
});

test('sensitive paths', async () => {
  const flagged = async (files, extra = {}) => (await triage({ files, ...extra }))('repo#100').includes(sensitive);
  for (const file of ['.github/workflows/a.yml', 'src/auth_x.rs', 'Cargo.toml', 'crates/a/Cargo.toml', 'Dockerfile', '.github/a\nb']) {
    assert.equal(await flagged([file]), true, file);
  }
  for (const file of ['src/auth/deep.rs', 'docs/Dockerfile.md', 'xgithub/a', 'src/main.rs']) {
    assert.equal(await flagged([file]), false, file);
  }
  assert.equal(await flagged([{ filename: 'old.txt', previous_filename: 'Dockerfile' }]), true);
  assert.equal(await flagged(['a'], { pr: { changed_files: 3001 } }), true);
  assert.equal(await flagged(['Dockerfile'], { pr: { user: person('dependabot[bot]', 'Bot') } }), false);
});

test('only a contributor gets sensitive change', async () => {
  for (const login of ['dev', 'owner']) {
    const labels = await triage({ files: ['Dockerfile'], pr: { user: person(login) } });
    assert.deepEqual(labels('repo#100'), [], login);
  }
});

test('claiming an unaccepted feature request asks the claimer to wait', async () => {
  const replies = async (issue, body = '/claim', who = 'stranger', comments = []) => {
    const comment = { body, user: person(who) };
    const claimed = { state: 'open', labels: [submitted, 'type: feature'], assignees: [], ...issue };
    return (await triage({ event: 'issue_comment', action: 'created', comment, comments, issues: { 'repo#1': claimed } })).replies;
  };
  for (const assignees of [[], [{ login: 'stranger' }]]) {
    const [reply] = await replies({ assignees });
    assert.match(reply, /@stranger[\s\S]*@maintainer/);
  }
  assert.deepEqual(await replies({ labels: [submitted, 'type: bug'] }), []);
  assert.deepEqual(await replies({ labels: ['type: feature'] }), []);
  assert.deepEqual(await replies({ assignees: [{ login: 'other' }] }), []);
  assert.deepEqual(await replies({ state: 'closed' }), []);
  assert.deepEqual(await replies({}, 'should I /claim this?'), []);
  for (const maintainer of ['owner', 'dev']) assert.deepEqual(await replies({}, '/claim', maintainer), []);
  const [first] = await replies({});
  assert.deepEqual(await replies({}, '/claim', 'stranger', [{ user: person('github-actions[bot]', 'Bot'), body: first }]), []);
});

test('after a removal only new code puts sensitive change back', async () => {
  const flagged = async (action, changes) =>
    (await triage({ action, changes, files: ['Dockerfile'], pr: { removed: [sensitive] } }))('repo#100').includes(sensitive);
  assert.equal(await flagged('edited'), false);
  assert.equal(await flagged('edited', { base: {} }), true);
  assert.equal(await flagged('synchronize'), true);
});
