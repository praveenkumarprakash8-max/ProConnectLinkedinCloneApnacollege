import React, { useEffect } from "react";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";
import UserLayout from "../../layout/UserLayout";
import DashboardLayout from "../../layout/DashboardLayout";
import {
  getSavedPosts,
  unsavePost,
} from "../../config/redux/action/postAction";
import { BASE_URL } from "../../config";
import styles from "./saved.module.css";

export default function SavedPosts() {
  const dispatch = useDispatch();

  const postState = useSelector((state) => state.postReducer);

  useEffect(() => {
    dispatch(getSavedPosts());
  }, [dispatch]);

  const savedPosts = postState.savedPosts || [];

  const getFileUrl = (file) => {
    if (!file) return "";

    if (file.startsWith("http")) return file;

    return `${BASE_URL.replace(/\/$/, "")}/${file.replace(/^\//, "")}`;
  };

  const handleUnsave = async (postId) => {
    try {
      await dispatch(unsavePost(String(postId))).unwrap();
    } catch (error) {
      console.error("Unable to unsave post:", error);
    }
  };

  return (
    <UserLayout>
      <DashboardLayout>
        <div className={styles.savedPage}>
          <div className={styles.pageHeader}>
            <div>
              <h1>Saved Posts</h1>
              <p>Your bookmarked posts in one place.</p>
            </div>

            <span className={styles.totalCount}>
              {savedPosts.length} {savedPosts.length === 1 ? "Post" : "Posts"}
            </span>
          </div>

          {postState.savedPostsLoading ? (
            <div className={styles.statusMessage}>Loading saved posts...</div>
          ) : savedPosts.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🔖</div>
              <h2>No saved posts yet</h2>
              <p>Posts you save from your feed will appear here.</p>
            </div>
          ) : (
            <div className={styles.savedPostsList}>
              {savedPosts.map((item) => {
                const post = item.postId;

                if (!post) return null;

                const author = post.userid || {};
                const authorName = author.name || "ProConnect User";
                const profilePicture = author.profilePicture;
                const mediaUrl = getFileUrl(post.media);

                return (
                  <article
                    className={styles.postCard}
                    key={item._id || post._id}
                  >
                    <div className={styles.postHeader}>
                      <div className={styles.authorInfo}>
                        <div className={styles.avatar}>
                          {profilePicture ? (
                            <Image
                              src={getFileUrl(profilePicture)}
                              alt={authorName}
                              width={48}
                              height={48}
                              unoptimized
                            />
                          ) : (
                            authorName.charAt(0).toUpperCase()
                          )}
                        </div>

                        <div>
                          <h3>{authorName}</h3>
                          <span>
                            {author.username
                              ? `@${author.username}`
                              : "ProConnect member"}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className={styles.unsaveButton}
                        onClick={() => handleUnsave(post._id)}
                      >
                        <span>🔖</span> Unsave
                      </button>
                    </div>

                    {post.body && (
                      <p className={styles.postBody}>{post.body}</p>
                    )}

                    {mediaUrl && (
                      <div className={styles.postMedia}>
                        {post.fileType?.startsWith("video") ? (
                          <video
                            src={mediaUrl}
                            controls
                            className={styles.mediaContent}
                          />
                        ) : (
                          <Image
                            src={mediaUrl}
                            alt="Saved post media"
                            width={800}
                            height={500}
                            unoptimized
                            className={styles.mediaContent}
                          />
                        )}
                      </div>
                    )}

                    <div className={styles.postFooter}>
                      <span>♥ {post.likes || 0} Likes</span>
                      <span>Saved to your collection</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </DashboardLayout>
    </UserLayout>
  );
}
