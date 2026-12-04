import { Router, type Request, type Response } from "express";

import { createChannelName } from "../../../domain/channel.js";
import {
  DeliveryError,
  InvalidChannelError,
  NotificationValidationError,
} from "../../../domain/errors.js";

import type { AppDependencies } from "./app.js";
import {
  contactToJson,
  inboxMessageToJson,
  notificationDetailToJson,
  notificationToJson,
} from "./serializers.js";

export function createRoutes(dependencies: AppDependencies) {
  const router = Router();

  const channelNames = () =>
    dependencies.channels.list().map((channel) => channel.name);

  router.post("/contacts", async (request: Request, response: Response) => {
    const { name, email, phone, optOut } = request.body ?? {};

    const availableChannels = channelNames();

    if (
      optOut &&
      (!Array.isArray(optOut) ||
        optOut.some(
          (channel: unknown) =>
            typeof channel !== "string" ||
            !availableChannels.some((available) => available === channel),
        ))
    ) {
      return response.status(400).json({
        error: 'optOut deve ser uma lista com: fake, sms, email',
      });
    }

    const contact = await dependencies.createContact.execute({
      name,
      email,
      phone,
      optOut: (optOut ?? []).map(createChannelName),
    });

    return response.status(201).json(contactToJson(contact));
  });

  router.get("/contacts", async (_request: Request, response: Response) => {
    const contacts = await dependencies.listContacts.execute();

    return response.json(contacts.map(contactToJson));
  });

  router.get("/contacts/:id", async (request: Request, response: Response) => {
    const contact = await dependencies.getContact.execute(
      Number(request.params.id),
    );

    return response.json(contactToJson(contact));
  });

  router.post(
    "/notifications",
    async (request: Request, response: Response) => {
      const { contactId, channels, subject, message } = request.body ?? {};

      if (
        !contactId ||
        !Array.isArray(channels) ||
        channels.length === 0 ||
        !message
      ) {
        return response.status(400).json({
          error: "contactId, channels (lista) e message são obrigatórios",
        });
      }

      const availableChannels = channelNames();

      for (const channel of channels) {
        if (
          typeof channel !== "string" ||
          !availableChannels.some(
            (available) => available === channel
        )
        ) {
          return response.status(400).json({
            error: `canal desconhecido: ${channel}`,
          });
        }
      }

      const notifications = await dependencies.sendNotification.execute({
        contactId: Number(contactId),
        channels: channels.map(createChannelName),
        subject,
        message,
      });

      return response.status(201).json(notifications.map(notificationToJson));
    },
  );

  router.get("/notifications", async (request: Request, response: Response) => {
    const status = request.query.status
      ? String(request.query.status).toUpperCase()
      : undefined;

    const channel = request.query.channel
      ? createChannelName(String(request.query.channel))
      : undefined;

    const contactId = request.query.contactId
      ? Number(request.query.contactId)
      : undefined;

    const notifications = await dependencies.listNotifications.execute({
      status: status as "PENDING" | "SENT" | "FAILED" | undefined,
      channel,
      contactId,
    });

    return response.json(notifications.map(notificationToJson));
  });

  router.get(
    "/notifications/:id",
    async (request: Request, response: Response) => {
      const notification = await dependencies.getNotification.execute(
        Number(request.params.id),
      );

      const contact = await dependencies.getContact.execute(
        notification.contactId,
      );

      return response.json(notificationDetailToJson(notification, contact));
    },
  );

  router.post(
    "/notifications/:id/retry",
    async (request: Request, response: Response) => {
      try {
        const notification = await dependencies.retryNotification.execute(
          Number(request.params.id),
        );

        return response.json(notificationToJson(notification));
      } catch (error) {
        if (error instanceof DeliveryError) {
          const notification = await dependencies.getNotification.execute(
            error.notificationId,
          );

          return response.status(502).json(notificationToJson(notification));
        }

        if (error instanceof NotificationValidationError) {
          return response.status(422).json({ error: error.message });
        }

        throw error;
      }
    },
  );

  router.get(
    "/fake-inbox/:contactId",
    async (request: Request, response: Response) => {
      const messages = await dependencies.getFakeInbox.execute(
        Number(request.params.contactId),
      );

      return response.json(messages.map(inboxMessageToJson));
    },
  );

  return router;
}
