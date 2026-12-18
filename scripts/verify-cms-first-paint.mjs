import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../src/worker.js';

const root = 'https://www.francinemariebautista.com';
const home = await readFile(new URL('../dist/news/index.html', import.meta.url), 'utf8');
const search = await readFile(new URL('../dist/news/search/index.html', import.meta.url), 'utf8');
const reader = await readFile(new URL('../dist/news/read/index.html', import.meta.url), 'utf8');
const coveredSlug = 'house-system-loss-bill-january-fit-all-rates';
const covered = {slug:coveredSlug,title:'Power bill covered',canonical_path:'/news/'+coveredSlug+'/'};
const archived = {slug:'archived-story',title:'Archived story',is_archived:true,image_url:'https://example.com/archived.jpg',image_credit:'Original photographer'};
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
    return Response.json(mode === 'empty' ? [] : [article,second,covered]);
  }
  return Response.json(slug === 'eq.current-story' ? [article] : slug === 'eq.'+coveredSlug ? [covered] : slug === 'eq.archived-story' ? [archived] : []);
};
const env = { ASSETS: { async fetch(request) {
  const path = new URL(request.url).pathname;
  const headers = {'Content-Type':'text/html',ETag:'"asset-only"'};
  if (path === '/news/') return new Response(home,{headers});
  if (path === '/news/search/') return new Response(search,{headers});
  if (path === '/news/read/') return new Response(reader,{headers});
  if (path === '/news/archive/') return new Response('Existing archive',{headers});
  return new Response('Missing static asset',{status:404});
} } };
const get = path => worker.fetch(new Request(root+path),env);
let response = await get('/news/');
assert.equal(response.status,200);
assert.equal(response.headers.has('etag'),false);
let html = await response.text();
assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
assert.match(html, /class="fmb-newsroom-edition"/);
assert.match(html, /<h1><a href="\/news\/current-story\/">Current &amp; verified<\/a><\/h1>/);
assert.match(html, /class="primary" href="\/news\/current-story\/">Read the full story/);
assert.match(html, /href="\/news\/other-story\/">Another headline/);
assert.match(html, /\/news\/archive\//);
assert.match(html, /cms-covers\/baesa-transmission.jpg/);
assert.match(html, /Editorial illustration/);
assert.doesNotMatch(html, /Design preview/);
assert.equal((html.match(/data-fmb-newsletter-form/g) || []).length, 1);
assert.match(html, /fmb-news-newsletter\.js/);
assert.match(html, /datetime="2026-12-03">Published/);
assert.match(html, /fmb-newsroom-shell\.css\?v=20261217b/);
const searchIndex = html => JSON.parse(html.match(/const INDEX=(\[[\s\S]*?\]);const q=/)[1]);
const originalSearch = searchIndex(search);
const liveSearch = searchIndex(await (await get('/news/search/')).text());
assert.equal(liveSearch.filter(item => item.url === '/news/current-story/').length, 1);
assert.match(liveSearch[0].title, /Current & verified/);
assert.ok(liveSearch.some(item => item.url === originalSearch[0].url));

response = await get('/news/current-story/');
assert.equal(response.status,200);
html = await response.text();
assert.match(html,/<article class="cms-article">/);
assert.match(html,/<h2>Full article<\/h2>/);
assert.match(html,/First &lt;safe&gt; paragraph/);
assert.match(html,/https:\/\/example.com\/source/);
assert.doesNotMatch(html,/javascript:bad|Loading verified report/);
assert.match(html, /Editorial illustration · FMB News/);
html = await (await get('/news/'+coveredSlug+'/')).text();
assert.match(html, /<figure><img src="https:\/\/www\.francinemariebautista\.com\/news\/assets\/images\/news\/cms-covers\/baesa-transmission.jpg"/);
assert.match(html, /<meta property="og:image"[^>]+baesa-transmission.jpg/);
assert.match(html, /Patrickroque01/);
assert.match(html, /https:\/\/creativecommons.org\/licenses\/by-sa\/4.0\//);
assert.match(html, /File photo: Power transmission towers/);
html = await (await get('/news/archived-story/')).text();
assert.match(html, /https:\/\/example.com\/archived.jpg/);
assert.match(html, /Original photographer/);
assert.match(html, /FMB News Public Archive/);
assert.equal((await get('/news/missing-story/')).status,404);
assert.equal(await (await get('/news/archive/')).text(),'Existing archive');
mode = 'empty';
assert.match(await (await get('/news/')).text(),/No current stories yet/);
mode = 'outage';
response = await get('/news/current-story/');
assert.equal(response.status,503);
assert.equal(response.headers.has('x-robots-tag'),false);
assert.equal(response.headers.get('retry-after'),'60');
assert.match(await response.text(),/temporarily unavailable/);
assert.equal((await get('/news/')).status,200);
response = await get('/news/search/');
assert.equal(response.headers.get('Cache-Control'), 'no-store');
const fallbackSearch = await response.text();
assert.match(fallbackSearch, /Search is showing archive results only/);
assert.deepEqual([...new Set(searchIndex(fallbackSearch).map(item=>item.url.replace(/\/(?=#|$)/, "")))], [...new Set(originalSearch.map(item=>item.url.replace(/\/(?=#|$)/, "")))]);

console.log('CMS homepage and full reader work without JavaScript; archive, empty feed, missing article and lookup outage verified.');
