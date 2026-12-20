# Editing the About pages

This guide is for the owner and the content team. It explains what you can change,
where, and how to undo it.

## 1. Sign in

1. Go to `/admin` on the site.
2. Enter your email and password.
3. Enter the six-digit code from your authenticator app.

Your role decides what you can do:

| Role | About pages |
| --- | --- |
| Content Admin | Write and edit drafts, then send them for review |
| System Admin | Read only on About |
| Super Admin | Everything: approve, publish, hide, delete, restore, navigation, SEO, settings |

## 2. The About screen

Everything About lives at `/admin/about`. From top to bottom:

- Locked sections: the 18 fixed positions on the page.
- Values, Story and milestones, People, Global presence, Impact metrics.
- Navigation, SEO, embed allow-list, Section revisions.

## 3. Edit a section

1. Open `/admin/about` and find the section in Locked sections.
2. Change the title, the subtitle, or the content.
3. Select Save.

The content box is JSON. Three aids are built in:

- Field guide: the small list above the box shows the fields this section uses.
- Insert example: fills the box with a working example you can edit.
- Clear message: if a field has the wrong type, or a link or image is not allowed,
  the save is refused and nothing is overwritten.

Common fields:

| Field | Meaning |
| --- | --- |
| `body` | Paragraph text. Leave a blank line between paragraphs |
| `heading` | A heading inside the section |
| `items` | A list of cards. Each card has `label`, `description`, and optionally `href` and `platform` |
| `primary_cta`, `secondary_cta` | A button: `label` and `href` |
| `images` | A list of `{ "src": "...", "alt": "..." }` |

Links may start with `/` for this site, or use `https://` for another site.

## 4. Add an image

1. Open CPMS, Media, and upload the file.
   Formats: png, jpeg, webp, svg, avif. Maximum 10 MB.
   Recommended: WebP, 1600 pixels wide, under 300 KB. Hero images may be 2400
   pixels wide and under 500 KB.
2. Copy the public URL of the uploaded file.
3. In the section, add it to `images`:

```json
"images": [{ "src": "https://<your-project>.supabase.co/storage/v1/object/public/public-media/about/hero.webp", "alt": "Short description of what the image shows" }]
```

Alt text is required. Write what the picture shows, not what you wish it showed.

To replace an image, change `src`. To remove it, delete the entry. The section
falls back to a plain gradient and the layout does not jump.

Old files are not deleted automatically. Remove them in Media when you are sure
they are unused.

## 5. Publish a section

Publishing is always the same four steps:

1. Draft. Write the section and save.
2. In review. Select Send for review when the text is final.
3. Approved. A Super Admin approves it.
4. Published. A Super Admin publishes it.

Only published, visible sections appear on the public page. An empty section shows
no heading and no placeholder text, so an unfinished section is invisible rather
than broken.

To take a section down, set it back to draft or switch visibility off. Visitors see
the change on their next page load.

## 6. Schedule a section

In the section settings you can set `publish_at` and `unpublish_at`. A scheduled
section appears and disappears without anyone pressing a button.

## 7. Undo a mistake

- Wrong text: `/admin/about`, Section revisions, pick the earlier version,
  Restore.
- Wrong status: set the status back to draft.
- Wrong image: change `src` back, or remove the entry.
- Broken page: tell the developer. The previous deployment can be restored in
  under a minute.

Nothing is ever truly lost: every save keeps a revision.

## 8. What lives outside About

| Content | Where it is edited |
| --- | --- |
| Platforms and their taglines | CPMS, Platforms |
| Branches and their descriptions | CPMS, Branches |
| Research departments and projects | CPMS, Research |
| News and media items | CPMS, Media and Insights |
| Departments and people records | CPMS organisation area |

The About page only displays those records. If a platform has no tagline, About
shows the name alone.

## 9. House style

- Plain text only. No markdown, no HTML.
- Short sentences. One idea per paragraph.
- British spelling for new text, except in the approved Mission, Vision and
  Governing Principle, which never change.
- No claims about team size, funding, awards or locations unless the owner has
  confirmed them.

## 10. Who to ask

- Text and images: the content lead.
- Publishing: a Super Admin.
- Anything broken: the developer, with the page address and what you saw.
