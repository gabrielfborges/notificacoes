import type { ChannelName } from '../channel.js';
import type { NotificationChannel } from './notification-channel.js';

export interface ChannelRegistry {
  find(channel: ChannelName): NotificationChannel | null;
  list(): readonly NotificationChannel[];
}