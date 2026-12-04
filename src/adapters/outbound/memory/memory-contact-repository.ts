import { Contact } from '../../../domain/contact.js';
import type { ContactRepository } from '../../../domain/ports/contact-repository.js';

export class MemoryContactRepository implements ContactRepository {
  private readonly contacts = new Map<number, Contact>();
  private nextId = 1;

  async save(contact: Contact): Promise<Contact> {
    const persisted = contact.id
      ? contact
      : Contact.create({
          id: this.nextId++,
          name: contact.name,
          email: contact.email,
          phone: contact.phone,
          optOut: contact.optOut,
          createdAt: contact.createdAt,
        });

    this.contacts.set(persisted.id!, persisted);
    return persisted;
  }

  async findById(id: number): Promise<Contact | null> {
    return this.contacts.get(id) ?? null;
  }

  async findAll(): Promise<readonly Contact[]> {
    return [...this.contacts.values()].sort(
      (a, b) => a.id! - b.id!
    );
  }
}