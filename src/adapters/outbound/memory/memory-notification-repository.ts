import type { ChannelName } from '../../../domain/channel.js';
import { Notification } from '../../../domain/notification.js';
import type {
  NotificationFilter,
  NotificationRepository,
} from '../../../domain/ports/notification-repository.js';

export class MemoryNotificationRepository
  implements NotificationRepository
{
  private readonly notifications = new Map<
    number,
    Notification
  >();

  private nextId = 1;

  async save(notification: Notification): Promise<Notification> {
    const persisted = notification.id
      ? notification
      : Notification.restore({
          id: this.nextId++,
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
        });

    this.notifications.set(persisted.id!, persisted);
    return persisted;
  }

  async update(notification: Notification): Promise<Notification> {
    if (!notification.id) {
      throw new Error(
        'não é possível atualizar notificação sem id'
      );
    }

    this.notifications.set(notification.id, notification);
    return notification;
  }

  async findById(id: number): Promise<Notification | null> {
    return this.notifications.get(id) ?? null;
  }

  async findAll(
    filter: NotificationFilter = {}
  ): Promise<readonly Notification[]> {
    return [...this.notifications.values()]
      .filter((notification) => {
        if (
          filter.status &&
          notification.status !== filter.status
        ) {
          return false;
        }

        if (
          filter.channel &&
          notification.channel !== filter.channel
        ) {
          return false;
        }

        if (
          filter.contactId &&
          notification.contactId !== filter.contactId
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => b.id! - a.id!);
  }

  async countSince(
    contactId: number,
    since: Date
  ): Promise<number> {
    return [...this.notifications.values()].filter(
      (notification) =>
        notification.contactId === contactId &&
        notification.createdAt >= since
    ).length;
  }
}