# About image brief and credits

No stock images are shipped in this branch. This file records why, and exactly
what to supply so the gradient fallbacks can be replaced without code changes.

## Why no images yet

- The only allowed sources are Unsplash, Pexels and Pixabay.
- This session had no stock API key, and Pexels and Pixabay block automated
  requests. Scraping is against their terms, so I did not do it.
- I will not use an image whose licence I cannot check.

The site works now: hero, `image_text` and logo tiles fall back to a navy gradient
or a monogram tile. Adding a real image later is a content change in CPMS, not a
deploy.

## How to supply images

1. Download from the source site and keep the photo page URL.
2. Convert to WebP. Hero: max 2400px wide, under 500 KB. Others: max 1600px wide,
   under 300 KB.
3. Put files in `apps/web/public/images/about/` for static assets, or upload them
   in CPMS Media and copy the public URL into the section JSON.
4. Write alt text that describes the image, never claims it shows InnovaSci's own
   lab, team, fields or platforms.
5. Record the file, source URL, author, licence and date in the table below.

## Slots

| Slot | Suggested search keywords | Size | Notes |
| --- | --- | --- | --- |
| Hero (1 to 3) | abstract blue network, molecular structure dark, data lattice | 2400x1350, <500 KB | Dark and low-detail on the left so white text stays readable. No faces. |
| Biotechnology, drug discovery | molecular model, protein structure render, laboratory glassware abstract | 1600x1000, <300 KB | No identifiable people, no brand logos. |
| Seed and cross-breeding | seed rows macro, wheat field aerial, seedling grid | 1600x1000 | Avoid a single smiling farmer portrait. |
| Crop protection and nutrition | leaf macro water droplets, soil texture, crop rows | 1600x1000 | No pesticide branding. |
| Photovoltaic materials | solar panel texture, silicon wafer macro, blue photovoltaic cells | 1600x1000 | Show sunlight and material, not heat or fire. |
| Energy storage | battery cell macro, grid storage containers, lithium lattice render | 1600x1000 | No brand marks on equipment. |
| AI and computation | abstract neural network, blue circuit macro, point cloud | 1600x1000 | Abstract only. |
| Platforms | server rack blue light, robotics arm abstract, lab automation | 1600x1000 | No readable logos. |
| Education | lecture hall abstract, library shelves, notebook and pen | 1600x1000 | No identifiable students. |
| CTA background | deep navy gradient texture, water surface at night | 2000x800 | Very low contrast detail. |
| OG image | not needed | 1200x630 | Generated at `/about/opengraph-image` from brand colours and the tagline. |

## Style rules

- One palette: navy, blue, teal. No orange or warm reds.
- Photographic or abstract, high quality, no text inside the image.
- No clichéd smiling office stock, no logos, no distressing medical imagery.
- Avoid identifiable faces; if a person appears, keep them small and anonymous.

## Credits

| File | Source page | Author | Licence | Date | Runner-up |
| --- | --- | --- | --- | --- | --- |
| (none yet) | | | | | |
