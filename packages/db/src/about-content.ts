/**
 * About section content validation.
 *
 * Pure module: no database, no React, no environment access. Shared by the admin
 * save action and by unit tests. Unknown keys are always kept so older and newer
 * content shapes keep working.
 */

export type AboutContentOptions = {
  /** Host of the Supabase project, for example 127.0.0.1:54321 or abc.supabase.co. */
  mediaHost?: string | null;
};

export type AboutContentResult =
  | { ok: true; value: Record<string, unknown>; warnings: string[] }
  | { ok: false; errors: string[] };

const MAX_BODY = 4000;
const MAX_LONG_BODY = 20000;
const MAX_SHORT = 160;
const MAX_LABEL = 80;
const MAX_DESCRIPTION = 400;
const MAX_ALT = 220;
const MAX_URL = 2000;

const HTTPS = /^https:\/\/[^\s]+$/i;
const SAFE_INTERNAL = /^\/(?!\/)[^\s]*$/;

type Errors = string[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function present(record: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key) && record[key] !== null && record[key] !== undefined;
}

function checkText(
  record: Record<string, unknown>,
  key: string,
  path: string,
  errors: Errors,
  max: number,
): void {
  if (!present(record, key)) return;
  const value = record[key];
  if (typeof value !== "string") {
    errors.push(`${path}.${key} must be text`);
    return;
  }
  if (value.trim() === "") return;
  if (value.length > max) errors.push(`${path}.${key} must be ${max} characters or fewer`);
}

function checkStringList(
  record: Record<string, unknown>,
  key: string,
  path: string,
  errors: Errors,
  maxItems: number,
  maxLength: number,
): void {
  if (!present(record, key)) return;
  const value = record[key];
  if (!Array.isArray(value)) {
    errors.push(`${path}.${key} must be a list of text values`);
    return;
  }
  if (value.length > maxItems) errors.push(`${path}.${key} must have ${maxItems} items or fewer`);
  value.forEach((item, index) => {
    if (typeof item !== "string") {
      errors.push(`${path}.${key}[${index}] must be text`);
      return;
    }
    if (item.length > maxLength) {
      errors.push(`${path}.${key}[${index}] must be ${maxLength} characters or fewer`);
    }
  });
}

function checkHref(
  record: Record<string, unknown>,
  key: string,
  path: string,
  errors: Errors,
  options: { external: boolean },
): void {
  if (!present(record, key)) return;
  const value = record[key];
  if (typeof value !== "string") {
    errors.push(`${path}.${key} must be text`);
    return;
  }
  if (value.length > MAX_URL) {
    errors.push(`${path}.${key} must be ${MAX_URL} characters or fewer`);
    return;
  }
  if (SAFE_INTERNAL.test(value)) return;
  if (options.external && HTTPS.test(value)) return;
  errors.push(
    options.external
      ? `${path}.${key} must be an internal path starting with / or an https:// address`
      : `${path}.${key} must be an internal path starting with /`,
  );
}

function checkCta(
  record: Record<string, unknown>,
  key: string,
  path: string,
  errors: Errors,
  options: { external: boolean },
): void {
  if (!present(record, key)) return;
  const value = record[key];
  if (!isRecord(value)) {
    errors.push(`${path}.${key} must be an object with label and href`);
    return;
  }
  checkText(value, "label", `${path}.${key}`, errors, MAX_LABEL);
  checkHref(value, "href", `${path}.${key}`, errors, options);
  if (!present(value, "label")) errors.push(`${path}.${key}.label is required when ${key} is set`);
  if (!present(value, "href")) errors.push(`${path}.${key}.href is required when ${key} is set`);
}

function checkImageSrc(value: unknown, path: string, errors: Errors, options: AboutContentOptions): string | null {
  if (typeof value !== "string") {
    errors.push(`${path}.src must be text`);
    return null;
  }
  const src = value.trim();
  if (src === "") {
    errors.push(`${path}.src cannot be empty`);
    return null;
  }
  if (src.length > MAX_URL) {
    errors.push(`${path}.src must be ${MAX_URL} characters or fewer`);
    return null;
  }
  if (SAFE_INTERNAL.test(src)) return src;
  if (!HTTPS.test(src)) {
    errors.push(`${path}.src must be a site path starting with / or an https:// address`);
    return null;
  }
  const host = options.mediaHost?.replace(/^https?:\/\//i, "").replace(/\/.*$/, "").toLowerCase();
  if (host) {
    let urlHost = "";
    try {
      urlHost = new URL(src).host.toLowerCase();
    } catch {
      errors.push(`${path}.src is not a valid URL`);
      return null;
    }
    const allowed = urlHost === host || urlHost.endsWith(".supabase.co");
    if (!allowed) {
      errors.push(`${path}.src host must be the project media host (${host}) or a *.supabase.co host`);
      return null;
    }
  }
  return src;
}

function checkImage(value: unknown, path: string, errors: Errors, options: AboutContentOptions): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object with src and alt`);
    return;
  }
  if (!present(value, "src")) {
    errors.push(`${path}.src is required`);
    return;
  }
  checkImageSrc(value.src, path, errors, options);
  if (!present(value, "alt")) {
    errors.push(`${path}.alt is required when an image is set`);
    return;
  }
  if (typeof value.alt !== "string") {
    errors.push(`${path}.alt must be text`);
    return;
  }
  if (value.alt.trim().length < 3) errors.push(`${path}.alt must describe the image in at least 3 characters`);
  if (value.alt.length > MAX_ALT) errors.push(`${path}.alt must be ${MAX_ALT} characters or fewer`);
}

function checkImageList(
  record: Record<string, unknown>,
  key: string,
  path: string,
  errors: Errors,
  options: AboutContentOptions,
  maxItems: number,
): void {
  if (!present(record, key)) return;
  const value = record[key];
  if (!Array.isArray(value)) {
    errors.push(`${path}.${key} must be a list of images`);
    return;
  }
  if (value.length > maxItems) errors.push(`${path}.${key} must have ${maxItems} images or fewer`);
  value.forEach((item, index) => checkImage(item, `${path}.${key}[${index}]`, errors, options));
}

function checkRecords(
  record: Record<string, unknown>,
  key: string,
  path: string,
  errors: Errors,
  maxItems: number,
  fields: Array<{ name: string; max: number }>,
): void {
  if (!present(record, key)) return;
  const value = record[key];
  if (!Array.isArray(value)) {
    errors.push(`${path}.${key} must be a list`);
    return;
  }
  if (value.length > maxItems) errors.push(`${path}.${key} must have ${maxItems} items or fewer`);
  value.forEach((item, index) => {
    if (!isRecord(item)) {
      errors.push(`${path}.${key}[${index}] must be an object`);
      return;
    }
    for (const field of fields) checkText(item, field.name, `${path}.${key}[${index}]`, errors, field.max);
  });
}

/** Section types that read their own tables and ignore content JSON. */
export const ABOUT_DATA_DRIVEN_TYPES = [
  "values_grid",
  "story_timeline",
  "scientific_ecosystem",
  "organization_tree",
  "people_grid",
  "research_teaser",
  "technology_teaser",
  "global_presence",
  "impact_metrics",
  "milestones",
  "latest_news",
  "platform_grid",
  "technology_grid",
  "map",
] as const;

const DATA_DRIVEN = new Set<string>(ABOUT_DATA_DRIVEN_TYPES);

export function validateAboutContent(
  sectionType: string,
  content: unknown,
  options: AboutContentOptions = {},
): AboutContentResult {
  if (!isRecord(content)) {
    return { ok: false, errors: ["Content must be a JSON object"] };
  }
  const errors: Errors = [];
  const warnings: string[] = [];
  const path = "content";

  if (DATA_DRIVEN.has(sectionType)) {
    return { ok: true, value: content, warnings };
  }

  switch (sectionType) {
    case "hero": {
      checkText(content, "eyebrow", path, errors, 120);
      checkText(content, "heading", path, errors, MAX_SHORT);
      checkText(content, "statement", path, errors, 1000);
      checkText(content, "body", path, errors, MAX_BODY);
      checkStringList(content, "visual_steps", path, errors, 8, 60);
      checkCta(content, "primary_cta", path, errors, { external: true });
      checkCta(content, "secondary_cta", path, errors, { external: true });
      if (present(content, "image")) checkImage(content.image, `${path}.image`, errors, options);
      checkImageList(content, "images", path, errors, options, 3);
      break;
    }
    case "company_intro": {
      checkText(content, "heading", path, errors, MAX_SHORT);
      checkText(content, "body", path, errors, 1500);
      checkText(content, "long_body", path, errors, MAX_LONG_BODY);
      checkStringList(content, "primary_areas", path, errors, 12, MAX_LABEL);
      break;
    }
    case "mission":
    case "vision": {
      checkText(content, "body", path, errors, MAX_BODY);
      checkText(content, "statement", path, errors, MAX_BODY);
      break;
    }
    case "rich_text": {
      checkText(content, "body", path, errors, MAX_LONG_BODY);
      break;
    }
    case "image_text": {
      checkText(content, "body", path, errors, MAX_LONG_BODY);
      checkText(content, "heading", path, errors, MAX_SHORT);
      if (present(content, "layout") && content.layout !== "left" && content.layout !== "right") {
        errors.push(`${path}.layout must be "left" or "right"`);
      }
      if (present(content, "image")) checkImage(content.image, `${path}.image`, errors, options);
      break;
    }
    case "what_we_build": {
      checkRecords(content, "items", path, errors, 8, [
        { name: "label", max: MAX_LABEL },
        { name: "description", max: MAX_DESCRIPTION },
      ]);
      const items = content.items;
      if (Array.isArray(items)) {
        items.forEach((item, index) => {
          if (isRecord(item)) {
            checkHref(item, "href", `${path}.items[${index}]`, errors, { external: false });
            checkText(item, "platform", `${path}.items[${index}]`, errors, MAX_LABEL);
          }
        });
      }
      break;
    }
    case "partnerships_teaser": {
      checkStringList(content, "partner_types", path, errors, 12, MAX_LABEL);
      break;
    }
    case "cta": {
      checkText(content, "heading", path, errors, MAX_SHORT);
      checkText(content, "body", path, errors, 600);
      checkCta(content, "primary_cta", path, errors, { external: true });
      checkCta(content, "secondary_cta", path, errors, { external: true });
      break;
    }
    case "statistics": {
      checkRecords(content, "items", path, errors, 8, [
        { name: "value", max: 40 },
        { name: "label", max: 120 },
        { name: "source", max: 200 },
        { name: "as_of", max: 40 },
      ]);
      break;
    }
    case "logo_wall":
    case "partner_grid": {
      checkRecords(content, "items", path, errors, 24, [
        { name: "label", max: 120 },
      ]);
      const items = content.items;
      if (Array.isArray(items)) {
        items.forEach((item, index) => {
          if (!isRecord(item)) return;
          checkHref(item, "href", `${path}.items[${index}]`, errors, { external: true });
          if (present(item, "logo")) checkImage(item.logo, `${path}.items[${index}].logo`, errors, options);
        });
      }
      break;
    }
    case "video": {
      if (present(content, "url")) {
        const value = content.url;
        if (typeof value !== "string" || !HTTPS.test(value)) {
          errors.push(`${path}.url must be an https:// address`);
        }
      }
      if (present(content, "poster")) checkImage(content.poster, `${path}.poster`, errors, options);
      break;
    }
    case "custom_embed": {
      if (present(content, "url")) {
        const value = content.url;
        if (typeof value !== "string" || !HTTPS.test(value)) {
          errors.push(`${path}.url must be an https:// address`);
        }
      }
      break;
    }
    default: {
      warnings.push(`No content schema is defined for section type "${sectionType}"; content was saved unchanged`);
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: content, warnings };
}

/**
 * Starting points for editors. Every example must pass validation; the unit test
 * enforces that.
 */
export const ABOUT_CONTENT_EXAMPLES: Record<string, Record<string, unknown>> = {
  hero: {
    eyebrow: "AI-Powered Research and Development",
    heading: "Intelligence for Life, Innovation for Tomorrow",
    statement: "One sentence on what InnovaSci does and for whom.",
    visual_steps: ["Education", "Research", "Technology", "Commercialisation", "Impact"],
    primary_cta: { label: "Explore Our Platforms", href: "/platforms" },
    secondary_cta: { label: "Explore Our Research", href: "/research" },
    images: [{ src: "/images/about/hero.webp", alt: "Abstract blue network of connected points" }],
  },
  company_intro: {
    heading: "Who we are",
    body: "Short introduction, one or two sentences.",
    long_body: "Longer introduction. Use a blank line between paragraphs.",
    primary_areas: ["Biotechnology", "Agritechnology", "Clean Technology and Advanced Materials"],
  },
  mission: { body: "Mission statement, exactly as approved by the owner." },
  vision: { body: "Vision statement, exactly as approved by the owner." },
  rich_text: { body: "Paragraph one.\n\nParagraph two." },
  image_text: {
    heading: "Optional heading",
    body: "Paragraph one.\n\nParagraph two.",
    layout: "right",
    image: { src: "/images/about/example.webp", alt: "Describe what the image shows" },
  },
  what_we_build: {
    items: [
      { label: "Biotechnology", description: "One sentence.", href: "/platforms" },
      { label: "Agritechnology", description: "One sentence.", href: "/platforms" },
      { label: "Clean Technology and Advanced Materials", description: "One sentence.", href: "/platforms" },
      { label: "Commercialisation", description: "One sentence.", href: "/collaborations" },
    ],
  },
  partnerships_teaser: { partner_types: ["Universities", "Research Institutions"] },
  cta: {
    heading: "Work with InnovaSci",
    body: "One sentence inviting contact.",
    primary_cta: { label: "Contact InnovaSci", href: "/contact" },
    secondary_cta: { label: "Explore Collaborations", href: "/collaborations" },
  },
  statistics: {
    items: [
      { value: "3", label: "Research domains" },
      { value: "7", label: "AI-powered R&D programmes" },
    ],
  },
  logo_wall: {
    items: [{ label: "Partner name", href: "https://example.com", logo: { src: "/images/about/partner.webp", alt: "Partner name logo" } }],
  },
  partner_grid: { items: [{ label: "Partner name", href: "https://example.com" }] },
  video: {
    url: "https://www.youtube.com/watch?v=00000000000",
    poster: { src: "/images/about/video-poster.webp", alt: "Describe the video still" },
  },
  custom_embed: { url: "https://www.youtube.com/embed/00000000000" },
};

export function exampleFor(sectionType: string): Record<string, unknown> {
  return ABOUT_CONTENT_EXAMPLES[sectionType] ?? {};
}

/** Human-readable field guide shown next to the content editor. */
export const ABOUT_FIELD_GUIDE: Record<string, string> = {
  hero: "eyebrow, heading, statement, visual_steps (list), primary_cta and secondary_cta ({label, href}), images (up to 3 of {src, alt}). Links may be internal (/path) or https.",
  company_intro: "heading, body, long_body, primary_areas (list). Use a blank line between paragraphs.",
  mission: "body. Owner-approved wording only.",
  vision: "body. Owner-approved wording only.",
  rich_text: "body. Plain text. Use a blank line between paragraphs.",
  image_text: "body, optional heading, layout (left or right), image ({src, alt}).",
  what_we_build: "items: up to 8 of {label, description, href, platform}. href must be an internal path such as /platforms.",
  partnerships_teaser: "partner_types (list of category labels, not partner names).",
  cta: "heading, body, primary_cta and secondary_cta ({label, href}).",
  statistics: "items: up to 8 of {value, label, source, as_of}. Only verified figures.",
  logo_wall: "items: up to 24 of {label, href, logo ({src, alt})}.",
  partner_grid: "items: up to 24 of {label, href, logo ({src, alt})}.",
  video: "url (https), optional poster ({src, alt}).",
  custom_embed: "url (https). The host must be on the allow-list. Super Admin only.",
};
