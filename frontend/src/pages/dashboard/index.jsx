import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";

import {
  createPost,
  deletePost,
  deleteComment,
  getAllComments,
  getAllPosts,
  postComment,
  incrementLike,
  savePost,
  unsavePost,
  getSavedPosts,
} from "../../config/redux/action/postAction";

import {
  getAboutUser,
  getAllUsers,
} from "../../config/redux/action/authAction";

import UserLayout from "../../layout/UserLayout";
import DashboardLayout from "../../layout/DashboardLayout";
import styles from "./index.module.css";
import { BASE_URL } from "../../config";
import { resetPostId } from "../../config/redux/reducer/postReducer";

// Cloudinary URL aur old local image dono support karega
const getFileUrl = (filePath) => {
  if (!filePath) {
    return `${BASE_URL}/default.jpg`;
  }

  if (filePath.startsWith("https://") || filePath.startsWith("http://")) {
    return filePath;
  }

  return `${BASE_URL}/${filePath}`;
};

export default function Dashboard() {
  const authState = useSelector((state) => state.auth);
  const postState = useSelector((state) => state.postReducer);
  const dispatch = useDispatch();

  const [postContent, setPostContent] = useState("");
  const [fileContent, setFileContent] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    dispatch(getAllPosts());
    dispatch(getAboutUser());
    dispatch(getAllUsers());
    dispatch(getSavedPosts());
  }, [dispatch]);

  const handleUpload = async () => {
    if ((!postContent.trim() && !fileContent) || isUploading) return;

    setIsUploading(true);

    try {
      await dispatch(
        createPost({
          file: fileContent,
          body: postContent,
        }),
      );

      setFileContent(null);
      setPostContent("");

      const fileInput = document.getElementById("fileUpload");
      if (fileInput) fileInput.value = "";

      await dispatch(getAllPosts());
    } finally {
      setIsUploading(false);
    }
  };

  const handleShare = async (post) => {
    const shareUrl = window.location.origin;
    const shareText = post.body || "Check out this post on Pro Connect!";

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Pro Connect",
          text: shareText,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        window.alert("Post link copied!");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Share failed:", error);
      }
    }
  };

  // Save / Unsave Post
  const handleToggleSave = async (postId) => {
    const isSaved = (postState.savedPostIds || []).includes(String(postId));

    if (isSaved) {
      await dispatch(unsavePost(String(postId)));
    } else {
      await dispatch(savePost(String(postId)));
    }
  };

  const handleComment = async () => {
    if (!commentText.trim()) return;

    await dispatch(
      postComment({
        post_id: postState.postId,
        body: commentText.trim(),
      }),
    );

    setCommentText("");

    await dispatch(
      getAllComments({
        post_id: postState.postId,
      }),
    );
  };

  if (!authState.user) {
    return (
      <UserLayout>
        <DashboardLayout>
          <div className={styles.loadingContainer}>
            <p>Loading your dashboard...</p>
          </div>
        </DashboardLayout>
      </UserLayout>
    );
  }

  return (
    <UserLayout>
      <DashboardLayout>
        <div className={styles.scrollComponent}>
          <div className={styles.wrapper}>
            {/* Create Post */}
            <section className={styles.createPostCard}>
              <div className={styles.createPostContainer}>
                <Image
                  className={styles.userProfile}
                  src={getFileUrl(
                    authState.user.userid?.profilePicture || "default.jpg",
                  )}
                  alt="Your profile picture"
                  width={50}
                  height={50}
                  unoptimized
                />

                <textarea
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="What's on your mind?"
                  name="postContent"
                  aria-label="Write a post"
                />

                <label htmlFor="fileUpload" className={styles.Fab}>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 4.5v15m7.5-7.5h-15"
                    />
                  </svg>
                </label>

                <input
                  id="fileUpload"
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => setFileContent(e.target.files?.[0] || null)}
                />
              </div>

              {fileContent && (
                <p className={styles.selectedFile}>
                  Selected: {fileContent.name}
                  <button
                    type="button"
                    onClick={() => {
                      setFileContent(null);
                      const input = document.getElementById("fileUpload");
                      if (input) input.value = "";
                    }}
                  >
                    Remove
                  </button>
                </p>
              )}

              {(postContent.trim() || fileContent) && (
                <div className={styles.postAction}>
                  <button
                    type="button"
                    onClick={handleUpload}
                    disabled={isUploading}
                    className={styles.uploadButton}
                  >
                    {isUploading ? "Posting..." : "Post"}
                  </button>
                </div>
              )}
            </section>

            {/* Posts Feed */}
            <div className={styles.postContainer}>
              {(postState.posts || []).map((post) => {
                const isSaved = (postState.savedPostIds || []).includes(
                  String(post._id),
                );

                return (
                  <article key={post._id} className={styles.singleCard}>
                    <div className={styles.singleCard_profileContainer}>
                      <Image
                        className={styles.userProfile}
                        src={getFileUrl(
                          post.userid?.profilePicture || "default.jpg",
                        )}
                        alt={`${post.userid?.name || "User"} profile picture`}
                        width={50}
                        height={50}
                        unoptimized
                      />

                      <div className={styles.postContent}>
                        <div className={styles.postHeader}>
                          <div>
                            <p className={styles.postName}>
                              {post.userid?.name || "User"}
                            </p>
                            <p className={styles.postUsername}>
                              @{post.userid?.username}
                            </p>
                          </div>

                          {post.userid?._id === authState.user.userid?._id && (
                            <button
                              type="button"
                              aria-label="Delete post"
                              className={styles.deleteButton}
                              onClick={async () => {
                                await dispatch(
                                  deletePost({ post_id: post._id }),
                                );
                                await dispatch(getAllPosts());
                              }}
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                />
                              </svg>
                            </button>
                          )}
                        </div>

                        <p className={styles.postBody}>{post.body}</p>

                        {post.media && (
                          <div className={styles.singleCard_image}>
                            <Image
                              src={getFileUrl(post.media)}
                              alt="Post attachment"
                              width={600}
                              height={400}
                              unoptimized
                              style={{
                                maxWidth: "100%",
                                height: "auto",
                              }}
                            />
                          </div>
                        )}

                        <div className={styles.optionContainer}>
                          {/* Like */}
                          <button
                            type="button"
                            onClick={async () => {
                              await dispatch(
                                incrementLike({ post_id: post._id }),
                              );
                              await dispatch(getAllPosts());
                            }}
                            className={styles.singleOption_optionContainer}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                            >
                              <path d="M7.493 18.5c-.425 0-.82-.236-.975-.632A7.48 7.48 0 0 1 6 15.125c0-1.75.599-3.358 1.602-4.634.151-.192.373-.309.6-.397.473-.183.89-.514 1.212-.924a9.042 9.042 0 0 1 2.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 0 0 .322-1.672V2.75A.75.75 0 0 1 15 2a2.25 2.25 0 0 1 2.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 0 1-2.649 7.521c-.388.482-.987.729-1.605.729H14.23c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 0 0-1.423-.23h-.777ZM2.331 10.727a11.969 11.969 0 0 0-.831 4.398 12 12 0 0 0 .52 3.507C2.28 19.482 3.105 20 3.994 20H4.9c.445 0 .72-.498.523-.898a8.963 8.963 0 0 1-.924-3.977c0-1.708.476-3.305 1.302-4.666.245-.403-.028-.959-.5-.959H4.25c-.832 0-1.612.453-1.918 1.227Z" />
                            </svg>
                            <span>{post.likes}</span>
                          </button>

                          {/* Comment */}
                          <button
                            type="button"
                            onClick={() => {
                              dispatch(getAllComments({ post_id: post._id }));
                            }}
                            className={styles.singleOption_optionContainer}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M4.804 21.644A6.707 6.707 0 0 0 6 21.75a6.721 6.721 0 0 0 3.583-1.029c.774.182 1.584.279 2.417.279 5.322 0 9.75-3.97 9.75-9 0-5.03-4.428-9-9.75-9s-9.75 3.97-9.75 9c0 2.409 1.025 4.587 2.674 6.192.232.226.277.428.254.543a3.73 3.73 0 0 1-.814 1.686.75.75 0 0 0 .44 1.223ZM8.25 10.875a1.125 1.125 0 1 0 0 2.25 1.125 1.125 0 0 0 0-2.25ZM10.875 12a1.125 1.125 0 1 1 2.25 0 1.125 1.125 0 0 1-2.25 0Zm4.875-1.125a1.125 1.125 0 1 0 0 2.25 1.125 1.125 0 0 0 0-2.25Z"
                                clipRule="evenodd"
                              />
                            </svg>
                            <span>Comment</span>
                          </button>

                          {/* Share */}
                          <button
                            type="button"
                            onClick={() => handleShare(post)}
                            className={styles.singleOption_optionContainer}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M15.75 4.5a3 3 0 1 1 .825 2.066l-8.421 4.679a3.002 3.002 0 0 1 0 1.51l8.421 4.679a3 3 0 1 1-.729 1.31l-8.421-4.678a3 3 0 1 1 0-4.132l8.421-4.679a3 3 0 0 1-.096-.755Z"
                                clipRule="evenodd"
                              />
                            </svg>
                            <span>Share</span>
                          </button>

                          {/* Save / Unsave */}
                          <button
                            type="button"
                            onClick={() => handleToggleSave(post._id)}
                            className={styles.singleOption_optionContainer}
                            aria-label={isSaved ? "Unsave post" : "Save post"}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill={isSaved ? "currentColor" : "none"}
                              stroke="currentColor"
                              strokeWidth="1.5"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M5.25 4.5A1.5 1.5 0 0 1 6.75 3h10.5a1.5 1.5 0 0 1 1.5 1.5v17.25L12 17.25l-6.75 4.5V4.5Z"
                              />
                            </svg>
                            <span>{isSaved ? "Saved" : "Save"}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>

        {/* Comments Modal */}
        {postState.postId !== "" && (
          <div
            onClick={() => dispatch(resetPostId())}
            className={styles.commentContainer}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={styles.allCommentsContainer}
            >
              <div className={styles.commentHeader}>
                <h2>Comments</h2>
                <button
                  type="button"
                  onClick={() => dispatch(resetPostId())}
                  aria-label="Close comments"
                >
                  ×
                </button>
              </div>

              {(postState.comment || []).length === 0 && (
                <p className={styles.noComments}>No comments yet.</p>
              )}

              {(postState.comment || []).map((comment) => (
                <div key={comment._id} className={styles.singleComment}>
                  <div className={styles.singleComment_profileContainer}>
                    <Image
                      className={styles.userProfile}
                      src={getFileUrl(
                        comment.userid?.profilePicture || "default.jpg",
                      )}
                      alt={`${comment.userid?.name || "User"} profile picture`}
                      width={50}
                      height={50}
                      unoptimized
                    />

                    <div>
                      <p className={styles.commentName}>
                        {comment.userid?.name}
                      </p>
                      <p className={styles.commentUsername}>
                        @{comment.userid?.username}
                      </p>
                    </div>

                    {comment.userid?._id === authState.user.userid?._id && (
                      <button
                        type="button"
                        className={styles.deleteCommentButton}
                        onClick={async () => {
                          await dispatch(deleteComment(comment._id));
                          await dispatch(
                            getAllComments({
                              post_id: postState.postId,
                            }),
                          );
                        }}
                      >
                        Delete
                      </button>
                    )}
                  </div>

                  <p className={styles.commentBody}>{comment.body}</p>
                </div>
              ))}

              <form
                className={styles.postCommentContainer}
                onSubmit={(e) => {
                  e.preventDefault();
                  handleComment();
                }}
              >
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment..."
                  aria-label="Write a comment"
                />

                <button
                  type="submit"
                  className={styles.postCommentContainer_commentBtn}
                >
                  Comment
                </button>
              </form>
            </div>
          </div>
        )}
      </DashboardLayout>
    </UserLayout>
  );
}
