import { createChannelName } from '../../../domain/channel.js';
import type { Contact } from '../../../domain/contact.js';
import type { Notification } from '../../../domain/notification.js';
import type { IdGenerator } from '../../../domain/ports/id-generator.js';
import type {
  DeliveryResult,
  NotificationChannel,
} from '../../../domain/ports/notification-channel.js';
import type { RandomSource } from '../../../domain/ports/random-source.js';

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

export class SmsChannel implements NotificationChannel {
  readonly name = createChannelName('sms');

  constructor(
    private readonly failureRate: number,
    private readonly ids: IdGenerator,
    private readonly random: RandomSource
  ) {}

  validate(
    contact: Contact,
    notification: Notification
  ): string | null {
    if (!contact.phone) {
      return 'contato não possui telefone';
    }

    if (notification.message.length > 160) {
      return 'mensagem de SMS não pode passar de 160 caracteres';
    }

    return null;
  }

  async send(
    contact: Contact,
    notification: Notification
  ): Promise<DeliveryResult> {
    await delay(150);

    if (this.random.next() < this.failureRate) {
      throw new Error('operadora de SMS indisponível');
    }

    const providerId = `sms-${this.ids.next().slice(0, 8)}`;

    console.log(
      `[SMS] para ${contact.phone}: ${notification.message}`
    );

    return { providerId };
  }
}