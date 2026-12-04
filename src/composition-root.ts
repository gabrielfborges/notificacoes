import 'dotenv/config';

import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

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

import { PrismaContactRepository } from './adapters/outbound/prisma/prisma-contact-repository.js';
import { PrismaNotificationRepository } from './adapters/outbound/prisma/prisma-notification-repository.js';

import { MemoryInboxReader } from './adapters/outbound/memory/memory-inbox-reader.js';
import { SystemClock } from './adapters/outbound/memory/system-clock.js';

import { PushChannel } from './adapters/outbound/channels/push-channel.js';
import { SmtpEmailChannel, } from './adapters/outbound/channels/smtp-email-channel.js';

export function createCompositionRoot() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL não definida');
  }

  const smsFailureRate = process.env.SMS_FAILURE_RATE
    ? Number(process.env.SMS_FAILURE_RATE)
    : 0.2;

  const port = process.env.PORT
    ? Number(process.env.PORT)
    : 3007;

  const prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({
      url: databaseUrl,
    }),
  });

  const clock = new SystemClock();
  const ids = new UuidIdGenerator();
  const random = new MathRandomSource();
  const inbox = new MemoryInboxReader();

  const mailProvider =
  process.env.MAIL_PROVIDER ?? 'fake';

const emailChannel =
  mailProvider === 'smtp'
    ? new SmtpEmailChannel({
        host: process.env.SMTP_HOST ?? '',
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: process.env.SMTP_SECURE === 'true',
        user: process.env.SMTP_USER ?? '',
        pass: process.env.SMTP_PASS ?? '',
        from:
          process.env.MAIL_FROM ??
          'no-reply@notificacoes.local',
      })
    : new EmailChannel(ids);

  const channels = new MapChannelRegistry([
    new FakeChannel(inbox, ids, clock),
    new SmsChannel(smsFailureRate, ids, random),
    emailChannel,
    new PushChannel(ids),
  ]);

  const contacts = new PrismaContactRepository(prisma);
  const notifications =
    new PrismaNotificationRepository(prisma);

  return {
    port,
    prisma,
    contacts,
    notifications,
    channels,
    inbox,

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