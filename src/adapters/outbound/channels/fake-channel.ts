import { createChannelName } from '../../../domain/channel.js';
import type { Contact } from '../../../domain/contact.js';
import type { Notification } from '../../../domain/notification.js';
import type { Clock } from '../../../domain/ports/clock.js';
import type { IdGenerator } from '../../../domain/ports/id-generator.js';
import type { InboxWriter } from '../../../domain/ports/inbox-writer.js';
import type {
  DeliveryResult,
  NotificationChannel,
} from '../../../domain/ports/notification-channel.js';

export class FakeChannel implements NotificationChannel {
  readonly name = createChannelName('fake');

  constructor(
    private readonly inbox: InboxWriter,
    private readonly ids: IdGenerator,
    private readonly clock: Clock
  ) {}

  validate(): string | null {
    return null;
  }

  async send(
    contact: Contact,
    notification: Notification
  ): Promise<DeliveryResult> {
    const providerId = `fake-${this.ids.next()}`;

    this.inbox.add({
      id: providerId,
      contactId: contact.id!,
      subject: notification.subject,
      message: notification.message,
      receivedAt: this.clock.now(),
    });

    return { providerId };
  }
}