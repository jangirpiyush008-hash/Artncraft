# Article file specification (Art & Craft)

Each article is one file: `content/articles/<slug>.md`.

## File format

The file starts with a JSON front-matter block between two `---` lines, followed by the Markdown body.

```
---
{
  "title": "Watercolor Painting for Beginners: A Practical Step-by-Step Guide",
  "slug": "watercolor-painting-for-beginners",
  "category": "painting",
  "secondaryCategories": ["art-techniques"],
  "metaTitle": "Watercolor Painting for Beginners: Complete Guide",
  "metaDescription": "Learn watercolor painting from scratch: the supplies you need, wet-on-wet and wet-on-dry techniques, a first project and the mistakes beginners make.",
  "excerpt": "One or two plain sentences (about 25–35 words) used on cards.",
  "primaryKeyword": "watercolor painting for beginners",
  "secondaryKeywords": ["..."],
  "longTailKeywords": ["..."],
  "questions": ["question-style searches this article answers"],
  "searchIntent": "How-to / beginner learning",
  "relatedConcepts": ["..."],
  "related": ["slug-a", "slug-b", "slug-c"],
  "materials": ["short item", "short item"]
}
---
Body in Markdown…
```

`title` is the visible H1 (do NOT repeat it in the body). `metaTitle` must be unique and about 50–60 characters. `metaDescription` must be unique and about 140–160 characters. `related` contains 3 slugs from the list below. `materials` contains 4–8 short items (used for the homepage preview).

Keywords are **editorial hypotheses** (no keyword tool was used). Never state search volumes.

## Body rules

- 800–1,000 words of body text. Natural American English (color, center, gray…).
- Start with 2–3 introduction paragraphs (no heading before them).
- Use `##` (H2) for major sections and `###` (H3) for subsections only. Never `#`. Never skip levels (no `###` directly before the first `##`). No H4+ unless truly needed.
- Required sections (adapt wording to the topic, don't make every article identical):
  - a materials section (`## What You'll Need` or similar) with a bulleted list
  - clear educational explanation / techniques
  - step-by-step instructions as a numbered list or H3 steps where the topic is a how-to
  - practical examples or project ideas
  - tips
  - `## Common Mistakes …` (or similar)
  - safety advice where relevant (craft knives, hot glue, kilns, solvents, pigments, children's supervision, ventilation)
  - optional `## Frequently Asked Questions` with 2–4 `###` questions, only if genuinely useful
  - a conclusion (`## Final Thoughts` or similar)
- Internal links: use root-relative Markdown links, e.g. `[our color theory guide](/color-theory-for-art-projects/)`. Include:
  - one link to the article's category page
  - 2–4 links to genuinely related articles from the list below, with descriptive anchor text (never "click here")
- No external links. No brand names or product endorsements. No prices.
- No statistics, no invented studies, no quotations from experts, no claims about the author's credentials or personal experiences ("I have taught for 20 years"). Write as the publication ("we", "you").
- Only well-established, accurate craft facts. When a fact depends on the product (drying times, heat-setting, curing), tell the reader to follow the manufacturer's instructions.
- No keyword stuffing; use the primary keyword naturally a few times.
- No filler, no generic padding, no images in the body, no HTML, no tables wider than 3 columns (prefer lists).
- Don't repeat what other articles cover in depth; link to them instead (e.g. the supplies guide covers brushes in depth; color theory article covers the color wheel).

## Category slugs

art-techniques, diy-projects, paper-crafts, painting, drawing-sketching, pottery-clay, mixed-media, art-supplies

## All 12 article slugs (with primary category)

1. watercolor-painting-for-beginners — painting — "Watercolor Painting for Beginners: A Practical Step-by-Step Guide"
2. creative-paper-crafts-at-home — paper-crafts — "15 Creative Paper Crafts You Can Make at Home"
3. beginner-acrylic-painting-techniques — painting — "Acrylic Painting Techniques Every Beginner Should Learn"
4. easy-paper-flower-tutorial — paper-crafts — "How to Make Beautiful Paper Flowers"
5. essential-art-supplies-for-beginners — art-supplies — "Essential Art Supplies for Beginners"
6. pottery-and-air-dry-clay-for-beginners — pottery-clay — "Beginner's Guide to Pottery and Air-Dry Clay"
7. diy-home-decor-recycled-materials — diy-projects — "Creative DIY Home Decor Using Recycled Materials"
8. drawing-and-sketching-techniques — drawing-sketching — "Drawing and Sketching: Essential Techniques for Beginners"
9. homemade-greeting-card-ideas — diy-projects — "Handmade Greeting Cards: Creative Ideas and Techniques"
10. introduction-to-mixed-media-art — mixed-media — "Introduction to Mixed Media Art"
11. beginner-fabric-painting-projects — diy-projects — "Beginner-Friendly Fabric Painting Projects"
12. color-theory-for-art-projects — art-techniques — "Understanding Color Theory for Everyday Art Projects"
