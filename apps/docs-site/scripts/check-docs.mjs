import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { visit } from 'unist-util-visit';
import { files, root } from './doc-files.mjs';
import { parser, headings, localTarget, primaryPages, routeFor } from '../src/documents.mjs';

const problems = [];
const anchors = new Map();
const references = [];
const routes = new Set();

for (const file of [...files, 'README.md', 'CONTRIBUTING.md']) {
  if (!file.endsWith('.md')) {
    problems.push(file + ' must be Markdown');
    continue;
  }
  const source = readFileSync(join(root, file), 'utf8');
  const tree = parser.parse(source);
  const sections = headings(tree);
  if (!/^# .+/m.test(source) || sections.filter(s => s.depth === 1).length !== 1) {
    problems.push(file + ' needs one level-one title');
  }
  anchors.set(file, new Set(sections.map(s => s.id)));
  if (file.startsWith('docs/')) {
    const path = routeFor(file);
    if (routes.has(path)) problems.push(file + ' duplicates route ' + path);
    routes.add(path);
  }
  visit(tree, ['link', 'definition', 'image'], node => {
    const target = localTarget(file, node.url);
    if (target) references.push({ file, url: node.url, target });
  });
}

for (const file of primaryPages.keys()) {
  if (!anchors.has(file)) problems.push('Navigation points to missing ' + file);
}
for (const { file, url, target } of references) {
  const sections = anchors.get(target.file);
  if (!existsSync(join(root, target.file)) ||
      (target.hash && sections && !sections.has(decodeURIComponent(target.hash.slice(1))))) {
    problems.push(file + ' has a broken link: ' + url);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Checked %d Markdown files and %d local links.', anchors.size, references.length);
}
