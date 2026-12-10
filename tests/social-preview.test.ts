import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG } from '../src/config';
import {
  renderGroupCardHtml,
  renderPostCardHtml,
  resolveGroupLink,
} from '../src/post-renderer';

const rootDir = process.cwd();
const postsDir = path.join(rootDir, 'public/posts');

test('public/posts contains index.json, adult-entertainment.json, and algeria-girls.json', () => {
  const files = fs.readdirSync(postsDir).sort();
  assert.deepEqual(files, ['adult-entertainment.json', 'algeria-girls.json', 'index.json']);

  const indexEntries = JSON.parse(
    fs.readFileSync(path.join(postsDir, 'index.json'), 'utf-8'),
  ) as Array<{ id: string; title: string; image: string; category: string }>;

  assert.equal(indexEntries.length, 2);
  assert.deepEqual(
    indexEntries.map(entry => entry.id),
    ['adult-entertainment', 'algeria-girls'],
  );
});

test('all Algeria and Adult Entertainment WhatsApp groups resolve to their custom invite links with fallback support', () => {
  for (const postId of ['algeria-girls', 'adult-entertainment']) {
    const post = JSON.parse(
      fs.readFileSync(path.join(postsDir, `${postId}.json`), 'utf-8'),
    ) as {
      id: string;
      groups: Array<{ name: string; description: string; members: string; link?: string }>;
    };

    assert.equal(post.id, postId);
    assert.equal(post.groups.length, 10);

    for (const group of post.groups) {
      assert.ok(group.link && group.link.startsWith('https://chat.whatsapp.com/'));
      const resolved = resolveGroupLink(group.link, CONFIG.JOIN_REDIRECT_LINK);
      assert.equal(resolved, group.link);

      const cardHtml = renderGroupCardHtml(group, CONFIG.JOIN_REDIRECT_LINK);
      assert.match(cardHtml, /JOIN NOW/);
      assert.match(cardHtml, /chat\.whatsapp\.com\//);
    }
  }

  assert.equal(resolveGroupLink('', CONFIG.JOIN_REDIRECT_LINK), CONFIG.JOIN_REDIRECT_LINK);
  assert.equal(
    resolveGroupLink('https://chat.whatsapp.com/kenyan-girls-1', CONFIG.JOIN_REDIRECT_LINK),
    CONFIG.JOIN_REDIRECT_LINK,
  );
});

test('post card renderer escapes HTML and blocks unsafe javascript URLs', () => {
  const maliciousCard = renderPostCardHtml({
    id: 'test-xss',
    title: '<img src=x onerror=alert(1)>',
    description: 'Safe & "escaped"',
    image: 'javascript:alert(1)',
    category: '<script>evil()</script>',
  });

  assert.equal(maliciousCard.includes('<script>'), false);
  assert.equal(maliciousCard.includes('javascript:'), false);
  assert.match(maliciousCard, /&lt;img src=x onerror=alert\(1\)&gt;/);
});
