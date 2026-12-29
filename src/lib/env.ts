import { getDb } from './db/d1';

export function isDbConfigured(): boolean {
  return getDb() !== null;
}
