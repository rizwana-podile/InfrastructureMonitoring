const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer = null;

const connectDB = async () => {
  try {
    // Stage 1: Explicit MONGODB_URI environment variable
    const customUri = process.env.MONGODB_URI;
    if (customUri && customUri.trim() !== '') {
      try {
        console.log('[Database] Connecting to configured MONGODB_URI...');
        const conn = await mongoose.connect(customUri, {
          serverSelectionTimeoutMS: 3000,
        });
        console.log(`[Database] Connected to External MongoDB: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      } catch (err) {
        console.warn('[Database] External MONGODB_URI unreachable. Checking local MongoDB...', err.message);
      }
    }

    // Stage 2: Standard local MongoDB daemon on localhost:27017
    try {
      const localUri = 'mongodb://127.0.0.1:27017/infrawatch';
      const conn = await mongoose.connect(localUri, {
        serverSelectionTimeoutMS: 2000,
      });
      console.log(`[Database] Connected to Local MongoDB daemon: ${localUri}`);
      return conn;
    } catch (localErr) {
      // Local daemon not active, proceed to embedded MongoMemoryServer
    }

    // Stage 3: Embedded MongoMemoryServer
    console.log('[Database] Initializing embedded MongoMemoryServer...');
    try {
      mongoServer = await MongoMemoryServer.create({
        instance: { dbName: 'infrawatch' },
      });
      const uri = mongoServer.getUri();
      const conn = await mongoose.connect(uri);
      console.log(`[Database] Connected to Embedded MongoDB: ${uri}`);
      return conn;
    } catch (memErr) {
      console.warn('[Database] Embedded MongoMemoryServer failed:', memErr.message);
      // If MongoMemoryServer cannot download in sandbox, attempt standard localhost connection with retry
      const fallbackUri = 'mongodb://127.0.0.1:27017/infrawatch';
      const conn = await mongoose.connect(fallbackUri);
      return conn;
    }
  } catch (error) {
    console.error('[Database] Fatal Error connecting to MongoDB:', error.message);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
    console.log('[Database] MongoDB connection gracefully closed.');
  } catch (error) {
    console.error('[Database] Error disconnecting MongoDB:', error.message);
  }
};

module.exports = { connectDB, disconnectDB };
