import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const filled = value => typeof value === 'string' && value.trim().length > 0;
const https = value => {
  try {const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password;}
  catch {return false;}
};
const containsSource = list => Array.isArray(list) && list.some(s=>https(typeof s==='string' ? s : s?.url));
const hasBody = item => filled(item.body) || (Array.isArray(item.content_json?.sections) && item.content_json.sections.some(s=>s.paragraphs?.some?.(filled)));

export function checkNewsroomHandoff(input) {
  const item = input && typeof input==='object' ? input : {};
  const issues = [];
  if (!filled(item.title)) issues.push('Add a headline or issue title.');
  if (!filled(item.deck)) issues.push('Add a short deck explaining the development.');
  if (!/^\/news\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(item.canonical_path || '') &&
      !(item.edition_type==='brief' && item.canonical_path==='/news/fmb-brief/live/')) issues.push('Supply the canonical /news/ path.');
  if (item.edition_type==='brief') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.edition_date || '') || Number.isNaN(Date.parse(item.edition_date)) ||
        new Date(item.edition_date).toISOString().slice(0,10)!==item.edition_date) issues.push('Use a valid YYYY-MM-DD Manila edition date.');
    if (!Array.isArray(item.entries) || !item.entries.length) issues.push('Add at least one entry to the issue.');
    else item.entries.forEach((entry,index)=>{
      if (!filled(entry?.headline) || !filled(entry?.verified_fact) || !containsSource(entry?.source_links)) issues.push(`Entry ${index+1}: add a headline, verified facts and a source.`);
    });
  } else {
    if (!hasBody(item)) issues.push('Add the full article, not just a summary.');
    if (!containsSource(item.sources_json)) issues.push('Record at least one credible source to review.');
    const photo=item.image_metadata || {};
    if (!https(item.image_url) && !/^\/news\/assets\/[^/]/.test(item.image_url || '')) issues.push('Add a real cover photo at a usable image URL.');
    if (photo.kind !== 'photo') issues.push('Mark photo kind explicitly; an illustration is not a photo.');
    if (![photo.creator,photo.license,photo.alt,photo.caption].every(filled) || !https(photo.source_url)) issues.push('Record the photo creator, rights/license, source URL, caption and alt text.');
  }
  return issues;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const file=process.argv[2];
    if(!file) throw new Error('Usage: npm run newsroom:check -- path/to/draft.json');
    const issues=checkNewsroomHandoff(JSON.parse(await readFile(file,'utf8')));
    if(issues.length) throw new Error(issues.map(i=>`- ${i}`).join('\n'));
    console.log('Draft fields are ready for editorial review. Facts, image rights and approval still require review. Nothing was published.');
  } catch(error) { console.error(error.message); process.exitCode=1; }
}
