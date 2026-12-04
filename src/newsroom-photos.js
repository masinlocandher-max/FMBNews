const photoBase = '/news/assets/images/news/cms-covers/';

export const clearedCovers = Object.freeze({
  "house-system-loss-bill-january-fit-all-rates": {
    "file": "baesa-transmission.jpg",
    "download": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Power_transmission_towers%2C_Baesa_%28Quezon_City%3B_06-05-2021%29.jpg/1280px-Power_transmission_towers%2C_Baesa_%28Quezon_City%3B_06-05-2021%29.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/0/0b/Power_transmission_towers%2C_Baesa_%28Quezon_City%3B_06-05-2021%29.jpg",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Power_transmission_towers,_Baesa_(Quezon_City;_06-05-2021).jpg",
    "creator": "Patrickroque01",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "alt": "High-voltage electricity transmission towers in Baesa, Quezon City.",
    "caption": "File photo: Power transmission towers in Baesa, Quezon City, June 2021."
  },
  "philippines-december-2026-holiday-calendar": {
    "file": "manila-cathedral-christmas.jpg",
    "download": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Manila_Cathedral_during_Christmas.jpg/1280px-Manila_Cathedral_during_Christmas.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/8/8b/Manila_Cathedral_during_Christmas.jpg",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Manila_Cathedral_during_Christmas.jpg",
    "creator": "Juanitoooww",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "alt": "Manila Cathedral facade with lights and traditional parol lanterns.",
    "caption": "File photo: Manila Cathedral lit for Christmas on December 25, 2024.",
    "changes": "Rotated to correct orientation, cropped and resized for web."
  },
  "geminids-december-2026-philippines-peak-viewing": {
    "file": "geminids-2013.jpg",
    "download": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0d/Geminids.jpg/1280px-Geminids.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/0/0d/Geminids.jpg",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Geminids.jpg",
    "creator": "Asim Patel",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "changes": "Source version edited by ReneeWrites; resized here; previews may be cropped.",
    "alt": "Meteor streaks across a star-filled sky during the 2013 Geminids.",
    "caption": "File photo: The December 2013 Geminids. This is not a photograph of the December 2026 shower or of Philippine skies."
  }
});

// Editorial overrides only fill a missing CMS cover; an editor's replacement stays primary.
export function withClearedCover(article) {
  if (!article || article.image_url || article.is_archived || !Object.hasOwn(clearedCovers, article.slug)) return article;
  const {file, download, original, ...details} = clearedCovers[article.slug];
  return {
    ...article,
    image_url: photoBase + file,
    image_credit: details.creator,
    image_metadata: {
      source: 'Wikimedia Commons',
      changes: 'Resized for web; previews may be cropped.',
      ...details,
    },
  };
}
