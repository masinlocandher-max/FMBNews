export const briefArchive = '/news/fmb-brief/';
const format = new Intl.DateTimeFormat('en-PH', {timeZone:'Asia/Manila',dateStyle:'long'});

export function renderBriefIssue(edition, entries, {h, link}) {
  const date = edition.edition_date || '';
  const when = new Date(`${date}T12:00:00+08:00`);
  const editionDate = !Number.isNaN(when.getTime()) ? `<time datetime="${h(date)}">${h(format.format(when))}</time>` : '';
  const used = new Set();
  const ids = entries.map((entry, i) => {
    const original = typeof entry.entry_key === 'string' && /^[a-z0-9_-]+$/i.test(entry.entry_key) ? entry.entry_key : '';
    let id = original && !used.has(original) ? original : `brief-entry-${i + 1}`;
    while (used.has(id)) id += '-entry';
    used.add(id);
    return id;
  });
  const figure = (rawUrl, credit) => {
    const url = link(rawUrl);
    return url && credit ? `<figure class="brief-editorial-photo"><img src="${h(url)}" alt="" loading="lazy"><figcaption>${h(credit)}</figcaption></figure>` : '';
  };
  const sections = entries.map((entry, i) => {
    const links = (Array.isArray(entry.source_links) ? entry.source_links : []).flatMap(source => {
      const url = link(typeof source === 'string' ? source : source?.url);
      const name = typeof source === 'string' ? url : source?.publisher || source?.title || url;
      return url ? [`<li><a href="${h(url)}">${h(name)}</a></li>`] : [];
    });
    const blocks = [
      ['Verified',entry.verified_fact], ['Why it matters',entry.why_it_matters],
      ['Reputation / communications',entry.reputation_implication], ['Opportunity / risk',entry.opportunity_risk],
    ].filter(([,value]) => value).map(([name,value])=>`<p><strong>${name}:</strong> ${h(value)}</p>`).join('');
    const category = [entry.country || entry.section, entry.category].filter(Boolean).join(' · ');
    return `<article class="brief-story brief-editorial-entry" id="${ids[i]}"><p class="brief-section-label">${h(category)}</p><h2>${h(entry.headline)}</h2>${figure(entry.image_url, entry.image_credit)}${blocks}${links.length ? `<div class="brief-source"><strong>Sources</strong><ul>${links.join('')}</ul></div>` : ''}</article>`;
  }).join('');
  return `<article class="brief-editorial-issue"><header class="brief-mast"><div class="brief-shell"><div class="brief-mast-top"><p class="brief-wordmark">FMB Daily Brief</p><div class="brief-datebox">${editionDate}</div></div><h1>${h(edition.title)}</h1>${edition.deck ? `<p class="brief-intro">${h(edition.deck)}</p>` : ''}${figure(edition.hero_image_url, edition.hero_image_credit)}</div></header>
    <nav class="brief-rundown" aria-label="In this edition"><div class="brief-shell"><strong>In this edition</strong><ol>${entries.map((entry,i)=>`<li><a href="#${ids[i]}">${h(entry.headline)}</a></li>`).join('')}</ol></div></nav>
    <div class="brief-shell brief-editorial-reading">${sections}</div></article>`;
}
