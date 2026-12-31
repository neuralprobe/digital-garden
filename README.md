# Jong Hoon’s Digital Garden

## Production edition

Run `npm ci` and `npm run dev` to build and preview. Restart after edits.
`npm run build` regenerates dist and checks the public pages, diagrams, assets and links.
`npm run deploy` additionally checks live routes before deploying the Worker.
Use Wrangler versions upload and versions deploy for staged releases.
Reader highlights initialize their own tables on first use. See moderation below.

* `baseline/` preserves the public HTML, graph data, fonts, scripts and images from
  the September 2026 deployment. The earlier Markdown export contains just ten
  documents. The production build never replaces newer public pages with those.
* Edit `release/editions.json` by slug. Each addition follows the first paragraph
  of the selected section. For changes to existing text, edit the corresponding
  public article HTML in baseline, or use a targeted transform in release/notes.mjs.
  Preserve heading IDs and links. Review rendered math and inline SVGs after edits.
* `notebooks/library.yaml` defines the manual order and nesting. The separate
  reading guide links to the notebook. Routine pages use the graph card route.
* `release/motion.js` supplies the lightweight diagrams. Shared styles and behavior
  live in release/site.css and release/site.js. No media export is necessary.
* `release/graph.mjs` targets the pinned graph bundle. Recheck its transforms
  when changing that bundle. Avoid recapturing pages from the enhanced site.

### Highlights

Select a term in the context of its own note. Wrap only that specific occurrence
in `<mark>` and `</mark>` in the article HTML or the worked example. Markdown
uses explicit `==term==` markers. Unmarked text stays unmarked.

## Earlier Astro and Hooni workflow

The following describes the partial Markdown workspace. It runs separately
with `npm run dev:astro` and `npm run build:astro`. These commands use the same
output folder. Always run the production build before deploying. Markdown
overrides stay in this workspace until explicitly reconciled with the live edition.


1. Write and link notes in Obsidian.
2. Hooni indexes and validates the vault.
3. `npm run export` asks Hooni to produce a public-only snapshot in
   `generated/`.
4. The build merges repository edits into `.publication/`. Astro renders the result as article pages, RSS, and a D3 knowledge
   garden.
5. `npm run privacy-check` rejects a build if private source paths or
   provenance fields leak into `dist/`.

The website never reads the vault directly. Hooni is the publication boundary:
only notes marked `visibility: public` are exported, links to non-public notes
fail validation, Obsidian wikilinks become site URLs, and embedded assets are
copied into the generated public directory.

## Codex blog skill

This repository includes a reusable [`$blog`](skills/blog/SKILL.md) skill for
turning private Obsidian notes into reviewed public posts. It is designed to
work with the [Hooni Codex plugin](https://github.com/neuralprobe/hooni-codex-plugin),
which provides bounded vault search, link validation, and privacy-gated export.

Install Hooni first, then copy the skill into your personal Codex skills
directory from a clone of this repository:

```bash
mkdir -p ~/.codex/skills
cp -R skills/blog ~/.codex/skills/blog
```

Register a private source vault and an editorial/publication vault with Hooni.
Their IDs are user-defined; the skill resolves them by role instead of assuming
the example names `myVault` and `blogVault`. Invoke it with a request such as:

```text
Use $blog to turn my source note about cache coherence into a reviewed blog
series, update the publication index, and stop before publishing.
```

The skill keeps drafting and publication separate. It will not export or deploy
content until the user explicitly asks to publish it.

`generated/` is the public Hooni export snapshot used by the site build. It may
be committed because it contains only public content; never put the private
source vault or Hooni runtime state in this repository. `dist/` is build output
and remains ignored.

## Local development

From WSL:

```bash
cd /home/jonghoon/code/jonghoon-blog
npm run dev:astro
```

Open <http://localhost:4321>. The knowledge garden is at
<http://localhost:4321/graph/>.

To test the complete Cloudflare Worker and local D1 Like flow:

```bash
npm run dev:full
```

Open <http://localhost:8787>. Local Like data is persisted by Wrangler beneath
`.wrangler/` and is never mixed with production data.

Run `npm run export` explicitly on the vault computer after changing vault notes.
Dev, check and build use the existing snapshot without accessing the vault.
Review and explicitly stage new public files in the ignored generated directory.

## Editing a published article

Run `npm run edit:astro -- <slug>` once. Edit and commit `edits/<slug>.md`.
The entire body takes precedence over future exports. Optional frontmatter
fields `title`, `summary` and `updated` override the public metadata.
Keep the ID and base hash. Maintain assets and graph relations in the vault.
Run `npm run content` after edits during development. Removing an edit
restores the exported version on the next build.

A changed source prints its new base hash. Compare both Markdown files,
merge any desired changes into the edit and replace its base hash only
after review. Missing or non-public sources block the merge.
Use `npm run deploy` for releases. It rejects stale edits and checks
that live post and routine routes in sitemap-0.xml still exist before
calling Wrangler. Direct Wrangler commands bypass these checks.

Before publishing, run:

```bash
npm run build
npm run preview
```

## Content requirements

A public post needs the normal Hooni note fields plus:

```yaml
type: post
visibility: public
published: 2026-07-24
slug: stable-url-slug
lang: en
tags:
  - example
```

Optional site fields are `series`, `series_order`, `featured`, `cover`, and
`legacy_url`. Keep slugs stable after publication. Draft and private notes
should use `visibility: private`.

Topic reading paths come from each public index note's ordered `includes`
list. Keep the human-readable numbered list in the index body in the same
order. `series_order` remains a validation field: the build fails when it
disagrees with the corresponding position in `includes`, when an include
cannot be resolved, or when a topical post is missing from every index.
Posts and RSS include both essays and index overviews in reverse publication
order. Within a reading path, assign earlier publication timestamps to earlier
items; the index overview must be published before the documents it includes.

The vault mirrors the established `myVault` structure: posts live at the vault
root, indexes in `index/`, templates in `template/`, and attachments beneath
`a/`. Hooni excludes templates and attachment support files through
`.hooniignore`.

## Deployment

`wrangler.jsonc` is ready for Cloudflare Workers Static Assets. The production
Worker is deployed with the `jonghoon-blog` service, and `jonghoon.blog` is
attached as its custom domain. A local deployment runs:

```bash
npm run deploy
```

For a separate Cloudflare account, create a D1 database, set its ID in the top
level `DB` binding, and apply the migration before deploying:

```bash
wrangler d1 create jonghoon-blog-likes
npm run likes:migrate:remote
npm run deploy
```

The `env.local` binding is local-only. Keep it separate from the production
binding when developing locally.

The first migrated WordPress URL is retained as a local legacy redirect page.
Production migration should also add a Cloudflare 301 redirect and preserve a
complete URL map before DNS is changed.

## Shared reader highlights

The production build assigns content-based paragraph anchors. Changes to a paragraph
retire its previous anchor rather than applying an old mark to different wording.
The Worker installs the garden tables, view and audit triggers on the bound D1
database on first use. Reader marks never edit published HTML. Only positions,
timestamps and a hash of a random browser cookie are recorded. The cookie lasts
one year. Anyone can restyle or remove any highlight, including editorial defaults.
Edits are recorded against the acting browser, separately from the original creator. Readers refresh
on focus or every minute while visible. Reader and editorial highlights share the same inline mark styling.

### Moderation

Use the authenticated Cloudflare D1 console for jonghoon-blog-likes. There is no
public admin route. Inspect the latest events in UTC.

```sql
SELECT datetime(at,'unixepoch') AS utc,slug,mark_id,actor,action,reverted
FROM garden_edits ORDER BY seq DESC LIMIT 100;

SELECT datetime(h.at,'unixepoch') AS utc,h.action,m.slug,m.owner,m.block,m.lo,m.hi
FROM garden_history h JOIN garden_marks m ON m.id=h.mark_id
ORDER BY h.rowid DESC LIMIT 100;
```

Generate SQL statements with an inclusive start and exclusive end. Always
supply an explicit timezone. Optional third and fourth arguments restrict by slug
and full owner hash respectively. Use '*' to match all notes or all owners.

```sh
node scripts/highlight-rollback.mjs 2027-01-01T12:00:00+09:00 2027-01-01T13:00:00+09:00
```

Run all SELECTs first, inspect the affected groups, then run all UPDATEs to revert style changes, cancel
additions and restore removals in that interval. The operation retains the audit
trail. Later independent highlights are retained, including any overlaps.
To pause reader changes while investigating, run
`INSERT OR IGNORE INTO garden_pause VALUES(1);` and resume with
`DELETE FROM garden_pause WHERE id=1;`. Existing highlights remain readable.
