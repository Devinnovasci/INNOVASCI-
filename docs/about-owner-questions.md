# About owner questions

Items that need your decision or your data. Nothing here is guessed on the site.
Each item states what is blocked and what I did meanwhile.

## Q1. Platform count: 6 or 7

Your FACTS name six platforms: LifeSynthara, AgriIntelliX, ISCF, LabSynape,
ModelForge, ModelGateway. The repo seeds a seventh, InnovaSci Virtual Labs™
(`supabase/seed.sql:50`, listed in `PAGE_03_PLATFORMS.pdf`).
Blocked: the "number of platforms" statistic.
Verified locally: `platforms` holds 7 rows, the six you name plus InnovaSci
Virtual Labs™. Meanwhile: statistics will show 3 domains and 7 AI-powered R&D
programmes only, and no platform count.
Say which count is correct and I will add the platform statistic.

## Q2. "Factories" in the Governing Principle

The principle says "Factories commercialize validated products". The repo has no
factory, manufacturing or production concept. Technology & Commercialization
branches (IAI&ST, IP, ISA&FS) are the closest idea.
Blocked: nothing. The principle is published verbatim as you wrote it.
Question: do you want a "Factories" layer added to the site structure later? If
yes, that is a separate project, not part of About.

## Q3. Departments, laboratories and people are empty

`departments` 0 rows, `laboratories` 0 rows, `about_people` 0 rows,
`about_leadership` 0 rows in the local database.
Effect: the organization section shows only branches; the people section shows
nothing; the research teaser stays empty.
Needed from you: department names, laboratory names, and people records with
written consent before publication.

## Q4. Every platform and branch record is draft

All 7 platforms and all 6 branches are `status = 'draft'`. The About ecosystem,
organization and technology sections read published rows only, so they will stay
empty publicly until those records are published in CPMS/BPMS.
Needed from you: publish the six platforms and six branches (your content, your
approval). About cannot and must not do this.

## Q5. No clean-technology platform record

Biotechnology maps to LifeSynthara and Pharmaceuticals. Agritechnology maps to
AgriIntelliX and ISA&FS. Clean Technology and Advanced Materials has no platform
record. The spec mentions Materia42™ as a future platform to be added by a Super
Admin, but it is not seeded.
Meanwhile: the Clean Technology and Advanced Materials card links to `/platforms`
and names no platform.
Needed from you: confirm whether Materia42 (or another platform) should cover
photovoltaic and energy-storage R&D.

## Q6. Spelling: British and American mixed

Your approved texts use "commercialisation" and "commercialize"/"Commercialization"
in the same document. Existing repo labels also use the American form
(for example "Technology & Commercialization" in the branch category).
Meanwhile: owner text and existing repo labels stay exactly as written; all new
text I write uses British spelling.
Needed from you: choose one convention for new text. Changing repo labels is
outside About scope.

## Q7. Values list is a proposal only

I will not insert values rows. Proposed wording for your approval is in the
Phase 4 content pack under `docs/about-content/` (values are listed in the review
document, not as database rows).
Needed from you: approve, edit or reject the wording before any values are
published.

## Q8. Partner-type teaser labels

The eight default labels (Universities, Research Institutions, Technology
Companies, Scientific Organizations, Pharmaceutical Organizations, Agricultural
Organizations, Investors, Government / Public Institutions) come from
`PAGE_02_ABOUT.pdf`. They are categories, not partner claims.
Question: keep all eight, or trim the list? Nothing is shown as a partner, only as
a category.

## Q9. What We Build: 4 cards, not the spec's 8

You asked for exactly 4 cards (Biotechnology, Agritechnology, Clean Technology and
Advanced Materials, Commercialisation). The spec lists 8 categories. I follow your
instruction.
Question: confirm the 4-card set is final.

## Q10. ModelGateway has no tagline; Open Academy has no descriptor

The repo gives ModelGateway no tagline and no descriptor for InnovaSci Open
Academy.
Meanwhile: name only, no invented description.
Needed from you: one-line descriptions if you want them.

## Q11. Missing data blocks whole sections

These sections will render nothing publicly until you supply confirmed records:

| Section | Missing data |
| --- | --- |
| Global presence and map | offices, cities, countries, and official confirmation |
| Impact metrics | values, as-of date and a source note for each |
| Latest news | published Media & Insights items |
| Partnerships teaser | partner categories decision (Q8) |
| Values | approved values wording (Q7) |
| Milestones | dates for any dated milestone |
| Video, custom embed | approved video URL, or an allow-listed embed host |
| People and leadership | people records with consent |

## Q12. Story stages have no dates

The five story stages are confirmed but undated. They can be published as
undated stages; the timeline will show the stage label without a year.
Verified: the publish guard requires `event_date` only for `kind = 'milestone'`
(`0804_about.sql:254`). A `kind = 'story'` row with a `stage_label` and no date
publishes without error.
Question: is an undated timeline acceptable publicly, or should the story section
stay hidden until dates exist?

## Q13. Statistics cannot sit after the call to action

`statistics` content (3 domains, 7 programmes) is ready in
`docs/about-content/statistics.json`. The 18 locked positions end with the call to
action at position 18, and you asked that the call to action stay last.
To show statistics, a new section must go before the CTA, which means changing
locked order or adding an unnumbered slot.
Meanwhile: no statistics section exists in the database.
Needed from you: approve a position (for example between Impact and Milestones),
or drop the statistics section.

## Q14. Stock images are not included

No licensed stock image was obtained: no stock API key, and Pexels and Pixabay
block automated access. I did not scrape.
Meanwhile: gradient fallbacks are live and no image field is set.
Needed from you: either an API key, or the files per
`docs/about-image-credits.md`.

## Q15. Section title spelling

I wrote the Organisation section title in British spelling. Your Governing
Principle, shown as that section's subtitle, uses "organization" (American).
Question: keep "Organisation", or switch the title to "Organization" to match the
principle and the existing repo labels?

## Q16. Company introduction heading

The section title is "Who we are" and the introduction body follows it. I removed
the separate content heading because it repeated the title word for word.
Say if you want a different heading inside the section.

## Answers received

Recorded after the Gate A2 review. Everything below is applied or blocked as
stated.

| Question | Your answer | What I did |
| --- | --- | --- |
| Q1 platform count | 8 | The statistics pack now reads 8 scientific platforms. It stays a document until Q13 is answered |
| Q2 factories | No | No factory layer is added. The principle stays verbatim as written |
| Q3 departments | Department of AI-Powered Drug Discovery and Precision Medicine; Department of Smart Agriculture and Food System; Department of AI and Scientific Technology | Recorded here only. `departments` belongs to the organisation module, not About, so I did not create rows. See the note below |
| Q5 clean technology platform | Materia42 | The Clean Technology and Advanced Materials card now names Materia42™. The platform record itself still has to be created by a Super Admin in CPMS |
| Q9 four cards | Confirmed | The What we build section keeps the four cards |
| Q10 ModelGateway | Model registry platform | Recorded. The platform record has no tagline, so About shows the name only until a tagline is set in CPMS |
| Q11 office | Gagarawa-Gumel-Maigatari Road, Gumel, Nigeria | Added as one draft presence row, filed under `headquarters`, officially confirmed, not published |

### Note on departments

`departments` is used by the organisation module and by people records, not by the
About page itself. About shows branches in the organisation section. To create the
three departments, a Super Admin adds them in the CPMS organisation area; they
then become selectable on people records. Nothing in About needs to change.

### Still open

- Q13 statistics position. The call to action must stay last, so statistics need
  a slot before it.
- Q15 section title spelling: "Organisation" or "Organization".
- Q4, Q6, Q7, Q8: publishing platforms and branches, spelling convention, values
  wording, partner categories.
