import React, { useEffect, useState } from "react";
import Image from "next/image";
import UserLayout from "../../layout/UserLayout";
import DashboardLayout from "../../layout/DashboardLayout";
import { useDispatch, useSelector } from "react-redux";
import { getAllUsers } from "../../config/redux/action/authAction";
import { BASE_URL } from "../../config";
import { useRouter } from "next/router";
import styles from "./discover.module.css";

const getFileUrl = (file) => {
  if (!file) {
    return `${BASE_URL.replace(/\/$/, "")}/default.jpg`;
  }

  if (/^https?:\/\//i.test(file)) {
    return file;
  }

  return `${BASE_URL.replace(/\/$/, "")}/${file.replace(/^\/+/, "")}`;
};

export default function DiscoverPage() {
  const authState = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!authState.all_profiles_fetch) {
      dispatch(getAllUsers());
    }
  }, [authState.all_profiles_fetch, dispatch]);

  const users = (authState.all_users || []).filter(
    (user) => user?.userid?.name && user?.userid?.username,
  );

  const topProfiles = users.slice(0, 8);

  const query = searchQuery.trim().toLowerCase();

  const filteredUsers = (() => {
    if (!query) {
      return users;
    }

    const exactUsername = [];
    const exactName = [];
    const partialName = [];
    const partialUsername = [];

    users.forEach((user) => {
      const name = (user.userid.name || "").trim().toLowerCase();
      const username = (user.userid.username || "").trim().toLowerCase();

      if (username === query) {
        exactUsername.push(user);
      } else if (name === query) {
        exactName.push(user);
      } else if (name.includes(query)) {
        partialName.push(user);
      } else if (username.includes(query)) {
        partialUsername.push(user);
      }
    });

    return [...exactUsername, ...exactName, ...partialName, ...partialUsername];
  })();

  const openProfile = (username) => {
    if (username) {
      router.push(`/view_profile/${username}`);
    }
  };

  // See all button: smoothly scroll to the complete people list
  const handleSeeAll = () => {
    const section = document.getElementById("all-people-section");

    if (section) {
      section.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  return (
    <UserLayout>
      <DashboardLayout>
        <main className={styles.discoverPage}>
          <section className={styles.pageHeader}>
            <div>
              <span className={styles.eyebrow}>YOUR COMMUNITY</span>
              <h1>Discover People</h1>
              <p>
                Find people, explore profiles and grow your professional
                network.
              </p>
            </div>

            <div className={styles.userCount}>
              <span>{users.length}</span>
              <small>People</small>
            </div>
          </section>

          {/* Top Profiles - Mobile */}
          <section className={styles.topProfilesSection}>
            <div className={styles.topProfilesHeader}>
              <div>
                <h2>Top Profiles</h2>
                <p>People you may know</p>
              </div>

              <button
                type="button"
                className={styles.seeAll}
                onClick={handleSeeAll}
              >
                See all
                <span aria-hidden="true">→</span>
              </button>
            </div>

            {!authState.all_profiles_fetch ? (
              <div className={styles.topProfilesLoading}>
                Finding profiles...
              </div>
            ) : topProfiles.length > 0 ? (
              <div className={styles.topProfilesList}>
                {topProfiles.map((user) => (
                  <button
                    type="button"
                    key={user._id}
                    className={styles.topProfileCard}
                    onClick={() => openProfile(user.userid.username)}
                  >
                    <Image
                      src={getFileUrl(user.userid.profilePicture)}
                      alt={`${user.userid.name} profile`}
                      width={58}
                      height={58}
                      className={styles.topProfileImage}
                      unoptimized
                    />

                    <h3>{user.userid.name}</h3>
                    <p>@{user.userid.username}</p>

                    <span className={styles.topProfileView}>
                      View Profile
                      <span aria-hidden="true">→</span>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className={styles.topProfilesLoading}>
                No profiles available.
              </div>
            )}
          </section>

          {/* All People */}
          <section className={styles.contentSection} id="all-people-section">
            <div className={styles.sectionHeader}>
              <div>
                <h2>People you may know</h2>
                <p>Explore members of your community</p>
              </div>
            </div>

            {/* Search */}
            <div className={styles.searchContainer}>
              <span className={styles.searchIcon} aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-4-4" />
                </svg>
              </span>

              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by name or username..."
                aria-label="Search people by name or username"
                className={styles.searchInput}
              />

              {searchQuery && (
                <button
                  type="button"
                  className={styles.clearSearch}
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            {/* Loading and Empty States */}
            {!authState.all_profiles_fetch ? (
              <div className={styles.stateCard}>
                <div className={styles.loader}></div>
                <p>Finding people for you...</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className={styles.stateCard}>
                <div className={styles.emptyIcon}>👥</div>

                <h3>
                  {searchQuery.trim() ? "No users found" : "No users available"}
                </h3>

                <p>
                  {searchQuery.trim()
                    ? `We couldn't find anyone matching "${searchQuery.trim()}". Try another name or username.`
                    : "There are no profiles available right now."}
                </p>
              </div>
            ) : (
              <>
                {searchQuery.trim() && (
                  <p className={styles.resultCount}>
                    {filteredUsers.length}{" "}
                    {filteredUsers.length === 1 ? "person" : "people"} found
                  </p>
                )}

                <div className={styles.allUserProfiles}>
                  {filteredUsers.map((user) => {
                    const profilePicture = user.userid.profilePicture;
                    const imageSrc = getFileUrl(profilePicture);

                    return (
                      <button
                        type="button"
                        key={user._id}
                        onClick={() => openProfile(user.userid.username)}
                        className={styles.userCard}
                      >
                        <div className={styles.avatarWrapper}>
                          <Image
                            className={styles.userCardImage}
                            src={imageSrc}
                            alt={`${user.userid.name || "User"} profile`}
                            width={76}
                            height={76}
                            unoptimized
                          />
                        </div>

                        <div className={styles.userInfo}>
                          <h3>{user.userid.name || "User"}</h3>
                          <p>@{user.userid.username || "username"}</p>

                          <span className={styles.viewProfile}>
                            View profile
                            <span aria-hidden="true">→</span>
                          </span>
                        </div>

                        <div className={styles.arrowIcon}>↗</div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </main>
      </DashboardLayout>
    </UserLayout>
  );
}
