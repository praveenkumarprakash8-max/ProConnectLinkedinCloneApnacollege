import Profile from "../models/profile.model.js";
import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import PDFDocument from "pdfkit";
import fs from "fs";
import Post from "../models/post.model.js";
import Comment from "../models/comment.model.js";
import Connection from "../models/connection.model.js";
import { createSession } from "../services/session.service.js";
import path from "path";
import { sendVerificationEmail } from "../services/email.service.js";
import { OAuth2Client } from "google-auth-library";
import mongoose from "mongoose";
import SavedPost from "../models/savedPost.model.js";

import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "../services/cloudinary.service.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const convertUserDataToPDF = (userData) => {
  return new Promise((resolve, reject) => {
    const outputPath = crypto.randomBytes(16).toString("hex") + ".pdf";

    const resumeDirectory = path.join(process.cwd(), "private-resumes");

    // Create folder if it does not exist
    fs.mkdirSync(resumeDirectory, { recursive: true });

    const fullPath = path.join(resumeDirectory, outputPath);
    const stream = fs.createWriteStream(fullPath);
    const doc = new PDFDocument();

    stream.on("finish", () => {
      resolve(outputPath);
    });

    stream.on("error", (error) => {
      reject(error);
    });

    doc.on("error", (error) => {
      reject(error);
    });

    doc.pipe(stream);

    try {
      const profilePicture = userData.userid.profilePicture;
      const imagePath = path.join(
        process.cwd(),
        "uploads",
        profilePicture || "",
      );

      if (profilePicture && fs.existsSync(imagePath)) {
        doc.image(imagePath, {
          align: "center",
          width: 100,
        });
      }

      doc.fontSize(20).text("Resume", { align: "center" });
      doc.moveDown();

      doc.fontSize(14).text(`Name: ${userData.userid.name || ""}`);
      doc.text(`Username: ${userData.userid.username || ""}`);
      doc.text(`Email: ${userData.userid.email || ""}`);
      doc.text(`Bio: ${userData.bio || ""}`);
      doc.text(`Current Post: ${userData.currentPost || ""}`);

      doc.moveDown();
      doc.fontSize(16).text("Past Work:");

      (userData.pastWork || []).forEach((work) => {
        doc.fontSize(12).text(`Company Name: ${work.company || ""}`);
        doc.text(`Position: ${work.position || ""}`);
        doc.text(`Years: ${work.years || ""}`);
        doc.moveDown(0.5);
      });

      doc.moveDown();
      doc.fontSize(16).text("Education:");

      (userData.education || []).forEach((edu) => {
        doc.fontSize(12).text(`School: ${edu.school || ""}`);
        doc.text(`Degree: ${edu.degree || ""}`);
        doc.text(`Field Of Study: ${edu.fieldOfStudy || ""}`);
        doc.moveDown(0.5);
      });

      doc.end();
    } catch (error) {
      doc.destroy();
      stream.destroy();
      reject(error);
    }
  });
};

export const register = async (req, res) => {
  try {
    const { name, email, password, username } = req.body;

    if (!name || !email || !password || !username) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    if (!process.env.FRONTEND_URL) {
      return res.status(500).json({
        message: "Frontend URL is not configured.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim();

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email or username already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");

    // Store only token hash in database
    const hashedVerificationToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const newUser = new User({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      username: normalizedUsername,

      isEmailVerified: false,
      emailVerificationToken: hashedVerificationToken,
      emailVerificationExpires: verificationExpires,
      emailVerificationLastSentAt: new Date(),
    });

    await newUser.save();

    const profile = new Profile({
      userid: newUser._id,
    });

    await profile.save();

    // Verification URL
    const frontendUrl = process.env.FRONTEND_URL.replace(/\/+$/, "");

    const verificationUrl = `${frontendUrl}/verify-email?token=${verificationToken}`;

    // Send verification email
    try {
      await sendVerificationEmail(normalizedEmail, verificationUrl);
    } catch (emailError) {
      console.error("Verification email error:", emailError.message);

      return res.status(201).json({
        message:
          "Account created, but verification email could not be sent. Please request a new verification email.",
        emailSent: false,
      });
    }

    return res.status(201).json({
      message:
        "Account created successfully. Please check your email to verify your account.",
      emailSent: true,
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email or username already exists.",
      });
    }

    return res.status(500).json({
      message: "Server error.",
    });
  }
};

export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.body;

    if (typeof token !== "string" || !token.trim()) {
      return res.status(400).json({
        message: "Verification token is required.",
      });
    }

    // URL token ko hash karna
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // Valid aur unexpired token wala user find karna
    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpires: { $gt: new Date() },
      isEmailVerified: false,
    });

    if (!user) {
      return res.status(400).json({
        message: "Verification link is invalid or has expired.",
      });
    }

    // Email verified mark karna
    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;

    await user.save();

    return res.status(200).json({
      message: "Email verified successfully. You can now log in.",
    });
  } catch (error) {
    console.error("Email verification error:", error.message);

    return res.status(500).json({
      message: "Unable to verify email.",
    });
  }
};

export const resendVerificationEmail = async (req, res) => {
  try {
    const { email } = req.body || {};

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        message: "Email is required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const genericMessage =
      "If an unverified account exists, a verification email will be sent.";

    const user = await User.findOne({
      email: normalizedEmail,
      active: true,
    });

    if (!user || user.isEmailVerified) {
      return res.status(200).json({
        message: genericMessage,
      });
    }

    const cooldownMs = 60 * 1000;
    const now = Date.now();

    const lastSentAt = user.emailVerificationLastSentAt
      ? new Date(user.emailVerificationLastSentAt).getTime()
      : 0;

    const remainingTime = cooldownMs - (now - lastSentAt);

    if (remainingTime > 0) {
      return res.status(429).json({
        message: "Please wait before requesting another verification email.",
        retryAfter: Math.ceil(remainingTime / 1000),
      });
    }

    if (!process.env.FRONTEND_URL) {
      return res.status(500).json({
        message: "Frontend URL is not configured.",
      });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");

    const hashedVerificationToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    user.emailVerificationToken = hashedVerificationToken;
    user.emailVerificationExpires = new Date(now + 24 * 60 * 60 * 1000);

    // Cooldown timestamp save
    user.emailVerificationLastSentAt = new Date(now);

    await user.save();

    const frontendUrl = process.env.FRONTEND_URL.replace(/\/+$/, "");

    const verificationUrl = `${frontendUrl}/verify-email?token=${verificationToken}`;

    try {
      await sendVerificationEmail(normalizedEmail, verificationUrl);
    } catch (emailError) {
      console.error("Resend verification email failed:", emailError.message);
    }

    return res.status(200).json({
      message: genericMessage,
    });
  } catch (error) {
    console.error("Resend verification error:", error.message);

    return res.status(500).json({
      message: "Unable to process verification email request.",
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
      active: true,
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    // Email verification check
    if (!user.isEmailVerified) {
      return res.status(403).json({
        message: "Please verify your email before logging in.",
        emailVerified: false,
      });
    }

    const session = await createSession(user._id);

    return res.status(200).json({
      message: "Login successful.",
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      message: "Server error.",
    });
  }
};

const generateGoogleUsername = async (email) => {
  const emailPrefix = email.split("@")[0];

  const baseUsername =
    emailPrefix
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 20) || "googleuser";

  let username = baseUsername;

  while (await User.findOne({ username })) {
    username = `${baseUsername}_${crypto.randomBytes(3).toString("hex")}`;
  }

  return username;
};

export const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body || {};

    if (typeof credential !== "string" || !credential.trim()) {
      return res.status(400).json({
        message: "Google credential is required.",
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      console.error("GOOGLE_CLIENT_ID is not configured.");

      return res.status(500).json({
        message: "Google authentication is not configured.",
      });
    }

    // Verify Google ID Token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      payload.email_verified !== true ||
      !payload.name
    ) {
      return res.status(401).json({
        message: "Invalid or unverified Google account.",
      });
    }

    const googleId = payload.sub;
    const email = payload.email.trim().toLowerCase();
    const name = payload.name.trim();

    // Check existing Google account
    let user = await User.findOne({
      googleId,
      authProvider: "google",
      active: true,
    });

    // Create a new Google account if it does not exist
    if (!user) {
      // Do not automatically link existing local accounts
      const existingEmailUser = await User.findOne({ email });

      if (existingEmailUser) {
        return res.status(409).json({
          message:
            "An account with this email already exists. Please use your existing login method.",
        });
      }

      const username = await generateGoogleUsername(email);

      user = new User({
        name,
        email,
        username,
        authProvider: "google",
        googleId,
        isEmailVerified: true,
      });

      await user.save();

      const profile = new Profile({
        userid: user._id,
      });

      await profile.save();
    }

    // Ensure profile exists
    const existingProfile = await Profile.findOne({
      userid: user._id,
    });

    if (!existingProfile) {
      await new Profile({
        userid: user._id,
      }).save();
    }

    // Create existing session
    const session = await createSession(user._id);

    return res.status(200).json({
      message: "Google login successful.",
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("Google login error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Account already exists. Please try logging in again.",
      });
    }

    return res.status(401).json({
      message: "Google authentication failed.",
    });
  }
};

export const uploadProfilePicture = async (req, res) => {
  let uploadedPicture = null;

  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Profile picture is required.",
      });
    }

    if (!req.file.mimetype?.startsWith("image/")) {
      return res.status(400).json({
        message: "Only image files are allowed.",
      });
    }

    const oldPublicId = user.profilePicturePublicId;

    uploadedPicture = await uploadToCloudinary(req.file.buffer, {
      folder: "pro-connect/profile-pictures",
    });

    user.profilePicture = uploadedPicture.url;
    user.profilePicturePublicId = uploadedPicture.publicId;

    await user.save();

    if (oldPublicId && oldPublicId !== uploadedPicture.publicId) {
      try {
        await deleteFromCloudinary(oldPublicId);
      } catch (cleanupError) {
        console.error(
          "Old profile picture cleanup error:",
          cleanupError.message,
        );
      }
    }

    return res.status(200).json({
      message: "Profile picture updated successfully.",
    });
  } catch (error) {
    if (uploadedPicture?.publicId) {
      try {
        await deleteFromCloudinary(uploadedPicture.publicId);
      } catch (cleanupError) {
        console.error("Cloudinary cleanup error:", cleanupError.message);
      }
    }

    console.error("Profile picture update error:", error.message);

    return res.status(500).json({
      message: "Unable to update profile picture.",
    });
  }
};

export const updateUserProfile = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const { name } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Valid name is required.",
      });
    }

    user.name = name.trim();

    await user.save();

    return res.status(200).json({
      message: "User updated successfully.",
    });
  } catch (error) {
    console.error("Update user profile error:", error.message);

    return res.status(500).json({
      message: "Unable to update user profile.",
    });
  }
};

export const updateProfileData = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const userProfile = await Profile.findOne({
      userid: user._id,
    });

    if (!userProfile) {
      return res.status(404).json({
        message: "Profile not found.",
      });
    }

    const allowedFields = ["bio", "currentPost", "pastWork", "education"];

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        if (
          (field === "bio" || field === "currentPost") &&
          typeof req.body[field] !== "string"
        ) {
          return res.status(400).json({
            message: `Invalid ${field} value.`,
          });
        }

        if (
          (field === "pastWork" || field === "education") &&
          !Array.isArray(req.body[field])
        ) {
          return res.status(400).json({
            message: `Invalid ${field} value.`,
          });
        }

        userProfile[field] = req.body[field];
      }
    }

    await userProfile.save();

    return res.status(200).json({
      message: "Profile updated successfully.",
    });
  } catch (error) {
    console.error("Update profile data error:", error.message);

    return res.status(500).json({
      message: "Unable to update profile.",
    });
  }
};

export const getAllUserProfiles = async (req, res) => {
  try {
    // Fetch only active users whose email is verified
    const verifiedUsers = await User.find({
      active: true,
      isEmailVerified: true,
    }).select("_id");

    const verifiedUserIds = verifiedUsers.map((user) => user._id);

    // Fetch profiles belonging only to verified users
    const profiles = await Profile.find({
      userid: { $in: verifiedUserIds },
    }).populate("userid", "name username profilePicture");

    return res.status(200).json({ profiles });
  } catch (error) {
    console.error("Get all user profiles error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch user profiles.",
    });
  }
};

export const downloadResume = async (req, res) => {
  try {
    const user_id = req.query.user_id;

    if (!user_id) {
      return res.status(400).json({
        message: "User ID is required.",
      });
    }

    const userProfile = await Profile.findOne({
      userid: user_id,
    }).populate("userid", "name email username profilePicture");

    if (!userProfile || !userProfile.userid) {
      return res.status(404).json({
        message: "User profile not found.",
      });
    }

    const outputPath = await convertUserDataToPDF(userProfile);

    const resumePath = path.join(process.cwd(), "private-resumes", outputPath);

    return res.download(resumePath, "resume.pdf", (error) => {
      if (error) {
        console.error("Resume download error:", error.message);

        if (!res.headersSent) {
          res.status(500).json({
            message: "Unable to download resume.",
          });
        }
      }
    });
  } catch (error) {
    console.error("Resume generation error:", error);

    return res.status(500).json({
      message: "Unable to generate resume.",
    });
  }
};

export const sentConnectionRequest = async (req, res) => {
  try {
    const user = req.user;
    const { connectionId } = req.body;

    if (!user) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    if (!connectionId) {
      return res.status(400).json({
        message: "Connection ID is required.",
      });
    }

    if (String(user._id) === String(connectionId)) {
      return res.status(400).json({
        message: "You cannot send a connection request to yourself.",
      });
    }

    const connectionUser = await User.findById(connectionId);

    if (!connectionUser || !connectionUser.active) {
      return res.status(404).json({
        message: "Connection user not found.",
      });
    }

    // Check outgoing request
    const existingRequest = await Connection.findOne({
      userId: user._id,
      connectionId: connectionUser._id,
    });

    // Check reverse/incoming request
    const reverseRequest = await Connection.findOne({
      userId: connectionUser._id,
      connectionId: user._id,
    });

    // Already connected in reverse direction
    if (reverseRequest?.status_accepted === true) {
      return res.status(409).json({
        message: "You are already connected.",
      });
    }

    // Receiver has already received a request
    if (reverseRequest?.status_accepted === null) {
      return res.status(409).json({
        message:
          "This user has already sent you a connection request. Please check your requests.",
      });
    }

    if (existingRequest) {
      if (existingRequest.status_accepted === true) {
        return res.status(409).json({
          message: "You are already connected.",
        });
      }

      if (existingRequest.status_accepted === null) {
        return res.status(409).json({
          message: "Connection request already sent.",
        });
      }

      // Allow resending after rejection
      existingRequest.status_accepted = null;
      await existingRequest.save();

      return res.status(200).json({
        message: "Connection request sent successfully.",
      });
    }

    // Create new request
    const request = new Connection({
      userId: user._id,
      connectionId: connectionUser._id,
      status_accepted: null,
    });

    await request.save();

    return res.status(200).json({
      message: "Connection request sent successfully.",
    });
  } catch (error) {
    console.error("Send connection request error:", error.message);

    return res.status(500).json({
      message: "Unable to send connection request.",
    });
  }
};

export const getConnectionRequests = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const connections = await Connection.find({
      $or: [{ userId: user._id }, { connectionId: user._id }],
    })
      .populate("connectionId", "name username profilePicture")
      .populate("userId", "name username profilePicture");

    return res.status(200).json({ connections });
  } catch (error) {
    console.error("Get connection requests error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch connection requests.",
    });
  }
};

export const myConnections = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const connections = await Connection.find({
      status_accepted: true,
      $or: [{ userId: user._id }, { connectionId: user._id }],
    })
      .populate("userId", "name username profilePicture")
      .populate("connectionId", "name username profilePicture");

    // Get only the other user and remove duplicates
    const uniqueConnections = new Map();

    connections.forEach((connection) => {
      const firstUser = connection.userId;
      const secondUser = connection.connectionId;

      if (!firstUser || !secondUser) return;

      const currentUserId = String(user._id);

      const otherUser =
        String(firstUser._id) === currentUserId ? secondUser : firstUser;

      const otherUserId = String(otherUser._id);

      if (otherUserId !== currentUserId) {
        uniqueConnections.set(otherUserId, otherUser);
      }
    });

    return res.status(200).json(Array.from(uniqueConnections.values()));
  } catch (error) {
    console.error("Get my connections error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch connections.",
    });
  }
};

export const getMutualConnections = async (req, res) => {
  try {
    const currentUserId = String(req.user._id);
    const targetUserId = String(req.query.userId || "");

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({
        message: "Invalid user ID.",
      });
    }

    if (currentUserId === targetUserId) {
      return res.status(200).json({
        count: 0,
        mutualConnections: [],
      });
    }

    const targetUser = await User.findOne({
      _id: targetUserId,
      active: true,
    });

    if (!targetUser) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    const [myConnections, targetConnections] = await Promise.all([
      Connection.find({
        status_accepted: true,
        $or: [{ userId: currentUserId }, { connectionId: currentUserId }],
      }).select("userId connectionId"),

      Connection.find({
        status_accepted: true,
        $or: [{ userId: targetUserId }, { connectionId: targetUserId }],
      }).select("userId connectionId"),
    ]);

    const getOtherUserId = (connection, userId) => {
      return String(connection.userId) === userId
        ? String(connection.connectionId)
        : String(connection.userId);
    };

    const myConnectionIds = new Set(
      myConnections.map((connection) =>
        getOtherUserId(connection, currentUserId),
      ),
    );

    const targetConnectionIds = new Set(
      targetConnections.map((connection) =>
        getOtherUserId(connection, targetUserId),
      ),
    );

    const mutualIds = [...myConnectionIds].filter(
      (id) =>
        targetConnectionIds.has(id) &&
        id !== currentUserId &&
        id !== targetUserId,
    );

    const mutualConnections = await User.find({
      _id: { $in: mutualIds },
      active: true,
    }).select("name username profilePicture");

    return res.status(200).json({
      count: mutualConnections.length,
      mutualConnections,
    });
  } catch (error) {
    console.error("Get mutual connections error:", error);

    return res.status(500).json({
      message: "Unable to fetch mutual connections.",
    });
  }
};

export const acceptConnectionRequest = async (req, res) => {
  try {
    const user = req.user;
    const { connectionId, accept_type } = req.body;

    if (!user) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    if (!connectionId || !["accepted", "rejected"].includes(accept_type)) {
      return res.status(400).json({
        message: "Valid connection ID and accept type are required.",
      });
    }

    const connection = await Connection.findOne({
      _id: connectionId,
      connectionId: user._id,
    });

    if (!connection) {
      return res.status(404).json({
        message: "Connection request not found.",
      });
    }

    connection.status_accepted = accept_type === "accepted";

    await connection.save();

    return res.status(200).json({
      message: "Connection request updated.",
    });
  } catch (error) {
    console.error("Accept connection request error:", error.message);

    return res.status(500).json({
      message: "Unable to update connection request.",
    });
  }
};

export const removeConnection = async (req, res) => {
  try {
    const user = req.user;
    const { connectedUserId } = req.body;

    if (!user) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    if (!connectedUserId || !mongoose.Types.ObjectId.isValid(connectedUserId)) {
      return res.status(400).json({
        message: "Valid connected user ID is required.",
      });
    }

    if (String(user._id) === String(connectedUserId)) {
      return res.status(400).json({
        message: "You cannot remove yourself.",
      });
    }

    const connection = await Connection.findOneAndDelete({
      status_accepted: true,
      $or: [
        {
          userId: user._id,
          connectionId: connectedUserId,
        },
        {
          userId: connectedUserId,
          connectionId: user._id,
        },
      ],
    });

    if (!connection) {
      return res.status(404).json({
        message: "Accepted connection not found.",
      });
    }

    return res.status(200).json({
      message: "Connection removed successfully.",
    });
  } catch (error) {
    console.error("Remove connection error:", error.message);

    return res.status(500).json({
      message: "Unable to remove connection.",
    });
  }
};

export const commentPost = async (req, res) => {
  const { post_id, commentBody } = req.body;

  try {
    const userId = req.user._id;

    if (!post_id || !commentBody?.trim()) {
      return res.status(400).json({
        message: "Post ID and comment are required.",
      });
    }

    const post = await Post.findById(post_id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found.",
      });
    }

    const comment = new Comment({
      userid: userId,
      postid: post_id,
      body: commentBody.trim(),
    });

    await comment.save();

    return res.status(200).json({
      message: "Comment added successfully.",
    });
  } catch (error) {
    console.error("Comment error:", error.message);

    return res.status(500).json({
      message: "Unable to add comment.",
    });
  }
};

export const getUserProfileAndBasedOnUsername = async (req, res) => {
  try {
    const { username } = req.query;

    const user = await User.findOne({ username });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const userProfile = await Profile.findOne({
      userid: user._id,
    }).populate("userid", "name username profilePicture coverPicture");

    return res.status(200).json({
      profile: userProfile,
    });
  } catch (error) {
    return res.status(500).json({
      message: "error message",
    });
  }
};

export const getAuthenticatedUserAndProfile = async (req, res) => {
  try {
    const userProfile = await Profile.findOne({
      userid: req.user._id,
    }).populate("userid", "name email username profilePicture coverPicture");

    if (!userProfile) {
      return res.status(404).json({
        message: "User profile not found.",
      });
    }

    return res.status(200).json({
      profile: userProfile,
    });
  } catch (error) {
    console.error("Get authenticated profile error:", error.message);

    return res.status(500).json({
      message: "Server error.",
    });
  }
};

export const savePost = async (req, res) => {
  try {
    const userId = req.user._id;
    const { postId } = req.body;

    if (!postId || !mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        message: "Invalid post ID.",
      });
    }

    const post = await Post.findOne({
      _id: postId,
      active: true,
    });

    if (!post) {
      return res.status(404).json({
        message: "Post not found.",
      });
    }

    await SavedPost.findOneAndUpdate(
      { userId, postId },
      {
        $setOnInsert: { userId, postId },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      },
    );

    return res.status(200).json({
      message: "Post saved successfully.",
    });
  } catch (error) {
    console.error("Save post error:", error);

    return res.status(500).json({
      message: "Unable to save post.",
    });
  }
};

export const unsavePost = async (req, res) => {
  try {
    const userId = req.user._id;
    const { postId } = req.body;

    if (!postId || !mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        message: "Invalid post ID.",
      });
    }

    const result = await SavedPost.deleteOne({
      userId,
      postId,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        message: "Saved post not found.",
      });
    }

    return res.status(200).json({
      message: "Post removed from saved posts.",
    });
  } catch (error) {
    console.error("Unsave post error:", error);

    return res.status(500).json({
      message: "Unable to remove saved post.",
    });
  }
};

export const getSavedPosts = async (req, res) => {
  try {
    const userId = req.user._id;

    const savedPosts = await SavedPost.find({ userId })
      .sort({ createdAt: -1 })
      .populate({
        path: "postId",
        match: { active: true },
        populate: {
          path: "userid",
          select: "name username profilePicture",
        },
      });

    const validSavedPosts = savedPosts.filter((item) => item.postId !== null);

    return res.status(200).json({
      count: validSavedPosts.length,
      savedPosts: validSavedPosts,
    });
  } catch (error) {
    console.error("Get saved posts error:", error);

    return res.status(500).json({
      message: "Unable to fetch saved posts.",
    });
  }
};
