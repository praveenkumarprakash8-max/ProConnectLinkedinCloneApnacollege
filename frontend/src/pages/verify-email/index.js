import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useRouter } from "next/router";

export default function VerifyEmail() {
  const router = useRouter();
  const requestStarted = useRef(false);

  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Verifying your email...");

  const token = router.query.token;

  const hasValidToken = typeof token === "string" && token.trim().length > 0;

  const displayStatus = router.isReady && !hasValidToken ? "error" : status;

  const displayMessage =
    router.isReady && !hasValidToken
      ? "Verification token is missing or invalid."
      : message;

  useEffect(() => {
    if (!router.isReady || !hasValidToken || requestStarted.current) {
      return;
    }

    requestStarted.current = true;

    const verifyEmail = async () => {
      try {
        const response = await axios.post("/api/auth/verify-email", {
          token: token.trim(),
        });

        setStatus("success");
        setMessage(response.data?.message || "Email verified successfully.");
      } catch (error) {
        setStatus("error");
        setMessage(
          error.response?.data?.message ||
            "Email verification failed. Please try again.",
        );
      }
    };

    verifyEmail();
  }, [router.isReady, hasValidToken, token]);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        background: "#f5f7fa",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "430px",
          padding: "40px 25px",
          background: "#fff",
          borderRadius: "12px",
          textAlign: "center",
          boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
        }}
      >
        <h1 style={{ color: "#222" }}>Pro Connect</h1>

        <h2>
          {displayStatus === "loading"
            ? "Verifying Email"
            : displayStatus === "success"
              ? "Email Verified!"
              : "Verification Failed"}
        </h2>

        <p style={{ color: "#666", lineHeight: "1.6" }}>{displayMessage}</p>

        {(displayStatus === "success" || displayStatus === "error") && (
          <button
            onClick={() => router.push("/login")}
            style={{
              padding: "12px 25px",
              background: "#0077b5",
              color: "#fff",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              marginTop: "15px",
            }}
          >
            {displayStatus === "success" ? "Go to Login" : "Back to Login"}
          </button>
        )}
      </div>
    </div>
  );
}
