// Photo register: single source for alt text, credits, licence records and crops.
// Every photo is CC0 1.0 (free for commercial use, no attribution required). Files live in src/photos/<name>.jpg.
// `position` is the sharp crop position used when fitting to 3:2 and to the social card.
const commons = (f) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replace(/ /g, "_")).replace(/%2C/g, ",")}`;
const photo = (file, author, original, alt, position = "centre") =>
  ({ file, author, original, source: commons(file), licence: "CC0 1.0", alt, position });
const u = (id) => `https://unsplash.com/photos/${id}`;

export const photos = {
  hero: photo("Watercolor Flowers (Unsplash).jpg", "Victoria Bilsborough", u("U-ouhtPgHH4"),
    "Watercolor painting of coral flowers on a desk beside brushes and an open paint set"),
  "watercolor-painting-for-beginners": photo("Artist painting watercolor (Unsplash).jpg", "Nik MacMillan", u("UmWW77lYEcA"),
    "Hand brushing a teal watercolor wash onto a sheet of paper"),
  "beginner-acrylic-painting-techniques": photo("Andrian Valeanu 2016-04-11 (Unsplash).jpg", "Andrian Valeanu", u("yjXlyrKIz2A"),
    "Paint tubes and well-used brushes lying on a paint-streaked wooden surface"),
  "color-theory-for-art-projects": photo("Mix of paints (Unsplash).jpg", "Mike Petrucci", u("f6Xv0xs9JWg"),
    "Round palette with orange, yellow, blue, red and purple paint being mixed with a brush"),
  "creative-paper-crafts-at-home": photo("Paper crane table (Unsplash).jpg", "Dev Benjamin", u("MIoC_fhA7LU"),
    "Folded paper cranes in many colors scattered across a table"),
  "easy-paper-flower-tutorial": photo("Papierblume.jpg", "Norbert Höldin", "https://pixabay.com/en/paper-flower-tinker-flower-red-1095656/",
    "Handmade crepe paper flower with red petals and a yellow center"),
  "diy-home-decor-recycled-materials": photo("Dalias in jars (Unsplash).jpg", "Maria Shanina", u("dWHeuGw0fBM"),
    "Glass jars reused as vases, each holding a dark-petaled flower"),
  "drawing-and-sketching-techniques": photo("Artist drawing (Unsplash).jpg", "GoaShape", u("Rb_wkrNoMnA"),
    "Black and white photo of an artist making a detailed line drawing on a large sheet of paper"),
  "essential-art-supplies-for-beginners": photo("Colored Pencils (Unsplash).jpg", "Joe Shillington", u("DpF8nI-dQKA"),
    "Sharpened colored pencils standing in a green glass"),
  "homemade-greeting-card-ideas": photo("Envelopes (Unsplash).jpg", "Joanna Kosinska", u("3BgkveM3y_k"),
    "White envelopes tied with a gray ribbon beside two pencils and a eucalyptus sprig", "right"),
  "introduction-to-mixed-media-art": photo("Splatter paint on white table (Unsplash).jpg", "Ricardo Viana", u("-tYsPFKMm7g"),
    "Table covered in layers of splattered paint with open paint tubes and a palette"),
  "pottery-and-air-dry-clay-for-beginners": photo("Pottery and craft (Unsplash).jpg", "Alex Jones", u("Tq4YjCa2BSc"),
    "Clay-covered hands shaping a small piece of clay on a work table"),
  "beginner-fabric-painting-projects": photo("Kalamkari Rumal MET DT255370.jpg", "The Metropolitan Museum of Art (Open Access)", "https://www.metmuseum.org/about-the-met/policies-and-documents/open-access",
    "Historic Indian kalamkari cotton textile with painted figures and flowers on a red ground"),
  "category-painting": photo("Bench Accounting 2015-11-30 (Unsplash unG80SBSfMU).jpg", "Bench Accounting", u("unG80SBSfMU"),
    "Hand painting rows of blue brush strokes on white paper"),
  "category-creative-ideas": photo("Everything you need (Unsplash).jpg", "Jo Szczepanska", u("9OKGEVJiTKk"),
    "Craft tools on a blue surface: tape, scissors, a rotary cutter, a ruler and sticky notes"),
};

export const categoryImage = {
  "art-techniques": "color-theory-for-art-projects",
  "diy-projects": "diy-home-decor-recycled-materials",
  "paper-crafts": "creative-paper-crafts-at-home",
  painting: "category-painting",
  "drawing-sketching": "drawing-and-sketching-techniques",
  "pottery-clay": "pottery-and-air-dry-clay-for-beginners",
  "mixed-media": "introduction-to-mixed-media-art",
  "art-supplies": "essential-art-supplies-for-beginners",
  "creative-ideas": "category-creative-ideas",
};
