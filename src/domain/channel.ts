import { InvalidChannelError } from './errors.js';

export type ChannelName = string & {
  readonly __brand: 'ChannelName';
};

export function createChannelName(value: string): ChannelName {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new InvalidChannelError('canal inválido');
  }

  return value.trim() as ChannelName;
}