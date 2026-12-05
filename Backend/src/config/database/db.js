
import mongoose from "mongoose";

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing");
    }

    await mongoose.connect(process.env.MONGO_URI, {
        dbName: "metrosangam",
        serverSelectionTimeoutMS: 10000,
    });

    // Verify database responds
    await mongoose.connection.db.admin().command({
      ping: 1,
    });

    console.log("✅ MongoDB Connected Successfully!");
    console.log(
      `Database Name: ${mongoose.connection.name}`
    );
  } catch (error) {
    console.error(
      "❌ MongoDB Connection Failed:",
      "Check MONGO_URI, database credentials, and network access"
    );
    throw error;
  }
};

export default connectDB;
