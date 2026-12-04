import { createChannelName } from '../../../domain/channel.js';
import type { Contact } from '../../../domain/contact.js';
import type { Notification } from '../../../domain/notification.js';
import type { IdGenerator } from '../../../domain/ports/id-generator.js';
import type {
  DeliveryResult,
  NotificationChannel,
} from '../../../domain/ports/notification-channel.js';

export class PushChannel implements NotificationChannel {
  readonly name = createChannelName('push');

  constructor(
    private readonly ids: IdGenerator
  ) {}

  validate(): string | null {
    return null;
  }

  async send(
    contact: Contact,
    notification: Notification
  ): Promise<DeliveryResult> {
    const providerId =
      `push-${this.ids.next().slice(0, 8)}`;

    console.log(
      `[PUSH] contato ${contact.id}: ${notification.message}`
    );

    return { providerId };
  }
}