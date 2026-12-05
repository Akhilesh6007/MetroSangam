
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
    const localDatabase = /(?:localhost|127\.0\.0\.1|\[::1\])(?=[:/])/.test(
      process.env.MONGO_URI || ""
    );
    const knownTypes = [
      "MongooseServerSelectionError",
      "MongoServerError",
      "MongoParseError",
      "MongoNetworkError",
      "MongoNetworkTimeoutError",
    ];
    console.error(
      "❌ MongoDB Connection Failed:",
      !process.env.MONGO_URI ? "MONGO_URI is missing" :
        localDatabase ? "MONGO_URI targets a local database; a hosted database is required on Render" :
          "Check database credentials and network access",
      knownTypes.includes(error.name) ? error.name : "Database initialization error",
      Number.isInteger(error.code) ? `code=${error.code}` : ""
    );
    throw error;
  }
};

export default connectDB;
