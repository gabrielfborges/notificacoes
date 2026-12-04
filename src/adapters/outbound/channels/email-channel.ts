import { createChannelName } from '../../../domain/channel.js';
import type { Contact } from '../../../domain/contact.js';
import type { Notification } from '../../../domain/notification.js';
import type { IdGenerator } from '../../../domain/ports/id-generator.js';
import type {
  DeliveryResult,
  NotificationChannel,
} from '../../../domain/ports/notification-channel.js';

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

export class EmailChannel implements NotificationChannel {
  readonly name = createChannelName('email');

  constructor(
    private readonly ids: IdGenerator
  ) {}

  validate(
    contact: Contact,
    notification: Notification
  ): string | null {
    if (!contact.email) {
      return 'contato não possui email';
    }

    if (!notification.subject) {
      return 'email exige subject';
    }

    return null;
  }

  async send(
    contact: Contact,
    notification: Notification
  ): Promise<DeliveryResult> {
    await delay(300);

    const providerId =
      `<${this.ids.next()}@notificacoes.local>`;

    console.log(
      `[EMAIL] From: no-reply@notificacoes.local\n` +
      `        To: ${contact.name} <${contact.email}>\n` +
      `        Subject: ${notification.subject}\n\n` +
      `        ${notification.message}`
    );

    return { providerId };
  }
}