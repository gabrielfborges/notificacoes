import type { ErrorRequestHandler } from 'express';

import {
  ContactNotFoundError,
  ContactValidationError,
  DeliveryError,
  InvalidChannelError,
  NotificationConflictError,
  NotificationNotFoundError,
  NotificationValidationError,
  RateLimitExceededError,
  RetryLimitError,
} from '../../../domain/errors.js';

export const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  _next
) => {
  let status = 500;
  let message = 'erro interno';

  if (
    error instanceof ContactValidationError ||
    error instanceof InvalidChannelError ||
    error instanceof NotificationValidationError
  ) {
    status = 400;
    message = error.message;
  } else if (
    error instanceof ContactNotFoundError ||
    error instanceof NotificationNotFoundError
  ) {
    status = 404;
    message = error.message;
  } else if (error instanceof RateLimitExceededError) {
    status = 429;
    message = error.message;
  } else if (
    error instanceof NotificationConflictError ||
    error instanceof RetryLimitError
  ) {
    status = 409;
    message = error.message;
  } else if (error instanceof DeliveryError) {
    status = 502;
    message = error.message;
  }

  if (status === 500) {
    console.error(error);
  }

  response.status(status).json({ error: message });
};