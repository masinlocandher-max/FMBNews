import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../src/worker.js';

const origin = 'https://www.francinemariebautista.com';
const latest = '/news/fmb-brief-october-3-2026/';
const previous = '/news/fmb-brief-september-29-2026/';
let caseName = 'empty';
globalThis.fetch = async input => {
  const url = new URL(input);
  if (caseName === 'outage') return new Response(null, {status:503});
  assert.equal(url.host, 'wjnavdpppnhxbuydkrkd.supabase.co');
  if (url.pathname.endsWith('/news_editions')) {
    assert.equal(url.searchParams.get('status'), 'eq.published');
    assert.equal(url.searchParams.get('is_archived'), 'eq.false');
    if (['empty','missing-latest','no-assets'].includes(caseName)) return Response.json([]);
    return Response.json([
      {id:'new', title:'New CMS edition', edition_date:'2026-12-17'},
      {id:'old', title:'Previous CMS edition', edition_date:'2026-12-16'},
    ]);
  }
  if (url.pathname.endsWith('/news_edition_entries')) {
    const isNew = url.searchParams.get('edition_id') === 'eq.new';
    return Response.json([{headline:'A full story', verified_fact:isNew && caseName==='incomplete' ? '' : 'A verified development, not a teaser.'}]);
  }
  return Response.json([]);
};
const env = {ASSETS:{async fetch(request) {
  const path = new URL(request.url).pathname;
  if (caseName==='missing-latest' && path===latest || caseName==='no-assets' && path==='/news/fmb-brief/') return new Response(null,{status:404});
  try {
    const html = await readFile(new URL('../dist'+path+'index.html', import.meta.url),'utf8');
    return new Response(html,{headers:{'Content-Type':'text/html'}});
  } catch (error) {
    if (error.code==='ENOENT') return new Response(null,{status:404});
    throw error;
  }
}}};
const get = (path, method='GET') => worker.fetch(new Request(origin+path,{method}),env);
for (const [scenario, expected] of [['empty',latest],['outage',latest],['missing-latest',previous],['no-assets','/news/#latest']]) {
  caseName=scenario;
  const response=await get('/news/fmb-brief/live/');
  assert.equal(response.status,302,scenario);
  assert.equal(response.headers.get('location'),expected,scenario);
  assert.equal(response.headers.get('cache-control'),'no-store',scenario);
  assert.equal((await get('/news/fmb-brief/live/','HEAD')).headers.get('location'),expected);
  if (!expected.includes('#')) {
    const issue=await get(expected);
    assert.equal(issue.status,200);
    assert.match(await issue.text(),/class="brief-story"/);
  }
}
for (const [scenario, headline, date] of [['current','New CMS edition','2026-12-17'],['incomplete','Previous CMS edition','2026-12-16']]) {
  caseName=scenario;
  const response=await get('/news/fmb-brief/live/');
  assert.equal(response.status,200);
  const html=await response.text();
  assert.ok(html.includes(headline) && html.includes(`datetime="${date}"`));
  assert.match(html,/A verified development, not a teaser/);
  assert.doesNotMatch(html,/data-cms-edition="brief"/);
}
for (const scenario of ['empty','outage']) {
  caseName=scenario;
  const response=await get('/news/');
  assert.equal(response.status,200);
  const html=await response.text();
  const links=[...html.matchAll(/<h3><a href="(\/news\/[^"]+)"/g)].map(match=>match[1]);
  assert.equal(links.length,3,scenario);
  assert.match(html,/From the archive/);
  assert.match(html,/datetime="2026-07-25"/);
  for (const link of links) {
    const article=await get(link);
    assert.equal(article.status,200);
    assert.match(await article.text(),/<article class="nc-article"/);
  }
}
console.log('Reader continuity passed: complete editions, empty or failed CMS, missing archive issue, HEAD, and three full dated offline-source articles.');
