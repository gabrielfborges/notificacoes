import type { Contact } from '../../../domain/contact.js';
import type { Notification } from '../../../domain/notification.js';
import type { FakeInboxMessage } from '../../../domain/ports/inbox-reader.js';

export function contactToJson(contact: Contact) {
  return {
    id: contact.id,
    name: contact.name,
    email: contact.email,
    phone: contact.phone,
    optOut: [...contact.optOut],
    createdAt: contact.createdAt,
  };
}

export function notificationToJson(
  notification: Notification
) {
  return {
    id: notification.id,
    contactId: notification.contactId,
    channel: notification.channel,
    subject: notification.subject,
    message: notification.message,
    status: notification.status,
    attempts: notification.attempts,
    lastError: notification.lastError,
    providerId: notification.providerId,
    createdAt: notification.createdAt,
    sentAt: notification.sentAt,
  };
}

export function notificationDetailToJson(
  notification: Notification,
  contact: Contact
) {
  return {
    ...notificationToJson(notification),
    contact: {
      id: contact.id,
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      optOut: contact.optOut.join(','),
      createdAt: contact.createdAt,
    },
  };
}

export function inboxMessageToJson(
  message: FakeInboxMessage
) {
  return {
    id: message.id,
    contactId: message.contactId,
    subject: message.subject,
    message: message.message,
    receivedAt: message.receivedAt,
  };
}