import type {
  FakeInboxMessage,
  InboxReader,
} from '../../../domain/ports/inbox-reader.js';
import type { InboxWriter } from '../../../domain/ports/inbox-writer.js';

export class MemoryInboxReader
  implements InboxReader, InboxWriter
{
  private readonly messages: FakeInboxMessage[] = [];

  add(message: FakeInboxMessage): void {
    this.messages.push(message);
  }

  async findByContactId(
    contactId: number
  ): Promise<readonly FakeInboxMessage[]> {
    return this.messages.filter(
      (message) => message.contactId === contactId
    );
  }
}