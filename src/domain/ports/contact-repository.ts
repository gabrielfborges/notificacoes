import type { Contact } from '../contact.js';

export interface ContactRepository {
  save(contact: Contact): Promise<Contact>;
  findById(id: number): Promise<Contact | null>;
  findAll(): Promise<readonly Contact[]>;
}