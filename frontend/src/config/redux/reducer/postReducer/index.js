import { createSlice } from "@reduxjs/toolkit";
import {
  getAllPosts,
  getAllComments,
  deleteComment,
  savePost,
  unsavePost,
  getSavedPosts,
} from "../../action/postAction";

const initialState = {
  posts: [],
  isError: false,
  postFetched: false,
  isLoading: false,
  loggedIn: false,
  message: "",
  comment: [],
  postId: "",

  // Saved Posts
  savedPosts: [],
  savedPostIds: [],
  savedPostsLoading: false,
  savedPostsFetched: false,
};

const postSlice = createSlice({
  name: "post",
  initialState,
  reducers: {
    reset: () => initialState,
    resetPostId: (state) => {
      state.postId = "";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getAllPosts.pending, (state) => {
        state.isLoading = true;
        state.message = "fetching all the posts";
      })
      .addCase(getAllPosts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isError = false;
        state.postFetched = true;
        state.posts = action.payload.posts;
      })
      .addCase(getAllPosts.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(getAllComments.fulfilled, (state, action) => {
        state.postId = action.payload.post_id;
        state.comment = action.payload.comments;
      })
      .addCase(deleteComment.fulfilled, (state, action) => {
        state.comment = state.comment.filter(
          (item) => item._id !== action.meta.arg,
        );
      })

      // Save Post
      .addCase(savePost.fulfilled, (state, action) => {
        const postId = action.payload.postId;

        if (!state.savedPostIds.includes(postId)) {
          state.savedPostIds.push(postId);
        }
      })

      // Unsave Post
      .addCase(unsavePost.fulfilled, (state, action) => {
        const postId = action.payload.postId;

        state.savedPostIds = state.savedPostIds.filter((id) => id !== postId);

        state.savedPosts = state.savedPosts.filter(
          (item) => String(item.postId?._id) !== String(postId),
        );
      })

      // Get Saved Posts
      .addCase(getSavedPosts.pending, (state) => {
        state.savedPostsLoading = true;
      })
      .addCase(getSavedPosts.fulfilled, (state, action) => {
        state.savedPostsLoading = false;
        state.savedPostsFetched = true;
        state.savedPosts = action.payload.savedPosts || [];
        state.savedPostIds = state.savedPosts
          .filter((item) => item.postId)
          .map((item) => String(item.postId._id));
      })
      .addCase(getSavedPosts.rejected, (state, action) => {
        state.savedPostsLoading = false;
        state.isError = true;
        state.message =
          action.payload?.message || "Unable to fetch saved posts.";
      });
  },
});

export const { resetPostId } = postSlice.actions;

export default postSlice.reducer;
