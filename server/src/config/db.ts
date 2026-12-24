import mongoose from 'mongoose';
import { env } from './env.ts';
import { initializeRepository, type StorageEngine } from '../db/repository.ts';

let initialized = false;

export async function connectDatabase(): Promise<StorageEngine> {
  if (initialized) {
    return mongoose.connection.readyState === 1 ? 'mongodb' : 'local-persistent';
  }

  if (env.mongodbUri) {
    try {
      await mongoose.connect(env.mongodbUri, {
        serverSelectionTimeoutMS: 5000,
      });
      await initializeRepository('mongodb');
      initialized = true;
      console.log('[DB] Connected to MongoDB via Mongoose.');
      return 'mongodb';
    } catch (err) {
      console.warn(
        '[DB] Could not reach MONGODB_URI; falling back to local persistent JSON store.',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  await initializeRepository('local-persistent');
  initialized = true;
  console.log('[DB] Using local persistent storage (.data/interviewiq-db.json). Set MONGODB_URI to use MongoDB Atlas.');
  return 'local-persistent';
}
