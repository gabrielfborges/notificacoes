import type { ChannelName } from './channel.js';
import {
  NotificationConflictError,
  NotificationValidationError,
  RetryLimitError,
} from './errors.js';
import {
  NotificationStatus,
  type NotificationStatus as NotificationStatusType,
} from './notification-status.js';

export interface NotificationInput {
  id?: number;
  contactId: number;
  channel: ChannelName;
  subject?: string | null;
  message: string;
  createdAt?: Date;
}

export interface NotificationRestoreInput extends NotificationInput {
  status: NotificationStatusType;
  attempts: number;
  lastError?: string | null;
  providerId?: string | null;
  sentAt?: Date | null;
}

export class Notification {
  private constructor(
    private readonly data: {
      id?: number;
      contactId: number;
      channel: ChannelName;
      subject: string | null;
      message: string;
      status: NotificationStatusType;
      attempts: number;
      lastError: string | null;
      providerId: string | null;
      createdAt: Date;
      sentAt: Date | null;
    }
  ) {}

  static create(input: NotificationInput): Notification {
    if (!input.contactId) {
      throw new NotificationValidationError(
        'contactId é obrigatório'
      );
    }

    if (!input.message) {
      throw new NotificationValidationError(
        'message é obrigatório'
      );
    }

    return new Notification({
      id: input.id,
      contactId: input.contactId,
      channel: input.channel,
      subject: input.subject ?? null,
      message: input.message,
      status: NotificationStatus.PENDING,
      attempts: 0,
      lastError: null,
      providerId: null,
      createdAt: input.createdAt ?? new Date(),
      sentAt: null,
    });
  }

  static restore(input: NotificationRestoreInput): Notification {
    const notification = Notification.create(input);

    notification.data.status = input.status;
    notification.data.attempts = input.attempts;
    notification.data.lastError = input.lastError ?? null;
    notification.data.providerId = input.providerId ?? null;
    notification.data.sentAt = input.sentAt ?? null;

    return notification;
  }

  failValidation(error: string): void {
    this.data.status = NotificationStatus.FAILED;
    this.data.lastError = error;
  }

  markSent(providerId: string, sentAt = new Date()): void {
    this.data.status = NotificationStatus.SENT;
    this.data.attempts += 1;
    this.data.providerId = providerId;
    this.data.lastError = null;
    this.data.sentAt = sentAt;
  }

  markFailed(error: string): void {
    this.data.status = NotificationStatus.FAILED;
    this.data.attempts += 1;
    this.data.lastError = error;
  }

  assertCanRetry(): void {
    if (this.data.status === NotificationStatus.SENT) {
      throw new NotificationConflictError(
        'notificação já foi enviada'
      );
    }

    if (this.data.attempts >= 3) {
      throw new RetryLimitError(
        'número máximo de tentativas (3) atingido'
      );
    }
  }

  get id(): number | undefined {
    return this.data.id;
  }

  get contactId(): number {
    return this.data.contactId;
  }

  get channel(): ChannelName {
    return this.data.channel;
  }

  get subject(): string | null {
    return this.data.subject;
  }

  get message(): string {
    return this.data.message;
  }

  get status(): NotificationStatusType {
    return this.data.status;
  }

  get attempts(): number {
    return this.data.attempts;
  }

  get lastError(): string | null {
    return this.data.lastError;
  }

  get providerId(): string | null {
    return this.data.providerId;
  }

  get createdAt(): Date {
    return this.data.createdAt;
  }

  get sentAt(): Date | null {
    return this.data.sentAt;
  }
}