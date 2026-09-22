---
name: blog
description: Transform private Obsidian notes into reviewed blog drafts with Hooni, split or merge material when useful, maintain publication indexes, validate links, and export only after explicit approval. Use when adapting, structuring, reviewing, indexing, exporting, or publishing vault content to a digital garden.
license: MIT
---

# Hooni-backed blog workflow

Use this skill for the complete private-note-to-blog workflow. Use the Hooni
plugin as the interface for every vault search, read, write, index, traversal,
validation, and export operation. Do not bypass Hooni by scanning or copying a
vault directly. If Hooni is unavailable, explain that dependency and stop
before touching vault content.

Treat the user's private knowledge vault as the source of truth and their
editorial vault as the publication workspace. Vault IDs are user-defined. Do
not assume that they are literally named `myVault` and `blogVault`; resolve the
registered vaults and their roles first. Ask only when the roles remain
ambiguous after inspecting the registered vaults.

## Drafting

1. Search the source vault before reading documents. Review candidate title,
   summary, status, and path. Prefer active notes and follow `superseded_by`
   before relying on obsolete material.
2. Read only the selected notes and graph neighbors that materially improve the
   draft. Preserve the source's factual meaning and identify unsupported gaps
   rather than inventing claims.
3. Decide whether the material belongs in one post or a series. Split only when
   every result has a coherent question, audience, and conclusion. Merge notes
   only when the combined article has a clearer through-line.
4. Inspect existing target notes and the relevant publication index before
   writing. Make the smallest coherent change, preserve stable IDs and unknown
   frontmatter, and keep published slugs stable.
5. For new notes, include `id`, `title`, `created`, `updated`, a summary of at
   most 100 characters, `status`, and meaningful ontology fields. Add
   contextual `[[wikilinks]]`, explicit-language code fences, and diagrams only
   when they clarify the subject.
6. Update the publication index in the same editorial change. Keep drafts
   non-public until the user approves publication.
7. Run a focused Hooni re-index and validation. Report unresolved or ambiguous
   links instead of guessing.

After drafting, list the changed vault-relative paths so the user can review
them in Obsidian. On the next pass, treat the user's Obsidian edits as
authoritative.

## Publication

Draft creation is not publication approval. Export or deploy only after an
explicit request such as "publish this post" or "put this on the website."

Before export:

1. Re-index the changed notes and run Hooni validation.
2. Confirm that each public post has `type`, `visibility: public`, `published`,
   a stable `slug`, and `lang`.
3. Confirm that every public wikilink resolves to another exported public note
   and that no private provenance can cross the export boundary.
4. Export through Hooni. Never copy private vault files directly into the site.
5. Run the site's focused checks and configured deployment command.
6. Verify the live result before claiming that publication succeeded.

If the project has no deployment integration, finish the safe Hooni export and
report the generated output plus the exact remaining handoff. Never infer
authorization to publish unrelated drafts.

## Example requests

- "Use `$blog` to turn my cache-coherence notes into a short series for review."
- "Use `$blog` to update the reading-path index and validate the new links."
- "I reviewed the draft. Use `$blog` to publish it and verify the live page."
