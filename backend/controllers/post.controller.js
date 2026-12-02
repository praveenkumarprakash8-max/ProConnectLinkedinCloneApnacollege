import User from "../models/user.model.js";
import Post from "../models/post.model.js";
import Comment from "../models/comment.model.js";

import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "../services/cloudinary.service.js";

export const activeCheck = async (req, res) => {
  return res.status(200).json({ message: "Active" });
};

export const createPost = async (req, res) => {
  let uploadedMedia = null;

  try {
    const user = req.user;
    const { body } = req.body;

    if (!body?.trim() && !req.file) {
      return res.status(400).json({
        message: "Post text or media is required.",
      });
    }

    if (req.file) {
      uploadedMedia = await uploadToCloudinary(req.file.buffer);
    }

    const post = new Post({
      userid: user._id,
      body: body || "",
      media: uploadedMedia?.url || "",
      mediaPublicId: uploadedMedia?.publicId || "",
      fileType: uploadedMedia?.format || "",
    });

    await post.save();

    return res.status(201).json({
      message: "Post created",
    });
  } catch (error) {
    if (uploadedMedia?.publicId) {
      try {
        await deleteFromCloudinary(uploadedMedia.publicId);
      } catch (cleanupError) {
        console.error("Cloudinary cleanup error:", cleanupError.message);
      }
    }

    console.error("Create post error:", error.message);

    return res.status(500).json({
      message: "Unable to create post.",
    });
  }
};

export const getAllPost = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("userid", "name username profilePicture")
      .sort({ createdAt: -1 });

    return res.status(200).json({ posts });
  } catch (error) {
    console.error("Get all posts error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch posts.",
    });
  }
};

export const deletePost = async (req, res) => {
  const { post_id } = req.body;

  try {
    const userId = req.user._id;

    if (!post_id) {
      return res.status(400).json({
        message: "Post ID is required.",
      });
    }

    const post = await Post.findOne({
      _id: post_id,
      userid: userId,
    });

    if (!post) {
      return res.status(404).json({
        message: "Post not found or unauthorized.",
      });
    }

    await Post.deleteOne({ _id: post._id });

    if (post.mediaPublicId) {
      try {
        await deleteFromCloudinary(post.mediaPublicId);
      } catch (cloudinaryError) {
        console.error("Cloudinary delete error:", cloudinaryError.message);
      }
    }

    return res.status(200).json({
      message: "Post deleted successfully.",
    });
  } catch (error) {
    console.error("Delete post error:", error.message);

    return res.status(500).json({
      message: "Unable to delete post.",
    });
  }
};
export const getCommentByPost = async (req, res) => {
  const post_id = req.body?.post_id || req.query?.post_id;

  try {
    if (!post_id) {
      return res.status(400).json({
        message: "Post ID is required.",
      });
    }

    const post = await Post.findById(post_id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found.",
      });
    }

    const comments = await Comment.find({ postid: post_id })
      .populate("userid", "name username profilePicture")
      .sort({ _id: -1 });

    return res.status(200).json(comments);
  } catch (error) {
    console.error("Get comments error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch comments.",
    });
  }
};

export const deleteCommentOfUser = async (req, res) => {
  const { comment_id } = req.body;

  try {
    const userId = req.user._id;

    if (!comment_id) {
      return res.status(400).json({
        message: "Comment ID is required.",
      });
    }

    const comment = await Comment.findOne({
      _id: comment_id,
      userid: userId,
    });

    if (!comment) {
      return res.status(404).json({
        message: "Comment not found or unauthorized.",
      });
    }

    await Comment.deleteOne({ _id: comment._id });

    return res.status(200).json({
      message: "Comment deleted successfully.",
    });
  } catch (error) {
    console.error("Delete comment error:", error.message);

    return res.status(500).json({
      message: "Unable to delete comment.",
    });
  }
};

export const incrementLikes = async (req, res) => {
  const { post_id } = req.body;

  try {
    const userId = req.user._id;

    if (!post_id) {
      return res.status(400).json({
        message: "Post ID is required.",
      });
    }

    const post = await Post.findById(post_id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found.",
      });
    }

    const alreadyLiked = post.likedBy.some(
      (id) => id.toString() === userId.toString(),
    );

    if (alreadyLiked) {
      post.likedBy.pull(userId);
      post.likes = Math.max(0, post.likes - 1);
    } else {
      post.likedBy.addToSet(userId);
      post.likes += 1;
    }

    await post.save();

    return res.status(200).json({
      message: alreadyLiked ? "Post unliked." : "Post liked.",
      likes: post.likes,
      liked: !alreadyLiked,
    });
  } catch (error) {
    console.error("Like error:", error.message);

    return res.status(500).json({
      message: "Unable to update like.",
    });
  }
};
