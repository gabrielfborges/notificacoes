import express from 'express';

import type { ChannelRegistry } from '../../../domain/ports/channel-registry.js';
import type { CreateContact } from '../../../application/use-cases/create-contact.js';
import type { GetContact } from '../../../application/use-cases/get-contact.js';
import type { GetFakeInbox } from '../../../application/use-cases/get-fake-inbox.js';
import type { GetNotification } from '../../../application/use-cases/get-notification.js';
import type { ListContacts } from '../../../application/use-cases/list-contacts.js';
import type { ListNotifications } from '../../../application/use-cases/list-notifications.js';
import type { RetryNotification } from '../../../application/use-cases/retry-notification.js';
import type { SendNotification } from '../../../application/use-cases/send-notification.js';

import { errorHandler } from './error-handler.js';
import { createRoutes } from './routes.js';

export interface AppDependencies {
  channels: ChannelRegistry;
  createContact: CreateContact;
  listContacts: ListContacts;
  getContact: GetContact;
  sendNotification: SendNotification;
  listNotifications: ListNotifications;
  getNotification: GetNotification;
  retryNotification: RetryNotification;
  getFakeInbox: GetFakeInbox;
}

export function createApp(
  dependencies: AppDependencies
) {
  const app = express();

  app.use(express.json());
  app.use(createRoutes(dependencies));
  app.use(errorHandler);

  return app;
}