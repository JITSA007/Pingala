import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import vercelApiApp from '../../api/index.ts';

async function withServer(run: (baseUrl: string) => Promise<void>) {
  const server = http.createServer(vercelApiApp);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
}

test('Vercel API handler responds 200 on both /api/health and /health', async () => {
  await withServer(async (baseUrl) => {
    for (const route of ['/api/health', '/health']) {
      const res = await fetch(`${baseUrl}${route}`);
      assert.equal(res.status, 200, `Expected 200 on ${route}`);
      const body = await res.json();
      assert.deepEqual(body, { status: 'ok', service: 'pingal-api' });
    }
  });
});

test('Vercel API handler validates /api/resume/audit input cleanly', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/resume/audit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeText: 'Too short' }),
    });
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error?: string };
    assert.match(body.error ?? '', /at least 40 characters/i);
  });
});

test('Vercel API handler validates /api/plan/adaptive input cleanly', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/plan/adaptive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error?: string };
    assert.match(body.error ?? '', /primaryRoleTitle/i);
  });
});
