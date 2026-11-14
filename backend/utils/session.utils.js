import crypto from "crypto";

// Generate a secure random session token
export const generateSessionToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

// Hash the token before storing it in MongoDB
export const hashSessionToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// Session expiry duration: 7 days
export const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;
