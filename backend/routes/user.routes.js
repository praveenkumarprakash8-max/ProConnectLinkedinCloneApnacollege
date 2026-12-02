import { Router } from "express";
import multer from "multer";

import {
  acceptConnectionRequest,
  removeConnection,
  getConnectionRequests,
  myConnections,
  register,
  sentConnectionRequest,
  login,
  googleLogin,
  verifyEmail,
  resendVerificationEmail,
  uploadProfilePicture,
  updateUserProfile,
  updateProfileData,
  getAllUserProfiles,
  downloadResume,
  getUserProfileAndBasedOnUsername,
  getMutualConnections,
  getAuthenticatedUserAndProfile,
  savePost,
  unsavePost,
  getSavedPosts,
} from "../controllers/usre.controller.js";

import requireBffSecret from "../middleware/requireBffSecret.js";
import authMiddleware from "../middleware/auth.middleware.js";

const router = Router();

// Profile picture upload validation
const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024, // Maximum 5 MB
  },

  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed!"));
    }

    cb(null, true);
  },
});

// Public routes
router.route("/register").post(requireBffSecret, register);

router
  .route("/get_all_user_profiles")
  .get(requireBffSecret, authMiddleware, getAllUserProfiles);

router
  .route("/user/download_resume")
  .get(requireBffSecret, authMiddleware, downloadResume);

router
  .route("/user/get_profile_based_on_username")
  .get(getUserProfileAndBasedOnUsername);

// Login: BFF only
router.route("/login").post(requireBffSecret, login);

router.route("/auth/google").post(requireBffSecret, googleLogin);

// Email verification: BFF only
router.route("/verify-email").post(requireBffSecret, verifyEmail);

router
  .route("/resend-verification-email")
  .post(requireBffSecret, resendVerificationEmail);

// Protected profile routes
router
  .route("/update_profile_picture")
  .post(
    requireBffSecret,
    authMiddleware,
    upload.single("profile_picture"),
    uploadProfilePicture,
  );

router
  .route("/user_update")
  .post(requireBffSecret, authMiddleware, updateUserProfile);

router
  .route("/update_profile_data")
  .post(requireBffSecret, authMiddleware, updateProfileData);

// Protected connection routes
router
  .route("/user/send_connection_request")
  .post(requireBffSecret, authMiddleware, sentConnectionRequest);

router
  .route("/user/get_connection_requests")
  .get(requireBffSecret, authMiddleware, getConnectionRequests);

router
  .route("/user/user_connection_request")
  .get(requireBffSecret, authMiddleware, myConnections);

router
  .route("/user/accept_connection_request")
  .post(requireBffSecret, authMiddleware, acceptConnectionRequest);

router
  .route("/user/remove_connection")
  .delete(requireBffSecret, authMiddleware, removeConnection);

// Mutual connections
router
  .route("/user/mutual_connections")
  .get(requireBffSecret, authMiddleware, getMutualConnections);

// Saved posts / Bookmarks
router
  .route("/user/save_post")
  .post(requireBffSecret, authMiddleware, savePost);

router
  .route("/user/unsave_post")
  .delete(requireBffSecret, authMiddleware, unsavePost);

router
  .route("/user/saved_posts")
  .get(requireBffSecret, authMiddleware, getSavedPosts);

// Authenticated user details
router
  .route("/auth/me")
  .get(requireBffSecret, authMiddleware, getAuthenticatedUserAndProfile);

// Logout
router
  .route("/auth/logout")
  .post(requireBffSecret, authMiddleware, async (req, res) => {
    try {
      req.session.revokedAt = new Date();
      await req.session.save();

      return res.status(200).json({
        message: "Logout successful.",
      });
    } catch (error) {
      console.error("Logout error:", error.message);

      return res.status(500).json({
        message: "Logout failed.",
      });
    }
  });

export default router;
