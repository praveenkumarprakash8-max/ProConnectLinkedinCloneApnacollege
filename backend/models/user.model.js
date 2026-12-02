import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  username: {
    type: String,
    required: true,
    unique: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  active: {
    type: Boolean,
    default: true,
  },

  // Authentication Provider
  authProvider: {
    type: String,
    enum: ["local", "google"],
    default: "local",
  },
  googleId: {
    type: String,
    default: undefined,
  },

  // Local password
  password: {
    type: String,
    required: function () {
      return this.authProvider === "local";
    },
  },

  profilePicture: {
    type: String,
    default: "default.jpg",
  },

  profilePicturePublicId: {
    type: String,
    default: "",
  },

  // Email Verification
  isEmailVerified: {
    type: Boolean,
    default: true,
  },
  emailVerificationToken: {
    type: String,
    default: null,
  },
  emailVerificationExpires: {
    type: Date,
    default: null,
  },
  emailVerificationLastSentAt: {
    type: Date,
    default: null,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Unique Google ID only when a string value exists
userSchema.index(
  { googleId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      googleId: { $type: "string" },
    },
  },
);

export default mongoose.model("User", userSchema);
