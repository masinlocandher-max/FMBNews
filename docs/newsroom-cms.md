# FMB News CMS architecture

## Goal

Publishing or updating editorial content must not require rebuilding the full FMB website.

The standalone newsroom uses Supabase project `withlovefmb` as the publishing data source and keeps the versioned static archive as a permanent history/fallback layer.

## Data model

### `public.news_articles`

Existing newsroom article table. It is the source for individual FMB News reports.

The standalone CMS preserves the richer structured article format used in `content/news/articles/` through fields for kicker, deck, keywords, structured content, source metadata, image metadata, audit metadata, canonical path, and content version.

Existing editorial controls remain in force, including status, verification, Filipino-impact fields, human review constraints, and admin/staff RLS.

### `public.news_editions`

Parent record for products that are editions rather than individual articles:

- `brief` — FMB Brief
- `worldwide` — FMB Worldwide

FMB Worldwide editions can store a rolling `window_start` and `window_end`.

### `public.news_edition_entries`

Ordered entries belonging to an edition. Entries can store country or section, category, headline, verified fact, why it matters, reputation/communications implication, opportunity/risk, source links, and image metadata.

## Public access model

All newsroom tables use Row Level Security.

- Anonymous visitors can read only published articles and published editions.
- Signed-in users can read unpublished newsroom material only when `private.is_fmb_staff()` authorizes them.
- Insert, update, and delete operations require `private.is_fmb_admin()`.
- The browser uses only the Supabase publishable key. Secret/service-role credentials must never be committed or sent to browsers.

## Frontend behavior

`public/assets/js/fmb-news-cms.js` progressively enhances the newsroom:

- Homepage story grid can load newly published `news_articles`.
- Homepage FMB Brief feature can point to the latest published database edition.
- FMB Worldwide landing can display the latest published Worldwide entries.
- `/news/read/:slug` routes through the generic CMS article reader.
- `/news/world/live/` renders the latest Worldwide database edition.
- `/news/fmb-brief/live/` renders the latest FMB Brief database edition.

If Supabase has no published CMS content or a request fails, the repository's static newsroom/archive remains intact.

## Repository boundary

`FMBNews` is self-contained and owns `/news/`. It must not import, sync, hydrate, or fetch application code or editorial content from another application repository. CI enforces that boundary.

## Deployment model

Content publishing occurs through Supabase. A hosting deployment is reserved for application changes such as design, routing, components, or publishing logic. The canonical public application route is `/news/`.

## Newsroom handoff: one process for every issue

1. **Draft once in the CMS.** Put a single report in `news_articles` and a
   roundup in `news_editions` with ordered `news_edition_entries`. A roundup
   can link an existing report instead of republishing it as a new article.
   Search by topic/date and check canonical slugs before opening a new draft.
2. **Check the evidence.** Record source links for every material claim, verify
   dates in Manila time, and distinguish reported facts from what they mean.
   Add verified update or correction notes when revising a published story.
3. **Clear the picture.** Use one relevant owned or licensed photo per article.
   Save the photo, source, rights, credit, alt and caption. Label a file photo
   as such. For an edition, add matching photos and credits where cleared; do
   not fill unknown image slots with artwork presented as a photograph.
4. **Review before publication.** Inspect mobile and desktop, confirm title,
   canonical URL, photo and credit are visible, and record editorial approval
   before the editor changes the CMS status. Neither the site build nor this
   template publishes a draft.
5. **Verify the signed-out result.** Open the canonical article or latest
   edition, follow its sources, check the image and share metadata, and verify
   that the archive remains available. If anything fails, fix the CMS record
   rather than editing a layout or republishing the same story.

All production pages use the same publication chrome at the Worker boundary;
article, desk, dated briefing and utility pages retain their own reading
hierarchy. The latest Daily Brief renders the selected published, non-archived
edition and its ordered entries on the server. It remains readable without
JavaScript and links to the archive when no current edition is available.
Keep dates and original article credits intact during layout work.

Before editorial review, run `npm run newsroom:check -- path/to/draft.json` on
a CMS-shaped draft export. For a Brief, include its ordered `entries`. For
an article, add `image_metadata.kind: "photo"` and `image_metadata.source_url`
to the export with the photo evidence. This flags missing fields and obvious
unsafe links; it never verifies a claim or license and cannot publish.
