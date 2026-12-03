import { primaryPages, routeFor } from './documents.mjs';

const sources = import.meta.glob('../../../docs/**/*.md', {
  eager: true, query: '?raw', import: 'default',
}) as Record<string, string>;

export const pages = Object.entries(sources).map(([path, markdown]) => {
  const file = path.slice('../../../'.length);
  const title = markdown.match(/^# (.+)$/m)?.[1] ?? file;
  return { file, markdown, title, path: routeFor(file) };
});

export const navigation = [...primaryPages.keys()].map(file => pages.find(p => p.file === file)!);
