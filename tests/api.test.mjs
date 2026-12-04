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

test('cria um contato válido', async () => {
  const email = `ana-${Date.now()}@example.com`;

  const result = await request('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Ana Teste',
      email,
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body.name, 'Ana Teste');
  assert.deepEqual(result.body.optOut, []);
});

test('rejeita contato sem email e sem telefone', async () => {
  const result = await request('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Ana Teste',
    }),
  });

  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'informe ao menos email ou phone');
});

test('rejeita nome com menos de dois caracteres', async () => {
  const result = await request('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'A',
      email: `teste-${Date.now()}@example.com`,
    }),
  });

  assert.equal(result.status, 400);
  assert.equal(
    result.body.error,
    'name é obrigatório (mínimo 2 caracteres)'
  );
});

test('rejeita email inválido', async () => {
  const result = await request('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Ana Teste',
      email: 'email-invalido',
    }),
  });

  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'email inválido');
});

test('rejeita telefone inválido', async () => {
  const result = await request('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Ana Teste',
      phone: '51999998888',
    }),
  });

  assert.equal(result.status, 400);
  assert.equal(
    result.body.error,
    'phone deve estar no formato E.164 (ex.: +5551999998888)'
  );
});

test('rejeita optOut com canal inválido', async () => {
  const result = await request('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Ana Teste',
      email: `ana-${Date.now()}@example.com`,
      optOut: ['whatsapp'],
    }),
  });

  assert.equal(result.status, 400);
  assert.equal(
    result.body.error,
    'optOut deve ser uma lista com: fake, sms, email'
  );
});

test('lista e consulta contatos', async () => {
  const created = await request('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Contato Consulta',
      email: `consulta-${Date.now()}@example.com`,
    }),
  });

  assert.equal(created.status, 201);

  const list = await request('/contacts');

  assert.equal(list.status, 200);
  assert.ok(Array.isArray(list.body));

  const found = list.body.find(
    (contact) => contact.id === created.body.id
  );

  assert.ok(found);
  assert.deepEqual(found.optOut, []);

  const detail = await request(`/contacts/${created.body.id}`);

  assert.equal(detail.status, 200);
  assert.equal(detail.body.id, created.body.id);
});

test('envia notificação pelo canal fake', async () => {
  const contact = await request('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Contato Fake',
      email: `fake-${Date.now()}@example.com`,
    }),
  });

  assert.equal(contact.status, 201);

  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.body.id,
      channels: ['fake'],
      subject: 'Teste',
      message: 'Mensagem de teste',
    }),
  });

  assert.equal(result.status, 201);
  assert.ok(Array.isArray(result.body));
  assert.equal(result.body.length, 1);
  assert.equal(result.body[0].channel, 'fake');
  assert.equal(result.body[0].status, 'SENT');
  assert.equal(result.body[0].attempts, 1);
  assert.ok(result.body[0].providerId.startsWith('fake-'));
});

test('rejeita notificação sem campos obrigatórios', async () => {
  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({}),
  });

  assert.equal(result.status, 400);
  assert.equal(
    result.body.error,
    'contactId, channels (lista) e message são obrigatórios'
  );
});

async function createContact(data) {
  const result = await request('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Contato Teste',
      ...data,
    }),
  });

  assert.equal(result.status, 201);
  return result.body;
}

async function createFakeNotification(contactId) {
  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId,
      channels: ['fake'],
      subject: 'Teste',
      message: 'Mensagem de teste',
    }),
  });

  assert.equal(result.status, 201);
  return result.body[0];
}

test('rejeita canal desconhecido', async () => {
  const contact = await createContact({
    email: `canal-${Date.now()}@example.com`,
  });

  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.id,
      channels: ['whatsapp'],
      message: 'Teste',
    }),
  });

  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'canal desconhecido: whatsapp');
});

test('rejeita contato inexistente ao enviar notificação', async () => {
  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: 999999999,
      channels: ['fake'],
      message: 'Teste',
    }),
  });

  assert.equal(result.status, 404);
  assert.equal(result.body.error, 'contato não encontrado');
});

test('busca contato inexistente', async () => {
  const result = await request('/contacts/999999999');

  assert.equal(result.status, 404);
  assert.equal(result.body.error, 'contato não encontrado');
});

test('não envia para canal em optOut', async () => {
  const contact = await createContact({
    email: `optout-${Date.now()}@example.com`,
    optOut: ['fake'],
  });

  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.id,
      channels: ['fake'],
      message: 'Teste',
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body[0].status, 'FAILED');
  assert.equal(
    result.body[0].lastError,
    'contato optou por não receber fake'
  );
});

test('rejeita SMS sem telefone', async () => {
  const contact = await createContact({
    email: `sms-${Date.now()}@example.com`,
  });

  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.id,
      channels: ['sms'],
      message: 'Teste',
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body[0].status, 'FAILED');
  assert.equal(result.body[0].lastError, 'contato não possui telefone');
});

test('rejeita SMS com mais de 160 caracteres', async () => {
  const contact = await createContact({
    phone: '+5551999998888',
  });

  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.id,
      channels: ['sms'],
      message: 'x'.repeat(161),
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body[0].status, 'FAILED');
  assert.equal(
    result.body[0].lastError,
    'mensagem de SMS não pode passar de 160 caracteres'
  );
});

test('rejeita email sem endereço', async () => {
  const contact = await createContact({
    phone: '+5551999998888',
  });

  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.id,
      channels: ['email'],
      subject: 'Teste',
      message: 'Mensagem',
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body[0].status, 'FAILED');
  assert.equal(result.body[0].lastError, 'contato não possui email');
});

test('rejeita email sem subject', async () => {
  const contact = await createContact({
    email: `subject-${Date.now()}@example.com`,
  });

  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.id,
      channels: ['email'],
      message: 'Mensagem',
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body[0].status, 'FAILED');
  assert.equal(result.body[0].lastError, 'email exige subject');
});

test('envia SMS com sucesso', async () => {
  const contact = await createContact({
    phone: '+5551999998888',
  });

  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.id,
      channels: ['sms'],
      message: 'SMS de teste',
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body[0].status, 'SENT');
  assert.equal(result.body[0].attempts, 1);
});

test('envia email com sucesso', async () => {
  const contact = await createContact({
    email: `email-${Date.now()}@example.com`,
  });

  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.id,
      channels: ['email'],
      subject: 'Assunto',
      message: 'Email de teste',
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body[0].status, 'SENT');
  assert.equal(result.body[0].attempts, 1);
});

test('processa canais duplicados apenas uma vez', async () => {
  const contact = await createContact({
    email: `duplicado-${Date.now()}@example.com`,
  });

  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.id,
      channels: ['fake', 'fake'],
      message: 'Teste',
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body.length, 1);
});

test('bloqueia o sexto envio no mesmo minuto', async () => {
  const contact = await createContact({
    email: `limite-${Date.now()}@example.com`,
  });

  for (let index = 0; index < 5; index++) {
    const result = await request('/notifications', {
      method: 'POST',
      body: JSON.stringify({
        contactId: contact.id,
        channels: ['fake'],
        message: `Mensagem ${index}`,
      }),
    });

    assert.equal(result.status, 201);
  }

  const sixth = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.id,
      channels: ['fake'],
      message: 'Sexta mensagem',
    }),
  });

  assert.equal(sixth.status, 429);
  assert.equal(
    sixth.body.error,
    'limite de 5 notificações por minuto para este contato'
  );
});

test('lista e filtra notificações', async () => {
  const contact = await createContact({
    email: `filtro-${Date.now()}@example.com`,
  });

  const notification = await createFakeNotification(contact.id);
  const result = await request(
    `/notifications?status=sent&channel=fake&contactId=${contact.id}`
  );

  assert.equal(result.status, 200);
  assert.ok(Array.isArray(result.body));
  assert.ok(result.body.some((item) => item.id === notification.id));
});

test('consulta uma notificação com o contato', async () => {
  const contact = await createContact({
    email: `detalhe-${Date.now()}@example.com`,
  });

  const notification = await createFakeNotification(contact.id);
  const result = await request(`/notifications/${notification.id}`);

  assert.equal(result.status, 200);
  assert.equal(result.body.id, notification.id);
  assert.equal(result.body.contact.id, contact.id);
});

test('rejeita notificação inexistente no detalhe', async () => {
  const result = await request('/notifications/999999999');

  assert.equal(result.status, 404);
  assert.equal(result.body.error, 'notificação não encontrada');
});

test('consulta a caixa de entrada fake', async () => {
  const contact = await createContact({
    email: `inbox-${Date.now()}@example.com`,
  });

  await createFakeNotification(contact.id);
  const result = await request(`/fake-inbox/${contact.id}`);

  assert.equal(result.status, 200);
  assert.ok(Array.isArray(result.body));
  assert.ok(result.body.length >= 1);
});

test('rejeita retry de notificação inexistente', async () => {
  const result = await request('/notifications/999999999/retry', {
    method: 'POST',
  });

  assert.equal(result.status, 404);
  assert.equal(result.body.error, 'notificação não encontrada');
});

test('rejeita retry de notificação já enviada', async () => {
  const contact = await createContact({
    email: `retry-enviada-${Date.now()}@example.com`,
  });

  const notification = await createFakeNotification(contact.id);
  const result = await request(
    `/notifications/${notification.id}/retry`,
    { method: 'POST' }
  );

  assert.equal(result.status, 409);
  assert.equal(result.body.error, 'notificação já foi enviada');
});

test('rejeita retry de notificação em optOut', async () => {
  const contact = await createContact({
    email: `retry-optout-${Date.now()}@example.com`,
    optOut: ['fake'],
  });

  const created = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.id,
      channels: ['fake'],
      message: 'Teste',
    }),
  });

  const notification = created.body[0];
  const result = await request(
    `/notifications/${notification.id}/retry`,
    { method: 'POST' }
  );

  assert.equal(result.status, 422);
  assert.equal(
    result.body.error,
    'contato optou por não receber fake'
  );
});

test('envia notificação pelo canal push', async () => {
  const contact = await request('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Contato Push',
      email: `push-${Date.now()}@example.com`,
    }),
  });

  assert.equal(contact.status, 201);

  const result = await request('/notifications', {
    method: 'POST',
    body: JSON.stringify({
      contactId: contact.body.id,
      channels: ['push'],
      message: 'Mensagem push',
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body.length, 1);
  assert.equal(result.body[0].channel, 'push');
  assert.equal(result.body[0].status, 'SENT');
  assert.ok(result.body[0].providerId.startsWith('push-'));
});
