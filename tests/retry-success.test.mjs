import test from 'node:test';
import assert from 'node:assert/strict';

const baseUrl = 'http://localhost:3007';
const notificationId = process.env.RETRY_NOTIFICATION_ID;

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  const text = await response.text();

  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
  };
}

test('faz retry com sucesso depois de uma falha do SMS', async () => {
  assert.ok(
    notificationId,
    'Defina RETRY_NOTIFICATION_ID com o ID de uma notificação SMS FAILED'
  );

  const result = await request(
    `/notifications/${notificationId}/retry`,
    { method: 'POST' }
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.status, 'SENT');
  assert.equal(result.body.attempts, 2);
  assert.equal(result.body.lastError, null);
});
