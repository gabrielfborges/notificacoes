import type { ChannelName } from '../../domain/channel.js';
import type { Notification } from '../../domain/notification.js';
import type { NotificationStatus } from '../../domain/notification-status.js';
import type {
  NotificationFilter,
  NotificationRepository,
} from '../../domain/ports/notification-repository.js';

export interface ListNotificationsInput {
  status?: NotificationStatus;
  channel?: ChannelName;
  contactId?: number;
}

export class ListNotifications {
  constructor(
    private readonly notifications: NotificationRepository
  ) {}

  async execute(
    input: ListNotificationsInput = {}
  ): Promise<readonly Notification[]> {
    const filter: NotificationFilter = {
      status: input.status,
      channel: input.channel,
      contactId: input.contactId,
    };

    return this.notifications.findAll(filter);
  }
}