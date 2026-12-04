import React from "react";
import styles from "./navbar.module.css";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import { reset } from "../../config/redux/reducer/authReducer";
import { bffClient } from "../../config";

export default function NavbarComponent() {
  const router = useRouter();
  const authState = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  const handleLogout = async () => {
    try {
      await bffClient.post("/auth/logout");
    } catch (error) {
      console.error("Logout error:", error.response?.data || error.message);
    } finally {
      dispatch(reset());
      router.replace("/login");
    }
  };

  return (
    <header className={styles.container}>
      <nav className={styles.navBar}>
        <div
          className={styles.brand}
          onClick={() => router.push("/")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter") router.push("/");
          }}
        >
          <div className={styles.logoIcon}>
            <span>P</span>
          </div>
          <h1>Pro Connect</h1>
        </div>

        <div className={styles.navBarOptionContainer}>
          {authState.profileFetched ? (
            <div className={styles.userOptions}>
              <button
                type="button"
                className={styles.profileButton}
                onClick={() => router.push("/profile")}
              >
                <span className={styles.profileIcon}>👤</span>
                Profile
              </button>

              <button
                type="button"
                className={styles.logoutButton}
                onClick={handleLogout}
              >
                Logout
                <span className={styles.logoutArrow}>↗</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => router.push("/login")}
              className={styles.buttonJoin}
            >
              Be a part
              <span>→</span>
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
