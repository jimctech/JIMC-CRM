import { db as liveDb } from './db';

// Re-export the live DB instance to support any legacy imports, 
// but log a warning to encourage migration.
console.warn('⚠️ Usage of demoDb is deprecated. Please import from services/db instead.');

export const db = liveDb;