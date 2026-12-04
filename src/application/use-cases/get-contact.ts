import type { Contact } from '../../domain/contact.js';
import {
  ContactNotFoundError,
} from '../../domain/errors.js';
import type { ContactRepository } from '../../domain/ports/contact-repository.js';

export class GetContact {
  constructor(
    private readonly contacts: ContactRepository
  ) {}

  async execute(id: number): Promise<Contact> {
    const contact = await this.contacts.findById(id);

    if (!contact) {
      throw new ContactNotFoundError('contato não encontrado');
    }

    return contact;
  }
}