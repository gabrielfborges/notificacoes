import { PrismaClient } from '@prisma/client';
import { createChannelName } from '../../../domain/channel.js';
import { Notification } from '../../../domain/notification.js';
import type { NotificationStatus } from '../../../domain/notification-status.js';
import type {
  NotificationFilter,
  NotificationRepository,
} from '../../../domain/ports/notification-repository.js';

export class PrismaNotificationRepository
  implements NotificationRepository
{
  constructor(
    private readonly prisma: PrismaClient
  ) {}

  async save(
    notification: Notification
  ): Promise<Notification> {
    const record = await this.prisma.notification.create({
      data: {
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
      },
    });

    return this.toDomain(record);
  }

  async update(
    notification: Notification
  ): Promise<Notification> {
    const record = await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: notification.status,
        attempts: notification.attempts,
        lastError: notification.lastError,
        providerId: notification.providerId,
        sentAt: notification.sentAt,
      },
    });

    return this.toDomain(record);
  }

  async findById(id: number): Promise<Notification | null> {
    const record =
      await this.prisma.notification.findUnique({
        where: { id },
      });

    return record ? this.toDomain(record) : null;
  }

  async findAll(
    filter: NotificationFilter = {}
  ): Promise<readonly Notification[]> {
    const where: {
      status?: string;
      channel?: string;
      contactId?: number;
    } = {};

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.channel) {
      where.channel = filter.channel;
    }

    if (filter.contactId) {
      where.contactId = filter.contactId;
    }

    const records = await this.prisma.notification.findMany({
      where,
      orderBy: { id: 'desc' },
    });

    return records.map((record) => this.toDomain(record));
  }

  async countSince(
    contactId: number,
    since: Date
  ): Promise<number> {
    return this.prisma.notification.count({
      where: {
        contactId,
        createdAt: {
          gte: since,
        },
      },
    });
  }

  private toDomain(record: {
    id: number;
    contactId: number;
    channel: string;
    subject: string | null;
    message: string;
    status: string;
    attempts: number;
    lastError: string | null;
    providerId: string | null;
    createdAt: Date;
    sentAt: Date | null;
  }): Notification {
    return Notification.restore({
      id: record.id,
      contactId: record.contactId,
      channel: createChannelName(record.channel),
      subject: record.subject,
      message: record.message,
      status: record.status as NotificationStatus,
      attempts: record.attempts,
      lastError: record.lastError,
      providerId: record.providerId,
      createdAt: record.createdAt,
      sentAt: record.sentAt,
    });
  }
}