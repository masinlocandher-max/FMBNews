(() => {
  'use strict';

  const SUPABASE_URL = 'https://wjnavdpppnhxbuydkrkd.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_bpdFntTHbHmxsG4L0PtcCw_5dJ8gpr8';
  const API = `${SUPABASE_URL}/rest/v1`;
  // FMB News editorial fallback plates. A deliberate second copy of
  // scripts/lib/editorial-fallback-pool.mjs; verify-images.mjs fails the build
  // if the two lists ever differ.
  const FALLBACK_PLATES=['fmb-news-fallback-archipelago.jpg','fmb-news-fallback-skyline.jpg','fmb-news-fallback-global.jpg'];
  const plateSeed=(value='')=>{let hash=0x811c9dc5;const text=String(value);for(let i=0;i<text.length;i+=1){hash^=text.charCodeAt(i);hash=Math.imul(hash,0x01000193)>>>0}return hash};
  const plateFor=(seed='')=>`/news/assets/images/news/${FALLBACK_PLATES[plateSeed(seed)%FALLBACK_PLATES.length]}`;

  const headers = { apikey: SUPABASE_PUBLISHABLE_KEY, Accept: 'application/json' };
  const text = (value) => value == null ? '' : String(value);

  const formatDate = (value, options = {}) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila', month: 'long', day: 'numeric', year: 'numeric', ...options
    }).format(date);
  };

  async function get(table, query) {
    const response = await fetch(`${API}/${table}?${query}`, { headers, cache: 'no-store' });
    if (!response.ok) throw new Error(`FMB CMS request failed (${response.status})`);
    return response.json();
  }

  function el(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = text(value);
    return node;
  }

  function storyHref(article) {
    return article.canonical_path || `/news/${encodeURIComponent(article.slug)}/`;
  }

  function makeImage(src, alt, className = '') {
    const img = document.createElement('img');
    // Seeded on the alt text, which carries the headline here, so each card in a
    // list of imageless stories gets its own plate instead of the same one.
    const plate = plateFor(alt || src || '');
    img.src = src || plate;
    img.alt = alt || 'FMB News';
    if (className) img.className = className;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => {
      if (img.dataset.fmbFallback === 'true') return;
      img.dataset.fmbFallback = 'true';
      img.src = plate;
    }, { once: true });
    return img;
  }

  function normalizedSources(value) {
    if (!Array.isArray(value)) return [];
    return value.map((source) => {
      if (typeof source === 'string') return { url: source, publisher: 'Source' };
      return source && typeof source === 'object' ? source : null;
    }).filter(Boolean);
  }

  function renderNewEraHome(desktop, mobile) {
    const archiveHref = '/news/archive/';

    if (desktop) {
      desktop.dataset.fmbNewEra = 'true';
      const status = desktop.querySelector('.editorial-status-desk');
      if (status) {
        status.href = archiveHref;
        const headline = status.querySelector('b');
        if (headline) headline.textContent = 'Public Archive';
        const detail = status.querySelector('p');
        if (detail) detail.textContent = 'The previous FMB News publication is preserved and remains publicly accessible.';
      }

      const grid = desktop.querySelector('.editorial-top-grid');
      if (grid) {
        const panel = el('section', 'fmb-new-era-panel');
        panel.dataset.fmbNewEra = 'true';
        panel.appendChild(el('div', 'editorial-kicker', 'FMB News · New beginning'));
        panel.appendChild(el('h1', '', 'A new FMB News starts here.'));
        panel.appendChild(el('p', '', 'The previous publication has been preserved as a public archive. New reporting will appear here from this point forward, without mixing legacy stories into the current feed.'));
        const archiveLink = el('a', 'product-link', 'Open the public archive ›');
        archiveLink.href = archiveHref;
        panel.appendChild(archiveLink);
        grid.replaceChildren(panel);
      }

      const products = desktop.querySelector('.network-products');
      if (products) products.hidden = true;
      const bottom = desktop.querySelector('.editorial-bottom-grid');
      if (bottom) bottom.hidden = true;
    }

    if (mobile) {
      mobile.dataset.fmbNewEra = 'true';
      const hero = mobile.querySelector('.fmb-app-brand-hero');
      if (hero) {
        const image = hero.querySelector('.fmb-editorial-mobile-lead-image');
        if (image) {
          image.src = '/news/assets/images/mobile/fmb-mobile-hero.jpg';
          image.alt = 'FMB News';
        }
        const kicker = hero.querySelector('.fmb-editorial-mobile-kicker');
        if (kicker) kicker.textContent = 'FMB News · New beginning';
        const title = hero.querySelector('[data-fmb-greeting-line]');
        if (title) title.textContent = 'A new FMB News starts here.';
        const deck = hero.querySelector('.fmb-approved-hero-deck');
        if (deck) deck.textContent = 'The previous publication is preserved in the public archive. New reporting will appear here from this point forward.';
      }

      const list = mobile.querySelector('.fmb-app-story-list');
      if (list) {
        const link = el('a', 'fmb-app-story-row');
        link.href = archiveHref;
        const copy = el('div', 'fmb-app-story-copy');
        const meta = el('div', 'fmb-app-story-meta');
        meta.appendChild(el('span', '', 'Public Archive'));
        copy.appendChild(meta);
        copy.appendChild(el('h3', '', 'Browse the complete legacy FMB News archive'));
        link.appendChild(copy);
        list.replaceChildren(link);
      }

      const latestHead = mobile.querySelector('#fmb-app-latest-title');
      if (latestHead) latestHead.textContent = 'Archive';
      const latestLink = mobile.querySelector('.fmb-app-section-head a');
      if (latestLink) {
        latestLink.href = archiveHref;
        latestLink.textContent = 'Open archive';
      }
    }

    document.documentElement.dataset.fmbCmsHome = 'new-era';
    document.documentElement.dataset.fmbCmsHomeUpdatedAt = new Date().toISOString();
  }

  async function hydratePublicationHomepage() {
    const desktop = document.querySelector('.network-home');
    const mobile = document.querySelector('[data-fmb-mobile-home]');
    if (!desktop && !mobile) return;

    const fields = ['slug','canonical_path','title','summary','deck','category','region','image_url','image_credit','published_at'].join(',');
    const articles = await get('news_articles', `select=${fields}&status=eq.published&is_archived=eq.false&order=published_at.desc&limit=30`);
    if (!Array.isArray(articles) || !articles.length) { renderNewEraHome(desktop, mobile); return; }

    const lead = articles[0];
    const leadHref = storyHref(lead);
    const leadDeck = lead.deck || lead.summary || 'Verified reporting with context and what to watch next.';
    const leadCategory = lead.region || lead.category || 'FMB News';

    const desktopLead = desktop?.querySelector('.editorial-lead-story');
    if (desktopLead) {
      desktopLead.href = leadHref;
      const image = desktopLead.querySelector('.editorial-lead-image');
      if (image) {
        image.src = lead.image_url || plateFor(lead.slug || lead.title);
        image.alt = lead.title || 'FMB News';
      }
      const kicker = desktopLead.querySelector('.editorial-kicker');
      if (kicker) kicker.textContent = leadCategory;
      const title = desktopLead.querySelector('h1');
      if (title) title.textContent = lead.title || '';
      const deck = desktopLead.querySelector('p');
      if (deck) deck.textContent = leadDeck;
    }

    const updateCard = (node, article, fallbackLabel = 'FMB News') => {
      if (!node || !article) return;
      node.href = storyHref(article);
      const image = node.querySelector('img');
      if (image) {
        image.src = article.image_url || plateFor(article.slug || article.title);
        image.alt = article.title || fallbackLabel;
      }
      const productHeadline = node.querySelector('.editorial-product-headline');
      if (productHeadline) {
        productHeadline.textContent = article.title || fallbackLabel;
      } else {
        const headline = node.querySelector('.editorial-side-copy h3, .editorial-side-copy b');
        if (headline) headline.textContent = article.title || fallbackLabel;
      }
      const detail = node.querySelector('p');
      if (detail) detail.textContent = article.deck || article.summary || 'Verified reporting with context and what to watch next.';
    };

    const isWorld = (article) => /(^|\b)(world|international|global)(\b|$)/i.test(`${article.category || ''} ${article.region || ''}`);
    const isSports = (article) => /(^|\b)sports?(\b|$)/i.test(`${article.category || ''} ${article.region || ''}`);
    const isEntertainment = (article) => /\b(?:entertainment|culture|lifestyle|film|music|pageant|celebrity|arts?)\b/i.test(`${article.category || ''} ${article.region || ''} ${article.title || ''}`);
    const world = articles.find((article) => article.slug !== lead.slug && isWorld(article));
    const sports = articles.find((article) => article.slug !== lead.slug && isSports(article));
    const entertainment = articles.find((article) => article.slug !== lead.slug && isEntertainment(article));
    const secondary = articles.find((article) => article.slug !== lead.slug) || articles[1];

    updateCard(desktop?.querySelector('.editorial-desk.worldwide'), world, 'FMB Worldwide');
    updateCard(desktop?.querySelector('.editorial-desk.sports'), sports, 'Sports');
    updateCard(desktop?.querySelector('.editorial-feature.entertainment'), entertainment, 'Entertainment');
    updateCard(desktop?.querySelector('.network-product.news'), secondary, 'FMB News');
    updateCard(desktop?.querySelector('.network-product.world'), world, 'FMB Worldwide');

    const desktopStatus = desktop?.querySelector('.editorial-status-desk');
    if (desktopStatus) {
      desktopStatus.href = leadHref;
      const headline = desktopStatus.querySelector('b');
      if (headline) headline.textContent = lead.title || 'Latest verified report';
      const detail = desktopStatus.querySelector('p');
      if (detail) detail.textContent = leadDeck;
    }

    const mobileLead = mobile?.querySelector('.fmb-app-brand-hero');
    if (mobileLead) {
      const cta = mobileLead.querySelector('.fmb-approved-hero-cta a');
      if (cta) { cta.href = leadHref; cta.textContent = 'Read the full story'; }
      const image = mobileLead.querySelector('.fmb-editorial-mobile-lead-image');
      if (image) {
        image.src = lead.image_url || plateFor(lead.slug || lead.title);
        image.alt = lead.title || 'FMB News';
      }
      const kicker = mobileLead.querySelector('.fmb-editorial-mobile-kicker');
      if (kicker) kicker.textContent = leadCategory;
      const title = mobileLead.querySelector('[data-fmb-greeting-line]');
      if (title) title.textContent = lead.title || '';
      const deck = mobileLead.querySelector('.fmb-approved-hero-deck');
      if (deck) deck.textContent = leadDeck;
    }

    const mobileList = mobile?.querySelector('.fmb-app-story-list');
    if (mobileList) {
      const fragment = document.createDocumentFragment();
      for (const article of articles.slice(1, 6)) {
        const link = el('a', 'fmb-app-story-row');
        link.href = storyHref(article);
        link.appendChild(makeImage(article.image_url, article.title || 'FMB News'));

        const copy = el('div', 'fmb-app-story-copy');
        const meta = el('div', 'fmb-app-story-meta');
        meta.appendChild(el('span', '', article.region || article.category || 'FMB News'));
        meta.appendChild(el('span', '', '·'));
        const time = document.createElement('time');
        time.dateTime = article.published_at || '';
        time.textContent = formatDate(article.published_at, { month: 'short', day: 'numeric' });
        meta.appendChild(time);
        copy.appendChild(meta);
        copy.appendChild(el('h3', '', article.title || 'Latest verified report'));
        link.appendChild(copy);
        fragment.appendChild(link);
      }
      mobileList.replaceChildren(fragment);
    }

    const tickerGroups = mobile?.querySelectorAll('.fmb-approved-hero-ticker-group');
    if (tickerGroups?.length) {
      for (const group of tickerGroups) {
        const fragment = document.createDocumentFragment();
        for (const article of articles.slice(0, 5)) fragment.appendChild(el('i', '', article.title));
        group.replaceChildren(fragment);
      }
      const ticker = mobile.querySelector('.fmb-approved-hero-ticker');
      if (ticker) ticker.href = leadHref;
    }

    document.documentElement.dataset.fmbCmsHome = 'live';
    document.documentElement.dataset.fmbCmsHomeUpdatedAt = new Date().toISOString();
  }

  async function hydrateArchive() {
    if (!location.pathname.replace(/\/+$/, '/').endsWith('/news/archive/')) return;
    const grid = document.querySelector('.archive-grid');
    if (!grid) return;

    const fields = ['slug','canonical_path','title','summary','deck','category','region','image_url','image_credit','published_at'].join(',');
    const articles = await get('news_articles', `select=${fields}&status=eq.published&is_archived=eq.true&order=published_at.desc&limit=1000`);
    if (!Array.isArray(articles) || !articles.length) {
      grid.dataset.cmsArchive = 'empty';
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const article of articles) {
      const link = el('a', 'archive-row');
      link.href = storyHref(article);
      link.appendChild(makeImage(article.image_url, article.title || 'FMB News'));

      const copy = document.createElement('div');
      const meta = el('div', 'meta');
      meta.appendChild(el('span', 'category', article.region || article.category || 'FMB News'));
      meta.appendChild(el('span', '', '·'));
      meta.appendChild(el('span', '', formatDate(article.published_at, { month: 'short', day: 'numeric', year: undefined })));
      copy.appendChild(meta);
      copy.appendChild(el('h2', '', article.title || 'FMB News report'));
      copy.appendChild(el('p', '', article.deck || article.summary || 'Verified reporting with context.'));
      link.appendChild(copy);

      const time = document.createElement('time');
      time.dateTime = article.published_at || '';
      time.textContent = formatDate(article.published_at);
      link.appendChild(time);
      fragment.appendChild(link);
    }

    grid.replaceChildren(fragment);
    grid.dataset.cmsArchive = 'live';
  }

  async function hydrateHomepageStories() {
    const section = document.getElementById('stories');
    const grid = section?.querySelector('.story-grid');
    if (!grid) return;
    const fields = ['slug','canonical_path','title','summary','deck','category','region','image_url','image_credit','published_at'].join(',');
    const articles = await get('news_articles', `select=${fields}&status=eq.published&is_archived=eq.false&order=published_at.desc&limit=8`);
    if (!Array.isArray(articles) || !articles.length) {
      grid.replaceChildren();
      section.dataset.cmsHydrated = 'empty-current-stream';
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const article of articles) {
      const link = el('a', 'story-card');
      link.href = storyHref(article);
      link.appendChild(makeImage(article.image_url, article.title || 'FMB News'));
      const body = document.createElement('div');
      body.appendChild(el('em', '', article.region || article.category || 'FMB News'));
      body.appendChild(el('h3', '', article.title));
      body.appendChild(el('p', '', article.deck || article.summary || ''));
      link.appendChild(body);
      fragment.appendChild(link);
    }
    grid.replaceChildren(fragment);
    section.dataset.cmsHydrated = 'true';
  }

  async function latestEdition(type) {
    const editions = await get('news_editions', `select=id,edition_type,edition_date,slug,title,deck,hero_image_url,hero_image_credit,published_at,window_start,window_end&edition_type=eq.${encodeURIComponent(type)}&status=eq.published&is_archived=eq.false&order=edition_date.desc&limit=1`);
    return Array.isArray(editions) && editions.length ? editions[0] : null;
  }

  async function editionEntries(editionId) {
    return get('news_edition_entries', `select=id,entry_key,country,section,category,headline,verified_fact,why_it_matters,reputation_implication,opportunity_risk,source_links,image_url,image_credit,sort_order&edition_id=eq.${encodeURIComponent(editionId)}&order=sort_order.asc,created_at.asc`);
  }

  async function hydrateWorldwideLanding() {
    if (!location.pathname.replace(/\/+$/, '/').endsWith('/news/world/')) return;
    const grid = document.querySelector('.country-grid');
    const heading = document.querySelector('.world-feed-head h2');
    const intro = document.querySelector('.world-feed-head p');
    const editionLink = document.querySelector('.edition-link');
    if (!grid) return;

    const edition = await latestEdition('worldwide');
    if (!edition) return;
    const entries = await editionEntries(edition.id);
    if (!entries?.length) return;

    if (heading) heading.textContent = formatDate(`${edition.edition_date}T12:00:00+08:00`);
    if (intro) intro.textContent = edition.deck || 'Current FMB Worldwide edition. Verified facts are separated from FMB analysis.';
    if (editionLink) {
      editionLink.href = `/news/world/${edition.edition_date === '2026-09-01' ? 'september-1-2026' : 'live'}/`;
      editionLink.textContent = `Read full ${formatDate(`${edition.edition_date}T12:00:00+08:00`, { month: 'long', day: 'numeric' })} edition →`;
    }

    const fragment = document.createDocumentFragment();
    for (const entry of entries.slice(0, 8)) {
      const link = el('a', 'country-card');
      link.href = `/news/world/live/#${encodeURIComponent(entry.entry_key)}`;
      const image = makeImage(entry.image_url, entry.headline || 'FMB Worldwide', 'country-card-image');
      image.style.cssText = 'width:100%;aspect-ratio:16/9;object-fit:cover;display:block;border-radius:14px;margin:0 0 16px;';
      link.appendChild(image);
      const small = document.createElement('small');
      small.appendChild(el('span', '', entry.country || entry.section || 'Worldwide'));
      small.appendChild(el('span', '', entry.category || 'Update'));
      link.appendChild(small);
      link.appendChild(el('h3', '', entry.headline));
      link.appendChild(el('p', '', entry.verified_fact || entry.why_it_matters || ''));
      fragment.appendChild(link);
    }
    grid.replaceChildren(fragment);
    grid.dataset.cmsHydrated = 'true';
  }

  async function hydrateBriefFeature() {
    const feature = document.querySelector('.brief-feature');
    if (!feature) return;
    const edition = await latestEdition('brief');
    if (!edition) return;
    const latestLink = feature.querySelector('.brief-feature-actions a:first-child');
    const cardLink = feature.querySelector('.brief-feature-latest a');
    const cardTitle = feature.querySelector('.brief-feature-latest h3');
    const cardCopy = feature.querySelector('.brief-feature-latest p');
    const cardMeta = feature.querySelector('.brief-feature-latest small');
    if (latestLink) latestLink.href = '/news/fmb-brief/live/';
    if (cardLink) cardLink.href = '/news/fmb-brief/live/';
    if (cardTitle) cardTitle.textContent = edition.title;
    if (cardCopy) cardCopy.textContent = edition.deck || '';
    if (cardMeta) cardMeta.textContent = `${formatDate(`${edition.edition_date}T12:00:00+08:00`)} · FMB Brief`;
    feature.dataset.cmsHydrated = 'true';
  }

  function appendParagraphs(container, content) {
    const sections = Array.isArray(content?.sections) ? content.sections : [];
    for (const section of sections) {
      const block = el('section', 'cms-article-section');
      if (section.heading) block.appendChild(el('h2', '', section.heading));
      for (const paragraph of Array.isArray(section.paragraphs) ? section.paragraphs : []) block.appendChild(el('p', '', paragraph));
      container.appendChild(block);
    }
  }

  async function renderArticleReader() {
    const mount = document.querySelector('[data-cms-article]');
    if (!mount || mount.dataset.serverRendered === 'true') return;
    const pathMatch = location.pathname.match(/\/news\/read\/([^/]+)\/?$/i);
    const prettyMatch = location.pathname.match(/^\/news\/([^/]+)\/?$/i);
    const querySlug = new URLSearchParams(location.search).get('slug');
    const slugValue = pathMatch?.[1] || querySlug || prettyMatch?.[1] || '';
    const slug = slugValue ? decodeURIComponent(slugValue) : '';
    if (!slug) { mount.replaceChildren(el('p', 'cms-error', 'No article was specified.')); return; }

    const fields = ['slug','title','kicker','deck','summary','body','category','region','author_line','image_url','image_credit','published_at','updated_at','seo_title','seo_description','content_json','sources_json','image_metadata','canonical_path','is_archived'].join(',');
    const rows = await get('news_articles', `select=${fields}&slug=eq.${encodeURIComponent(slug)}&status=eq.published&limit=1`);
    const article = rows?.[0];
    if (!article) { mount.replaceChildren(el('p', 'cms-error', 'This article is not available.')); return; }

    document.title = article.seo_title || `${article.title} | FMB News`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', article.seo_description || article.deck || article.summary || 'FMB News');

    const wrapper = el('article', 'cms-article');
    const header = el('header', 'cms-article-header');
    header.appendChild(el('div', 'cms-kicker', article.kicker || [article.region, article.category].filter(Boolean).join(' · ') || 'FMB News'));
    header.appendChild(el('h1', '', article.title));
    if (article.deck || article.summary) header.appendChild(el('p', 'cms-deck', article.deck || article.summary));
    header.appendChild(el('div', 'cms-byline', `${article.author_line || 'FMB News Desk'} · ${formatDate(article.published_at)}`));
    wrapper.appendChild(header);

    if (article.is_archived) {
      const notice = el('aside', 'cms-archive-notice');
      notice.dataset.fmbArchiveNotice = 'true';
      notice.appendChild(el('strong', '', 'FMB News Public Archive'));
      notice.appendChild(el('p', '', 'This report belongs to the previous FMB News publication era and is preserved for the public record. It is not part of the current news feed.'));
      const archiveLink = el('a', '', 'Browse the archive');
      archiveLink.href = '/news/archive/';
      notice.appendChild(archiveLink);
      wrapper.appendChild(notice);
    }

    const figure = document.createElement('figure');
    const hero = makeImage(article.image_url, article.image_metadata?.alt || article.title);
    hero.loading = 'eager';
    figure.appendChild(hero);
    const imageMeta = article.image_metadata && typeof article.image_metadata === 'object' ? article.image_metadata : {};
    const captionText = imageMeta.caption || article.image_credit || (article.image_url ? '' : 'FMB News editorial visual');
    const creditParts = [
      imageMeta.creator || article.image_credit,
      imageMeta.license,
      imageMeta.width && imageMeta.height ? `${imageMeta.width} × ${imageMeta.height}` : ''
    ].filter(Boolean);
    const uniqueCreditParts = [...new Set(creditParts)];
    if (captionText || uniqueCreditParts.length || imageMeta.sourceUrl) {
      const caption = el('figcaption', '');
      if (captionText) caption.appendChild(el('div', 'cms-image-caption', captionText));
      if (uniqueCreditParts.length || imageMeta.sourceUrl) {
        const credit = el('div', 'cms-image-credit');
        if (uniqueCreditParts.length) credit.appendChild(document.createTextNode(uniqueCreditParts.join(' · ')));
        if (imageMeta.sourceUrl) {
          if (uniqueCreditParts.length) credit.appendChild(document.createTextNode(' · '));
          const sourceLink = document.createElement('a');
          sourceLink.href = imageMeta.sourceUrl;
          sourceLink.target = '_blank';
          sourceLink.rel = 'noopener noreferrer';
          sourceLink.textContent = imageMeta.source || 'Image source';
          credit.appendChild(sourceLink);
        } else if (imageMeta.source && !uniqueCreditParts.includes(imageMeta.source)) {
          if (uniqueCreditParts.length) credit.appendChild(document.createTextNode(' · '));
          credit.appendChild(document.createTextNode(imageMeta.source));
        }
        caption.appendChild(credit);
      }
      figure.appendChild(caption);
    }
    wrapper.appendChild(figure);

    const body = el('div', 'cms-article-body');
    if (article.content_json && Array.isArray(article.content_json.sections)) appendParagraphs(body, article.content_json);
    else if (article.body) for (const paragraph of article.body.split(/\n\s*\n/).filter(Boolean)) body.appendChild(el('p', '', paragraph));
    wrapper.appendChild(body);

    const sources = normalizedSources(article.sources_json);
    if (sources.length) {
      const sourceBox = el('aside', 'cms-sources');
      sourceBox.appendChild(el('h2', '', 'Sources'));
      const list = document.createElement('ul');
      for (const source of sources) {
        if (!source.url) continue;
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
        link.textContent = [source.publisher, source.title].filter(Boolean).join(' — ') || source.url;
        item.appendChild(link); list.appendChild(item);
      }
      sourceBox.appendChild(list); wrapper.appendChild(sourceBox);
    }
    mount.replaceChildren(wrapper);
  }

  async function renderEdition(type) {
    const mount = document.querySelector('[data-cms-edition]');
    if (!mount || mount.dataset.cmsEdition !== type) return;
    const publication = type === 'worldwide' ? 'FMB Worldwide' : 'FMB Daily Brief';
    const showFallback = message => {
      const fallback = el('div', 'brief-live-empty');
      fallback.appendChild(el('p', 'cms-error', message));
      const link = el('a', '', 'Browse earlier editions');
      link.href = type === 'worldwide' ? '/news/world/' : '/news/fmb-brief/';
      fallback.appendChild(link);
      mount.replaceChildren(fallback);
    };
    let edition, entries;
    try {
      edition = await latestEdition(type);
      if (!edition) { showFallback(`No current ${publication} edition is available.`); return; }
      entries = await editionEntries(edition.id);
      if (!entries?.length) { showFallback(`This ${publication} edition has no published entries yet.`); return; }
    } catch { showFallback(`We couldn’t load the latest ${publication}. Please try again shortly.`); return; }

    document.title = `${edition.title} | ${publication}`;
    const wrapper = el('div', 'cms-edition');
    const header = el('header', 'cms-edition-header');
    header.appendChild(el('div', 'cms-kicker', `${publication} · ${formatDate(`${edition.edition_date}T12:00:00+08:00`)}`));
    header.appendChild(el('h1', '', edition.title));
    if (edition.deck) header.appendChild(el('p', 'cms-deck', edition.deck));
    wrapper.appendChild(header);

    for (const entry of entries || []) {
      const article = el('article', 'cms-edition-entry');
      article.id = entry.entry_key;
      article.appendChild(el('div', 'cms-entry-meta', [entry.country || entry.section, entry.category].filter(Boolean).join(' · ')));
      article.appendChild(el('h2', '', entry.headline));

      const figure = document.createElement('figure');
      figure.className = 'cms-entry-figure';
      figure.style.cssText = 'margin:18px 0 22px;';
      const image = makeImage(entry.image_url, entry.headline || 'FMB Worldwide');
      image.style.cssText = 'width:100%;max-height:560px;aspect-ratio:16/9;object-fit:cover;display:block;border-radius:18px;';
      figure.appendChild(image);
      if (entry.image_credit) {
        const caption = el('figcaption', '', entry.image_credit);
        caption.style.cssText = 'font-size:.78rem;line-height:1.45;color:#746b77;margin-top:8px;';
        figure.appendChild(caption);
      }
      article.appendChild(figure);

      if (entry.verified_fact) { const p = el('p', 'cms-fact', entry.verified_fact); p.prepend(el('strong', '', 'Verified: ')); article.appendChild(p); }
      if (entry.why_it_matters) { const p = el('p', '', entry.why_it_matters); p.prepend(el('strong', '', 'Why it matters: ')); article.appendChild(p); }
      if (entry.reputation_implication) { const p = el('p', '', entry.reputation_implication); p.prepend(el('strong', '', 'Reputation / communications: ')); article.appendChild(p); }
      if (entry.opportunity_risk) { const p = el('p', '', entry.opportunity_risk); p.prepend(el('strong', '', 'Opportunity / risk: ')); article.appendChild(p); }

      const sources = normalizedSources(entry.source_links);
      if (sources.length) {
        const links = el('div', 'cms-entry-sources');
        for (const source of sources) {
          if (!source.url) continue;
          const link = document.createElement('a');
          link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
          link.textContent = source.publisher || source.title || 'Source';
          links.appendChild(link);
        }
        article.appendChild(links);
      }
      wrapper.appendChild(article);
    }
    mount.replaceChildren(wrapper);
  }


  async function hydrateHeadlineTicker() {
    const runs = document.querySelectorAll('.headline-ticker .ticker-run');
    if (!runs.length) return;
    const articles = await get('news_articles', 'select=slug,canonical_path,title&status=eq.published&is_archived=eq.false&order=published_at.desc&limit=8');
    if (!Array.isArray(articles) || !articles.length) {
      for (const run of runs) {
        const link = el('a');
        link.href = '/news/archive/';
        link.appendChild(el('span', 'ticker-headline', 'Previous FMB News coverage is available in the public archive.'));
        run.replaceChildren(link);
      }
      return;
    }
    for (const run of runs) {
      const fragment = document.createDocumentFragment();
      for (const article of articles) {
        const link = el('a');
        link.appendChild(el('span', 'ticker-headline', article.title));
        link.href = storyHref(article);
        if (run.getAttribute('aria-hidden') === 'true') link.tabIndex = -1;
        fragment.appendChild(link);
        const separator = el('span', 'ticker-dot', '◆');
        separator.setAttribute('aria-hidden', 'true');
        fragment.appendChild(separator);
      }
      run.replaceChildren(fragment);
    }
  }

  async function boot() {
    await Promise.allSettled([
      hydrateHeadlineTicker(), hydratePublicationHomepage(), hydrateHomepageStories(), hydrateArchive(), hydrateWorldwideLanding(), hydrateBriefFeature(),
      renderArticleReader(), renderEdition('worldwide'), renderEdition('brief')
    ]);

    window.setInterval(() => { hydrateHeadlineTicker().catch(() => {}); }, 5 * 60 * 1000);
    const isHome = Boolean(document.querySelector('.network-home') || document.querySelector('[data-fmb-mobile-home]'));
    if (isHome) {
      window.setInterval(() => {
        Promise.allSettled([hydratePublicationHomepage(), hydrateHomepageStories(), hydrateBriefFeature()]);
      }, 5 * 60 * 1000);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();