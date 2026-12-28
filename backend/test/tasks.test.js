import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createDb } from '../src/db.js';

let server, url;
before(async () => {
  server = createApp(createDb(':memory:')).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  url = `http://localhost:${server.address().port}/api/tasks`;
});
after(() => server.close());

const send = (path, method, body) =>
  fetch(url + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

test('rejects a short title', async () => {
  const res = await send('', 'POST', { title: 'ab' });
  assert.equal(res.status, 400);
});

test('creates, updates, filters and deletes a task', async () => {
  const created = await send('', 'POST', { title: 'Write README' });
  assert.equal(created.status, 201);
  const { id } = await created.json();

  const updated = await send(`/${id}`, 'PUT', { title: 'Write README', status: 'completed' });
  assert.equal(updated.status, 200);

  const list = await (await fetch(`${url}?status=completed&search=readme`)).json();
  assert.equal(list.length, 1);

  assert.equal((await fetch(`${url}/${id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await fetch(`${url}/${id}`)).status, 404);
});

test('rejects an impossible date', async () => {
  const res = await send('', 'POST', { title: 'Plan sprint', due_date: '2026-02-30' });
  assert.equal(res.status, 400);
});
