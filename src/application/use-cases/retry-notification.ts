import {
  ContactNotFoundError,
  DeliveryError,
  InvalidChannelError,
  NotificationNotFoundError,
  NotificationValidationError,
} from '../../domain/errors.js';
import type { ContactRepository } from '../../domain/ports/contact-repository.js';
import type { ChannelRegistry } from '../../domain/ports/channel-registry.js';
import type { Clock } from '../../domain/ports/clock.js';
import type { NotificationRepository } from '../../domain/ports/notification-repository.js';
import type { Notification } from '../../domain/notification.js';

export class RetryNotification {
  constructor(
    private readonly contacts: ContactRepository,
    private readonly notifications: NotificationRepository,
    private readonly channels: ChannelRegistry,
    private readonly clock: Clock
  ) {}

  async execute(id: number): Promise<Notification> {
    const notification =
      await this.notifications.findById(id);

    if (!notification) {
      throw new NotificationNotFoundError(
        'notificação não encontrada'
      );
    }

    notification.assertCanRetry();

    const contact = await this.contacts.findById(
      notification.contactId
    );

    if (!contact) {
      throw new ContactNotFoundError('contato não encontrado');
    }

    const sender = this.channels.find(notification.channel);

    if (!sender) {
      throw new InvalidChannelError(
        `canal desconhecido: ${notification.channel}`
      );
    }

    if (contact.hasOptedOut(notification.channel)) {
      throw new NotificationValidationError(
        `contato optou por não receber ${notification.channel}`
      );
    }

    const validationError = sender.validate(
      contact,
      notification
    );

    if (validationError) {
      throw new NotificationValidationError(validationError);
    }

    try {
      const delivery = await sender.send(
        contact,
        notification
      );

      notification.markSent(
        delivery.providerId,
        this.clock.now()
      );

      return this.notifications.update(notification);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'falha no envio';

      notification.markFailed(message);
      await this.notifications.update(notification);

      throw new DeliveryError(
        message,
        notification.id!
      );
    }
  }
}