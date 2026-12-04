import test from 'node:test';
import assert from 'node:assert/strict';

const baseUrl = 'http://localhost:3007';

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

async function createContact() {
  const result = await request('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Contato SMS Falha',
      phone: '+5551999998888',
    }),
  });

  assert.equal(result.status, 201);
  return result.body;
}

async function createFailedSms(contactId) {
  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId,
      channels: ['sms'],
      message: 'Mensagem SMS',
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body[0].status, 'FAILED');
  return result.body[0];
}

test('registra falha do SMS no envio inicial', async () => {
  const contact = await createContact();
  const notification = await createFailedSms(contact.id);

  assert.equal(notification.attempts, 1);
  assert.equal(notification.lastError, 'operadora de SMS indisponível');
});

test('retry retorna 502 quando o provedor SMS falha', async () => {
  const contact = await createContact();
  const notification = await createFailedSms(contact.id);

  const result = await request(
    `/notifications/${notification.id}/retry`,
    { method: 'POST' }
  );

  assert.equal(result.status, 502);
  assert.equal(result.body.status, 'FAILED');
  assert.equal(result.body.attempts, 2);
  assert.equal(result.body.lastError, 'operadora de SMS indisponível');
});

test('bloqueia retry depois de três tentativas', async () => {
  const contact = await createContact();
  const notification = await createFailedSms(contact.id);

  const second = await request(
    `/notifications/${notification.id}/retry`,
    { method: 'POST' }
  );
  assert.equal(second.status, 502);
  assert.equal(second.body.attempts, 2);

  const third = await request(
    `/notifications/${notification.id}/retry`,
    { method: 'POST' }
  );
  assert.equal(third.status, 502);
  assert.equal(third.body.attempts, 3);

  const fourth = await request(
    `/notifications/${notification.id}/retry`,
    { method: 'POST' }
  );

  assert.equal(fourth.status, 409);
  assert.equal(
    fourth.body.error,
    'número máximo de tentativas (3) atingido'
  );
});
