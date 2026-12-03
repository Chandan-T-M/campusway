import mongoose from 'mongoose';

let mongoConnected = false;

export async function connectDB(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    console.info('[DB] No MONGODB_URI provided. Using persistent local campus datastore (data/campus_db.json).');
    mongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 4000,
    });
    mongoConnected = true;
    console.info('[DB] Connected to MongoDB successfully.');
    return true;
  } catch (error) {
    console.warn(
      '[DB] Could not connect to MongoDB URI. Falling back to local persistent datastore:',
      error instanceof Error ? error.message : String(error),
    );
    mongoConnected = false;
    return false;
  }
}

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}
