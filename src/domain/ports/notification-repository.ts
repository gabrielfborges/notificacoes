import type { ChannelName } from '../channel.js';
import type { Notification } from '../notification.js';
import type { NotificationStatus } from '../notification-status.js';

export interface NotificationFilter {
  status?: NotificationStatus;
  channel?: ChannelName;
  contactId?: number;
}

export interface NotificationRepository {
  save(notification: Notification): Promise<Notification>;
  update(notification: Notification): Promise<Notification>;
  findById(id: number): Promise<Notification | null>;
  findAll(filter?: NotificationFilter): Promise<readonly Notification[]>;
  countSince(contactId: number, since: Date): Promise<number>;
}