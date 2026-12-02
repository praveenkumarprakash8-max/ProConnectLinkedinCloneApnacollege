import React, { useEffect, useState } from "react";
import Image from "next/image";
import UserLayout from "../../layout/UserLayout";
import DashboardLayout from "../../layout/DashboardLayout";
import { useDispatch, useSelector } from "react-redux";
import {
  getConnectionRequests,
  getMyConnectionRequest,
  acceptConnection,
  removeConnection,
} from "../../config/redux/action/authAction";
import styles from "./index.module.css";
import { BASE_URL } from "../../config";
import { useRouter } from "next/router";

const getFileUrl = (file) => {
  if (!file) {
    return `${BASE_URL.replace(/\/$/, "")}/default.jpg`;
  }

  if (/^https?:\/\//i.test(file)) {
    return file;
  }

  return `${BASE_URL.replace(/\/$/, "")}/${file.replace(/^\/+/, "")}`;
};

export default function MyConnections() {
  const dispatch = useDispatch();
  const authState = useSelector((state) => state.auth);
  const router = useRouter();

  const [removingConnectionId, setRemovingConnectionId] = useState(null);

  useEffect(() => {
    dispatch(getConnectionRequests());
    dispatch(getMyConnectionRequest());
  }, [dispatch]);

  const currentUserId = String(authState?.user?.userid?._id || "");

  // Incoming pending requests
  const pendingRequests = (authState?.connection || []).filter(
    (connection) =>
      connection.status_accepted === null &&
      String(connection.connectionId?._id || connection.connectionId) ===
        currentUserId,
  );

  // Existing connections
  const myNetworks = authState?.connectionRequest || [];

  const handleConnectionAction = async (e, connectionId, action) => {
    e.stopPropagation();

    try {
      await dispatch(
        acceptConnection({
          connectionId,
          action,
        }),
      ).unwrap();

      await Promise.all([
        dispatch(getConnectionRequests()),
        dispatch(getMyConnectionRequest()),
      ]);
    } catch (error) {
      console.error("Connection action failed:", error);
    }
  };

  // Remove connection
  const handleRemoveConnection = async (e, connectedUserId) => {
    e.stopPropagation();

    const confirmed = window.confirm(
      "Are you sure you want to remove this connection?",
    );

    if (!confirmed) return;

    try {
      setRemovingConnectionId(connectedUserId);

      await dispatch(removeConnection(connectedUserId)).unwrap();
    } catch (error) {
      console.error("Remove connection failed:", error);
      window.alert(
        error?.message || "Unable to remove connection. Please try again.",
      );
    } finally {
      setRemovingConnectionId(null);
    }
  };

  const getProfileImage = (user) => {
    return getFileUrl(user?.profilePicture);
  };

  return (
    <UserLayout>
      <DashboardLayout>
        <div className={styles.connectionsPage}>
          {/* Page Heading */}
          <div className={styles.pageHeading}>
            <div>
              <span className={styles.pageEyebrow}>YOUR NETWORK</span>

              <div className={styles.titleWithBadge}>
                <h1>My Connections</h1>

                {pendingRequests.length > 0 && (
                  <span
                    className={styles.requestBadge}
                    aria-label={`${pendingRequests.length} pending connection requests`}
                  >
                    {pendingRequests.length}
                  </span>
                )}
              </div>

              <p>Manage your requests and grow your professional network.</p>
            </div>

            <div className={styles.networkCount}>
              <span>{myNetworks.length}</span>
              <p>Connections</p>
            </div>
          </div>

          {/* Connection Requests */}
          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <div>
                <h2>Connection Requests</h2>
                <p>People who want to connect with you</p>
              </div>
            </div>

            {pendingRequests.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>✉</div>
                <h3>No pending requests</h3>
                <p>
                  You are all caught up! New connection requests will appear
                  here.
                </p>
              </div>
            ) : (
              <div className={styles.connectionGrid}>
                {pendingRequests.map((request) => {
                  const sender = request.userId;

                  if (!sender || !sender._id) return null;

                  return (
                    <article
                      className={styles.userCard}
                      key={request._id}
                      onClick={() => {
                        if (sender.username) {
                          router.push(`/view_profile/${sender.username}`);
                        }
                      }}
                    >
                      <div className={styles.cardProfile}>
                        <div className={styles.profilePicture}>
                          <Image
                            src={getProfileImage(sender)}
                            alt={`${sender.name || "User"} profile picture`}
                            width={64}
                            height={64}
                            unoptimized
                          />
                        </div>

                        <div className={styles.userInfo}>
                          <h3>{sender.name || "User"}</h3>
                          <p>@{sender.username || "username"}</p>
                        </div>
                      </div>

                      <div className={styles.cardActions}>
                        <button
                          type="button"
                          onClick={(e) =>
                            handleConnectionAction(e, request._id, "accepted")
                          }
                          className={styles.acceptButton}
                        >
                          Accept
                        </button>

                        <button
                          type="button"
                          onClick={(e) =>
                            handleConnectionAction(e, request._id, "rejected")
                          }
                          className={styles.rejectButton}
                        >
                          Reject
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* My Networks */}
          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <div>
                <h2>My Networks</h2>
                <p>People you are connected with</p>
              </div>

              <span className={styles.countBadge}>{myNetworks.length}</span>
            </div>

            {myNetworks.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>♧</div>
                <h3>Your network is waiting</h3>
                <p>
                  Start connecting with people to build your professional
                  network.
                </p>
              </div>
            ) : (
              <div className={styles.connectionGrid}>
                {myNetworks.map((user) => {
                  if (!user?._id) return null;

                  const isRemoving = removingConnectionId === String(user._id);

                  return (
                    <article
                      className={styles.userCard}
                      key={user._id}
                      onClick={() => {
                        if (user.username) {
                          router.push(`/view_profile/${user.username}`);
                        }
                      }}
                    >
                      <div className={styles.cardProfile}>
                        <div className={styles.profilePicture}>
                          <Image
                            src={getProfileImage(user)}
                            alt={`${user.name || "User"} profile picture`}
                            width={64}
                            height={64}
                            unoptimized
                          />
                        </div>

                        <div className={styles.userInfo}>
                          <h3>{user.name || "User"}</h3>
                          <p>@{user.username || "username"}</p>
                        </div>
                      </div>

                      <div className={styles.networkCardActions}>
                        <span className={styles.connectedBadge}>
                          ✓ Connected
                        </span>

                        <button
                          type="button"
                          className={styles.removeButton}
                          disabled={isRemoving}
                          onClick={(e) =>
                            handleRemoveConnection(e, String(user._id))
                          }
                        >
                          {isRemoving ? "Removing..." : "Remove"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </DashboardLayout>
    </UserLayout>
  );
}
