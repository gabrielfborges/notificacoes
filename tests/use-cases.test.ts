import test from 'node:test';
import assert from 'node:assert/strict';

import { createChannelName } from '../src/domain/channel.js';
import { Contact } from '../src/domain/contact.js';
import { Notification } from '../src/domain/notification.js';
import type { Clock } from '../src/domain/ports/clock.js';
import type {
  DeliveryResult,
  NotificationChannel,
} from '../src/domain/ports/notification-channel.js';

import { CreateContact } from '../src/application/use-cases/create-contact.js';
import { RetryNotification } from '../src/application/use-cases/retry-notification.js';
import { SendNotification } from '../src/application/use-cases/send-notification.js';

import { FakeChannel } from '../src/adapters/outbound/channels/fake-channel.js';
import { MapChannelRegistry } from '../src/adapters/outbound/channels/map-channel-registry.js';
import { MemoryContactRepository } from '../src/adapters/outbound/memory/memory-contact-repository.js';
import { MemoryInboxReader } from '../src/adapters/outbound/memory/memory-inbox-reader.js';
import { MemoryNotificationRepository } from '../src/adapters/outbound/memory/memory-notification-repository.js';

class FixedClock implements Clock {
  private readonly current = new Date(
    '2026-01-01T12:00:00.000Z'
  );

  now(): Date {
    return new Date(this.current);
  }
}

class TestIdGenerator {
  private counter = 0;

  next(): string {
    this.counter += 1;
    return `id-${this.counter}`;
  }
}

class TestRandomSource {
  next(): number {
    return 0;
  }
}

class FlakyChannel implements NotificationChannel {
  readonly name = createChannelName('flaky');

  private attempts = 0;

  validate(): string | null {
    return null;
  }

  async send(): Promise<DeliveryResult> {
    this.attempts += 1;

    if (this.attempts === 1) {
      throw new Error('provedor indisponível');
    }

    return {
      providerId: 'flaky-success',
    };
  }
}

function createFakeDependencies() {
  const contacts = new MemoryContactRepository();
  const notifications =
    new MemoryNotificationRepository();
  const inbox = new MemoryInboxReader();
  const clock = new FixedClock();
  const ids = new TestIdGenerator();
  const random = new TestRandomSource();

  const channels = new MapChannelRegistry([
    new FakeChannel(inbox, ids, clock),
  ]);

  return {
    contacts,
    notifications,
    inbox,
    clock,
    channels,
    createContact: new CreateContact(contacts),
    sendNotification: new SendNotification(
      contacts,
      notifications,
      channels,
      clock
    ),
  };
}

test('caso de uso cria contato', async () => {
  const dependencies = createFakeDependencies();

  const contact =
    await dependencies.createContact.execute({
      name: 'Ana Teste',
      email: 'ana@example.com',
    });

  assert.equal(contact.id, 1);
  assert.equal(contact.name, 'Ana Teste');

  const saved = await dependencies.contacts.findById(1);

  assert.ok(saved);
  assert.equal(saved.email, 'ana@example.com');
});

test('caso de uso envia notificação fake', async () => {
  const dependencies = createFakeDependencies();

  const contact =
    await dependencies.createContact.execute({
      name: 'Ana Teste',
      email: 'ana@example.com',
    });

  const result =
    await dependencies.sendNotification.execute({
      contactId: contact.id!,
      channels: [createChannelName('fake')],
      message: 'Mensagem de teste',
    });

  assert.equal(result.length, 1);
  assert.equal(result[0].status, 'SENT');
  assert.equal(result[0].attempts, 1);

  const inbox =
    await dependencies.inbox.findByContactId(contact.id!);

  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].message, 'Mensagem de teste');
});

test('caso de uso respeita optOut', async () => {
  const dependencies = createFakeDependencies();

  const contact =
    await dependencies.createContact.execute({
      name: 'Ana Teste',
      email: 'ana@example.com',
      optOut: [createChannelName('fake')],
    });

  const result =
    await dependencies.sendNotification.execute({
      contactId: contact.id!,
      channels: [createChannelName('fake')],
      message: 'Mensagem de teste',
    });

  assert.equal(result[0].status, 'FAILED');
  assert.equal(result[0].attempts, 0);
});

test('caso de uso aplica limite de cinco notificações', async () => {
  const dependencies = createFakeDependencies();

  const contact =
    await dependencies.createContact.execute({
      name: 'Ana Teste',
      email: 'ana@example.com',
    });

  for (let index = 0; index < 5; index++) {
    await dependencies.sendNotification.execute({
      contactId: contact.id!,
      channels: [createChannelName('fake')],
      message: `Mensagem ${index}`,
    });
  }

  await assert.rejects(
    () =>
      dependencies.sendNotification.execute({
        contactId: contact.id!,
        channels: [createChannelName('fake')],
        message: 'Sexta mensagem',
      }),
    /limite de 5 notificações por minuto/
  );
});

test('retry funciona depois de falha do provedor', async () => {
  const contacts = new MemoryContactRepository();
  const notifications =
    new MemoryNotificationRepository();
  const clock = new FixedClock();

  const contact = await contacts.save(
    Contact.create({
      name: 'Ana Teste',
      email: 'ana@example.com',
    })
  );

  const flakyChannel = new FlakyChannel();

  const channels = new MapChannelRegistry([
    flakyChannel,
  ]);

  const sendNotification = new SendNotification(
    contacts,
    notifications,
    channels,
    clock
  );

  const retryNotification = new RetryNotification(
    contacts,
    notifications,
    channels,
    clock
  );

  const created = await sendNotification.execute({
    contactId: contact.id!,
    channels: [createChannelName('flaky')],
    message: 'Mensagem',
  });

  assert.equal(created[0].status, 'FAILED');
  assert.equal(created[0].attempts, 1);

  const retried = await retryNotification.execute(
    created[0].id!
  );

  assert.equal(retried.status, 'SENT');
  assert.equal(retried.attempts, 2);
  assert.equal(retried.providerId, 'flaky-success');
});