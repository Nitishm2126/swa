import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import commitlintConfig from '../commitlint.config.mjs';

test('build-check script passes on repository layout', () => {
  const output = execFileSync(process.execPath, ['scripts/build-check.mjs'], {
    encoding: 'utf8',
  });
  assert.match(output, /Build check passed/);
});

test('commitlint config enforces conventional commit types', () => {
  const [severity, applicability, types] = commitlintConfig.rules['type-enum'];
  assert.equal(severity, 2);
  assert.equal(applicability, 'always');
  for (const required of ['feat', 'fix', 'docs', 'chore', 'ci']) {
    assert.ok(types.includes(required), `Expected type "${required}" in commitlint config`);
  }
});

test('.env.example contains placeholder keys only', () => {
  const envExample = readFileSync('.env.example', 'utf8');
  assert.doesNotMatch(envExample, /rzp_live_/);
  assert.doesNotMatch(envExample, /ghp_[A-Za-z0-9]{20,}/);
  assert.doesNotMatch(envExample, /BEGIN .*PRIVATE KEY/);
});

test('.gitattributes enforces LF default and CRLF for Windows scripts', () => {
  const attrs = readFileSync('.gitattributes', 'utf8');
  assert.match(attrs, /^\* text=auto eol=lf/m);
  assert.match(attrs, /^\*\.ps1 text eol=crlf/m);
  assert.match(attrs, /^\*\.bat text eol=crlf/m);
});
