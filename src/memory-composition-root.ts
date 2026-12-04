import { CreateContact } from './application/use-cases/create-contact.js';
import { GetContact } from './application/use-cases/get-contact.js';
import { GetFakeInbox } from './application/use-cases/get-fake-inbox.js';
import { GetNotification } from './application/use-cases/get-notification.js';
import { ListContacts } from './application/use-cases/list-contacts.js';
import { ListNotifications } from './application/use-cases/list-notifications.js';
import { RetryNotification } from './application/use-cases/retry-notification.js';
import { SendNotification } from './application/use-cases/send-notification.js';

import { FakeChannel } from './adapters/outbound/channels/fake-channel.js';
import { EmailChannel } from './adapters/outbound/channels/email-channel.js';
import { MathRandomSource } from './adapters/outbound/channels/math-random-source.js';
import { MapChannelRegistry } from './adapters/outbound/channels/map-channel-registry.js';
import { SmsChannel } from './adapters/outbound/channels/sms-channel.js';
import { UuidIdGenerator } from './adapters/outbound/channels/uuid-id-generator.js';

import { MemoryContactRepository } from './adapters/outbound/memory/memory-contact-repository.js';
import { MemoryInboxReader } from './adapters/outbound/memory/memory-inbox-reader.js';
import { MemoryNotificationRepository } from './adapters/outbound/memory/memory-notification-repository.js';
import { SystemClock } from './adapters/outbound/memory/system-clock.js';
import { PushChannel } from './adapters/outbound/channels/push-channel.js';

export function createInMemoryCompositionRoot() {
  const contacts = new MemoryContactRepository();
  const notifications =
    new MemoryNotificationRepository();

  const inbox = new MemoryInboxReader();
  const clock = new SystemClock();
  const ids = new UuidIdGenerator();
  const random = new MathRandomSource();

  const channels = new MapChannelRegistry([
    new FakeChannel(inbox, ids, clock),
    new SmsChannel(0, ids, random),
    new EmailChannel(ids),
    new PushChannel(ids),
  ]);

  return {
    contacts,
    notifications,
    inbox,
    channels,

    createContact: new CreateContact(contacts),

    listContacts: new ListContacts(contacts),

    getContact: new GetContact(contacts),

    sendNotification: new SendNotification(
      contacts,
      notifications,
      channels,
      clock
    ),

    listNotifications: new ListNotifications(
      notifications
    ),

    getNotification: new GetNotification(
      notifications
    ),

    retryNotification: new RetryNotification(
      contacts,
      notifications,
      channels,
      clock
    ),

    getFakeInbox: new GetFakeInbox(inbox),
  };
}