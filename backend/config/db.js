const mongoose = require('mongoose');

const connectDB = () => {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("🍃 MongoDB Atlas Cluster0 connected successfully!"))
    .catch((err) => console.error("❌ MongoDB connection explosion:", err.message));
};

module.exports = connectDB;
