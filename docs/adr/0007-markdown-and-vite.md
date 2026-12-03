# ADR-0007 · Author documentation in Markdown and render it with React and Vite

**Status** · Accepted

## Context

Guides, reference material and design decisions used to live inside bilingual TSX components and a standalone HTML design document. A contributor looking up an API or changing a guide had to understand the presentation code. The published site also includes an interactive alert demonstration.

## Decision

Author English articles, ADRs and the historical design in repository-readable Markdown under `docs/`. Use relative links that resolve from the source file. The React/Vite app imports that Markdown, maps it to site routes and renders it. Keep interactive behavior, navigation and styling in the app. GitHub Pages publishes the built site.

## Alternatives

Continuing to author TSX and HTML would require site code for routine prose changes. Publishing Markdown only through the repository would leave the existing site and its interactive demo without a publishing path.

## Consequences

A contributor edits one article to update both the repository view and the hosted page. Changes to routing or parsing need to preserve existing URLs and resolve relative links and heading fragments consistently. The interactive demo still requires the site runtime.

## Evidence

[Documentation index](../README.md) · [Article discovery](../../apps/docs-site/src/pages.ts) · [Routes and link resolution](../../apps/docs-site/src/documents.mjs) · [Publishing workflow](../../.github/workflows/pages.yml)
