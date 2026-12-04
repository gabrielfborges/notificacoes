import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

import { createChannelName } from '../../../domain/channel.js';
import type { Contact } from '../../../domain/contact.js';
import type { Notification } from '../../../domain/notification.js';
import type {
  DeliveryResult,
  NotificationChannel,
} from '../../../domain/ports/notification-channel.js';

export interface SmtpEmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

export class SmtpEmailChannel
  implements NotificationChannel
{
  readonly name = createChannelName('email');

  private readonly transporter: Transporter;

  constructor(
    private readonly config: SmtpEmailConfig
  ) {
    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });
  }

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
    const result = await this.transporter.sendMail({
      from: this.config.from,
      to: {
        name: contact.name,
        address: contact.email!,
      },
      subject: notification.subject!,
      text: notification.message,
    });

    return {
      providerId: result.messageId,
    };
  }
}