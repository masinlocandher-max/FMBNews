import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../src/worker.js';

const root = 'https://www.francinemariebautista.com';
const home = await readFile(new URL('../dist/news/index.html', import.meta.url), 'utf8');
const reader = await readFile(new URL('../dist/news/read/index.html', import.meta.url), 'utf8');
const article = {
  slug: 'current-story', title: 'Current & verified', deck: 'A real first-paint deck',
  published_at: '2026-12-03T01:00:00Z', canonical_path: '/news/current-story/',
  content_json: { sections: [{heading:'Full article',paragraphs:['First <safe> paragraph.', 'The second paragraph.']}] },
  sources_json: [{ url: 'https://example.com/source', title: 'Source' }, {url:'javascript:bad()'}],
};
const second = {slug:'other-story',title:'Another headline',canonical_path:'/news/other-story/'};
let mode = 'normal';
globalThis.fetch = async (input) => {
  const url = new URL(input);
  assert.equal(url.host, 'wjnavdpppnhxbuydkrkd.supabase.co');
  assert.equal(url.searchParams.get('status'), 'eq.published');
  if (mode === 'outage') return new Response(null,{status:502});
  const slug = url.searchParams.get('slug');
  if (!slug) {
    assert.equal(url.searchParams.get('is_archived'), 'eq.false');
    return Response.json(mode === 'empty' ? [] : [article,second]);
  }
  return Response.json(slug === 'eq.current-story' ? [article] : []);
};
const env = { ASSETS: { async fetch(request) {
  const path = new URL(request.url).pathname;
  const headers = {'Content-Type':'text/html',ETag:'"asset-only"'};
  if (path === '/news/') return new Response(home,{headers});
  if (path === '/news/read/') return new Response(reader,{headers});
  if (path === '/news/archive/') return new Response('Existing archive',{headers});
  return new Response('Missing static asset',{status:404});
} } };
const get = path => worker.fetch(new Request(root+path),env);
let response = await get('/news/');
assert.equal(response.status,200);
assert.equal(response.headers.has('etag'),false);
let html = await response.text();
assert.equal((html.match(/<h1[^>]*>Current &amp; verified<\/h1>/g) || []).length, 2);
assert.match(html,/fmb-approved-hero-cta"><a href="\/news\/current-story\/">Read the full story/);
assert.match(html,/fmb-app-story-row" href="\/news\/other-story\/"/);
assert.match(html,/network-product news" href="\/news\/other-story\/"/);
assert.match(html,/\/news\/archive\//);
response = await get('/news/current-story/');
assert.equal(response.status,200);
html = await response.text();
assert.match(html,/<article class="cms-article">/);
assert.match(html,/<h2>Full article<\/h2>/);
assert.match(html,/First &lt;safe&gt; paragraph/);
assert.match(html,/https:\/\/example.com\/source/);
assert.doesNotMatch(html,/javascript:bad|Loading verified report/);
assert.equal((await get('/news/missing-story/')).status,404);
assert.equal(await (await get('/news/archive/')).text(),'Existing archive');
mode = 'empty';
assert.match(await (await get('/news/')).text(),/A new FMB News starts here/);
mode = 'outage';
response = await get('/news/current-story/');
assert.equal(response.status,503);
assert.equal(response.headers.has('x-robots-tag'),false);
assert.equal(response.headers.get('retry-after'),'60');
assert.match(await response.text(),/temporarily unavailable/);
assert.equal((await get('/news/')).status,200);
console.log('CMS homepage and full reader work without JavaScript; archive, empty feed, missing article and lookup outage verified.');
