import type { FakeInboxMessage } from './inbox-reader.js';

export interface InboxWriter {
  add(message: FakeInboxMessage): void;
}