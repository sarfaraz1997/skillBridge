const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const config = require('./env');

let memoryServer = null;
const globalCache = globalThis.__skillbridgeMongoose || (globalThis.__skillbridgeMongoose = { promise: null });

async function connectWithSrvFallback(uri, connectOpts) {
  try {
    return await mongoose.connect(uri, connectOpts);
  } catch (err) {
    if (uri.startsWith('mongodb+srv://') && /querySrv/i.test(err.message)) {
      const dns = require('dns');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      return await mongoose.connect(uri, connectOpts);
    }
    throw err;
  }
}

async function connectDB(overrideUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (globalCache.promise) {
    return globalCache.promise;
  }

  mongoose.set('strictQuery', true);

  const uri = overrideUri || config.mongoUri;

  if (uri) {
    const connectOpts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
    };
    // Ensure a consistent database name ('skillbridge') if URI has no database in its path
    try {
      const parsed = new URL(uri);
      if (!parsed.pathname || parsed.pathname === '/') {
        connectOpts.dbName = 'skillbridge';
      }
    } catch {
      // Ignore URL parse quirks for custom connection strings
    }

    globalCache.promise = connectWithSrvFallback(uri, connectOpts)
      .then((m) => {
        if (!config.isTest) {
          console.log('[DB] Connected to MongoDB');
        }
        return m.connection;
      })
      .catch((err) => {
        globalCache.promise = null;
        throw err;
      });
    return globalCache.promise;
  }

  if (config.isVercel || config.isProduction) {
    throw new Error(
      'MONGODB_URI environment variable is required in production/Vercel deployments (e.g. a MongoDB Atlas connection string).'
    );
  }

  // Fallback to embedded MongoDB via mongodb-memory-server for zero-config academic/local dev
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const options = {};

  if (!config.isTest && config.usePersistentMemoryDb) {
    const dbPath = path.resolve(__dirname, '../../.data/mongo');
    fs.mkdirSync(dbPath, { recursive: true });
    options.instance = {
      dbPath,
      storageEngine: 'wiredTiger',
    };
  }

  memoryServer = await MongoMemoryServer.create(options);
  const memUri = memoryServer.getUri('skillbridge');
  await mongoose.connect(memUri);
  if (!config.isTest) {
    console.log('[DB] Connected to embedded local MongoDB (set MONGODB_URI in .env for external MongoDB)');
  }
  return mongoose.connection;
}

async function disconnectDB() {
  globalCache.promise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
