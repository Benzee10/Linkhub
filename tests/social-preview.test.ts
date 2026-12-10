import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { onRequest } from '../functions/_middleware';
import { CONFIG } from '../src/config';
import {
  renderGroupCardHtml,
  renderPostCardHtml,
  resolveGroupLink,
} from '../src/post-renderer';
import {
  isConfiguredPreviewLink,
  resolveBlogPostPreviewImage,
  resolveDirectoryPostPreviewImage,
  SOCIAL_PREVIEW_PLACEHOLDER,
} from '../src/social-preview';

const rootDir = process.cwd();
const postsDir = path.join(rootDir, 'public/posts');

test('public/posts contains index.json, adult-entertainment.json, and algeria-girls.json with socialPreviewImage fields', () => {
  const files = fs.readdirSync(postsDir).sort();
  assert.deepEqual(files, ['adult-entertainment.json', 'algeria-girls.json', 'index.json']);

  const indexEntries = JSON.parse(
    fs.readFileSync(path.join(postsDir, 'index.json'), 'utf-8'),
  ) as Array<{ id: string; title: string; image: string; category: string; socialPreviewImage?: string }>;

  assert.equal(indexEntries.length, 2);
  assert.deepEqual(
    indexEntries.map(entry => entry.id),
    ['adult-entertainment', 'algeria-girls'],
  );

  for (const postId of ['adult-entertainment', 'algeria-girls']) {
    const post = JSON.parse(
      fs.readFileSync(path.join(postsDir, `${postId}.json`), 'utf-8'),
    ) as {
      id: string;
      image: string;
      socialPreviewImage?: string;
    };

    assert.equal(typeof post.socialPreviewImage, 'string', `Missing socialPreviewImage in ${postId}.json`);
    assert.equal(
      post.socialPreviewImage === SOCIAL_PREVIEW_PLACEHOLDER || isConfiguredPreviewLink(post.socialPreviewImage),
      true,
      `Invalid socialPreviewImage in ${postId}.json`,
    );

    const indexEntry = indexEntries.find(e => e.id === postId);
    assert.ok(indexEntry);
    assert.equal(indexEntry.image, post.image);
    assert.equal(indexEntry.socialPreviewImage, undefined);
  }
});

test('socialPreviewImage is used only for social media share previews and never shown inside the site', async () => {
  const postTemplate = fs.readFileSync(path.join(rootDir, 'post.html'), 'utf-8');
  const algeriaRaw = fs.readFileSync(path.join(postsDir, 'algeria-girls.json'), 'utf-8');
  const algeriaPost = JSON.parse(algeriaRaw) as {
    id: string;
    title: string;
    description: string;
    image: string;
    socialPreviewImage?: string;
    category: string;
    intro: string;
    content: string;
    groups: Array<{ name: string; description: string; members: string; link?: string }>;
  };

  // 1. Unfilled placeholder falls back cleanly to post.image
  assert.equal(
    resolveDirectoryPostPreviewImage({
      id: algeriaPost.id,
      image: algeriaPost.image,
      socialPreviewImage: SOCIAL_PREVIEW_PLACEHOLDER,
    }),
    algeriaPost.image,
  );
  assert.equal(
    resolveBlogPostPreviewImage({
      coverImage: '/blogs/cover.jpg',
      socialPreviewImage: SOCIAL_PREVIEW_PLACEHOLDER,
    }),
    '/blogs/cover.jpg',
  );

  // 2. When a user inserts a link into socialPreviewImage, it resolves to the preview image for social tags
  //    while keeping post.image inside the site body and on homepage cards
  const customPreviewUrl = 'https://i.postimg.cc/custom123/algeria-share-preview.jpg';
  const postWithCustomPreview = {
    ...algeriaPost,
    socialPreviewImage: customPreviewUrl,
  };

  assert.equal(
    resolveDirectoryPostPreviewImage(postWithCustomPreview),
    '/preview/algeria-girls.jpg',
  );

  const cardHtml = renderPostCardHtml(postWithCustomPreview);
  assert.equal(cardHtml.includes(customPreviewUrl), false);
  assert.equal(cardHtml.includes('/preview/algeria-girls.jpg'), false);
  assert.match(cardHtml, /src="https:\/\/encrypted-tbn0\.gstatic\.com\/[^"]+"/);

  const res = await onRequest({
    request: new Request('https://blog.novaqueens.name.ng/post?id=algeria-girls'),
    next: async () =>
      new Response(postTemplate, {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      }),
    env: {
      ASSETS: {
        async fetch(input: Request | URL | string) {
          const reqUrl = new URL(
            typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
          );
          if (reqUrl.pathname === '/posts/algeria-girls.json') {
            return new Response(JSON.stringify(postWithCustomPreview), {
              status: 200,
              headers: { 'content-type': 'application/json' },
            });
          }
          return new Response('Not found', { status: 404 });
        },
      },
    },
  });

  assert.equal(res.status, 200);
  const fullHtml = await res.text();
  const [headHtml, bodyHtml] = fullHtml.split('</head>');

  // Head social tags use the social preview image
  assert.match(
    headHtml,
    /<meta property="og:image" content="https:\/\/blog\.novaqueens\.name\.ng\/preview\/algeria-girls\.jpg" \/>/,
  );
  assert.match(
    headHtml,
    /<meta name="twitter:image" content="https:\/\/blog\.novaqueens\.name\.ng\/preview\/algeria-girls\.jpg" \/>/,
  );

  // Page body only uses post.image and never displays the social preview image
  assert.equal(bodyHtml.includes('/preview/algeria-girls.jpg'), false);
  assert.equal(bodyHtml.includes(customPreviewUrl), false);
  assert.match(bodyHtml, /id="post-image" src="https:\/\/encrypted-tbn0\.gstatic\.com\/[^"]+"/);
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

test('public/telegram contains index.json and Telegram directory posts with editable group links', async () => {
  const telegramDir = path.join(rootDir, 'public/telegram');
  const files = fs.readdirSync(telegramDir).sort();
  assert.deepEqual(files, [
    'index.json',
    'telegram-adult-entertainment.json',
    'telegram-dating-hub.json',
  ]);

  const indexEntries = JSON.parse(
    fs.readFileSync(path.join(telegramDir, 'index.json'), 'utf-8'),
  ) as Array<{ id: string; platform?: string; title: string; image: string; category: string }>;

  assert.equal(indexEntries.length, 2);
  assert.deepEqual(
    indexEntries.map(entry => entry.id),
    ['telegram-adult-entertainment', 'telegram-dating-hub'],
  );

  for (const postId of ['telegram-adult-entertainment', 'telegram-dating-hub']) {
    const postRaw = fs.readFileSync(path.join(telegramDir, `${postId}.json`), 'utf-8');
    const post = JSON.parse(postRaw) as {
      id: string;
      platform?: string;
      title: string;
      description: string;
      image: string;
      socialPreviewImage?: string;
      groups: Array<{ name: string; description: string; members: string; link?: string }>;
    };

    assert.equal(post.id, postId);
    assert.equal(post.platform, 'telegram');
    assert.equal(typeof post.socialPreviewImage, 'string');
    assert.ok(post.groups.length >= 5);

    for (const group of post.groups) {
      assert.ok(group.link && group.link.startsWith('https://t.me/'));
      assert.equal(resolveGroupLink(group.link, CONFIG.JOIN_REDIRECT_LINK), group.link);
    }

    // Verify edge middleware resolves Telegram post via /telegram/<slug>.json
    const postTemplate = fs.readFileSync(path.join(rootDir, 'post.html'), 'utf-8');
    const res = await onRequest({
      request: new Request(`https://blog.novaqueens.name.ng/post?id=${postId}`),
      next: async () =>
        new Response(postTemplate, {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        }),
      env: {
        ASSETS: {
          async fetch(input: Request | URL | string) {
            const reqUrl = new URL(
              typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
            );
            if (reqUrl.pathname === `/telegram/${postId}.json`) {
              return new Response(postRaw, {
                status: 200,
                headers: { 'content-type': 'application/json' },
              });
            }
            return new Response('Not found', { status: 404 });
          },
        },
      },
    });

    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes(post.title));
  }
});

test('homepage has WhatsApp and Telegram sections and all pages include WhatsApp and Telegram buttons in the bottom navigation bar', () => {
  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf-8');
  assert.match(indexHtml, /id="whatsapp-section"/);
  assert.match(indexHtml, /id="telegram-section"/);
  assert.match(indexHtml, /id="telegram-grid"/);

  const htmlPages = [
    'index.html',
    'post.html',
    'blog.html',
    'blog-post.html',
    'how-to-make-a-girl-miss-you.html',
    'signs-a-woman-has-just-slept-with-another-man.html',
  ];

  for (const page of htmlPages) {
    const html = fs.readFileSync(path.join(rootDir, page), 'utf-8');
    const bottomNavMatch = html.match(/<nav aria-label="Mobile Navigation"[\s\S]*?<\/nav>/);
    assert.ok(bottomNavMatch, `Missing Mobile Navigation bar in ${page}`);
    const bottomNavHtml = bottomNavMatch[0];
    assert.match(bottomNavHtml, /#whatsapp-section/, `Missing WhatsApp button in ${page} bottom nav`);
    assert.match(bottomNavHtml, /#telegram-section/, `Missing Telegram button in ${page} bottom nav`);
    assert.match(bottomNavHtml, />WhatsApp</, `Missing WhatsApp label in ${page} bottom nav`);
    assert.match(bottomNavHtml, />Telegram</, `Missing Telegram label in ${page} bottom nav`);
  }
});

