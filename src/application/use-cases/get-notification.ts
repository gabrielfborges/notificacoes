import type { Notification } from '../../domain/notification.js';
import {
  NotificationNotFoundError,
} from '../../domain/errors.js';
import type { NotificationRepository } from '../../domain/ports/notification-repository.js';

export class GetNotification {
  constructor(
    private readonly notifications: NotificationRepository
  ) {}

  async execute(id: number): Promise<Notification> {
    const notification = await this.notifications.findById(id);

    if (!notification) {
      throw new NotificationNotFoundError(
        'notificação não encontrada'
      );
    }

    return notification;
  }
}