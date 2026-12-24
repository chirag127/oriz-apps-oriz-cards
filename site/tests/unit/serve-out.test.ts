import { type ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const script = resolve('scripts/serve-out.ts');
const fixtures: string[] = [];
const children: ChildProcess[] = [];

afterEach(async () => {
  await Promise.all(
    children.splice(0).map(async (child) => {
      if (child.exitCode !== null || child.signalCode !== null) return;
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }),
  );
  for (const root of fixtures.splice(0)) rmSync(root, { recursive: true, force: true });
});

async function fixture() {
  mkdirSync('test-results', { recursive: true });
  const root = mkdtempSync(resolve('test-results/serve-out-'));
  fixtures.push(root);
  mkdirSync(join(root, 'out'));
  mkdirSync(join(root, 'outside'));
  writeFileSync(join(root, 'out/index.html'), 'synthetic home');
  writeFileSync(join(root, 'out/404.html'), 'synthetic not found');
  writeFileSync(join(root, 'outside/marker.txt'), 'outside marker');
  const reservation = createServer();
  const listening = once(reservation, 'listening');
  reservation.listen(0, '127.0.0.1');
  await listening;
  const address = reservation.address();
  if (!address || typeof address === 'string') throw new Error('Missing test port');
  const port = address.port;
  const closed = once(reservation, 'close');
  reservation.close();
  await closed;
  const child = spawn(process.execPath, [script], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdio: 'pipe',
  });
  children.push(child);
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(([code]) => {
      throw new Error(`Preview exited before readiness: ${code}`);
    }),
  ]);
  return `http://127.0.0.1:${port}`;
}

describe('static preview request paths', () => {
  it('rejects a malformed percent escape without terminating the preview', async () => {
    const base = await fixture();
    const response = await fetch(`${base}/cards/%ZZ`);
    expect(response.status).toBe(400);
    expect(await (await fetch(`${base}/cards/`)).text()).toBe('synthetic home');
  });

  it('does not serve a sibling directory with the same root prefix', async () => {
    const base = await fixture();
    const response = await fetch(`${base}/cards/..%2foutside/marker.txt`);
    expect(response.status).toBe(400);
    expect(await response.text()).not.toContain('outside marker');
    expect(await (await fetch(`${base}/cards/`)).text()).toBe('synthetic home');
  });
});
