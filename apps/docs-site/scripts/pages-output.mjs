import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { files } from './doc-files.mjs';
import { routeFor } from '../src/documents.mjs';

// Pages serves a real index for each article, including a direct visit or refresh.
for (const file of files) {
  const route = routeFor(file);
  if (route === '/') continue;
  const directory = join('dist', route);
  mkdirSync(directory, { recursive: true });
  copyFileSync('dist/index.html', join(directory, 'index.html'));
}
copyFileSync('dist/index.html', 'dist/404.html');

const archive = routeFor('docs/archive/design-v0.1.md');
const oldSections = {
  decisions: '01-ten-decisions-for-review', why: '02-why-build-it-now',
  scope: '03-mvp-scope', reqs: '04-functional-requirements', arch: '05-proposed-architecture',
  flow: '06-example-alert-lifecycle', data: '07-data-model', slo: '08-proposed-service-objectives',
  cost: '09-cost-estimate', plan: '10-delivery-plan', risks: '11-risks', ask: '12-open-questions-at-review-time',
};
writeFileSync('dist/design-doc-v0.1.html', `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>BananaOnCall design v0.1</title>
<script>
const sections = ${JSON.stringify(oldSections)};
const id = location.hash.slice(1);
location.replace('${archive}/' + (id ? '#' + (sections[id] || id) : ''));
</script>
<meta http-equiv="refresh" content="0;url=${archive}/">
<a href="${archive}/">Open the archived design</a></html>
`);
