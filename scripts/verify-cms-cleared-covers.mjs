import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {clearedCovers, withClearedCover} from '../src/newsroom-photos.js';

for (const [slug,photo] of Object.entries(clearedCovers)) {
  assert(photo.creator && photo.caption && photo.alt && photo.license);
  assert.equal(new URL(photo.sourceUrl).hostname,'commons.wikimedia.org');
  assert.equal(new URL(photo.licenseUrl).hostname,'creativecommons.org');
  assert.match(photo.file,/^[a-z0-9-]+\.jpg$/);
  for(const dir of ['../public/assets/images/news/cms-covers/','../dist/news/assets/images/news/cms-covers/']){
    const bytes = await readFile(new URL(dir+photo.file,import.meta.url));
    assert(bytes.length > 20000 && bytes.length < 8e6);
    assert.deepEqual([...bytes.subarray(0,3)],[255,216,255]);
    assert.deepEqual([...bytes.subarray(-2)],[255,217]);
  }
  assert(withClearedCover({slug}).image_url.endsWith(photo.file));
  const archive = {slug,is_archived:true};
  assert.equal(withClearedCover(archive),archive);
  const choice = {slug,image_url:'https://example.com/chosen.jpg'};
  assert.equal(withClearedCover(choice),choice);
}
console.log('Credited CMS cover files are packaged; CMS replacements and archived photos take precedence.');
