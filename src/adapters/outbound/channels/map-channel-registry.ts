import type { ChannelName } from '../../../domain/channel.js';
import type { ChannelRegistry } from '../../../domain/ports/channel-registry.js';
import type { NotificationChannel } from '../../../domain/ports/notification-channel.js';

export class MapChannelRegistry implements ChannelRegistry {
  private readonly channels = new Map<
    string,
    NotificationChannel
  >();

  constructor(
    adapters: readonly NotificationChannel[]
  ) {
    for (const adapter of adapters) {
      this.channels.set(adapter.name, adapter);
    }
  }

  find(channel: ChannelName): NotificationChannel | null {
    return this.channels.get(channel) ?? null;
  }

  list(): readonly NotificationChannel[] {
    return [...this.channels.values()];
  }
}