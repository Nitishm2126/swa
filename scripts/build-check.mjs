import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';

const REQUIRED_FILES = [
  '.gitignore',
  '.gitattributes',
  '.editorconfig',
  '.env.example',
  'CONTRIBUTING.md',
  'PRD.md',
  '.github/CODEOWNERS',
  '.github/pull_request_template.md',
  '.github/workflows/ci.yml',
];

const JSON_FILES = ['package.json', '.prettierrc.json', '.lintstagedrc.json'];

const errors = [];

for (const file of REQUIRED_FILES) {
  if (!existsSync(path.resolve(file))) {
    errors.push(`Missing required repository file: ${file}`);
  }
}

for (const file of JSON_FILES) {
  if (!existsSync(path.resolve(file))) continue;
  try {
    JSON.parse(readFileSync(path.resolve(file), 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in ${file}: ${err.message}`);
  }
}

// Guard against accidentally tracked secret files
try {
  const tracked = execSync('git ls-files', { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
  const forbidden = tracked.filter((f) => {
    const base = path.basename(f);
    if (base === '.env.example') return false;
    return /^\.env(\.|$)/i.test(base) || /\.(pem|p12|pfx|key)$/i.test(base);
  });
  if (forbidden.length > 0) {
    errors.push(`Forbidden secret-like files tracked in git: ${forbidden.join(', ')}`);
  }
} catch (err) {
  errors.push(`Failed to inspect tracked files via git ls-files: ${err.message}`);
}

if (errors.length > 0) {
  console.error('Build check failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `Build check passed (${REQUIRED_FILES.length} required files verified, ${JSON_FILES.length} JSON configs valid, no tracked secrets).`,
);
