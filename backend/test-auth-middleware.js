import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import User from "./models/user.model.js";

import { createSession, revokeSession } from "./services/session.service.js";

import authMiddleware from "./middleware/auth.middleware.js";

const TEST_USER_ID = "6a91c2e21918353421b421c4";

const runTest = async () => {
  let token;

  try {
    await connectDB();

    const user = await User.findOne({
      _id: TEST_USER_ID,
      active: true,
    });

    if (!user) {
      throw new Error("Active test user not found!");
    }

    const created = await createSession(user._id);
    token = created.token;

    // Test 1: Valid session
    const validReq = {
      headers: {
        authorization: `Bearer ${token}`,
      },
    };

    const validRes = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.data = data;
        return this;
      },
    };

    let validNextCalled = false;

    await authMiddleware(validReq, validRes, () => {
      validNextCalled = true;
    });

    console.log(
      "1. Valid session allowed:",
      validNextCalled && Boolean(validReq.user),
    );

    // Test 2: Invalid session
    const invalidReq = {
      headers: {
        authorization: "Bearer invalid-token",
      },
    };

    const invalidRes = {
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.data = data;
        return this;
      },
    };

    let invalidNextCalled = false;

    await authMiddleware(invalidReq, invalidRes, () => {
      invalidNextCalled = true;
    });

    console.log(
      "2. Invalid session rejected:",
      invalidRes.statusCode === 401 && !invalidNextCalled,
    );

    // Test 3: Revoked session
    await revokeSession(token);

    const revokedReq = {
      headers: {
        authorization: `Bearer ${token}`,
      },
    };

    const revokedRes = {
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.data = data;
        return this;
      },
    };

    let revokedNextCalled = false;

    await authMiddleware(revokedReq, revokedRes, () => {
      revokedNextCalled = true;
    });

    console.log(
      "3. Revoked session rejected:",
      revokedRes.statusCode === 401 && !revokedNextCalled,
    );
  } catch (error) {
    console.error("Test failed:", error.message);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected.");
  }
};

runTest();
