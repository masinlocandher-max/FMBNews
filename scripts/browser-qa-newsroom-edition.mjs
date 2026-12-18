import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import worker from '../src/worker.js';

const main = 'house-system-loss-bill-january-fit-all-rates';
const slugs = [main,'philippines-december-2026-holiday-calendar','geminids-december-2026-philippines-peak-viewing'];
const titles = [
  'House passes system-loss bill: What could change on your electricity bill',
  'December 2026 holidays in the Philippines: Five dates to mark',
  'Geminid meteor shower peaks December 14: When to look up in the Philippines',
];
const articles = slugs.map((slug,i)=>({slug,title:titles[i],region:'Philippines',category:['Economy','Service guide','Science'][i],deck:'A short development with verified context and a useful next step.',published_at:'2026-12-04T02:00:00Z',content_json:{sections:[{heading:'In context',paragraphs:['Complete body already available without JavaScript.']}]}}));
const realFetch = globalThis.fetch;
let briefMode = 'ready';
const dist = new URL(process.env.FMB_DIST_URL || '../dist/',import.meta.url);
const pathInDist = p => new URL(p.replace(/^\//,''),dist);
globalThis.fetch = async (input, ...args) => {
  const url = new URL(input.url || input);
  if (url.hostname !== 'wjnavdpppnhxbuydkrkd.supabase.co') return realFetch(input,...args);
  if (url.pathname.endsWith('/news_editions')) {
    if (briefMode === 'outage') return new Response(null,{status:502});
    assert.equal(url.searchParams.get('status'),'eq.published');
    assert.equal(url.searchParams.get('is_archived'),'eq.false');
    return Response.json(briefMode === 'empty' ? [] : [{id:'edition-1',title:'The day in context',edition_date:'2026-12-04',deck:'A dated edition, never a promise of current publication.'}]);
  }
  if (url.pathname.endsWith('/news_edition_entries')) {
    assert.equal(url.searchParams.get('edition_id'),'eq.edition-1');
    return Response.json([{entry_key:'reader-test',section:'Philippines',headline:'One verified development',verified_fact:'The story is readable without JavaScript.',source_links:[{title:'Verified source',url:'https://example.com/source'}]}]);
  }
  const slug = url.searchParams.get('slug');
  return Response.json(slug ? articles.filter(story=>slug === 'eq.'+story.slug) : articles);
};
const env = {ASSETS:{async fetch(req){
  const p = new URL(req.url).pathname;
  const basename = p.endsWith('/') ? p+'index.html' : p;
  try {
    const content = await readFile(pathInDist(basename));
    const type = p.endsWith('.css') ? 'text/css' : p.endsWith('.jpg') ? 'image/jpeg' : 'text/html';
    return new Response(content,{headers:{'Content-Type':type}});
  } catch { return new Response(null,{status:404}); }
}}};
const server = createServer(async(req,res)=>{
  try {
    const result = await worker.fetch(new Request('https://www.francinemariebautista.com'+req.url),env);
    res.writeHead(result.status,Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  } catch {res.writeHead(500);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const home = 'http://127.0.0.1:'+server.address().port;
let browser;
try {
  browser = await chromium.launch(process.env.FMB_BROWSER_EXECUTABLE ? {executablePath:process.env.FMB_BROWSER_EXECUTABLE,args:['--no-sandbox']} : {});
  for (const width of [320,390,768,1440]){
    const page = await browser.newPage({viewport:{width,height:900},javaScriptEnabled:false});
    await page.route('https://www.francinemariebautista.com/news/assets/**', async r=>{
      // Keep sign-off traffic local. The dedicated CI cover step verifies the JPEG files.
      const p = new URL(r.request().url()).pathname;
      try { await r.fulfill({contentType:'image/jpeg',body:await readFile(pathInDist(p))}); }
      catch { await r.abort(); }
    });
    await page.goto(home+'/news/');
    assert.equal(await page.getByRole('heading',{level:1}).count(),1);
    assert.equal(await page.getByRole('heading',{level:1}).innerText(),titles[0]);
    assert.equal(await page.locator('.story').count(),2);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    const img = await page.locator('.heroart').boundingBox();
    assert(img.width > width*0.4);
    if (width <= 390) {
      const title = await page.getByRole('heading',{level:1}).boundingBox();
      assert(title.y >= img.y+img.height-1);
    } else if(width===1440){
      const title = await page.getByRole('heading',{level:1}).boundingBox();
      assert(title.x >= img.x+img.width-1);
    }
    await Promise.all([page.waitForURL('**/news/'+main+'/'),page.getByRole('link',{name:'Read the full story'}).click()]);
    assert.equal(await page.getByRole('heading',{level:1}).innerText(),titles[0]);
    assert(await page.getByText('Complete body already available without JavaScript.').isVisible());
    assert(await page.getByText('Patrickroque01',{exact:false}).isVisible());
    for(const slug of slugs.slice(1)){
      const result=await page.goto(home+'/news/'+slug+'/');
      assert.equal(result.status(),200);
      assert.equal(await page.locator('.cms-article figure img').count(),1);
      assert(await page.locator('.cms-image-credit').isVisible());
    }
    for (const path of ['/news/fmb-brief/','/news/fmb-brief/live/','/news/fmb-brief-october-3-2026/','/news/world/','/news/sports/','/news/explainer/','/news/fact-check/','/news/archive/','/news/search/','/news/about/','/news/horoscope/','/news/crossword/','/news/privacy/','/news/submit/']) {
      const response = await page.goto(home+path,{waitUntil:'domcontentloaded'});
      assert.equal(response.status(),200,path);
      assert.equal(await page.locator('[data-newsroom-shell]').count(),1,path);
      assert.equal(await page.locator('[data-newsroom-footer]').count(),1,path);
      assert.equal(await page.locator('header.mast,footer.footer,.headline-ticker').count(),0,path);
      assert(await page.locator('.fmb-edition-wordmark').isVisible(),path);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),`horizontal overflow: ${path} at ${width}px`);
      if (path.endsWith('fmb-brief/live/')) {
        assert(await page.getByRole('heading',{name:'The day in context'}).isVisible());
        assert(await page.getByText('The story is readable without JavaScript.').isVisible());
        assert(await page.locator('#reader-test').isVisible());
      }
    }
    if (width===390) {
      for (const mode of ['empty','outage']) {
        briefMode=mode;
        const result=await page.goto(home+'/news/fmb-brief/live/');
        assert.equal(result.status(),200,mode);
        assert.match(new URL(page.url()).pathname,/^\/news\/fmb-brief-[a-z]+-\d{1,2}-\d{4}\/$/);
        assert(await page.locator('.brief-story').count()>0,mode);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),mode);
      }
      briefMode='ready';
    }
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
  globalThis.fetch = realFetch;
}
console.log('Worker newsroom edition passed at 320, 390, 768 and 1440px with JS disabled: shared layouts, complete readers and photo credits, live and dated Brief, and failure states.');
