import Session from "../models/session.model.js";
import User from "../models/user.model.js";

import {
  generateSessionToken,
  hashSessionToken,
  SESSION_DURATION,
} from "../utils/session.utils.js";

// 1. Create a new session
export const createSession = async (userId) => {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);

  const expiresAt = new Date(Date.now() + SESSION_DURATION);

  await Session.create({
    userId,
    tokenHash,
    expiresAt,
  });

  // Return raw token only to the caller
  return {
    token,
    expiresAt,
  };
};

// 2. Validate an existing session

export const validateSession = async (token) => {
  if (!token || typeof token !== "string") {
    return null;
  }

  const tokenHash = hashSessionToken(token);

  const session = await Session.findOne({
    tokenHash,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    return null;
  }

  const user = await User.findOne({
    _id: session.userId,
    active: true,
  }).select("_id name username email");

  if (!user) {
    return null;
  }

  return { session, user };
};

// 3. Revoke a session (logout)
export const revokeSession = async (token) => {
  if (!token || typeof token !== "string") {
    return false;
  }

  const tokenHash = hashSessionToken(token);

  const session = await Session.findOneAndUpdate(
    {
      tokenHash,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    },
  );

  return Boolean(session);
};
