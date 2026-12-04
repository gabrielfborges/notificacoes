export interface FakeInboxMessage {
  id: string;
  contactId: number;
  subject: string | null;
  message: string;
  receivedAt: Date;
}

export interface InboxReader {
  findByContactId(
    contactId: number
  ): Promise<readonly FakeInboxMessage[]>;
}