import type { Contact } from '../contact.js';
import type { Notification } from '../notification.js';
import type { ChannelName } from '../channel.js';

export interface DeliveryResult {
  providerId: string;
}

export interface NotificationChannel {
  readonly name: ChannelName;

  validate(
    contact: Contact,
    notification: Notification
  ): string | null;

  send(
    contact: Contact,
    notification: Notification
  ): Promise<DeliveryResult>;
}