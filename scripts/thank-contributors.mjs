// Thanks the authors of the pull requests in the latest releases: node scripts/thank-contributors.mjs
// Reads GITHUB_TOKEN, and SINCE, RANGES, POST and DISCORD_WEBHOOK as in thank-contributors.yml.
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ORG = 'avalon-initiative';
const MAINTAINERS = ['lunarvagabond'];
const LIMIT = 2000;
// Public repositories only. A family is one line of release tags, named in RANGES by its key.
export const REPOS = {
  pyn: { pyn: 'v' },
  'pyn-web': { 'pyn-web': 'v' },
  'pyn-common-ui': { 'pyn-common-ui': 'v' },
  'pyn-extensions': { vscode: 'vscode-v', godot: 'godot-v', unreal: 'unreal-v', unity: 'unity-v', blender: 'blender-v' },
  'pyn-docs': { 'pyn-docs': 'v' },
};

/** A family's release tags, oldest version first; a suffixed tag follows the release it repairs. */
export function releases(tags, prefix) {
  return tags
    .flatMap((tag) => {
      if (!tag.name.startsWith(prefix)) return [];
      const version = /^(\d+)\.(\d+)\.(\d+)(?:-.+)?$/.exec(tag.name.slice(prefix.length));
      return version ? [{ ...tag, version: version.slice(1).map(Number) }] : [];
    })
    .sort((a, b) => {
      const part = a.version.findIndex((n, i) => n !== b.version[i]);
      return part < 0 ? a.date - b.date : a.version[part] - b.version[part];
    });
}

/** `family=base..head` pairs, separated by spaces or commas. */
export function parseRanges(text) {
  const families = Object.values(REPOS).flatMap(Object.keys);
  const ranges = {};
  for (const item of text.split(/[\s,]+/).filter(Boolean)) {
    const match = /^([\w-]+)=([^.=].*?)\.\.([^.].*)$/.exec(item);
    if (!match || !families.includes(match[1])) throw new Error(`Not a range (family=base..head): ${item}`);
    ranges[match[1]] = { base: match[2], head: match[3] };
  }
  return ranges;
}

/** Without a date, the cycle starts at the PYN release before the newest one. */
export function cycleStart(since, pynTags) {
  if (since) {
    const date = new Date(since);
    if (!/^\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?$/.test(since) || Number.isNaN(date.getTime())) {
      throw new Error(`Not a date (YYYY-MM-DD): ${since}`);
    }
    return date;
  }
  const previous = releases(pynTags, 'v').at(-2);
  if (!previous) throw new Error('No earlier PYN release to start from; give a date.');
  return previous.date;
}

/** The ranges of one repository that hold a release newer than `since`. No base means all history. */
export function plan(families, tags, since, overrides) {
  const every = Object.values(families)
    .flatMap((prefix) => releases(tags, prefix))
    .sort((a, b) => a.date - b.date);
  return Object.entries(families).flatMap(([family, prefix]) => {
    if (overrides[family]) return [{ family, ...overrides[family] }];
    const own = releases(tags, prefix);
    const head = own.at(-1);
    if (!head || head.date <= since) return [];
    // A first release starts at the repository's last release of any family.
    const base = own.findLast((t) => t.date <= since) ?? every.findLast((t) => t.date <= since);
    return [{ family, base: base?.name, head: head.name }];
  });
}

/** Sorts the authors in a repository's commits into first timers and returning ones. */
export function classify(pulls, commits) {
  const people = new Map();
  const merged = pulls
    .filter(({ author }) => author && author.type !== 'Bot' && !author.login.endsWith('[bot]'))
    .filter(({ author }) => !MAINTAINERS.includes(author.login.toLowerCase()))
    .sort((a, b) => a.mergedAt.localeCompare(b.mergedAt));
  for (const pull of merged) {
    const { login } = pull.author;
    const included = commits.has(pull.commit);
    if (!people.has(login)) people.set(login, { login, isNew: included, pulls: [] });
    if (included) people.get(login).pulls.push({ number: pull.number, url: pull.url });
  }
  return [...people.values()].filter((person) => person.pulls.length);
}

// One person's line, continued on further lines when it would not fit in a message.
function lines(login, repos) {
  const start = `- **[${login}](<https://github.com/${login}>)**: `;
  const out = [start];
  for (const { repo, pulls } of repos) {
    pulls.forEach((pull, i) => {
      const link = `[#${pull.number}](<${pull.url}>)`;
      const current = out.at(-1);
      const gap = current.endsWith(': ') ? '' : i ? ', ' : '; ';
      const piece = gap + (i ? link : `${repo} ${link}`);
      if (current.length + piece.length <= LIMIT) out[out.length - 1] += piece;
      else out.push(`${start}${repo} ${link}`);
    });
  }
  return out;
}

/** The message as lines, or nothing when there is nobody to thank. `results` is [{ repo, releases, people }]. */
export function compose(results) {
  const section = (isNew) => {
    const byLogin = new Map();
    for (const { repo, people } of results) {
      for (const person of people.filter((p) => p.isNew === isNew)) {
        if (!byLogin.has(person.login)) byLogin.set(person.login, []);
        byLogin.get(person.login).push({ repo, pulls: person.pulls });
      }
    }
    return [...byLogin]
      .sort(([a], [b]) => a.localeCompare(b, 'en', { sensitivity: 'base' }))
      .flatMap(([login, repos]) => lines(login, repos));
  };
  const welcome = section(true);
  const thanks = section(false);
  if (!welcome.length && !thanks.length) return [];
  const released = results.filter((r) => r.people.length).flatMap((r) => r.releases);
  return [
    '## Thank you to our contributors',
    '',
    `These releases include community work: ${released.join(', ')}.`,
    ...(welcome.length ? ['', '### Welcome, new contributors', 'Your first merged work is in these releases.', ...welcome] : []),
    ...(thanks.length ? ['', '### Thank you, returning contributors', ...thanks] : []),
  ];
}

/** Joins lines into messages of at most 2000 characters, never breaking a line. */
export function split(message) {
  const parts = [];
  let part = '';
  message.forEach((line, i) => {
    // A heading moves on with the line under it.
    const needed = line.startsWith('###') ? [line, ...message.slice(i + 1, i + 3)].join('\n') : line;
    if (part && part.length + 1 + needed.length > LIMIT) {
      parts.push(part.trimEnd());
      part = '';
    }
    part = part ? `${part}\n${line}` : line;
  });
  if (part) parts.push(part.trimEnd());
  return parts;
}

export async function send(webhook, parts, request = fetch, wait = (ms) => new Promise((done) => setTimeout(done, ms))) {
  for (const [i, content] of parts.entries()) {
    for (let attempt = 1; ; attempt++) {
      const response = await request(`${webhook}?wait=true`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
        signal: AbortSignal.timeout(20_000),
      });
      if (response.ok) break;
      // Only a rate limit is retried: after any other failure the part may already be posted.
      if (response.status !== 429 || attempt === 5) {
        throw new Error(`Discord answered ${response.status}; ${i} of ${parts.length} parts were posted.`);
      }
      await wait((Number((await response.json()).retry_after) || 1) * 1000);
    }
  }
}

async function api(path, body) {
  const response = await fetch(`https://api.github.com${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${process.env.GITHUB_TOKEN}` },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${path}`);
  const data = await response.json();
  if (data.errors) throw new Error(data.errors.map((e) => e.message).join('; '));
  return data;
}

// Every node of one paged connection of a repository; nothing for a private repository.
async function all(name, connection) {
  const nodes = [];
  let after = null;
  do {
    const query = `query($owner: String!, $name: String!, $after: String) {
      repository(owner: $owner, name: $name) { isPrivate page: ${connection} }
    }`;
    const { repository } = (await api('/graphql', { query, variables: { owner: ORG, name, after } })).data;
    if (repository.isPrivate) return [];
    nodes.push(...repository.page.nodes);
    after = repository.page.pageInfo.hasNextPage ? repository.page.pageInfo.endCursor : null;
  } while (after);
  return nodes;
}

async function fetchTags(name) {
  const nodes = await all(
    name,
    `refs(refPrefix: "refs/tags/", first: 100, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes { name target { ... on Commit { committedDate } ... on Tag { target { ... on Commit { committedDate } } } } }
    }`
  );
  return nodes.map((ref) => ({
    name: ref.name,
    date: new Date(ref.target.committedDate ?? ref.target.target.committedDate),
  }));
}

async function fetchPulls(name) {
  const nodes = await all(
    name,
    `pullRequests(states: MERGED, first: 100, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes { number url mergedAt mergeCommit { oid } author { __typename login } }
    }`
  );
  return nodes.map((p) => ({
    number: p.number,
    url: p.url,
    mergedAt: p.mergedAt,
    commit: p.mergeCommit?.oid,
    author: p.author && { login: p.author.login, type: p.author.__typename },
  }));
}

async function fetchCommits(name, { base, head }) {
  const commits = [];
  const ref = encodeURIComponent;
  for (let page = 1; ; page++) {
    const query = `per_page=100&page=${page}`;
    const data = base
      ? (await api(`/repos/${ORG}/${name}/compare/${ref(base)}...${ref(head)}?${query}`)).commits
      : await api(`/repos/${ORG}/${name}/commits?sha=${ref(head)}&${query}`);
    commits.push(...data.map((c) => c.sha));
    if (data.length < 100) return commits;
  }
}

async function main() {
  const { SINCE = '', RANGES = '', POST, DISCORD_WEBHOOK, GITHUB_STEP_SUMMARY } = process.env;
  const overrides = parseRanges(RANGES);
  const tags = {};
  for (const name of Object.keys(REPOS)) tags[name] = await fetchTags(name);
  const since = cycleStart(SINCE.trim(), tags.pyn);

  const results = [];
  const notes = [`Releases after ${since.toISOString()}:`];
  for (const [repo, families] of Object.entries(REPOS)) {
    const ranges = plan(families, tags[repo], since, overrides);
    if (!ranges.length) {
      notes.push(`- ${repo}: no new release, skipped`);
      continue;
    }
    const commits = new Set();
    for (const range of ranges) {
      notes.push(`- ${range.family}: ${range.base ?? 'the start'}..${range.head}`);
      for (const sha of await fetchCommits(repo, range)) commits.add(sha);
    }
    const names = ranges.map((r) => `${r.family} ${r.head.replace(/^(\w+-)?v(?=\d)/, 'v')}`);
    results.push({ repo, releases: names, people: classify(await fetchPulls(repo), commits) });
  }

  const parts = split(compose(results));
  const post = POST === 'true';
  const summary = [
    ...notes,
    '',
    parts.length ? `${post ? 'Posting' : 'Dry run, not posted'}: ${parts.length} message(s).` : 'Nobody to thank.',
    '',
    parts.join('\n\n---\n\n'),
  ].join('\n');
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${summary}\n`);
  else console.log(summary);

  if (!post || !parts.length) return;
  if (!DISCORD_WEBHOOK) throw new Error('DISCORD_RELEASE_WEBHOOK is not set; nothing posted.');
  await send(DISCORD_WEBHOOK, parts);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
