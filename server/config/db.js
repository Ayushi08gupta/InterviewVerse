const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri || uri.includes('YOUR_ATLAS_USERNAME') || uri.includes('<username>')) {
    console.error('❌ MONGO_URI is not set in server/.env');
    console.error('   Open server/.env and replace MONGO_URI with your MongoDB Atlas connection string.');
    console.error('   Get it from: https://cloud.mongodb.com → Connect → Drivers');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      family: 4
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    console.error('\n🔧 Common fixes:');
    console.error('   1. Check your username and password in MONGO_URI');
    console.error('   2. Atlas → Network Access → Add IP: 0.0.0.0/0');
    console.error('   3. Make sure your cluster is active (not paused)');
    console.error('   4. Special chars in password? URL-encode them or use a simpler password\n');
    process.exit(1);
  }
};

module.exports = connectDB;
