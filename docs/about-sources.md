# About sources register

Every repo-sourced fact used in About content. Format: fact, exact file and line,
and whether it is a published record or draft/spec text.

Legend for status: `draft record` = seeded row with `status = 'draft'` in the local
database. `spec` = text in a master-prompt or design document, not a database row.
`published record` = none exist yet for About sources; every seeded platform and
branch is draft.

## Owner-approved text (not repo-sourced)

Mission, Vision and Governing Principle come from the owner brief for this task.
They are stored verbatim. No repo file is the source of truth for them.

## Platforms

All platform rows: `supabase/seed.sql` (insert at line 13), all `status = 'draft'`.

| Fact | Source | Status |
| --- | --- | --- |
| LifeSynthara™ exists, category Scientific & Discovery, tagline "AI-Powered Computational Life Sciences, Therapeutic Discovery & Precision Medicine Platform" | `supabase/seed.sql:16-21` | draft record |
| LifeSynthara role: therapeutic and computational life-science discovery; focus areas Drug Discovery, Molecular Design, Protein Engineering, Computational Biology, Precision Medicine, Scientific AI, Therapeutic Research | `PAGE_03_PLATFORMS.pdf` p.3, lines 43-45 of extracted text | spec |
| AgriIntelliX™ exists, category Scientific & Discovery, tagline "AI-Powered Computational Agriculture, Plant Biotechnology & Sustainable Food Systems Platform" | `supabase/seed.sql:22-27` | draft record |
| AgriIntelliX role: computational agriculture and food-system intelligence; focus areas Crop Intelligence, Plant Science, Agricultural Biotechnology, Seed/Crop Research, Soil & Plant Intelligence, Food Systems, Agricultural Decision Intelligence | `PAGE_03_PLATFORMS.pdf` lines 46-48 | spec |
| ISCF full name "InnovaSci Scientific Compute Fabric", category Compute, Orchestration & Lab Automation | `supabase/seed.sql:28-32` | draft record |
| ISCF role: scientific compute infrastructure and orchestration; provisions compute for ModelForge, LifeSynthara, AgriIntelliX, LabSynape, Virtual Labs | `PAGE_03_PLATFORMS.pdf` lines 49-52 | spec |
| LabSynape exists, category Compute, Orchestration & Lab Automation, tagline "Autonomous Laboratory Orchestration & Experimental Execution Platform" | `supabase/seed.sql:33-38` | draft record |
| LabSynape role: autonomous physical laboratory orchestration | `PAGE_03_PLATFORMS.pdf` lines 53-55 | spec |
| ModelForge™ exists, category AI Model & Developer, tagline "AI Model Development, Training & Adaptation Platform" | `supabase/seed.sql:39-44` | draft record |
| ModelForge role: model development, training, fine-tuning and adaptation; never owns GPU infrastructure | `PAGE_03_PLATFORMS.pdf` lines 56-60 | spec |
| ModelGateway™ exists, category AI Model & Developer, no tagline | `supabase/seed.sql:45-49` | draft record |
| ModelGateway role: model serving, routing, APIs, access and commercialization | `PAGE_03_PLATFORMS.pdf` lines 61-64 | spec |
| InnovaSci Virtual Labs™ exists, category Scientific Simulation & Virtual Lab, tagline "Virtual Laboratory, Scientific Simulation & Computational Experimentation Platform" | `supabase/seed.sql:50-55` | draft record |
| Virtual Labs role: virtual and simulated laboratory and scientific experimentation; serves Education (ISOU, ISOA), Research (IIR&D) and external users | `PAGE_03_PLATFORMS.pdf` lines 65-70 | spec |
| ModelForge and ModelGateway are standalone platforms, never features of LifeSynthara or AgriIntelliX | `PAGE_03_PLATFORMS.pdf` lines 74-80; `AGENTS.md` Platforms section | spec |
| Platform categories are a single source of truth in `platform_categories` | `supabase/seed.sql:5-11`; `PAGE_03_PLATFORMS.pdf` line 87 | draft records |

## Branches

All branch rows: `supabase/seed.sql` (insert at line 273), all `status = 'draft'`.

| Fact | Source | Status |
| --- | --- | --- |
| Categories: EDUCATION ("Build knowledge. Develop scientific talent."), RESEARCH & DEVELOPMENT ("Discover. Research. Validate. Innovate."), TECHNOLOGY & COMMERCIALIZATION ("Transform innovation into real-world technologies and products.") | `supabase/seed.sql:266-271` | draft records |
| InnovaSci Open University (ISOU), Education, external, launching soon | `supabase/seed.sql:278-281`; `BRANCH_05_OPEN_UNIVERSITY.md:6-8` | draft record + spec |
| InnovaSci Open Academy (ISOA), Education, external, launching soon | `supabase/seed.sql:283-286`; `BRANCH_06_OPEN_ACADEMY.md:6-9` | draft record + spec |
| InnovaSci Institute of Research & Development (IIR&D), Research & Development, internal `/research/iird`, live | `supabase/seed.sql:288-292` | draft record |
| InnovaSci AI & Scientific Technologies (IAI&ST), Technology & Commercialization, internal, live; commercializes advanced-materials products only | `supabase/seed.sql:294-298`; `PAGE_02_ABOUT.pdf` line 84-88 | draft record + spec |
| InnovaSci Pharmaceuticals (IP), Technology & Commercialization, internal, live | `supabase/seed.sql:300-303` | draft record |
| InnovaSci Smart Agriculture & Food Safety (ISA&FS), Technology & Commercialization, internal, live | `supabase/seed.sql:305-309` | draft record |
| Internal branches are live; external branches default to launching soon | `supabase/seed.sql:312-314`; `AGENTS.md` Branch sub-sites | draft records |

## Organization structure used by the Governing Principle

| Fact | Source | Status |
| --- | --- | --- |
| `departments` table exists for research departments | `supabase/migrations/0520_rms_core.sql` (research core) | schema only, 0 rows |
| `laboratories` table exists and belongs to a department | `supabase/migrations/0520_rms_core.sql:171-187` | schema only, 0 rows |
| People and leadership groups exist as About tables | `supabase/migrations/0804_about.sql:100-120` | schema only, 0 rows |
| No factories, manufacturing or production concept exists anywhere in the repo | repo-wide search for "factor", "factory", "factories" | absent |

## Story stages

| Fact | Source | Status |
| --- | --- | --- |
| Five confirmed stages: Foundation; Early Research; Platform Development (LifeSynthara, AgriIntelliX); Infrastructure (ISCF, LabSynape, ModelForge, ModelGateway); Expansion (Education, Research, Technology Commercialization) | `supabase/seed.sql:766-779`; confirmed by owner | draft records, no dates |
| Story rows need no `event_date` to publish; only `kind = 'milestone'` does | `supabase/migrations/0804_about.sql:254-255` | schema rule |

## Brand and identity

| Fact | Source | Status |
| --- | --- | --- |
| Brand name INNOVASCI / InnovaSci | `apps/web/lib/site.ts:1`; `supabase/migrations/0820_brand_name.sql` | published constant |
| Legal name INNOVASCI LIMITED | owner FACTS | owner-approved |
| Tagline "Intelligence for Life, Innovation for Tomorrow" | owner FACTS | owner-approved |
| Mission, Vision, Governing Principle | owner brief | owner-approved, verbatim |

## Content rule for repo text

Platform and branch text in public About content is rewritten in our own words
from the rows above. No numbers, clients, results, capabilities or integrations are
added. Where the repo gives no description (ModelGateway tagline, ISOA), the name
only is used.

## Content written in Phase 4

All Phase 4 prose is new, written from the owner FACTS and the repo records above.
No sentence is copied from the repo, and no claim is added.

| Content | Source of every fact in it |
| --- | --- |
| Hero eyebrow "AI-Powered Research and Development" | Owner FACTS: AI-powered research and development |
| Hero heading (tagline) | Owner FACTS: tagline, verbatim |
| Hero statement | Owner FACTS: AI methods, three domains, own platforms |
| Hero visual steps Education, Research, Technology, Commercialisation, Impact | `supabase/seed.sql` story stages (Expansion lists Education, Research, Technology Commercialization); Education branch in `branches` |
| Company introduction body and long body | Owner FACTS: enterprise, three domains, method list, own platforms and pipelines, commercialisation of products and platforms |
| What We Build, Biotechnology card | Owner FACTS: AI-Powered Drug Discovery; LifeSynthara from `supabase/seed.sql:16` |
| What We Build, Agritechnology card | Owner FACTS: seed development, cross-breeding, biological crop protection and nutrition; AgriIntelliX from `supabase/seed.sql:22` |
| What We Build, Clean Technology and Advanced Materials card | Owner FACTS: photovoltaic materials R&D, energy storage R&D. No platform is named because no platform record covers it |
| What We Build, Commercialisation card | Owner FACTS: commercialisation of products and platforms; `/branches` route exists |
| Closing call to action | Routes `/contact` and `/collaborations`, both verified 200 |
| Statistics pack (not inserted) | Owner FACTS: 3 domains, 7 programmes. Platform count left out because the repo has 7 rows and the owner names 6 |
| Organisation subtitle | Owner-approved Governing Principle, verbatim |

Routes checked for every link in this content: `/platforms`, `/research`,
`/collaborations`, `/contact`, `/media-insights`, `/branches`. All return 200 in the
local production build.

## Follow-up answers (owner, Gate A2)

| Fact | Source | Status |
| --- | --- | --- |
| Materia42™ is the materials-discovery platform for clean technology and advanced materials | Owner answer; `BRANCH_01_IIRD.md:99` ("Materials Discovery R&D (Solar PV, High-Performance Battery, Sensor Instrument Materials)"); `BRANCH_04_IAIST.md:43` ("Materia42™ (materials discovery R&D)") | spec, not a database row. Needs a `platforms` row |
| The company has 8 scientific platforms | Owner answer. The database holds 7 rows; Materia42 is the eighth and is not seeded | owner fact |
| ModelGateway is the model registry platform | Owner answer. The repo gives ModelGateway no tagline (`supabase/seed.sql:45-49`) | owner fact, not yet in a record |
| Office: Gagarawa-Gumel-Maigatari Road, Gumel, Nigeria | Owner answer | draft `about_presence` row from `0822_about_content_followup.sql` |
| Departments: AI-Powered Drug Discovery and Precision Medicine; Smart Agriculture and Food System; AI and Scientific Technology | Owner answer | not created. `departments` is outside About scope |
