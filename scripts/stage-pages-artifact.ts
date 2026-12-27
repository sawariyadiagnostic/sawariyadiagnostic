import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const SOURCE_DIR = path.resolve(process.cwd(), 'dist');
const STAGED_DIR = path.resolve(process.cwd(), 'dist-pages');
const REQUIRED_FILES = ['index.html', '404.html', 'sitemap.xml', 'robots.txt', 'release.json', 'llms.txt', 'catalog.json', 'ai.txt'];
const FORBIDDEN_FILE = /(?:^|[\\/])server\.cjs(?:\.map)?$|\.map$/i;
const SCANNABLE_EXTENSION = /\.(?:html|js|css|json|txt)$/i;
const SECRET_PATTERN = /FLABS_CLIENT_SECRET|BEGIN PRIVATE KEY|sk_live_|ghp_|AIzaSy/;

function collectRelativeFiles(root: string, current = root): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
    const fullPath = path.join(current, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectRelativeFiles(root, fullPath));
    } else if (entry.isFile()) {
      results.push(path.relative(root, fullPath));
    }
  }
  return results;
}

function assertNoSecretPatterns(directory: string): void {
  const matches: string[] = [];
  for (const relPath of collectRelativeFiles(directory)) {
    if (!SCANNABLE_EXTENSION.test(relPath)) continue;
    const content = fs.readFileSync(path.join(directory, relPath), 'utf8');
    if (SECRET_PATTERN.test(content)) {
      matches.push(relPath);
    }
  }
  if (matches.length) {
    throw new Error(`Public artifact contains potential secret material in: ${matches.join(', ')}`);
  }
}

export function validatePublicArtifact(directory = STAGED_DIR): true {
  if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) {
    throw new Error(`Public artifact directory is missing: ${directory}`);
  }

  for (const file of REQUIRED_FILES) {
    if (!fs.existsSync(path.join(directory, file))) {
      throw new Error(`Public artifact is missing required file: ${file}`);
    }
  }

  let release: unknown;
  try {
    release = JSON.parse(fs.readFileSync(path.join(directory, 'release.json'), 'utf8'));
  } catch {
    throw new Error('Public artifact has invalid release.json');
  }
  if (!release || typeof release !== 'object') throw new Error('Public artifact has invalid release.json');
  const marker = release as { buildSha?: unknown; runId?: unknown };
  if (!/^[a-f0-9]{40}$/i.test(String(marker.buildSha ?? '')) || !(marker.runId === null || /^\d+$/.test(String(marker.runId)))) {
    throw new Error('Public artifact has invalid release.json');
  }

  const files = fs.readdirSync(directory, { recursive: true, withFileTypes: true });
  const forbidden = files
    .filter((entry) => entry.isFile() && FORBIDDEN_FILE.test(entry.name))
    .map((entry) => entry.name);
  if (forbidden.length) {
    throw new Error(`Public artifact contains forbidden files: ${forbidden.join(', ')}`);
  }

  assertNoSecretPatterns(directory);

  return true;
}

export function stagePagesArtifact(source = SOURCE_DIR, target = STAGED_DIR): true {
  if (!fs.existsSync(source) || !fs.statSync(source).isDirectory()) {
    throw new Error(`Build output directory is missing: ${source}`);
  }
  if (path.resolve(source) === path.resolve(target)) {
    throw new Error('Build output and Pages staging directories must differ');
  }

  fs.rmSync(target, { recursive: true, force: true });
  fs.cpSync(source, target, {
    recursive: true,
    filter: (entry) => !FORBIDDEN_FILE.test(entry),
  });
  let buildSha = process.env.GITHUB_SHA;
  if (!buildSha) {
    try {
      buildSha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    } catch {
      buildSha = '0000000000000000000000000000000000000000';
    }
  }

  fs.writeFileSync(path.join(target, 'release.json'), `${JSON.stringify({
    buildSha,
    runId: process.env.GITHUB_RUN_ID ?? null,
  }, null, 2)}\n`);
  return validatePublicArtifact(target);
}

const action = process.argv[2];
if (action === 'stage') {
  stagePagesArtifact();
  console.log('Staged and validated static GitHub Pages artifact in dist-pages.');
} else if (action === 'validate') {
  validatePublicArtifact();
  console.log('Validated static GitHub Pages artifact in dist-pages.');
}
