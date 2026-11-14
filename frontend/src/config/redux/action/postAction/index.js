import { createAsyncThunk } from "@reduxjs/toolkit";
import { bffClient } from "../../../index.jsx";

export const getAllPosts = createAsyncThunk(
  "post/getAllPost",
  async (_, thunkAPI) => {
    try {
      const response = await bffClient.get("/posts/get-all");
      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || { message: "Unable to fetch posts." },
      );
    }
  },
);
export const createPost = createAsyncThunk(
  "post/createPost",
  async (userData, thunkAPI) => {
    const { file, body } = userData;

    try {
      const formData = new FormData();
      formData.append("body", body);

      if (file) {
        formData.append("media", file);
      }

      await bffClient.post("/posts/create", formData);

      return thunkAPI.fulfillWithValue("Post Uploaded");
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Post not uploaded.",
        },
      );
    }
  },
);
export const deletePost = createAsyncThunk(
  "post/deletePost",
  async (post_id, thunkAPI) => {
    try {
      const response = await bffClient.delete("/posts/delete-post", {
        data: {
          post_id: post_id.post_id,
        },
      });

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Unable to delete post.",
        },
      );
    }
  },
);

export const incrementLike = createAsyncThunk(
  "post/incrementLike",
  async (post, thunkAPI) => {
    try {
      const response = await bffClient.post("/posts/increment-like", {
        post_id: post.post_id,
      });

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Unable to update like.",
        },
      );
    }
  },
);

export const getAllComments = createAsyncThunk(
  "post/getAllComments",
  async (postData, thunkAPI) => {
    try {
      const response = await bffClient.post("/posts/get-comments", {
        post_id: postData.post_id,
      });

      return thunkAPI.fulfillWithValue({
        comments: response.data,
        post_id: postData.post_id,
      });
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || { message: "Unable to fetch comments." },
      );
    }
  },
);
export const postComment = createAsyncThunk(
  "post/postComment",
  async (commentData, thunkAPI) => {
    try {
      const response = await bffClient.post("/posts/comment", {
        post_id: commentData.post_id,
        commentBody: commentData.body,
      });

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Failed to post comment.",
        },
      );
    }
  },
);

export const deleteComment = createAsyncThunk(
  "post/deleteComment",
  async (comment_id, thunkAPI) => {
    try {
      const response = await bffClient.delete("/posts/delete-comment", {
        data: { comment_id },
      });

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Unable to delete comment.",
        },
      );
    }
  },
);

// Save Post
export const savePost = createAsyncThunk(
  "post/savePost",
  async (postId, thunkAPI) => {
    try {
      const response = await bffClient.post("/user/save_post", {
        postId,
      });

      return thunkAPI.fulfillWithValue({
        postId,
        message: response.data.message,
      });
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Unable to save post.",
        },
      );
    }
  },
);

// Unsave Post
export const unsavePost = createAsyncThunk(
  "post/unsavePost",
  async (postId, thunkAPI) => {
    try {
      const response = await bffClient.post("/user/unsave_post", {
        postId,
      });

      return thunkAPI.fulfillWithValue({
        postId,
        message: response.data.message,
      });
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Unable to remove saved post.",
        },
      );
    }
  },
);

// Get Saved Posts
export const getSavedPosts = createAsyncThunk(
  "post/getSavedPosts",
  async (_, thunkAPI) => {
    try {
      const response = await bffClient.get("/user/saved_posts");

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Unable to fetch saved posts.",
        },
      );
    }
  },
);
