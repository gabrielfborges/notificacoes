import type { Contact } from '../../domain/contact.js';
import type { ContactRepository } from '../../domain/ports/contact-repository.js';

export class ListContacts {
  constructor(
    private readonly contacts: ContactRepository
  ) {}

  async execute(): Promise<readonly Contact[]> {
    return this.contacts.findAll();
  }
}