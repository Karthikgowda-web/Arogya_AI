require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');

async function testConnection() {
  console.log('Attempting to connect to:', process.env.MONGO_URI.replace(/:([^@]+)@/, ':****@')); // Hide password
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('SUCCESS: MongoDB connection established!');
    process.exit(0);
  } catch (err) {
    console.error('FAILURE: Connection failed.');
    console.error('Error Code:', err.code);
    console.error('Error Message:', err.message);
    process.exit(1);
  }
}

testConnection();
