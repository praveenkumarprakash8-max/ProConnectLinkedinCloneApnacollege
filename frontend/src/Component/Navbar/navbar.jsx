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
    <div className={styles.container}>
      <div className={styles.navBar}>
        <h1
          style={{ cursor: "pointer" }}
          onClick={() => {
            router.push("/");
          }}
        >
          Pro Connect
        </h1>

        <div className={styles.navBarOptionContainer}>
          {authState.profileFetched && (
            <div>
              <div style={{ display: "flex", gap: "1.2rem" }}>
                <p
                  onClick={() => {
                    router.push("/profile");
                  }}
                  style={{ fontWeight: "bold", cursor: "pointer" }}
                >
                  Profile
                </p>

                <p
                  onClick={handleLogout}
                  style={{ fontWeight: "bold", cursor: "pointer" }}
                >
                  Logout
                </p>
              </div>
            </div>
          )}

          {!authState.profileFetched && (
            <div
              onClick={() => {
                router.push("/login");
              }}
              className={styles.buttonJoin}
            >
              <p>Be a part</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
