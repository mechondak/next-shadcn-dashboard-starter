import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const appRoot = join(process.cwd(), 'src/app/dashboard');
const navPath = join(process.cwd(), 'src/config/nav-config.ts');
const navSource = readFileSync(navPath, 'utf8');
const navUrls = [...navSource.matchAll(/url:\s*'([^']+)'/g)]
  .map((match) => match[1])
  .filter((url) => url.startsWith('/dashboard/'));

function collectPages(directory, files = []) {
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) collectPages(path, files);
    else if (name === 'page.tsx' || name === 'page.ts') files.push(path);
  }
  return files;
}

function routePattern(file) {
  const segments = relative(appRoot, file).split(/[\\/]/).slice(0, -1);
  const parts = [];
  for (const segment of segments) {
    if (segment.startsWith('@') || /^\\(.*\\)$/.test(segment)) continue;
    if (/^\\[\\[\\.\\.\\..+\\]\\]$/.test(segment)) {
      parts.push('(?:/.*)?');
    } else if (/^\\[\\.\\.\\..+\\]$/.test(segment)) {
      parts.push('/.+');
    } else if (/^\\[.+\\]$/.test(segment)) {
      parts.push('/[^/]+');
    } else {
      parts.push('/' + segment.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&'));
    }
  }
  return new RegExp('^/dashboard' + parts.join('') + '/?$');
}

const pages = collectPages(appRoot).map((file) => ({ file, pattern: routePattern(file) }));
const missing = [...new Set(navUrls)].filter((url) => !pages.some((page) => page.pattern.test(url)));

if (missing.length) {
  console.error('Dashboard navigation links without a matching page:');
  for (const url of missing) console.error(' - ' + url);
  process.exit(1);
}

console.log(`Dashboard route integrity passed: ${new Set(navUrls).size} navigation destinations match ${pages.length} page routes.`);
