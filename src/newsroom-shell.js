const nav = [
  ['Home','/news/'], ['Latest','/news/#latest'], ['Worldwide','/news/world/'],
  ['Sports','/news/sports/'], ['Fact Check','/news/fact-check/'],
  ['Explainers','/news/explainer/'], ['Archive','/news/archive/'],
  ['About','/news/about/'], ['Search','/news/search/'],
];
const footer = [
  ['Daily Brief','/news/fmb-brief/'], ['Read Between the Headlines','/news/crossword/'],
  ['Horoscope','/news/horoscope/'], ['RSS','/news/feed.xml'], ['Submit a story','/news/submit/'],
  ['Corrections','/news/corrections/'], ['Privacy','/news/privacy/'], ['Terms','/news/terms/'],
];
export const newsroomShellCss = '<link rel="stylesheet" href="/news/assets/css/fmb-newsroom-shell.css?v=20261204a">';
const pathnameOf = pathname => pathname.replace(/\/index\.html$/i, '/').replace(/\/?$/, '/');

export function newsroomHeader(pathname) {
  const path = pathnameOf(pathname);
  const inBrief = /^\/news\/fmb-brief(?:\/|-)/.test(path);
  const links = nav.map(([name, href]) => {
    const current = href === '/news/' ? path === href : path.startsWith(href);
    return `<a href="${href}"${current ? ` aria-current="${path === href ? 'page' : 'location'}"` : ''}>${name}</a>`;
  }).join('');
  return `<a class="fmb-edition-skip" href="#fmb-main">Skip to content</a><header class="fmb-edition-header" data-newsroom-shell>
    <div class="fmb-edition-utility"><div class="fmb-edition-width"><span>Philippines edition</span><span>Manila · UTC+8</span></div></div>
    <div class="fmb-edition-width"><div class="fmb-edition-mast"><a class="fmb-edition-brand" href="/news/" aria-label="FMB News home"><span class="fmb-edition-wordmark">FMB News<b>.</b></span><span class="fmb-edition-brandname">Filipino<br>Media Bulletin</span></a>
    <div class="fmb-edition-actions"><a class="fmb-edition-brief" href="/news/fmb-brief/"${inBrief ? ` aria-current="${path === '/news/fmb-brief/' ? 'page' : 'location'}"` : ''}><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2.5" y="4.5" width="15" height="11" rx="1"/><path d="m3.5 5.75 6.5 5 6.5-5"/></svg>Daily Brief</a></div></div>
    <nav class="fmb-edition-nav" aria-label="News sections">${links}</nav></div></header>`;
}

export function newsroomFooter() {
  return `<footer class="fmb-edition-footer fmb-edition-width" data-newsroom-footer><strong>FMB News · Filipino Media Bulletin</strong><nav aria-label="More from FMB News">${footer.map(([name, href]) => `<a href="${href}">${name}</a>`).join('')}</nav></footer>`;
}

// The build's existing structural renderer owns the legacy markup. Swap only
// that chrome at the public Worker boundary; keep page content and runtimes.
export function applyNewsroomShell(html, pathname) {
  const legacyHeader = /<div class="headline-ticker"[^>]*>[\s\S]*?<nav class="nav(?: [^"]*)?"[^>]*>[\s\S]*?<\/nav>/i;
  const legacyFooter = /<footer class="footer(?: [^"]*)?"[^>]*>[\s\S]*?<\/footer>/i;
  if (!legacyHeader.test(html) || !legacyFooter.test(html)) return html;
  const path = pathnameOf(pathname);
  const isBrief = /^\/news\/fmb-brief(?:\/|-)/.test(path);
  return html
    .replace(/<\/head>/i, `${newsroomShellCss}</head>`)
    .replace(/<body\b/i, `<body data-newsroom-unified${isBrief ? ' data-newsroom-brief' : ''}`)
    .replace(legacyHeader, () => newsroomHeader(path))
    .replace(legacyFooter, () => newsroomFooter())
    .replace(/(<(?:main\b|div\b(?=[^>]*\brole="main"))[^>]*>)/i, '$1<span id="fmb-main" class="fmb-edition-anchor" tabindex="-1"></span>');
}
