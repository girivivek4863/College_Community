import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error(
    "[MongoDB] MONGODB_URI is not defined.\n" +
      "Please add MONGODB_URI to your .env.local file.\n" +
      "Example: MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/<dbname>"
  );
}

/**
 * Cached connection stored on the Node.js global object.
 *
 * In a Next.js serverless/edge environment the module-level cache is reset on
 * every cold start, but the global object persists across hot-reloads in
 * development. By caching here we avoid creating a new Mongoose connection on
 * every incoming request (which would exhaust the MongoDB connection pool).
 */
interface MongooseCache {
  conn: mongoose.Connection | null;
  promise: Promise<mongoose.Mongoose> | null;
}

// Extend the Node.js global type so TypeScript doesn't complain.
declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache ?? { conn: null, promise: null };

// Persist the cache on the global object so it survives hot-reloads.
if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

/**
 * Returns a cached Mongoose connection, or creates a new one if none exists.
 *
 * Usage:
 * ```ts
 * import dbConnect from "@/lib/db/connect";
 *
 * export async function GET() {
 *   await dbConnect();
 *   // ... your Mongoose queries
 * }
 * ```
 */
export async function dbConnect(): Promise<mongoose.Connection> {
  // ① Return the already-open connection immediately.
  if (cached.conn) {
    return cached.conn;
  }

  // ② If a connection attempt is already in-flight, wait for it.
  //    This prevents multiple parallel requests from each opening their own
  //    connection when the first one hasn't resolved yet.
  if (!cached.promise) {
    const opts: mongoose.ConnectOptions = {
      /**
       * bufferCommands: false
       * Disable Mongoose command buffering. If the connection is not ready,
       * operations fail immediately rather than silently queuing up.
       * This surfaces misconfiguration errors early.
       */
      bufferCommands: false,
    };

    // Store the promise so concurrent callers share the same connection attempt.
    cached.promise = mongoose.connect(MONGODB_URI!, opts);
  }

  try {
    const mongooseInstance = await cached.promise;
    cached.conn = mongooseInstance.connection;
  } catch (error) {
    // Reset the promise so the next call can retry.
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export default dbConnect;

