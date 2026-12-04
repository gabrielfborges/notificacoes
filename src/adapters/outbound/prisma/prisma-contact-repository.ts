import { PrismaClient } from '@prisma/client';
import { createChannelName } from '../../../domain/channel.js';
import { Contact } from '../../../domain/contact.js';
import type { ContactRepository } from '../../../domain/ports/contact-repository.js';

export class PrismaContactRepository
  implements ContactRepository
{
  constructor(
    private readonly prisma: PrismaClient
  ) {}

  async save(contact: Contact): Promise<Contact> {
    const optOut = contact.optOut.join(',');

    const record = contact.id
      ? await this.prisma.contact.update({
          where: { id: contact.id },
          data: {
            name: contact.name,
            email: contact.email,
            phone: contact.phone,
            optOut,
          },
        })
      : await this.prisma.contact.create({
          data: {
            name: contact.name,
            email: contact.email,
            phone: contact.phone,
            optOut,
          },
        });

    return this.toDomain(record);
  }

  async findById(id: number): Promise<Contact | null> {
    const record = await this.prisma.contact.findUnique({
      where: { id },
    });

    return record ? this.toDomain(record) : null;
  }

  async findAll(): Promise<readonly Contact[]> {
    const records = await this.prisma.contact.findMany({
      orderBy: { id: 'asc' },
    });

    return records.map((record) => this.toDomain(record));
  }

  private toDomain(record: {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    optOut: string;
    createdAt: Date;
  }): Contact {
    const optOut = record.optOut
      ? record.optOut
          .split(',')
          .filter(Boolean)
          .map(createChannelName)
      : [];

    return Contact.create({
      id: record.id,
      name: record.name,
      email: record.email,
      phone: record.phone,
      optOut,
      createdAt: record.createdAt,
    });
  }
}