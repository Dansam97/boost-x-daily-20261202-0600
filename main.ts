// Boost-X entry for make.fun (Node 22, standard library only).
//
// It reads POSTS.json from the repository root, checks that it is a list of
// 1 to 4 X post addresses, and copies it byte for byte to the output
// directory. Nothing this program writes is scored: the house reads POSTS.json
// from the repository and the posts themselves from X, together with their
// reposts, quotes and likes. A program that exits with an error fails the
// entry before it is scored, so this one fails loudly on a bad list instead
// of copying garbage.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// One X post address: x.com or twitter.com, optional www./mobile. prefix,
// then either /<handle>/status/<digits> or /i/web/status/<digits>.
// A query string, fragment or trailing slash after the id is read past.
const POST_RE =
  /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/\d+|[^/\s]+\/status\/\d+)\/?(?:[?#].*)?$/;

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

const raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
let data: unknown;
try {
  data = JSON.parse(raw);
} catch {
  fail('not valid JSON');
}
if (typeof data !== 'object' || data === null || !('posts' in data)) {
  fail('must be an object with a "posts" list');
}
const posts = (data as { posts: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('"posts" must be a list');
}
if (posts.length < 1 || posts.length > 4) {
  fail('"posts" must name 1 to 4 posts');
}
const seen = new Set<string>();
for (const p of posts) {
  if (typeof p !== 'string') {
    fail('every post address must be a string');
  }
  const address = p.trim();
  if (address === '') {
    fail('post addresses must not be empty');
  }
  if (!POST_RE.test(address)) {
    fail(`not an X post address: ${p}`);
  }
  const id = /\/status\/(\d+)/.exec(address)?.[1] as string;
  if (seen.has(id)) {
    fail(`duplicate post id: ${id}`);
  }
  seen.add(id);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
