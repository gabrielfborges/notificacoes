import type { ChannelName } from '../../domain/channel.js';
import { Contact } from '../../domain/contact.js';
import type { ContactRepository } from '../../domain/ports/contact-repository.js';

export interface CreateContactInput {
  name: string;
  email?: string | null;
  phone?: string | null;
  optOut?: readonly ChannelName[];
}

export class CreateContact {
  constructor(
    private readonly contacts: ContactRepository
  ) {}

  async execute(input: CreateContactInput): Promise<Contact> {
    const contact = Contact.create(input);
    return this.contacts.save(contact);
  }
}