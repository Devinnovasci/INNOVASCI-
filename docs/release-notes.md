# About release notes

Release tag: `about-v1` (apply after the merge is live).

Status: code and migrations are ready on `feat/about-upgrade`. Production is not
changed yet.

## What changed

- Every one of the 18 locked About sections stays on the page. Empty sections now
  show one quiet line instead of a "will be published once approved" box, so an
  unfinished page looks deliberate.
- Real draft content for the hero, the company introduction, the mission, the
  vision, What we build and the closing call to action. The Governing Principle is
  the subtitle of the Organisation section. All of it is draft.
- The Clean Technology and Advanced Materials card names Materia42™, as confirmed
  by the owner.
- Admin: per-section validation with a field guide and an Insert example button.
  Wrong field types, bad links and over-long text are refused with a clear message
  and nothing is overwritten.
- Images: hero, image_text and logo items accept a site path or a Supabase
  public-media URL, with a gradient fallback and required alt text.
- Links: hero and call-to-action buttons accept external https links, opened with
  `rel="noopener noreferrer"`.
- SEO: canonical, Open Graph, Twitter card, a generated 1200x630 image, and
  Organization JSON-LD with `legalName` INNOVASCI LIMITED.

## Migrations

| File | Effect |
| --- | --- |
| `0821_about_content_seed.sql` | Fills empty titles and content on draft sections |
| `0822_about_content_followup.sql` | Materia42 on the clean technology card, one draft office row |
| `0823_about_content_ensure.sql` | Creates the page and sections when absent, then fills content, and removes one duplicated heading |

## Sections published

None yet. Publishing is the owner's step, section by section, after the release.

Recommended first set, because the wording is owner-approved:

| Position | Section | Content |
| --- | --- | --- |
| 1 | Hero | Tagline, eyebrow, statement, two internal links |
| 2 | Company introduction | Body, long body, three areas |
| 3 | Mission | Owner-approved text, verbatim |
| 4 | Vision | Owner-approved text, verbatim |
| 7 | What we build | Four cards, one platform each where confirmed |
| 9 | Organisation | Governing Principle as subtitle; branch list appears once branches are published |
| 18 | Call to action | Heading, body, two links |

Everything else stays draft: values, story, people, presence, impact, milestones,
news, partnerships.

## Left draft or empty on purpose

- Values: wording is a proposal, waiting for approval.
- Story and milestones: five confirmed stages, no dates.
- People and leadership: no consenting records.
- Global presence: one confirmed office, filed as headquarters, waiting for the
  owner to publish.
- Impact metrics: no values, dates or sources.
- News: nothing published yet.
- Partners: categories only, no partner claims.
- Statistics: three domains, seven programmes and eight platforms are ready, but
  the call to action must stay last, so the section needs an approved position.

## Known gaps

- Materia42™ has no platform record yet. A Super Admin creates it in CPMS.
- ModelGateway has no tagline, so About shows the name only.
- The ecosystem diagram is clipped on narrow screens. It stays inside its
  container and the table fallback works.
- No stock images are included. Gradients are in use.

## Data the owner must supply

- Values wording, if the proposal is accepted.
- Dates for the story stages, or approval for an undated timeline.
- People and leadership records with written consent.
- Impact metrics with a value, a date and a source note.
- Partner categories decision.
- A position for the statistics section.
- Confirmation that the Gumel office is the headquarters.
