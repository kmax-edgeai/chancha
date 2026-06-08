import { customAlphabet } from 'nanoid';

const nanoid = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 6);

// Combining diacritical marks (U+0300–U+036F)
const ACCENTS = /[̀-ͯ]/g;

/**
 * Generates a URL-safe, unique-ish invite slug from a chancha name.
 * e.g. generateSlug("Pichanga sábado") -> "pichanga-sabado-k7x2ab"
 */
export function generateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFD')
    .replace(ACCENTS, '')
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 24)
    .replace(/-+$/g, ''); // no trailing hyphen after slice

  const suffix = nanoid();
  return base ? `${base}-${suffix}` : suffix;
}
