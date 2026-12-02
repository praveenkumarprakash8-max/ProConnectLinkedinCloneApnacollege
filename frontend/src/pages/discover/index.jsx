import React, { useEffect } from "react";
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

  useEffect(() => {
    if (!authState.all_profiles_fetch) {
      dispatch(getAllUsers());
    }
  }, [authState.all_profiles_fetch, dispatch]);

  const users = (authState.all_users || []).filter((user) => user?.userid);

  const openProfile = (username) => {
    if (username) {
      router.push(`/view_profile/${username}`);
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

          <section className={styles.contentSection}>
            <div className={styles.sectionHeader}>
              <div>
                <h2>People you may know</h2>
                <p>Explore members of your community</p>
              </div>
            </div>

            {!authState.all_profiles_fetch ? (
              <div className={styles.stateCard}>
                <div className={styles.loader}></div>
                <p>Finding people for you...</p>
              </div>
            ) : users.length === 0 ? (
              <div className={styles.stateCard}>
                <div className={styles.emptyIcon}>👥</div>
                <h3>No users found</h3>
                <p>There are no profiles available right now.</p>
              </div>
            ) : (
              <div className={styles.allUserProfiles}>
                {users.map((user) => {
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
            )}
          </section>
        </main>
      </DashboardLayout>
    </UserLayout>
  );
}
