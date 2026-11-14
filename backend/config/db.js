import mongoose from "mongoose";

export const connectDB = async () => {
  const MONGODB_URI = process.env.MONGODB_URI;

  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from environment variables.");
  }

  console.log("MongoDB URI Diagnostic:", {
    uriPresent: Boolean(MONGODB_URI),
    startsCorrectly: MONGODB_URI.startsWith("mongodb+srv://"),
    hasUsername: MONGODB_URI.includes("@"),
    hasPlaceholder: MONGODB_URI.includes("<password>"),
  });

  await mongoose.connect(MONGODB_URI);

  console.log("MongoDB connected successfully!");
};
