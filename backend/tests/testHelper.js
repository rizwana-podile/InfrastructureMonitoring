const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

const setupTestDB = async () => {
  try {
    const localUri = 'mongodb://127.0.0.1:27017/infrawatch_test';
    await mongoose.connect(localUri, { serverSelectionTimeoutMS: 1500 });
    return;
  } catch (err) {
    // Proceed to MongoMemoryServer
  }

  mongoServer = await MongoMemoryServer.create({
    instance: { dbName: 'infrawatch_test' }
  });
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
};

const tearDownTestDB = async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
};

const clearDB = async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
};

module.exports = {
  setupTestDB,
  tearDownTestDB,
  clearDB,
};
