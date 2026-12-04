# December 2026 FMB News homepage and CMS photographs

The canonical Cloudflare Worker renders the approved editorial edition at /news/ when there is current CMS coverage. The static shell remains the existing offline or empty-data fallback. All section URLs, reader URLs, sitemap, RSS, and archive routes stay in place. The homepage shows one lead with its caption, followed by the latest CMS stories, with a one-column phone composition. The article reader uses its own existing shell and first-response metadata.

## Article photo check before publishing

For each new article, choose a relevant documentary or contextual photograph that FMB News owns or has permission to publish. Confirm reuse and edits at the individual asset's original page, not a search thumbnail. Set the CMS image URL, credit, accessible alt text, accurate caption and, when required, exact license and source links before putting the article in published status. Label contextual file photos with the date and location when known; never present a stock or file photograph as showing today's event. Add the same verified headline and caption when posting elsewhere. A fallback image is an editorial illustration, not a licensed photograph or a completed photo check. Do not copy another publisher's or a social post's photo without reuse rights.

Three legacy gaps on the current CMS feed have explicit licensed photographs selected, with URLs, credits, licenses and captions in src/newsroom-photos.js. The three JPEGs are bundled in the repository, served from the same origin, and checked by CI; their source pages are recorded alongside their captions. This does not replace an editor's choice of cover, and does not modify any of the existing archive photos. Original CMS publication dates and story text do not move.
