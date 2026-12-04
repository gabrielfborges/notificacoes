import { createCompositionRoot } from './composition-root.js';
import { runSendNotificationCli } from './adapters/inbound/cli/send-notification-cli.js';

const dependencies = createCompositionRoot();

try {
  await runSendNotificationCli(
    dependencies.sendNotification,
    process.argv.slice(2)
  );
} catch (error) {
  console.error(
    error instanceof Error
      ? error.message
      : 'erro interno'
  );

  process.exitCode = 1;
} finally {
  await dependencies.prisma.$disconnect();
}