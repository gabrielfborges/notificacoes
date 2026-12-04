import { createChannelName } from '../../../domain/channel.js';
import type { SendNotification } from '../../../application/use-cases/send-notification.js';

function getArgument(
  args: readonly string[],
  name: string
): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

export async function runSendNotificationCli(
  useCase: SendNotification,
  args: readonly string[]
): Promise<void> {
  const contactIdValue = getArgument(args, '--contact-id');
  const channelsValue = getArgument(args, '--channels');
  const message = getArgument(args, '--message');
  const subject = getArgument(args, '--subject');

  if (!contactIdValue || !channelsValue || !message) {
    throw new Error(
      'Uso: --contact-id <id> --channels <canais> --message <mensagem> [--subject <assunto>]'
    );
  }

  const contactId = Number(contactIdValue);

  if (!Number.isInteger(contactId)) {
    throw new Error('contact-id deve ser um número inteiro');
  }

  const channels = channelsValue
    .split(',')
    .map((channel) => createChannelName(channel));

  const notifications = await useCase.execute({
    contactId,
    channels,
    message,
    subject,
  });

  console.log(
    JSON.stringify(
      notifications.map((notification) => ({
        id: notification.id,
        contactId: notification.contactId,
        channel: notification.channel,
        status: notification.status,
        attempts: notification.attempts,
        providerId: notification.providerId,
        lastError: notification.lastError,
      })),
      null,
      2
    )
  );
}