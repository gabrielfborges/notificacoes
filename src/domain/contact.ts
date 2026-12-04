import type { ChannelName } from './channel.js';
import { ContactValidationError } from './errors.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+\d{10,15}$/;

export interface ContactInput {
  id?: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  optOut?: readonly ChannelName[];
  createdAt?: Date;
}

export class Contact {
  private constructor(
    private readonly data: {
      id?: number;
      name: string;
      email: string | null;
      phone: string | null;
      optOut: readonly ChannelName[];
      createdAt: Date;
    }
  ) {}

  static create(input: ContactInput): Contact {
    if (
      typeof input.name !== 'string' ||
      input.name.trim().length < 2
    ) {
      throw new ContactValidationError(
        'name é obrigatório (mínimo 2 caracteres)'
      );
    }

    const email = input.email ?? null;
    const phone = input.phone ?? null;

    if (email && !EMAIL_PATTERN.test(email)) {
      throw new ContactValidationError('email inválido');
    }

    if (phone && !PHONE_PATTERN.test(phone)) {
      throw new ContactValidationError(
        'phone deve estar no formato E.164 (ex.: +5551999998888)'
      );
    }

    if (!email && !phone) {
      throw new ContactValidationError(
        'informe ao menos email ou phone'
      );
    }

    return new Contact({
      id: input.id,
      name: input.name.trim(),
      email,
      phone,
      optOut: [...(input.optOut ?? [])],
      createdAt: input.createdAt ?? new Date(),
    });
  }

  get id(): number | undefined {
    return this.data.id;
  }

  get name(): string {
    return this.data.name;
  }

  get email(): string | null {
    return this.data.email;
  }

  get phone(): string | null {
    return this.data.phone;
  }

  get optOut(): readonly ChannelName[] {
    return this.data.optOut;
  }

  get createdAt(): Date {
    return this.data.createdAt;
  }

  hasOptedOut(channel: ChannelName): boolean {
    return this.data.optOut.includes(channel);
  }
}