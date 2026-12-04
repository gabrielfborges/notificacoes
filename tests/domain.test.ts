import test from 'node:test';
import assert from 'node:assert/strict';

import { createChannelName } from '../src/domain/channel.js';
import { Contact } from '../src/domain/contact.js';
import {
  ContactValidationError,
  NotificationConflictError,
  RetryLimitError,
} from '../src/domain/errors.js';
import { Notification } from '../src/domain/notification.js';
import { NotificationStatus } from '../src/domain/notification-status.js';

test('cria contato válido', () => {
  const contact = Contact.create({
    name: 'Ana Teste',
    email: 'ana@example.com',
  });

  assert.equal(contact.name, 'Ana Teste');
  assert.equal(contact.email, 'ana@example.com');
  assert.equal(contact.phone, null);
});

test('rejeita nome inválido', () => {
  assert.throws(
    () =>
      Contact.create({
        name: 'A',
        email: 'ana@example.com',
      }),
    ContactValidationError
  );
});

test('rejeita email inválido', () => {
  assert.throws(
    () =>
      Contact.create({
        name: 'Ana Teste',
        email: 'email-invalido',
      }),
    ContactValidationError
  );
});

test('rejeita contato sem email e sem telefone', () => {
  assert.throws(
    () =>
      Contact.create({
        name: 'Ana Teste',
      }),
    ContactValidationError
  );
});

test('identifica optOut de canal', () => {
  const fake = createChannelName('fake');

  const contact = Contact.create({
    name: 'Ana Teste',
    email: 'ana@example.com',
    optOut: [fake],
  });

  assert.equal(contact.hasOptedOut(fake), true);
});

test('cria notificação pendente', () => {
  const notification = Notification.create({
    contactId: 1,
    channel: createChannelName('fake'),
    message: 'Mensagem',
  });

  assert.equal(
    notification.status,
    NotificationStatus.PENDING
  );
  assert.equal(notification.attempts, 0);
});

test('marca notificação como enviada', () => {
  const notification = Notification.create({
    contactId: 1,
    channel: createChannelName('fake'),
    message: 'Mensagem',
  });

  notification.markSent('provider-1');

  assert.equal(notification.status, NotificationStatus.SENT);
  assert.equal(notification.attempts, 1);
  assert.equal(notification.providerId, 'provider-1');
  assert.equal(notification.lastError, null);
});

test('marca notificação como falha', () => {
  const notification = Notification.create({
    contactId: 1,
    channel: createChannelName('fake'),
    message: 'Mensagem',
  });

  notification.markFailed('provedor indisponível');

  assert.equal(notification.status, NotificationStatus.FAILED);
  assert.equal(notification.attempts, 1);
  assert.equal(
    notification.lastError,
    'provedor indisponível'
  );
});

test('não permite retry de notificação enviada', () => {
  const notification = Notification.create({
    contactId: 1,
    channel: createChannelName('fake'),
    message: 'Mensagem',
  });

  notification.markSent('provider-1');

  assert.throws(
    () => notification.assertCanRetry(),
    NotificationConflictError
  );
});

test('não permite retry depois de três tentativas', () => {
  const notification = Notification.restore({
    contactId: 1,
    channel: createChannelName('fake'),
    message: 'Mensagem',
    status: NotificationStatus.FAILED,
    attempts: 3,
    lastError: 'erro',
    providerId: null,
    sentAt: null,
  });

  assert.throws(
    () => notification.assertCanRetry(),
    RetryLimitError
  );
});