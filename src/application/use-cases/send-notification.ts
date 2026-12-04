import type { ChannelName } from '../../domain/channel.js';
import type { Contact } from '../../domain/contact.js';
import { ContactNotFoundError, InvalidChannelError, NotificationValidationError, RateLimitExceededError } from '../../domain/errors.js';
import { Notification } from '../../domain/notification.js';
import type { ChannelRegistry } from '../../domain/ports/channel-registry.js';
import type { Clock } from '../../domain/ports/clock.js';
import type { ContactRepository } from '../../domain/ports/contact-repository.js';
import type { NotificationRepository } from '../../domain/ports/notification-repository.js';

export interface SendNotificationInput {
  contactId: number;
  channels: readonly ChannelName[];
  subject?: string | null;
  message: string;
}

export class SendNotification {
  constructor(
    private readonly contacts: ContactRepository,
    private readonly notifications: NotificationRepository,
    private readonly channels: ChannelRegistry,
    private readonly clock: Clock
  ) {}

  async execute(
    input: SendNotificationInput
  ): Promise<readonly Notification[]> {
    if (
      !input.contactId ||
      input.channels.length === 0 ||
      !input.message
    ) {
      throw new NotificationValidationError(
        'contactId, channels (lista) e message são obrigatórios'
      );
    }

    const contact = await this.contacts.findById(input.contactId);

    if (!contact) {
      throw new ContactNotFoundError('contato não encontrado');
    }

    const oneMinuteAgo = new Date(
      this.clock.now().getTime() - 60 * 1000
    );

    const recent = await this.notifications.countSince(
      contact.id!,
      oneMinuteAgo
    );

    if (recent + input.channels.length > 5) {
      throw new RateLimitExceededError(
        'limite de 5 notificações por minuto para este contato'
      );
    }

    const results: Notification[] = [];
    const uniqueChannels = new Set(input.channels);

    for (const channel of uniqueChannels) {
      const sender = this.channels.find(channel);

      if (!sender) {
        throw new InvalidChannelError(
          `canal desconhecido: ${channel}`
        );
      }

      const notification = Notification.create({
        contactId: contact.id!,
        channel,
        subject: input.subject,
        message: input.message,
        createdAt: this.clock.now(),
      });

      const validationError = this.validateChannel(
        contact,
        notification,
        sender
      );

      if (validationError) {
        notification.failValidation(validationError);
        results.push(await this.notifications.save(notification));
        continue;
      }

      let persisted = await this.notifications.save(notification);

      try {
        const delivery = await sender.send(contact, persisted);

        persisted.markSent(
          delivery.providerId,
          this.clock.now()
        );

        persisted = await this.notifications.update(persisted);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'falha no envio';

        persisted.markFailed(message);
        persisted = await this.notifications.update(persisted);
      }

      results.push(persisted);
    }

    return results;
  }

  private validateChannel(
    contact: Contact,
    notification: Notification,
    sender: {
      validate(
        contact: Contact,
        notification: Notification
      ): string | null;
    }
  ): string | null {
    if (contact.hasOptedOut(notification.channel)) {
      return `contato optou por não receber ${notification.channel}`;
    }

    return sender.validate(contact, notification);
  }
}