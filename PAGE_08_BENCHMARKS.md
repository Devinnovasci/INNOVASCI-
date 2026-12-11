# PAGE 08 — BENCHMARKS (`/benchmarks`) — SINGLE MASTER PROMPT

Read `00_FOUNDATION.md` first. It is binding for the stack, brand tokens, navigation, conflict decisions, roles, workflow states and shared core tables. This prompt does not repeat them. Do not ask clarifying questions. This single prompt replaces the source's 28 sub-master prompts, its seven-phase plan and its Vercel + AWS notes (translated to Vercel + Supabase).

## 1. Role & goal

You are the principal full-stack engineer for InnovaSci AI Labs. Build **Benchmarks**: InnovaSci's scientific AI evaluation and benchmarking infrastructure, where AI models, scientific models, agents, workflows and scientific systems are measured, compared, validated and tracked. It is managed through the private **Benchmark Management System (BMS)**, a submodule of the Custom Platform Management System (CPMS) in `apps/admin`. The label is locked as "BENCHMARKS", never "AI BENCHMARKS" (future types include simulation, workflow, agent, experimental and computational benchmarks). Benchmarks is scientific evaluation infrastructure, not merely "model performance". Deliver migrations, RLS, BMS, public pages, metrics/leaderboard/comparison, the submission and evaluation pipeline integration, SEO, tests and a README.

## 2. Route(s) & nav

Nav label BENCHMARKS (position 11). Routes (lowercase, no trailing slash):
- `/benchmarks` (landing)
- `/benchmarks/explorer`, `/benchmarks/leaderboard`, `/benchmarks/methodology`, `/benchmarks/submit`
- `/benchmarks/lifesynthara/[benchmark-slug]`, `/benchmarks/agriintellix/[benchmark-slug]`, `/benchmarks/cross-domain/[benchmark-slug]` (detail; the first path segment is the domain slug, read from `benchmark_domains.slug`, so a fourth domain adds a route segment with no code change; implement as `/benchmarks/[domain]/[slug]`, validated against the DB).
Mega menu (dynamic): Overview · LIFE SCIENCES → LifeSynthara Benchmarks · AGRICULTURE & FOOD SYSTEMS → AgriIntelliX Benchmarks · CROSS-DOMAIN SCIENTIFIC AI (Scientific Reasoning, Multimodal Science, Scientific Agents, Scientific Workflow Intelligence) · BENCHMARK EXPLORER · LEADERBOARD · METHODOLOGY · SUBMIT / EVALUATE A MODEL. BMS is admin-only and not a public route.

## 3. Locked facts / boundaries

- **Benchmark ≠ engine.** A benchmark measures; an engine performs scientific work. LifeSynthara's engines (BioSignal, MolecuLoom, BioWeave, PhysiQ, TheraGuard, Clinova) are never re-described here. Each benchmark category links to its engine via `related_engine_id` → the Platforms-owned `platform_components` row (Platforms prompt: sub-components, shown only if a CMS row exists). Intended mapping, entered by Super Admin as data: BioSignal → Biology Benchmarks; MolecuLoom → Chemistry/Molecular; BioWeave → Protein; PhysiQ → Physics/Simulation; TheraGuard → ADMET/Safety; Clinova → Clinical/Precision Medicine. AgriIntelliX categories are as extensive as LifeSynthara's (never a smaller copy).
- **Lifecycle boundary (locked).** ModelForge builds, trains, fine-tunes and adapts models → Benchmarks evaluates, validates and compares → Model Registry versions and controls approved models → ModelGateway serves and integrates them (consumed by LifeSynthara and AgriIntelliX). Benchmarks NEVER trains or fine-tunes; ModelForge NEVER evaluates or scores.
- **No duplicate compute/data infrastructure.** ISCF provides compute for evaluation jobs (Benchmark → Evaluation Job → ISCF → CPU/GPU/HPC/Containers → Results). LabSynape provides optional experimental validation (AI Model → Computational Benchmark → Experimental Validation → LabSynape → Robotic Experiment → Experimental Data → Benchmark Result), only for benchmarks whose claims warrant it. LifeDataMesh (LifeSynthara) and AgriDataFabric (AgriIntelliX) provide benchmark datasets. All are references (foreign keys) into Platforms records, never re-implemented or re-described. Evaluation jobs run on ISCF, never on the web application's servers (Vercel or Supabase).
- Responsibility table to reflect in the Methodology page and ecosystem diagram: ModelForge = build/train/fine-tune/adapt; Benchmarks = evaluate and scientifically validate; Model Registry = version/control approved models; ModelGateway = serve/integrate; ISCF = compute execution; LifeDataMesh = life-science data fabric; AgriDataFabric = agriculture data fabric; LabSynape = physical/autonomous experimental execution; LifeSynthara = life-science discovery workflows; AgriIntelliX = agriculture/food-system workflows. Render only entities with published `platforms`/`platform_components` rows.
- **Data governance is mandatory.** Every dataset carries provenance, licensing, access level, version, quality notes, leakage-check status, decontamination status, privacy, security, usage restrictions and an audit trail. **Leakage/decontamination checks are mandatory before any result is published.** A score from a model with prior exposure to test data is scientifically meaningless and must never appear as a valid leaderboard entry.
- **Visibility/approval.** Every benchmark has a `benchmark_type` (Public, Internal, Private (partner/client), Research, Production (monitors a deployed model), Challenge, Experimental) and every result has a `result_visibility` (Public, Partner, Research, Internal, Confidential). They are independent and BOTH must authorize disclosure. Publication requires the full chain Researcher → Scientific Reviewer → Technical Reviewer → Super Admin, never a direct publish by a researcher.
- **No overall-score-only leaderboard.** Always show per-dimension breakdown (Overall, Biology, Chemistry, Agriculture, Reasoning, Multimodal, Agents, Robustness: stored as data, extensible). A bare "Model A = 87%" is forbidden: every score shows its metric identity, benchmark version and dataset version.
- Every result keeps reproducibility metadata: benchmark version, dataset version, evaluation code version, model version, metric version, evaluation environment, date.
- Benchmark-as-a-Service is an architectural readiness note only: type/visibility can change later (Internal → Public, Public → Partner) without a rebuild; do not build BaaS.
- Foundation decision 1: AI models/APIs are served via ModelGateway; IAI&ST is not involved. Decision 2: use Materia42/LabSynape for lab platforms; never MateriaX or Materon.OS.

## 4. Sections (`/benchmarks`), in locked order

| # | Section | Data source |
|---|---|---|
| 01 | HERO: "BENCHMARKS — Measuring the intelligence, reliability, and scientific performance of AI systems." plus supporting paragraph; CTAs "Explore Benchmarks", "View Leaderboard"; links "Submit a Model →", "Benchmark Methodology →" (sample copy, CMS-managed). Hero visual: domains → LifeSynthara / AgriIntelliX / Scientific AI → Model Evaluation → Models, Agents, Workflows, drawn from data | `page_sections` + `benchmark_domains` |
| 02 | BENCHMARK CATEGORIES: Life Sciences, Agriculture & Food Systems, Cross-Domain Scientific AI (cards with engine/platform cross-links, no duplicated engine text) | `benchmark_domains`, `benchmark_categories` |
| 03 | FEATURED BENCHMARKS | `benchmarks` where `featured` and publicly visible |
| 04 | BENCHMARK EXPLORER (search plus filters Domain, Task, Modality: Text, Sequence, Structure, Image, Tabular, Multimodal; Evaluation Type: Offline, Online, Agentic, End-to-End; table: Name, Domain, Task, Modality, Metric, Dataset, Version, Status; options from data) | `v_public_benchmarks` |
| 05 | LEADERBOARD (filters Domain, Category, Model Type; per-dimension tabs) | `v_public_leaderboard` |
| 06 | MODEL COMPARISON (select models; table plus chart per dimension from real results) | `v_public_results` |
| 07 | METHODOLOGY (teaser, link to `/benchmarks/methodology`) | `methodology_sections` |
| 08 | SUBMIT A MODEL (teaser, link to `/benchmarks/submit`) | `page_sections` |
| 09 | CTA | `page_sections` |

Category taxonomy seed (structure only, `benchmark_categories` rows):
- Life Sciences: Disease Biology, Target Identification, Target Validation, Biomarker Prediction, Multi-Omics Analysis, Protein Intelligence, Molecular Generation, Molecular Property Prediction, Molecular Optimization, Drug–Target Interaction, Binding/Affinity Prediction, ADMET/Safety, Pharmacokinetics, Pharmacology, Clinical Prediction, Precision Medicine, Drug Repurposing, Scientific Literature Reasoning, End-to-End Drug Discovery.
- Agriculture & Food Systems: Plant Biology, Crop Intelligence, Crop Disease Detection, Plant Phenotyping, Soil Intelligence, Soil Health Prediction, Crop Yield Prediction, Climate/Environmental Prediction, Agricultural Genomics, Plant Breeding Intelligence, Trait Prediction, Plant Biotechnology, Agricultural Molecular Design, Agricultural Bioinformatics, Pest/Pathogen Intelligence, Food Safety, Food Quality Prediction, Supply-Chain Intelligence, End-to-End Agricultural Decision Intelligence.
- Cross-Domain Scientific AI: Scientific Reasoning, Scientific Question Answering, Scientific Literature Understanding, Multimodal Scientific Intelligence, Scientific Code Generation, Scientific Agent Evaluation, Tool-Use Evaluation, Planning & Reasoning, Scientific Workflow Execution, Data Analysis, Hypothesis Generation, Experimental Planning, Scientific Decision-Making. (Rationale: a future model spanning biology, chemistry, agriculture and physics fits neither domain.)

Metric seed (structure only): Accuracy, Precision, Recall, F1, AUROC, AUPRC, RMSE, MAE, R², Correlation, Ranking Metrics, Calibration, Robustness, Uncertainty, Generalization, OOD Performance, Safety, Task-Specific Metrics; for generative models: Validity, Novelty, Uniqueness, Diversity, Property Optimization, Constraint Satisfaction, Scientific Validity.

Detail page `/benchmarks/[domain]/[slug]` sections: name, overview, scientific problem, domain, task definition, dataset, dataset provenance, data splits, evaluation protocol, metrics, baselines, leaderboard, results, limitations, reproducibility, version history, citation, related benchmarks, related engine/platform links.
Methodology page sections: Benchmark Design Principles, Dataset Construction, Data Leakage Prevention, Train/Test Separation, OOD Evaluation, Baseline Selection, Metrics, Statistical Testing, Reproducibility, Model Evaluation Protocol, Scientific Validation, Limitations (content in `methodology_sections`, approved text only).

## 5. Supabase DDL (BMS-owned)

```sql
-- supabase/migrations/0800_benchmarks.sql
create type public.benchmark_type as enum ('public','internal','private','research','production','challenge','experimental');
create type public.benchmark_status as enum ('draft','internal_testing','validated','published','deprecated','archived');
create type public.result_visibility as enum ('public','partner','research','internal','confidential');
create type public.dataset_kind as enum ('public','proprietary','experimental','synthetic','longitudinal','held_out','ood');
create type public.governance_status as enum ('not_run','in_progress','passed','failed');
create type public.eval_stage as enum ('security_validation','interface_validation','benchmark_selection','iscf_job','benchmark_runner','metrics_engine','quality_checks','human_review','results');
create type public.eval_state as enum ('queued','running','succeeded','failed','rejected');
create type public.evaluation_kind as enum ('offline','online','agentic','end_to_end');
create type public.modality as enum ('text','sequence','structure','image','tabular','multimodal');

create table public.benchmark_domains (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null,
  platform_id uuid references public.platforms(id),               -- LifeSynthara / AgriIntelliX; null for cross-domain
  description text, display_order int not null, is_visible boolean not null default true,
  status public.content_status not null default 'draft', archived_at timestamptz
);
create table public.benchmark_categories (
  id uuid primary key default gen_random_uuid(), domain_id uuid not null references public.benchmark_domains(id),
  slug text not null, name text not null, description text,
  related_engine_id uuid references public.platform_components(id),  -- engine link, never engine text
  display_order int not null default 0, status public.content_status not null default 'draft', archived_at timestamptz,
  unique (domain_id, slug)
);
create table public.datasets (
  id uuid primary key default gen_random_uuid(), name text not null, kind public.dataset_kind not null,
  version text not null, provenance text not null, licensing text not null, access_level text not null,
  privacy_notes text, security_notes text, usage_restrictions text, quality_notes text,
  leakage_check_status public.governance_status not null default 'not_run',
  decontamination_status public.governance_status not null default 'not_run',
  data_fabric_platform_id uuid references public.platform_components(id),   -- LifeDataMesh / AgriDataFabric rows if they exist
  data_fabric_platform_ref uuid references public.platforms(id),
  status public.content_status not null default 'draft',
  unique (name, version)
);
create table public.metrics (
  id uuid primary key default gen_random_uuid(), name text not null, metric_type text not null,
  version text not null default '1', description text, higher_is_better boolean not null default true,
  applicable_domain_ids uuid[] not null default '{}', status public.content_status not null default 'draft',
  unique (name, version)
);
create table public.evaluation_protocols (
  id uuid primary key default gen_random_uuid(), name text not null, description text,
  steps jsonb not null default '[]', statistical_testing_method text, status public.content_status not null default 'draft'
);
create table public.leaderboard_dimensions (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null,
  is_overall boolean not null default false, display_order int not null default 0
);  -- seed: Overall, Biology, Chemistry, Agriculture, Reasoning, Multimodal, Agents, Robustness
create table public.benchmarks (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.benchmark_domains(id),
  category_id uuid not null references public.benchmark_categories(id),
  slug text not null, name text not null, acronym text,
  benchmark_type public.benchmark_type not null,
  evaluation_kind public.evaluation_kind not null default 'offline',
  modality public.modality, task text,
  description text, scientific_problem text, task_definition text, methodology text, limitations text, citation text,
  dataset_id uuid references public.datasets(id), protocol_id uuid references public.evaluation_protocols(id),
  version text not null default '1.0',
  requires_experimental_validation boolean not null default false,
  related_platform_id uuid references public.platforms(id),
  featured boolean not null default false, display_order int not null default 0,
  status public.benchmark_status not null default 'draft',
  content_status public.content_status not null default 'draft',
  published_at timestamptz, is_demo boolean not null default false, archived_at timestamptz,
  seo_title text, seo_description text, og_image_id uuid references public.media_assets(id),
  created_at timestamptz not null default now(), created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(), updated_by uuid references public.profiles(id),
  unique (domain_id, slug)
);
create table public.benchmark_metrics (benchmark_id uuid references public.benchmarks(id) on delete cascade,
  metric_id uuid references public.metrics(id), is_primary boolean not null default false, primary key (benchmark_id, metric_id));
create table public.benchmark_dimensions (benchmark_id uuid references public.benchmarks(id) on delete cascade,
  dimension_id uuid references public.leaderboard_dimensions(id), primary key (benchmark_id, dimension_id));
create table public.benchmark_baselines (id uuid primary key default gen_random_uuid(),
  benchmark_id uuid not null references public.benchmarks(id) on delete cascade, label text not null, description text, score numeric, metric_id uuid references public.metrics(id));
create table public.benchmark_versions (id uuid primary key default gen_random_uuid(),
  benchmark_id uuid not null references public.benchmarks(id) on delete cascade, version text not null, changelog text, released_at timestamptz, unique (benchmark_id, version));
create table public.benchmark_related (benchmark_id uuid references public.benchmarks(id) on delete cascade,
  related_id uuid references public.benchmarks(id) on delete cascade, primary key (benchmark_id, related_id), check (benchmark_id <> related_id));
create table public.methodology_sections (id uuid primary key default gen_random_uuid(), slug text unique not null, title text not null,
  body jsonb, display_order int not null default 0, status public.content_status not null default 'draft');

create table public.model_submissions (
  id uuid primary key default gen_random_uuid(),
  model_name text not null, model_version text not null, developer text not null, model_type text not null,
  api_endpoint text check (api_endpoint is null or api_endpoint ~ '^https://'),
  artifact_path text,                                   -- private-documents Storage path
  license text, domain_ids uuid[] not null default '{}', capabilities text,
  contact_email text not null, consent_given boolean not null default false,
  status text not null default 'received' check (status in ('received','security_failed','accepted','rejected','withdrawn')),
  submitted_at timestamptz not null default now(),
  check (api_endpoint is not null or artifact_path is not null)
);
create table public.submission_benchmarks (submission_id uuid references public.model_submissions(id) on delete cascade,
  benchmark_id uuid references public.benchmarks(id), primary key (submission_id, benchmark_id));
create table public.evaluation_jobs (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.model_submissions(id) on delete cascade,
  benchmark_id uuid not null references public.benchmarks(id),
  iscf_job_reference text, stage public.eval_stage not null default 'security_validation',
  state public.eval_state not null default 'queued', stage_log jsonb not null default '[]',
  started_at timestamptz, finished_at timestamptz
);
create index evaluation_jobs_state_idx on public.evaluation_jobs(state, stage);
create table public.benchmark_results (
  id uuid primary key default gen_random_uuid(),
  benchmark_id uuid not null references public.benchmarks(id),
  submission_id uuid not null references public.model_submissions(id),
  evaluation_job_id uuid references public.evaluation_jobs(id),
  metric_id uuid not null references public.metrics(id),
  score numeric not null, confidence_interval jsonb,
  benchmark_version text not null, dataset_version text not null, evaluation_code_version text not null,
  model_version text not null, metric_version text not null, evaluation_environment text not null,
  evaluated_on date not null,
  model_leakage_check public.governance_status not null default 'not_run',   -- model had no exposure to test data
  experimental_validation_ref text,                                          -- LabSynape record reference, if applicable
  result_visibility public.result_visibility not null default 'internal',
  status public.content_status not null default 'draft', published_at timestamptz,
  unique (benchmark_id, submission_id, metric_id, benchmark_version)
);
create index results_board_idx on public.benchmark_results(benchmark_id, metric_id, score desc) where status='published';

create table public.benchmark_reviewer_scopes (       -- PBAC scopes on top of the three app_role values; NOT extra roles
  user_id uuid references public.profiles(id) on delete cascade,
  scope text not null check (scope in ('researcher','scientific_reviewer','technical_reviewer','confidential_access')),
  primary key (user_id, scope)
);
create table public.benchmark_views (benchmark_id uuid references public.benchmarks(id) on delete cascade,
  day date not null default current_date, views int not null default 0, primary key (benchmark_id, day));
```
Approval rows reuse `publish_approvals` (`content_type` in `benchmark`, `benchmark_result`; required_signoff_role in `scientific_reviewer`, `technical_reviewer`, `super_admin`).

Triggers and views:
- `benchmark_publish_guard()`: a benchmark may be `published` only if its dataset has `leakage_check_status='passed'` AND `decontamination_status='passed'`, `benchmark_type` is not `internal`/`private`/`experimental` for public exposure, a primary metric exists, `protocol_id` is set, and three approvals exist in order (scientific reviewer → technical reviewer → super admin) from distinct users, none of whom is the creating Researcher. A benchmark with `requires_experimental_validation` needs a LabSynape reference on its results.
- `result_publish_guard()`: `published` only if `model_leakage_check='passed'`, the benchmark's dataset checks passed, all version metadata is non-null, the same approval chain is complete, and `result_visibility='public'` when the parent benchmark is public. Scores in `published` state are immutable (corrections create a new row; the old row is deprecated through status).
- `benchmark_dimension_guard()`: a leaderboard can only be generated with at least one dimension besides `is_overall`.
- Public views (security invoker): `v_public_benchmarks`, `v_public_results` (joins metric name/version, benchmark and dataset versions), `v_public_leaderboard(dimension, domain, category, model_type)` returning rank per dimension via `dense_rank()` over `v_public_results`; there is no view that returns an overall score without its dimension rows.
- Seed (structure only, all `draft`): domains (three, `platform_id` filled by Super Admin), categories, dimensions, metrics and methodology section shells. No benchmarks, datasets, models, submissions or scores.

## 6. RLS

RLS on every table. Representative policies:
```sql
create policy bm_public on public.benchmarks for select to anon, authenticated using (
  status='published' and content_status='published' and benchmark_type='public'
  and archived_at is null and not is_demo);
create policy res_public on public.benchmark_results for select to anon, authenticated using (
  status='published' and result_visibility='public' and model_leakage_check='passed'
  and exists (select 1 from public.benchmarks b where b.id=benchmark_id and b.status='published' and b.benchmark_type='public'));
create policy res_restricted on public.benchmark_results for select to authenticated using (
  result_visibility in ('internal','confidential') and public.has_bench_scope('confidential_access')
  or (result_visibility in ('partner','research') and public.is_admin()));
create policy sub_none_public on public.model_submissions for select to authenticated using (public.is_admin());
```
- `public.has_bench_scope(text)` is SECURITY DEFINER with `set search_path = ''`. Internal and Confidential results require the explicit `confidential_access` scope regardless of app_role, Super Admin included (Super Admin can grant it).
- `model_submissions` and `evaluation_jobs`: no anon access; inserts only through the `submit-model` Edge Function. Submitters see no one else's data. `benchmark_views`: service role only.
- Role mapping: **Content Admin** may edit descriptive text, SEO and media as drafts; **System Admin** operates evaluation infrastructure config, queue health, ISCF adapter and storage, but cannot approve, publish or edit scientific content; **Super Admin** performs the final approval and publishes, and manages scopes. Reviewer scopes are PBAC grants (`researcher`, `scientific_reviewer`, `technical_reviewer`) held by existing role users; a `researcher` scope can never approve, and the same user cannot sign two stages of one item. Enforced in the `publish_approvals` update trigger.

## 7. Admin module (BMS, CPMS submodule in `apps/admin`)

Benchmark Registry · Categories · Domains · Benchmark Types · Tasks · Datasets (with governance checklist) · Metrics · Evaluation Protocols · Baselines · Model Submissions · Evaluation Jobs (stage timeline) · Results · Leaderboards · Model Comparisons · Versions · Methodology · Visibility · Publication · SEO · Media · Analytics (total and active benchmarks, models evaluated, evaluation runs, domains, average scores, benchmark usage, most evaluated models, leaderboard changes, evaluation trends, all computed from tables).
- Super Admin: create/edit/duplicate/archive/publish/unpublish benchmarks, create categories/datasets/metrics/protocols, approve models, trigger evaluation runs, approve results, publish leaderboards, feature, order, SEO, visibility, add a fourth domain or a new metric or dataset kind with zero code change.
- Researcher scope: draft benchmarks and request review. Scientific Reviewer, Technical Reviewer: approve in sequence with required comments.
- Status lifecycle: DRAFT → INTERNAL TESTING → VALIDATED → PUBLISHED → DEPRECATED → ARCHIVED, with transitions gated by the guards above.

## 8. Public components & behaviors

`<DomainCards>` (with platform and engine links), `<BenchmarkExplorer>` (URL params, server RPC `search_benchmarks`, options from data), `<BenchmarkDetail>`, `<ScoreCell>` (always renders score + metric + versions in a tooltip/detail row), `<Leaderboard>` (dimension tabs, no overall-only view), `<ModelComparison>` (table + accessible chart with a data table alternative), `<MethodologyPage>`, `<SubmitModelForm>` (fields: model name, version, developer, model type, API endpoint or artifact upload, license, domain, capabilities, select benchmarks, consent; Turnstile; a status lookup by private token), `<EcosystemDiagram>` (SVG from published `platforms`). Empty states: "No benchmarks published yet" per category, "No evaluated models yet" on the leaderboard, comparison with fewer than two models shows guidance. Never render placeholder scores.

## 9. Edge Functions / server logic

- `submit-model`: validates input, stores artifacts in private Storage with MIME/size limits, creates `model_submissions` and `evaluation_jobs`.
- `security-validate-submission`: malware scan of artifacts, endpoint allow/deny checks (HTTPS, no private IP ranges, SSRF guard); failure sets `security_failed` and no job reaches ISCF.
- `dispatch-evaluation`: for each job, moves through the recorded stages (security → interface validation → benchmark selection → ISCF job → benchmark runner → metrics engine → quality checks → human review if required → results) and writes `stage_log`. The ISCF call goes through an adapter configured by `ISCF_API_URL` and `ISCF_SIGNING_SECRET` (server-only env). Do not invent an ISCF API: implement the adapter as an interface with a documented contract and a disabled-by-default stub; evaluation runs only on ISCF.
- `evaluation-callback`: HMAC-verified webhook from ISCF writes metrics to draft `benchmark_results` (visibility `internal`, status `draft`); the metrics engine only computes registered metrics; leakage check results are recorded before any review step.
- `revalidate-benchmarks`, `search_benchmarks` RPC, leaderboard views, pg_cron `refresh_leaderboard_cache`.
- Route Handler `/api/track-view` (no personal data).

## 10. SEO + JSON-LD

Per-benchmark SEO fields in BMS (title, description, canonical, OG image, citation). Landing: `CollectionPage` + `ItemList`. Benchmark detail: `Dataset`/`WebPage` JSON-LD only with real fields from the record (name, description, version, license from the dataset, `citation`); `BreadcrumbList`. No `AggregateRating`, no invented scores in structured data. Leaderboard/explorer routes are indexable only when published public data exists, else `noindex`. Sitemap lists published public benchmarks and the static routes.

## 11. Security / compliance

MFA for admins; RLS on every table; private Storage for submitted artifacts; SSRF-safe endpoint handling; evaluation sandbox only on ISCF; submitter email never public; signed URLs short TTL; audit log on every approval, publish, visibility change and score correction; rate limits and Turnstile on submission; confidential results restricted by scope; retention job for rejected submissions.

## 12. No-fabrication / empty states

Never invent benchmark scores, leaderboard rankings, model submissions, datasets or evaluation results. Only data that went through the real evaluation pipeline and the approval chain may appear. Seed is taxonomy only. Illustrative tables in the source ("Model A 91.4", etc.) are layout examples, never data. Empty categories show an honest message.

## 13. Acceptance checklist

- [ ] `/benchmarks` renders the nine sections in locked order from BMS data; three domains with correct engine/platform links and no copied engine text.
- [ ] Publishing a benchmark or result fails if dataset leakage/decontamination or model leakage checks are not `passed` (pgTAP).
- [ ] The approval chain Researcher → Scientific Reviewer → Technical Reviewer → Super Admin is enforced; a researcher cannot self-approve; one user cannot sign two stages.
- [ ] A result renders publicly only when benchmark type and result visibility both authorize; Internal/Confidential results require the `confidential_access` scope even for Super Admin.
- [ ] The leaderboard always shows per-dimension breakdown; no overall-only view exists in the DB or UI.
- [ ] Every displayed score shows metric, benchmark version, dataset version and environment/date; model comparison uses real results only.
- [ ] Evaluation jobs record every stage and run via the ISCF adapter, never on web/Supabase compute.
- [ ] ModelForge never appears to evaluate; Benchmarks never appears to train; Model Registry/ModelGateway roles are stated correctly.
- [ ] A fourth domain, a new metric and a new dataset kind can be added from BMS with no code change.
- [ ] Anon cannot read drafts, submissions, jobs, restricted results or demo rows.
- [ ] Lighthouse ≥ 90 and a11y ≥ 95.

## 14. Anti-patterns (do not do)

- Do not re-describe LifeSynthara or AgriIntelliX engines inside categories; link via `related_engine_id`.
- Do not let Benchmarks train/fine-tune or ModelForge evaluate/score.
- Do not publish a result without leakage checks, the full approval chain, and authorizing type and visibility.
- Do not show an overall-only leaderboard or a score without its metric and versions.
- Do not run evaluation on Vercel or Supabase compute; do not re-implement ISCF, LabSynape, LifeDataMesh or AgriDataFabric.
- Do not hard-code domains, categories, filter options, dimensions or hero copy.
- Do not fabricate scores, models, rankings or submissions; do not add extra app roles for reviewers (use scopes).
- Do not use the service role in public render paths, and do not skip RLS.
