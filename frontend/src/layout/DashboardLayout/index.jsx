import React, { useEffect } from "react";
import Image from "next/image";
import styles from "./index.module.css";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import { BASE_URL } from "../../config";
import {
  getAboutUser,
  getConnectionRequests,
} from "../../config/redux/action/authAction";
import { getSavedPosts } from "../../config/redux/action/postAction";

const navigationItems = [
  {
    label: "Scroll",
    path: "/dashboard",
    icon: (
      <path d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    ),
  },
  {
    label: "Discover",
    path: "/discover",
    icon: (
      <path d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
    ),
  },
  {
    label: "My Connections",
    path: "/my_connections",
    icon: (
      <path d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
    ),
  },
  {
    label: "Saved Posts",
    path: "/dashboard/saved",
    icon: (
      <path d="M5 5.5A2.5 2.5 0 0 1 7.5 3h9A2.5 2.5 0 0 1 19 5.5V21l-7-4-7 4V5.5Z" />
    ),
  },
];

function NavigationIcon({ children }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.7"
      stroke="currentColor"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

// Supports Cloudinary URLs and old local image paths.
const getFileUrl = (file) => {
  const baseUrl = BASE_URL.replace(/\/$/, "");

  if (!file) {
    return `${baseUrl}/default.jpg`;
  }

  if (/^https?:\/\//i.test(file)) {
    return file;
  }

  return `${baseUrl}/${file.replace(/^\/+/, "")}`;
};

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const dispatch = useDispatch();

  const authState = useSelector((state) => state.auth);
  const postState = useSelector((state) => state.postReducer);

  useEffect(() => {
    if (!router.isReady) return;

    dispatch(getConnectionRequests());
    dispatch(getSavedPosts());

    dispatch(getAboutUser())
      .unwrap()
      .catch(() => {
        router.replace("/login");
      });
  }, [router, dispatch]);

  const currentUserId = String(authState?.user?.userid?._id || "");

  const pendingRequestsCount = (authState?.connection || []).filter(
    (connection) =>
      connection.status_accepted === null &&
      currentUserId &&
      String(connection.connectionId?._id || connection.connectionId || "") ===
        currentUserId,
  ).length;

  const savedPostsCount = (postState?.savedPostIds || []).length;

  const isActive = (path) => router.pathname === path;

  const navigateTo = (path) => {
    router.push(path);
  };

  // Backend already filters active, email-verified users.
  // Ignore incomplete profile records.
  const profiles = (authState?.all_users || []).filter(
    (profile) =>
      profile?.userid &&
      typeof profile.userid === "object" &&
      profile.userid.name &&
      profile.userid.username,
  );

  const openProfile = (username) => {
    if (username) {
      router.push(`/view_profile/${username}`);
    }
  };

  // Render connection request badge.
  const renderRequestBadge = () => {
    if (pendingRequestsCount === 0) return null;

    return (
      <span
        className={styles.requestCountBadge}
        aria-label={`${pendingRequestsCount} pending connection requests`}
      >
        {pendingRequestsCount > 99 ? "99+" : pendingRequestsCount}
      </span>
    );
  };

  // Render saved posts badge.
  const renderSavedBadge = () => {
    if (savedPostsCount === 0) return null;

    return (
      <span
        className={styles.requestCountBadge}
        aria-label={`${savedPostsCount} saved posts`}
      >
        {savedPostsCount > 99 ? "99+" : savedPostsCount}
      </span>
    );
  };

  // Render profile cards for desktop and mobile.
  const renderProfileCards = (mobile = false) => (
    <div className={mobile ? styles.mobileProfileList : styles.profileList}>
      {profiles.length > 0 ? (
        profiles.slice(0, 8).map((profile) => {
          const user = profile.userid;
          const name = user.name;
          const username = user.username;

          if (mobile) {
            return (
              <button
                type="button"
                key={profile._id}
                className={styles.mobileProfileCard}
                onClick={() => openProfile(username)}
              >
                <Image
                  src={getFileUrl(user.profilePicture)}
                  alt={`${name}'s profile`}
                  width={58}
                  height={58}
                  unoptimized
                  className={styles.mobileProfileAvatar}
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = getFileUrl("default.jpg");
                  }}
                />

                <span className={styles.mobileProfileName}>{name}</span>

                <span className={styles.mobileProfileUsername}>
                  @{username}
                </span>

                <span className={styles.mobileViewProfile}>View Profile</span>
              </button>
            );
          }

          return (
            <div
              key={profile._id}
              className={styles.extraContainer_profile}
              onClick={() => openProfile(username)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openProfile(username);
                }
              }}
            >
              <Image
                src={getFileUrl(user.profilePicture)}
                alt={`${name}'s profile`}
                width={48}
                height={48}
                unoptimized
                className={styles.profileAvatar}
                style={{ objectFit: "cover" }}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = getFileUrl("default.jpg");
                }}
              />

              <div className={styles.profileInfo}>
                <p>{name}</p>
                <span>@{username}</span>
              </div>

              <span className={styles.profileArrow}>›</span>
            </div>
          );
        })
      ) : (
        <div className={styles.emptyProfiles}>
          <p>No verified members yet.</p>
        </div>
      )}
    </div>
  );

  return (
    <div className={styles.homeContainer}>
      {/* Left Sidebar */}
      <aside className={styles.homeContainer_leftBar}>
        <div className={styles.sidebarHeading}>
          <div className={styles.brandIcon}>P</div>

          <div>
            <h2>ProConnect</h2>
            <span>Professional Network</span>
          </div>
        </div>

        <div className={styles.sidebarSection}>
          <p className={styles.sidebarLabel}>MENU</p>

          {navigationItems.map((item) => (
            <button
              type="button"
              key={item.path}
              className={`${styles.sideBarOption} ${
                isActive(item.path) ? styles.activeOption : ""
              }`}
              onClick={() => navigateTo(item.path)}
            >
              <NavigationIcon>{item.icon}</NavigationIcon>

              <span className={styles.navLabel}>{item.label}</span>

              {item.path === "/my_connections" && renderRequestBadge()}

              {item.path === "/dashboard/saved" && renderSavedBadge()}
            </button>
          ))}
        </div>

        <div className={styles.sidebarFooter}>
          <div className={styles.footerIcon}>✓</div>

          <div>
            <p>Keep growing</p>
            <span>Build your professional network.</span>
          </div>
        </div>
      </aside>

      {/* Main Feed */}
      <main className={styles.feedContainer}>
        {/* Mobile Top Profiles */}
        <section className={styles.mobileTopProfiles}>
          <div className={styles.mobileTopProfilesHeading}>
            <div>
              <h3>Top Profiles</h3>
              <p>People you may know</p>
            </div>

            <button
              type="button"
              onClick={() => navigateTo("/discover")}
              className={styles.seeAllProfiles}
            >
              See all <span>→</span>
            </button>
          </div>

          {renderProfileCards(true)}
        </section>

        {children}
      </main>

      {/* Desktop Right Sidebar */}
      <aside className={styles.extraContainer}>
        <div className={styles.profilePanel}>
          <div className={styles.panelHeading}>
            <div>
              <h3>Top Profiles</h3>
              <p>People you may know</p>
            </div>

            <span className={styles.peopleIcon}>✦</span>
          </div>

          {renderProfileCards(false)}

          <div className={styles.panelFooter}>
            Connect with people and grow your network.
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className={styles.mobileNavbar}>
        {navigationItems.map((item) => (
          <button
            type="button"
            key={item.path}
            onClick={() => navigateTo(item.path)}
            className={`${styles.singleNavItemHolder_mobileView} ${
              isActive(item.path) ? styles.mobileActive : ""
            }`}
            aria-label={item.label}
          >
            <span className={styles.mobileNavIconWrap}>
              <NavigationIcon>{item.icon}</NavigationIcon>

              {item.path === "/my_connections" && renderRequestBadge()}

              {item.path === "/dashboard/saved" && renderSavedBadge()}
            </span>

            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
