import React, { useEffect, useMemo, useState, useCallback } from "react";
import Image from "next/image";
import axios from "axios";
import { bffClient, BASE_URL } from "../../config";
import UserLayout from "../../layout/UserLayout";
import DashboardLayout from "../../layout/DashboardLayout";
import styles from "./index.module.css";
import { getAllPosts } from "../../config/redux/action/postAction";
import { useRouter } from "next/router";
import { useSelector, useDispatch } from "react-redux";

import {
  getConnectionRequests,
  getMyConnectionRequest,
  sendConnectionRequest,
  getMutualConnections,
} from "../../config/redux/action/authAction";

const getFileUrl = (file) => {
  const baseUrl = BASE_URL.endsWith("/") ? BASE_URL.slice(0, -1) : BASE_URL;

  if (!file) {
    return `${baseUrl}/default.jpg`;
  }

  if (file.startsWith("https://") || file.startsWith("http://")) {
    return file;
  }

  const cleanFile = file.startsWith("/") ? file.slice(1) : file;

  return `${baseUrl}/${cleanFile}`;
};

export default function ViewProfilePage({ userProfile }) {
  const router = useRouter();
  const dispatch = useDispatch();

  const postReducer = useSelector((state) => state.postReducer);
  const authState = useSelector((state) => state.auth);

  const [isDownloading, setIsDownloading] = useState(false);
  const [isSendingRequest, setIsSendingRequest] = useState(false);

  const profileUser = userProfile?.userid || {};

  const currentUserId = String(authState?.user?.userid?._id || "");
  const targetUserId = String(profileUser?._id || "");

  const isOwnProfile =
    currentUserId && targetUserId && currentUserId === targetUserId;

  // Fetch posts and connections
  const getUserPosts = useCallback(async () => {
    await dispatch(getAllPosts());
    await dispatch(getConnectionRequests());
    await dispatch(getMyConnectionRequest());
  }, [dispatch]);

  useEffect(() => {
    getUserPosts();
  }, [getUserPosts]);

  // Fetch mutual connections
  useEffect(() => {
    if (currentUserId && targetUserId && currentUserId !== targetUserId) {
      console.log("Mutual API called:", {
        currentUserId,
        targetUserId,
      });
      dispatch(getMutualConnections(targetUserId));
    }
  }, [dispatch, currentUserId, targetUserId]);

  const mutualConnections = authState?.mutualConnections || [];
  const mutualConnectionsCount = authState?.mutualConnectionsCount || 0;

  const mutualConnectionsLoading = authState?.mutualConnectionsLoading || false;

  const userPosts = useMemo(() => {
    return (postReducer?.posts ?? []).filter(
      (post) => post.userid?.username === router.query.username,
    );
  }, [postReducer?.posts, router.query.username]);

  // Connection status
  const connectionStatus = useMemo(() => {
    if (!currentUserId || !targetUserId) return "connect";

    if (currentUserId === targetUserId) return "self";

    const allConnections = [
      ...(authState?.connection ?? []),
      ...(authState?.connectionRequest ?? []),
    ];

    const getId = (value) => String(value?._id ?? value ?? "");

    const connected = allConnections.some((record) => {
      const userId = getId(record.userId);
      const connectionId = getId(record.connectionId);

      return (
        ((userId === currentUserId && connectionId === targetUserId) ||
          (userId === targetUserId && connectionId === currentUserId)) &&
        record.status_accepted === true
      );
    });

    if (connected) return "connected";

    const outgoingRequest = allConnections.some(
      (record) =>
        getId(record.userId) === currentUserId &&
        getId(record.connectionId) === targetUserId &&
        record.status_accepted === null,
    );

    if (outgoingRequest) return "outgoing_pending";

    const incomingRequest = allConnections.some(
      (record) =>
        getId(record.userId) === targetUserId &&
        getId(record.connectionId) === currentUserId &&
        record.status_accepted === null,
    );

    if (incomingRequest) return "incoming_pending";

    return "connect";
  }, [
    authState?.connection,
    authState?.connectionRequest,
    currentUserId,
    targetUserId,
  ]);

  // Send connection request
  const handleConnect = async () => {
    if (!targetUserId || isSendingRequest || !currentUserId) return;

    try {
      setIsSendingRequest(true);

      const result = await dispatch(
        sendConnectionRequest({
          user_id: targetUserId,
        }),
      );

      if (sendConnectionRequest.fulfilled.match(result)) {
        await Promise.all([
          dispatch(getConnectionRequests()),
          dispatch(getMyConnectionRequest()),
        ]);
      } else {
        alert(result.payload?.message || "Unable to send connection request.");
      }
    } catch (error) {
      console.error("Connection request error:", error);
      alert("Unable to send connection request. Please try again.");
    } finally {
      setIsSendingRequest(false);
    }
  };

  // Download resume
  const handleDownloadResume = async () => {
    try {
      setIsDownloading(true);

      const response = await bffClient.get("/user/download-resume", {
        params: {
          user_id: targetUserId,
        },
        responseType: "blob",
      });

      const pdfBlob = new Blob([response.data], {
        type: "application/pdf",
      });

      const downloadUrl = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = "resume.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error("Resume download error:", error);
      alert("Unable to download resume. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  const profileImage = getFileUrl(profileUser.profilePicture);

  return (
    <UserLayout>
      <DashboardLayout>
        <div className={styles.container}>
          {/* Profile Header */}
          <section className={styles.profileCard}>
            <div className={styles.coverBanner}>
              <div className={styles.coverPattern}></div>
            </div>

            <div className={styles.profileContent}>
              <div className={styles.profileMain}>
                <div className={styles.avatarWrapper}>
                  <Image
                    src={profileImage}
                    alt={`${profileUser.name || "User"} profile picture`}
                    width={120}
                    height={120}
                    unoptimized
                  />
                </div>

                <div className={styles.profileInfo}>
                  <span className={styles.profileLabel}>
                    PROFESSIONAL PROFILE
                  </span>

                  <h1>{profileUser.name || "User"}</h1>

                  <p className={styles.username}>
                    @{profileUser.username || "username"}
                  </p>

                  {userProfile?.bio && (
                    <p className={styles.bio}>{userProfile.bio}</p>
                  )}

                  <div className={styles.profileActions}>
                    {connectionStatus !== "self" && (
                      <>
                        {connectionStatus === "connected" ? (
                          <button
                            type="button"
                            className={styles.connectedButton}
                            disabled
                          >
                            ✓ Connected
                          </button>
                        ) : connectionStatus === "outgoing_pending" ? (
                          <button
                            type="button"
                            className={styles.connectedButton}
                            disabled
                          >
                            Request Pending
                          </button>
                        ) : connectionStatus === "incoming_pending" ? (
                          <button
                            type="button"
                            className={styles.connectedButton}
                            disabled
                          >
                            Request Received
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleConnect}
                            disabled={isSendingRequest}
                            className={styles.connectBtn}
                          >
                            {isSendingRequest ? "Sending..." : "+ Connect"}
                          </button>
                        )}
                      </>
                    )}

                    <button
                      type="button"
                      onClick={handleDownloadResume}
                      disabled={isDownloading}
                      className={styles.downloadButton}
                    >
                      {isDownloading ? "Downloading..." : "Download Resume"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Mutual Connections */}
          {!isOwnProfile &&
            (mutualConnectionsLoading || mutualConnectionsCount > 0) && (
              <section className={styles.mutualConnectionsCard}>
                <div className={styles.mutualConnectionsHeader}>
                  <div>
                    <span className={styles.sectionEyebrow}>YOUR NETWORK</span>

                    <h2>Mutual Connections</h2>

                    <p>
                      {mutualConnectionsLoading
                        ? "Finding common connections..."
                        : `${mutualConnectionsCount} ${
                            mutualConnectionsCount === 1
                              ? "connection"
                              : "connections"
                          } in common`}
                    </p>
                  </div>

                  <span className={styles.mutualConnectionsIcon}>👥</span>
                </div>

                {mutualConnectionsLoading ? (
                  <div className={styles.mutualLoading}>
                    Loading mutual connections...
                  </div>
                ) : (
                  <div className={styles.mutualConnectionsList}>
                    {mutualConnections.slice(0, 6).map((person) => {
                      const personImage = getFileUrl(person.profilePicture);

                      return (
                        <div key={person._id} className={styles.mutualPerson}>
                          <Image
                            src={personImage}
                            alt={`${person.name || "User"} profile`}
                            width={48}
                            height={48}
                            className={styles.mutualAvatar}
                            unoptimized
                          />

                          <div className={styles.mutualPersonInfo}>
                            <strong>{person.name || "User"}</strong>
                            <span>@{person.username || "username"}</span>
                          </div>
                        </div>
                      );
                    })}

                    {mutualConnectionsCount > 6 && (
                      <div className={styles.mutualMore}>
                        +{mutualConnectionsCount - 6} more
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

          {/* Work History and Education */}
          <div className={styles.detailsGrid}>
            <section className={styles.sectionCard}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>EXPERIENCE</span>
                  <h2>Work History</h2>
                </div>

                <span className={styles.sectionIcon}>▤</span>
              </div>

              {(userProfile?.pastWork || []).length > 0 ? (
                <div className={styles.historyList}>
                  {userProfile.pastWork.map((work, index) => (
                    <div key={index} className={styles.historyItem}>
                      <div className={styles.historyDot}></div>

                      <div>
                        <h3>{work.position || "Position"}</h3>
                        <p>{work.company || "Company"}</p>
                        <span>{work.years || "Duration not specified"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.emptySection}>
                  No work history added yet.
                </div>
              )}
            </section>

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>QUALIFICATION</span>
                  <h2>Education</h2>
                </div>

                <span className={styles.sectionIcon}>⌂</span>
              </div>

              {(userProfile?.education || []).length > 0 ? (
                <div className={styles.historyList}>
                  {userProfile.education.map((edu, index) => (
                    <div key={index} className={styles.historyItem}>
                      <div className={styles.historyDot}></div>

                      <div>
                        <h3>{edu.degree || "Degree"}</h3>
                        <p>{edu.school || "Institution"}</p>
                        <span>{edu.fieldOfStudy || "Field not specified"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.emptySection}>
                  No education details added yet.
                </div>
              )}
            </section>
          </div>

          {/* Recent Activity */}
          <section className={styles.activitySection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>LATEST UPDATES</span>
                <h2>Recent Activity</h2>
              </div>

              <span className={styles.sectionIcon}>✦</span>
            </div>

            {userPosts.length > 0 ? (
              <div className={styles.activityGrid}>
                {userPosts.map((post) => (
                  <article key={post._id} className={styles.postCard}>
                    <div className={styles.postHeader}>
                      <div className={styles.smallAvatar}>
                        {(profileUser.name || "U").charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <h3>{profileUser.name || "User"}</h3>
                        <span>@{profileUser.username || "username"}</span>
                      </div>
                    </div>

                    {post.body && (
                      <p className={styles.postBody}>{post.body}</p>
                    )}

                    {post.media && (
                      <div className={styles.postMedia}>
                        <Image
                          src={getFileUrl(post.media)}
                          alt="Post attachment"
                          width={600}
                          height={400}
                          unoptimized
                        />
                      </div>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className={styles.emptySection}>
                No recent activity to show.
              </div>
            )}
          </section>
        </div>
      </DashboardLayout>
    </UserLayout>
  );
}

export async function getServerSideProps(context) {
  try {
    const request = await axios.get(
      `${process.env.BACKEND_URL}/user/get_profile_based_on_username`,
      {
        params: {
          username: context.query.username,
        },
      },
    );

    if (!request.data?.profile) {
      return {
        notFound: true,
      };
    }

    return {
      props: {
        userProfile: request.data.profile,
      },
    };
  } catch (error) {
    if (error.response?.status === 404) {
      return {
        notFound: true,
      };
    }

    throw error;
  }
}
