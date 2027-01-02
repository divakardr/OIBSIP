const mongoose = require('mongoose');
const env = require('./env');

async function connectDB() {
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[DB] Connected to MongoDB at ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    console.error('[DB] MongoDB connection failed:', err.message);
    console.error('[DB] Ensure MongoDB is running or set a valid MONGODB_URI (e.g. MongoDB Atlas) in server/.env');
    throw err;
  }
}

module.exports = connectDB;
