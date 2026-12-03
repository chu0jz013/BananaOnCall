import GithubSlugger from 'github-slugger';
import { toString } from 'mdast-util-to-string';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';

export const repo = 'https://github.com/chu0jz013/BananaOnCall';

// The sidebar and the URLs that predate the Markdown edition.
export const primaryPages = new Map([
  ['docs/README.md', '/'],
  ['docs/guides/quickstart.md', '/quickstart'],
  ['docs/architecture/overview.md', '/architecture'],
  ['docs/guides/demo.md', '/demo'],
  ['docs/guides/local-development.md', '/local-development'],
  ['docs/reference/README.md', '/reference'],
  ['docs/guides/testing.md', '/testing'],
  ['docs/guides/deployment.md', '/deployment'],
  ['docs/adr/README.md', '/decisions'],
]);

/** @param {string} file Repository-relative source path. */
export function routeFor(file) {
  return primaryPages.get(file) ?? file.replace(/^docs/, '').replace(/(?:\/README)?\.md$/, '');
}

/** Resolve a GitHub-relative Markdown link against its source file. */
export function localTarget(file, href) {
  if (!href || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return;
  const target = new URL(href, 'https://source.invalid/' + file);
  return { file: decodeURIComponent(target.pathname.slice(1)), hash: target.hash, search: target.search };
}

export function articleHref(file, href) {
  const target = localTarget(file, href);
  if (!target) return href;
  const path = target.file.startsWith('docs/') && target.file.endsWith('.md')
    ? routeFor(target.file)
    : repo + '/blob/master/' + target.file;
  return path + target.search + target.hash;
}

export const parser = unified().use(remarkParse).use(remarkGfm);

/** Generate the same IDs for article headings, the contents rail and the link check. */
export function headings(tree) {
  const slugger = new GithubSlugger();
  const entries = [];
  visit(tree, 'heading', (node) => {
    const heading = toString(node);
    const id = slugger.slug(heading);
    node.data ??= {};
    node.data.hProperties = { ...node.data.hProperties, id };
    entries.push({ id, heading, depth: node.depth });
  });
  return entries;
}

export function remarkHeadingIds() {
  return (tree) => { headings(tree); };
}
