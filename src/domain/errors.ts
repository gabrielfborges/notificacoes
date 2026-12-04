export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class ContactValidationError extends DomainError {}

export class InvalidChannelError extends DomainError {}

export class NotificationValidationError extends DomainError {}

export class NotificationConflictError extends DomainError {}

export class RetryLimitError extends DomainError {}

export class ContactNotFoundError extends DomainError {}

export class NotificationNotFoundError extends DomainError {}

export class RateLimitExceededError extends DomainError {}

export class DeliveryError extends DomainError {
  constructor(
    message: string,
    public readonly notificationId: number
  ) {
    super(message);
  }
}