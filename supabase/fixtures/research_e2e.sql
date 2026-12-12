-- Test/e2e fixture ONLY. Never loaded by supabase db reset or production seed.
-- Creates illustrative RMS rows and publishes the Research hub so the locked
-- sections, filters, impact counters and platform links can be exercised.

delete from public.research_hub_content;
delete from public.laboratory_platforms;
delete from public.publication_authors;
delete from public.publications;
delete from public.researchers;
delete from public.scientific_resources;
delete from public.research_technologies;
delete from public.patents_ip;
delete from public.partnerships;
delete from public.research_projects;
delete from public.research_programs;
delete from public.research_areas;
delete from public.laboratories;
delete from public.departments;

insert into public.departments
  (slug, name, acronym, overview, research_vision, research_strategy,
   scientific_domains, infrastructure, display_order, status)
values
  (
    'ai-powered-drug-discovery-precision-medicine',
    'Department of AI-Powered Drug Discovery & Precision Medicine',
    'DADPM',
    'Computational and experimental teams working from molecular design through translational evidence.',
    'A therapeutic discovery engine that connects generative design, autonomous experimentation and clinical translation.',
    'Combine LifeSynthara computational discovery with wet-lab validation and ModelGateway-served models.',
    array['Therapeutic discovery', 'Precision medicine', 'Molecular design'],
    'Dry and wet autonomous laboratories connected to shared compute and model services.',
    1, 'published'
  ),
  (
    'smart-agriculture-food-systems',
    'Department of Smart Agriculture & Food Systems',
    'DSAFS',
    'Research across crop intelligence, plant biotechnology and resilient food systems.',
    'Agriculture that is more predictive, resilient and resource-efficient.',
    'Pair AgriIntelliX computational design with greenhouse and field validation.',
    array['Crop intelligence', 'Plant biotechnology', 'Food systems'],
    'Dry and wet autonomous laboratories with greenhouse and field validation pathways.',
    2, 'published'
  ),
  (
    'ai-scientific-technology',
    'Department of AI & Scientific Technology',
    'DAIST',
    'The shared scientific AI department: models, autonomous laboratory orchestration and research software.',
    'Scientific AI that is reproducible, governed and useful across every research domain.',
    'Develop and evaluate models with ModelForge, serve them through ModelGateway and orchestrate experiments with LabSynape.',
    array['Scientific AI', 'Model development', 'Autonomous laboratories'],
    'AI Laboratory using shared compute, model development and model serving platforms.',
    3, 'published'
  );

insert into public.research_areas (department_id, slug, name, description, display_order, status)
select d.id, v.slug, v.name, v.description, v.ord, 'published'
from public.departments d
join (values
  ('ai-powered-drug-discovery-precision-medicine', 'computational-therapeutics', 'Computational therapeutics', 'Generative and physics-aware therapeutic design.', 1),
  ('ai-powered-drug-discovery-precision-medicine', 'molecular-design', 'Molecular design', 'Molecule and protein design and optimisation.', 2),
  ('ai-powered-drug-discovery-precision-medicine', 'clinical-translation', 'Clinical translation', 'Evidence generation for translational decisions.', 3),
  ('smart-agriculture-food-systems', 'crop-intelligence', 'Crop intelligence', 'Predictive crop and trait models.', 1),
  ('smart-agriculture-food-systems', 'plant-biotechnology', 'Plant biotechnology', 'Plant trait and seed development research.', 2),
  ('smart-agriculture-food-systems', 'food-systems', 'Food systems', 'Sustainable food system resilience.', 3),
  ('ai-scientific-technology', 'scientific-ai', 'Scientific AI', 'Models and methods for scientific reasoning.', 1),
  ('ai-scientific-technology', 'model-development', 'Model development', 'Training, adaptation and evaluation.', 2),
  ('ai-scientific-technology', 'autonomous-laboratories', 'Autonomous laboratories', 'Orchestration of instruments and experiments.', 3)
) as v(dept_slug, slug, name, description, ord) on v.dept_slug = d.slug
on conflict (department_id, slug) do nothing;

insert into public.laboratories
  (department_id, slug, name, domain_group, overview, capabilities, display_order, status)
select d.id, v.slug, v.name, v.domain_group, v.overview, v.capabilities, v.ord, 'published'
from public.departments d
join (values
  ('ai-powered-drug-discovery-precision-medicine', 'lifesynthara-dry-laboratory', 'LifeSynthara Dry Laboratory', 'Life Sciences', 'Computational therapeutic discovery laboratory.', array['Molecular design', 'Generative models', 'In-silico validation'], 1),
  ('ai-powered-drug-discovery-precision-medicine', 'lifesynthara-wet-autonomous-laboratory', 'LifeSynthara Wet Autonomous Laboratory', 'Life Sciences', 'Autonomous wet-lab validation laboratory.', array['Assay automation', 'Robotic workflows', 'Experimental validation'], 2),
  ('smart-agriculture-food-systems', 'agriintellix-dry-laboratory', 'AgriIntelliX Dry Laboratory', 'Agriculture & Food Systems', 'Computational crop and plant science laboratory.', array['Crop models', 'Trait prediction', 'Simulation'], 1),
  ('smart-agriculture-food-systems', 'agriintellix-wet-autonomous-laboratory', 'AgriIntelliX Wet Autonomous Laboratory', 'Agriculture & Food Systems', 'Autonomous greenhouse and field validation laboratory.', array['Greenhouse validation', 'Field validation', 'Phenotyping'], 2),
  ('ai-scientific-technology', 'ai-laboratory', 'AI Laboratory', 'AI & Scientific Technology', 'Shared research environment for scientific AI and autonomous experimentation.', array['Model training', 'Model evaluation', 'Laboratory orchestration'], 1)
) as v(dept_slug, slug, name, domain_group, overview, capabilities, ord) on v.dept_slug = d.slug
on conflict (slug) do nothing;

update public.laboratories l
set platform_id = p.id
from public.platforms p
where (l.slug, p.slug) in (
  ('lifesynthara-dry-laboratory', 'lifesynthara'),
  ('lifesynthara-wet-autonomous-laboratory', 'labsynape'),
  ('agriintellix-dry-laboratory', 'agriintellix'),
  ('agriintellix-wet-autonomous-laboratory', 'labsynape')
);

insert into public.laboratory_platforms (laboratory_id, platform_id, display_order, status)
select l.id, p.id, v.ord, 'published'
from (values
  ('lifesynthara-dry-laboratory', 'lifesynthara', 1),
  ('lifesynthara-wet-autonomous-laboratory', 'labsynape', 1),
  ('agriintellix-dry-laboratory', 'agriintellix', 1),
  ('agriintellix-wet-autonomous-laboratory', 'labsynape', 1),
  ('ai-laboratory', 'modelforge', 1),
  ('ai-laboratory', 'modelgateway', 2)
) as v(lab_slug, platform_slug, ord)
join public.laboratories l on l.slug = v.lab_slug
join public.platforms p on p.slug = v.platform_slug
on conflict (laboratory_id, platform_id) do nothing;

insert into public.research_programs
  (department_id, slug, name, summary, objectives, featured, display_order, status)
select d.id, v.slug, v.name, v.summary, v.objectives, v.featured, v.ord, 'published'
from public.departments d
join (values
  ('ai-powered-drug-discovery-precision-medicine', 'precision-therapeutics-program', 'Precision Therapeutics Program', 'Connects computational design to translational evidence.', array['Discover candidate therapeutics', 'Validate in autonomous laboratories'], true, 1),
  ('smart-agriculture-food-systems', 'resilient-crops-program', 'Resilient Crops Program', 'Develops predictive crop and trait research.', array['Model crop resilience', 'Validate greenhouse and field performance'], true, 2),
  ('ai-scientific-technology', 'scientific-ai-program', 'Scientific AI Program', 'Builds governed models and autonomous laboratory methods.', array['Develop scientific models', 'Evaluate and serve models safely'], true, 3)
) as v(dept_slug, slug, name, summary, objectives, featured, ord) on v.dept_slug = d.slug
on conflict (slug) do nothing;

insert into public.research_projects
  (department_id, program_id, laboratory_id, slug, name, summary, state,
   collaborative, translational, flagship, started_on, completed_on, display_order, status)
select d.id, p.id, l.id, v.slug, v.name, v.summary,
  v.state::public.research_project_state, v.collaborative, v.translational,
  v.flagship, v.started_on::date, v.completed_on::date, v.ord, 'published'
from (values
  ('ai-powered-drug-discovery-precision-medicine', 'precision-therapeutics-program', 'lifesynthara-dry-laboratory', 'lead-optimization-project', 'Lead Optimization Project', 'Computational lead optimisation with autonomous validation.', 'active', true, true, true, '2025-01-15', null, 1),
  ('ai-powered-drug-discovery-precision-medicine', 'precision-therapeutics-program', 'lifesynthara-wet-autonomous-laboratory', 'autonomous-assay-project', 'Autonomous Assay Project', 'Autonomous wet-lab assay validation.', 'validation', false, true, false, '2025-03-01', null, 2),
  ('smart-agriculture-food-systems', 'resilient-crops-program', 'agriintellix-dry-laboratory', 'crop-resilience-project', 'Crop Resilience Project', 'Predictive crop resilience research.', 'active', true, false, false, '2025-02-10', null, 3),
  ('ai-scientific-technology', 'scientific-ai-program', 'ai-laboratory', 'foundation-model-project', 'Scientific Foundation Model Project', 'Model development and evaluation for scientific reasoning.', 'completed', false, false, true, '2024-05-01', '2025-06-30', 4),
  ('ai-powered-drug-discovery-precision-medicine', 'precision-therapeutics-program', 'lifesynthara-dry-laboratory', 'translational-discovery-project', 'Translational Discovery Project', 'Completed discovery study.', 'completed', true, true, false, '2024-01-10', '2024-12-20', 5)
) as v(dept_slug, program_slug, lab_slug, slug, name, summary, state, collaborative, translational, flagship, started_on, completed_on, ord)
join public.departments d on d.slug = v.dept_slug
join public.research_programs p on p.slug = v.program_slug
join public.laboratories l on l.slug = v.lab_slug
on conflict (slug) do nothing;

insert into public.researchers
  (department_id, laboratory_id, slug, name, role_title, researcher_kind, bio,
   orcid, external_links, consent_public, display_order, status)
select d.id, l.id, v.slug, v.name, v.role_title,
  v.kind::public.researcher_kind, v.bio, v.orcid,
  jsonb_build_object('website', v.website), true, v.ord, 'published'
from (values
  ('ai-powered-drug-discovery-precision-medicine', 'lifesynthara-dry-laboratory', 'amara-okafor', 'Dr. Amara Okafor', 'Research Lead, Computational Therapeutics', 'research_leadership', 'Leads computational therapeutic discovery.', '0000-0002-1825-0097', 'https://example.org/amara-okafor', 1),
  ('ai-powered-drug-discovery-precision-medicine', 'lifesynthara-wet-autonomous-laboratory', 'lucas-moreau', 'Dr. Lucas Moreau', 'Laboratory Scientist', 'laboratory_scientist', 'Runs autonomous wet-lab validation.', null, null, 2),
  ('smart-agriculture-food-systems', 'agriintellix-dry-laboratory', 'priya-nair', 'Dr. Priya Nair', 'Computational Crop Scientist', 'computational_scientist', 'Develops predictive crop models.', null, null, 3),
  ('smart-agriculture-food-systems', 'agriintellix-wet-autonomous-laboratory', 'daniel-mensah', 'Dr. Daniel Mensah', 'Field Research Scientist', 'scientist', 'Leads greenhouse and field validation.', null, null, 4),
  ('ai-scientific-technology', 'ai-laboratory', 'sofia-almeida', 'Dr. Sofia Almeida', 'AI Research Lead', 'ai_researcher', 'Leads scientific model development.', null, null, 5),
  ('ai-scientific-technology', 'ai-laboratory', 'kenji-sato', 'Kenji Sato', 'Research Engineer', 'research_engineer', 'Builds model serving and laboratory orchestration tooling.', null, null, 6)
) as v(dept_slug, lab_slug, slug, name, role_title, kind, bio, orcid, website, ord)
join public.departments d on d.slug = v.dept_slug
join public.laboratories l on l.slug = v.lab_slug
on conflict (slug) do nothing;

insert into public.publications
  (department_id, laboratory_id, research_area_id, slug, title, abstract,
   publication_type, published_year, doi, url, published_at, display_order, status)
select d.id, l.id, a.id, v.slug, v.title, v.abstract,
  v.type::public.publication_type, v.year, v.doi, v.url,
  make_timestamptz(v.year, 6, 1, 0, 0, 0), v.ord, 'published'
from (values
  ('ai-powered-drug-discovery-precision-medicine', 'lifesynthara-dry-laboratory', 'computational-therapeutics', 'generative-therapeutic-design', 'Generative design of therapeutic candidates', 'A peer-reviewed study of generative molecular design with autonomous validation.', 'peer_reviewed', 2025, '10.5555/innovasci.2025.001', 'https://doi.org/10.5555/innovasci.2025.001', 1),
  ('ai-powered-drug-discovery-precision-medicine', 'lifesynthara-wet-autonomous-laboratory', 'molecular-design', 'autonomous-assay-validation', 'Autonomous assay validation for molecular design', 'A conference paper on closed-loop assay validation.', 'conference_paper', 2024, null, null, 2),
  ('smart-agriculture-food-systems', 'agriintellix-dry-laboratory', 'crop-intelligence', 'predictive-crop-resilience', 'Predictive modelling of crop resilience', 'A preprint on predictive crop resilience modelling.', 'preprint', 2025, '10.5555/innovasci.2025.002', 'https://doi.org/10.5555/innovasci.2025.002', 3),
  ('smart-agriculture-food-systems', 'agriintellix-wet-autonomous-laboratory', 'plant-biotechnology', 'greenhouse-validation-protocol', 'Greenhouse validation protocol for crop traits', 'A technical report describing a validation protocol.', 'technical_report', 2024, null, null, 4),
  ('ai-scientific-technology', 'ai-laboratory', 'scientific-ai', 'scientific-model-evaluation', 'Evaluation of scientific foundation models', 'A white paper on evaluation methods for scientific models.', 'white_paper', 2025, null, 'https://example.org/research/scientific-model-evaluation', 5)
) as v(dept_slug, lab_slug, area_slug, slug, title, abstract, type, year, doi, url, ord)
join public.departments d on d.slug = v.dept_slug
join public.laboratories l on l.slug = v.lab_slug
join public.research_areas a on a.slug = v.area_slug and a.department_id = d.id
on conflict (slug) do nothing;

insert into public.publication_authors (publication_id, researcher_id, position)
select p.id, r.id, v.pos
from (values
  ('generative-therapeutic-design', 'amara-okafor', 1),
  ('generative-therapeutic-design', 'lucas-moreau', 2),
  ('autonomous-assay-validation', 'lucas-moreau', 1),
  ('predictive-crop-resilience', 'priya-nair', 1),
  ('greenhouse-validation-protocol', 'daniel-mensah', 1),
  ('scientific-model-evaluation', 'sofia-almeida', 1),
  ('scientific-model-evaluation', 'kenji-sato', 2)
) as v(pub_slug, researcher_slug, pos)
join public.publications p on p.slug = v.pub_slug
join public.researchers r on r.slug = v.researcher_slug
on conflict (publication_id, researcher_id) do nothing;

insert into public.scientific_resources
  (department_id, program_id, project_id, slug, name, resource_type,
   access_level, description, url, license, display_order, status)
select d.id, pr.id, pj.id, v.slug, v.name, v.type::public.scientific_resource_type,
  v.access::public.resource_access_level, v.description, v.url, v.license, v.ord, 'published'
from (values
  ('ai-powered-drug-discovery-precision-medicine', 'precision-therapeutics-program', 'lead-optimization-project', 'therapeutic-design-dataset', 'Therapeutic Design Dataset', 'dataset', 'restricted', 'A curated dataset for computational therapeutic design.', null, 'Research use', 1),
  ('ai-powered-drug-discovery-precision-medicine', 'precision-therapeutics-program', 'lead-optimization-project', 'assay-benchmark-dataset', 'Assay Benchmark Dataset', 'benchmark_dataset', 'open', 'A benchmark dataset for assay validation.', 'https://example.org/resources/assay-benchmark', 'CC-BY-4.0', 2),
  ('smart-agriculture-food-systems', 'resilient-crops-program', 'crop-resilience-project', 'crop-resilience-benchmark', 'Crop Resilience Benchmark', 'scientific_benchmark', 'open', 'A scientific benchmark for crop resilience models.', 'https://example.org/resources/crop-benchmark', 'CC-BY-4.0', 3),
  ('ai-scientific-technology', 'scientific-ai-program', 'foundation-model-project', 'model-evaluation-toolkit', 'Model Evaluation Toolkit', 'research_tool', 'open', 'An open toolkit for scientific model evaluation.', 'https://example.org/resources/model-evaluation', 'Apache-2.0', 4),
  ('ai-scientific-technology', 'scientific-ai-program', 'foundation-model-project', 'autonomous-lab-protocol', 'Autonomous Laboratory Protocol', 'protocol', 'restricted', 'A protocol for autonomous experiment orchestration.', null, 'Research use', 5)
) as v(dept_slug, program_slug, project_slug, slug, name, type, access, description, url, license, ord)
join public.departments d on d.slug = v.dept_slug
join public.research_programs pr on pr.slug = v.program_slug
join public.research_projects pj on pj.slug = v.project_slug
on conflict (slug) do nothing;

insert into public.research_technologies
  (department_id, platform_id, slug, name, technology_type, summary, url, display_order, status)
select d.id, p.id, v.slug, v.name, v.type::public.research_technology_type,
  v.summary, v.url, v.ord, 'published'
from (values
  ('ai-scientific-technology', 'modelforge', 'scientific-model-workflow', 'Scientific Model Workflow', 'ai_model', 'A governed model development workflow built on ModelForge.', null, 1),
  ('ai-scientific-technology', 'modelgateway', 'model-serving-gateway', 'Model Serving Gateway', 'platform', 'A model access and serving integration built on ModelGateway.', null, 2),
  ('ai-scientific-technology', 'labsynape', 'autonomous-experiment-orchestration', 'Autonomous Experiment Orchestration', 'research_software', 'Laboratory orchestration software built on LabSynape.', null, 3)
) as v(dept_slug, platform_slug, slug, name, type, summary, url, ord)
join public.departments d on d.slug = v.dept_slug
join public.platforms p on p.slug = v.platform_slug
on conflict (slug) do nothing;

insert into public.patents_ip
  (department_id, slug, title, ip_type, summary, filed_on, granted_on, published_at, display_order, status)
select d.id, v.slug, v.title, v.type::public.ip_type, v.summary,
  v.filed_on::date, v.granted_on::date, make_timestamptz(2025, 1, 15, 0, 0, 0), v.ord, 'published'
from (values
  ('ai-powered-drug-discovery-precision-medicine', 'therapeutic-design-patent', 'Therapeutic Design Patent', 'patent', 'A granted patent covering a therapeutic design method.', '2022-03-10', '2024-11-12', 1),
  ('smart-agriculture-food-systems', 'crop-resilience-application', 'Crop Resilience Application', 'patent_application', 'A pending patent application for crop resilience methods.', '2025-02-01', null, 2),
  ('ai-scientific-technology', 'model-orchestration-license', 'Model Orchestration License', 'licensed_technology', 'A licensed technology for model and laboratory orchestration.', null, null, 3)
) as v(dept_slug, slug, title, type, summary, filed_on, granted_on, ord)
join public.departments d on d.slug = v.dept_slug
on conflict (slug) do nothing;

insert into public.partnerships
  (department_id, slug, name, partner_type, country, summary, display_order, status)
select d.id, v.slug, v.name, v.type::public.partner_type, v.country, v.summary, v.ord, 'published'
from (values
  ('ai-powered-drug-discovery-precision-medicine', 'university-translational-partner', 'University Translational Partner', 'university', 'United Kingdom', 'A university collaboration on translational discovery.', 1),
  ('smart-agriculture-food-systems', 'agricultural-research-institute', 'Agricultural Research Institute', 'research_institute', 'Kenya', 'A research institute collaboration on crop resilience.', 2),
  ('ai-scientific-technology', 'scientific-computing-partner', 'Scientific Computing Partner', 'technology_company', 'Germany', 'A technology collaboration on scientific computing.', 3)
) as v(dept_slug, slug, name, type, country, summary, ord)
join public.departments d on d.slug = v.dept_slug
on conflict (slug) do nothing;

insert into public.research_hub_content (section_key, content, display_order, status)
values
  ('hero', '{}'::jsonb, 1, 'draft'),
  ('overview', '{}'::jsonb, 2, 'draft'),
  ('institute', '{}'::jsonb, 3, 'draft'),
  ('impact', '{}'::jsonb, 4, 'draft'),
  ('cta', '{}'::jsonb, 5, 'draft'),
  ('navigation', '{}'::jsonb, 6, 'draft');

update public.research_hub_content
set content = $json${
  "eyebrow": "RESEARCH & DEVELOPMENT",
  "headline": "Research that moves from question to impact",
  "statement": "IIR&D connects scientific questions, autonomous laboratories and translational partnerships into evidence, technologies and impact.",
  "primary_cta": {"label": "Explore IIR&D", "href": "/research/iird"},
  "secondary_cta": {"label": "Explore research programs", "href": "/research/programs"}
}$json$::jsonb,
  is_visible = true,
  display_order = 1,
  status = 'published'
where section_key = 'hero';

update public.research_hub_content
set content = $json${
  "heading": "One research institute, three connected departments",
  "body": "The IIR&D research hub brings departments, laboratories, programs, projects, scientists, publications, scientific resources, technologies, intellectual property and partnerships into one traceable public view.",
  "pillars": [
    {"title": "Scientific depth", "body": "Research questions are grounded in departmental expertise and laboratory capability."},
    {"title": "Computational and experimental loop", "body": "Computational design and autonomous experimentation inform each other."},
    {"title": "Translation", "body": "Programs and projects move toward technologies, intellectual property and partnerships."}
  ]
}$json$::jsonb,
  is_visible = true,
  display_order = 2,
  status = 'published'
where section_key = 'overview';

update public.research_hub_content
set content = $json${
  "institute_slug": "iird",
  "institute_name": "InnovaSci Institute of Research & Development (IIR&D)",
  "mission": "Advance scientific discovery by joining computational intelligence, autonomous experimentation and translational research.",
  "vision": "A research institute where every scientific question can move from a model to a validated result and into responsible use.",
  "strategy": "Build shared scientific AI and laboratory infrastructure, organise research by department and laboratory, and publish traceable evidence.",
  "domains": ["Life Sciences", "Agriculture & Food Systems", "AI & Scientific Technology"],
  "infrastructure": "Shared compute, model development and model serving platforms connect dry laboratories, wet autonomous laboratories and external research partners.",
  "about_href": "/research/iird/about"
}$json$::jsonb,
  is_visible = true,
  display_order = 3,
  status = 'published'
where section_key = 'institute';

update public.research_hub_content
set content = $json${
  "heading": "Research impact, measured from live records",
  "description": "Counters come from published RMS records and refresh on a schedule. A metric configured to show zero remains visible at zero."
}$json$::jsonb,
  impact_config = $json${
    "metrics": [
      {"key": "research_projects", "label": "Research Projects", "enabled": true},
      {"key": "publications", "label": "Publications", "enabled": true},
      {"key": "researchers", "label": "Researchers", "enabled": true},
      {"key": "collaborations", "label": "Collaborations", "enabled": true},
      {"key": "patents", "label": "Patents", "enabled": true},
      {"key": "technologies", "label": "Technologies", "enabled": true},
      {"key": "laboratories", "label": "Laboratories", "enabled": true}
    ],
    "show_zero": true
  }$json$::jsonb,
  is_visible = true,
  display_order = 4,
  status = 'published'
where section_key = 'impact';

update public.research_hub_content
set content = $json${
  "heading": "Work with IIR&D",
  "body": "Collaborate on research programs, validate a technology, license intellectual property or discuss a translational partnership.",
  "primary_cta": {"label": "Partner with research", "href": "/contact"},
  "secondary_cta": {"label": "Explore technology transfer", "href": "/research/ip"}
}$json$::jsonb,
  is_visible = true,
  display_order = 5,
  status = 'published'
where section_key = 'cta';

update public.research_hub_content
set content = $json${
  "links": [
    {"label": "Departments", "href": "/research/departments"},
    {"label": "Laboratories", "href": "/research/laboratories"},
    {"label": "Programs", "href": "/research/programs"},
    {"label": "Projects", "href": "/research/projects"},
    {"label": "Researchers", "href": "/research/researchers"},
    {"label": "Publications", "href": "/research/publications"},
    {"label": "Scientific Resources", "href": "/research/resources"},
    {"label": "Technology & Innovation", "href": "/research/technologies"},
    {"label": "Intellectual Property", "href": "/research/ip"},
    {"label": "Partnerships", "href": "/research/partnerships"},
    {"label": "Research Opportunities", "href": "/research/opportunities"},
    {"label": "Research Impact", "href": "/research/impact"}
  ],
  "opportunities": [
    {"label": "Research Positions", "href": "/careers", "description": "Join a department, laboratory or shared research platform team."},
    {"label": "PhD & Postdoctoral Opportunities", "href": "/careers", "description": "Develop a research program with IIR&D scientists."},
    {"label": "Internships & Fellowships", "href": "/careers", "description": "Build scientific, engineering and translational experience."},
    {"label": "Research Collaborations", "href": "/contact", "description": "Bring a research question or capability to a partnership discussion."}
  ]
}$json$::jsonb,
  is_visible = true,
  display_order = 6,
  status = 'published'
where section_key = 'navigation';

update public.research_hub_content
set featured_department_ids = (
      select array_agg(id order by display_order, name)
      from public.departments where slug in (
        'ai-powered-drug-discovery-precision-medicine',
        'smart-agriculture-food-systems',
        'ai-scientific-technology'
      )
    ),
    featured_laboratory_ids = (
      select array_agg(id order by display_order, name)
      from public.laboratories where slug in (
        'lifesynthara-dry-laboratory',
        'lifesynthara-wet-autonomous-laboratory',
        'agriintellix-dry-laboratory',
        'agriintellix-wet-autonomous-laboratory',
        'ai-laboratory'
      )
    ),
    featured_program_ids = (
      select array_agg(id order by display_order, name)
      from public.research_programs where slug in (
        'precision-therapeutics-program',
        'resilient-crops-program',
        'scientific-ai-program'
      )
    ),
    featured_project_ids = (
      select array_agg(id order by display_order, name)
      from public.research_projects where slug in (
        'lead-optimization-project',
        'autonomous-assay-project',
        'crop-resilience-project',
        'foundation-model-project'
      )
    ),
    featured_publication_ids = (
      select array_agg(id order by display_order, title)
      from public.publications where slug in (
        'generative-therapeutic-design',
        'predictive-crop-resilience',
        'scientific-model-evaluation'
      )
    ),
    featured_researcher_ids = (
      select array_agg(id order by display_order, name)
      from public.researchers where slug in (
        'amara-okafor',
        'priya-nair',
        'sofia-almeida'
      )
    )
where section_key = 'institute';

insert into public.seo_meta (content_type, content_id, title, description, canonical_path)
select 'research_hub', h.id,
  'Research & Development | InnovaSci',
  'Explore the InnovaSci Institute of Research & Development: departments, laboratories, research programs, projects, scientists, publications, technologies and partnerships.',
  '/research'
from public.research_hub_content h
where h.section_key = 'hero'
on conflict (content_type, content_id) do update
set title = excluded.title,
    description = excluded.description,
    canonical_path = excluded.canonical_path;

refresh materialized view public.mv_research_impact;
