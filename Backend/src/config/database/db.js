
import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const connectionUri =
      process.env.MONGODB_URI || process.env.MONGO_URI;

    if (!connectionUri) {
      throw new Error("MONGODB_URI or MONGO_URI is missing");
    }

    const configuredDatabase = process.env.MONGO_DB_NAME;
    const uriDatabase = new URL(connectionUri).pathname.replace(/^\//, "");
    const databaseName = configuredDatabase || uriDatabase || "metrosangam";

    await mongoose.connect(connectionUri, {
      dbName: databaseName,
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
      error.message
    );
    throw error;
  }
};

export default connectDB;
