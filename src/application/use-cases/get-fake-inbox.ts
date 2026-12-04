import type {
  FakeInboxMessage,
  InboxReader,
} from '../../domain/ports/inbox-reader.js';

export class GetFakeInbox {
  constructor(
    private readonly inbox: InboxReader
  ) {}

  async execute(
    contactId: number
  ): Promise<readonly FakeInboxMessage[]> {
    return this.inbox.findByContactId(contactId);
  }
}