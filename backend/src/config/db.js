const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const config = require('./env');

let memoryServer = null;

async function connectDB(overrideUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  mongoose.set('strictQuery', true);

  const uri = overrideUri || config.mongoUri;

  if (uri) {
    await mongoose.connect(uri);
    if (!config.isTest) {
      console.log('[DB] Connected to MongoDB');
    }
    return mongoose.connection;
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
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
