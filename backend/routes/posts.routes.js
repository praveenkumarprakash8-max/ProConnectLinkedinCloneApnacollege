import { Router } from "express";
import {
  activeCheck,
  createPost,
  deleteCommentOfUser,
  deletePost,
  getAllPost,
  getCommentByPost,
  incrementLikes,
} from "../controllers/post.controller.js";

import multer from "multer";
import { commentPost } from "../controllers/usre.controller.js";

import authMiddleware from "../middleware/auth.middleware.js";
import requireBffSecret from "../middleware/requireBffSecret.js";

const router = Router();

// Public health check
router.route("/").get(activeCheck);

// Image upload validation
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

// Protected post routes
router
  .route("/post")
  .post(requireBffSecret, authMiddleware, upload.single("media"), createPost);

router
  .route("/delete_post")
  .delete(requireBffSecret, authMiddleware, deletePost);

router.route("/comment").post(requireBffSecret, authMiddleware, commentPost);

router
  .route("/delete_comment")
  .delete(requireBffSecret, authMiddleware, deleteCommentOfUser);

router
  .route("/increment_like")
  .post(requireBffSecret, authMiddleware, incrementLikes);

// Protected read routes
router.route("/posts").get(requireBffSecret, authMiddleware, getAllPost);

router
  .route("/get_comment")
  .post(requireBffSecret, authMiddleware, getCommentByPost);

export default router;
