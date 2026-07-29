import { v4 as uuidv4, validate as uuidValidate } from 'uuid';

/**
 * Generates a new UUID v4
 */
export function generateId(): string {
  return uuidv4();
}

/**
 * Validates if a string is a valid UUID
 */
export function isValidId(id: string): boolean {
  return uuidValidate(id);
}

/**
 * Creates a typed ID brand for type safety
 */
export type Brand<K, T> = K & { __brand: T };
