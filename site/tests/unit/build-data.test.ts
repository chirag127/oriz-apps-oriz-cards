import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const script = resolve('scripts/build-data.ts');
const fixtures: string[] = [];

function fixture() {
  mkdirSync('test-results', { recursive: true });
  const root = mkdtempSync(resolve('test-results/build-data-'));
  fixtures.push(root);
  mkdirSync(join(root, 'data/cards'), { recursive: true });
  mkdirSync(join(root, 'public/data'), { recursive: true });
  writeFileSync(join(root, 'public/data/index.json'), '{"previous":true}');
  writeFileSync(join(root, 'data/cards/test.json'), '[]');
  return root;
}

afterEach(() => {
  for (const root of fixtures.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('build-data publication', () => {
  it('preserves the last complete output when source JSON is invalid', () => {
    const root = fixture();
    writeFileSync(join(root, 'data/cards/test.json'), '{invalid');
    const result = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8' });
    expect(result.status).not.toBe(0);
    expect(existsSync(join(root, 'public/data/index.json'))).toBe(true);
    expect(readFileSync(join(root, 'public/data/index.json'), 'utf8')).toBe('{"previous":true}');
  });

  it('preserves the last complete output when a generated write fails', () => {
    const root = fixture();
    const hook = `import fs from 'node:fs'; import { syncBuiltinESMExports } from 'node:module'; fs.writeFileSync = () => { throw new Error('synthetic write failure'); }; syncBuiltinESMExports();`;
    const result = spawnSync(
      process.execPath,
      ['--import', `data:text/javascript,${encodeURIComponent(hook)}`, script],
      { cwd: root, encoding: 'utf8' },
    );
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('synthetic write failure');
    expect(existsSync(join(root, 'public/data/index.json'))).toBe(true);
    expect(readFileSync(join(root, 'public/data/index.json'), 'utf8')).toBe('{"previous":true}');
  });

  it('restores the previous output when publishing the staged directory fails', () => {
    const root = fixture();
    const hook = `import fs from 'node:fs'; import { basename } from 'node:path'; import { syncBuiltinESMExports } from 'node:module'; const rename = fs.renameSync; fs.renameSync = (source, target) => { if (basename(source) === 'next') throw new Error('synthetic publish failure'); return rename(source, target); }; syncBuiltinESMExports();`;
    const result = spawnSync(
      process.execPath,
      ['--import', `data:text/javascript,${encodeURIComponent(hook)}`, script],
      { cwd: root, encoding: 'utf8' },
    );
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('synthetic publish failure');
    expect(readFileSync(join(root, 'public/data/index.json'), 'utf8')).toBe('{"previous":true}');
  });

  it('replaces stale generated files only after a successful generation', () => {
    const root = fixture();
    writeFileSync(join(root, 'public/data/stale.json'), '{}');
    const result = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(readFileSync(join(root, 'public/data/index.json'), 'utf8'))).toEqual({
      version: 1,
      count: 0,
      cards: [],
    });
    expect(existsSync(join(root, 'public/data/stale.json'))).toBe(false);
  });
});
