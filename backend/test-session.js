import mongoose from "mongoose";
import { connectDB } from "./config/db.js";

import User from "./models/user.model.js";
import {
  createSession,
  validateSession,
  revokeSession,
} from "./services/session.service.js";

// dotenv.config();

const TEST_USER_ID = "6a91c2e21918353421b421c4";

const runTest = async () => {
  let token;

  try {
    await connectDB();

    console.log("MongoDB connected!");

    const user = await User.findOne({
      _id: TEST_USER_ID,
      active: true,
    });

    if (!user) {
      throw new Error("Active test user not found!");
    }

    // Create session
    const created = await createSession(user._id);
    token = created.token;

    console.log("1. Session created:", Boolean(token));

    // Validate session
    const validated = await validateSession(token);

    console.log("2. Session validated:", Boolean(validated));

    // Revoke session
    const revoked = await revokeSession(token);

    console.log("3. Session revoked:", revoked);

    // Validate again
    const validatedAgain = await validateSession(token);

    console.log("4. Validation after revoke:", validatedAgain === null);
  } catch (error) {
    console.error("Test failed:", error.message);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected.");
  }
};

runTest();
