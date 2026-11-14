import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import Script from "next/script";
import styles from "./style.module.css";
import Link from "next/link";

import {
  loginUser,
  googleLoginUser,
  registerUser,
  getAboutUser,
  resendVerificationEmail,
} from "../../config/redux/action/authAction";

import { emptyMessage } from "../../config/redux/reducer/authReducer";

export default function LoginComponent() {
  // true = Login, false = Signup
  const [userLoginMethod, setUserLoginMethod] = useState(true);

  const [email, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");

  const [showResendButton, setShowResendButton] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const [googleReady, setGoogleReady] = useState(false);
  const [googleError, setGoogleError] = useState("");

  const googleButtonRef = useRef(null);

  const authState = useSelector((state) => state.auth);
  const router = useRouter();
  const dispatch = useDispatch();

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  // Countdown timer
  useEffect(() => {
    if (cooldownSeconds <= 0) return;

    const timer = setTimeout(() => {
      setCooldownSeconds((previous) => Math.max(previous - 1, 0));
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldownSeconds]);

  // Register user
  const handleRegister = async () => {
    try {
      setShowResendButton(false);
      setResendMessage("");
      setCooldownSeconds(0);

      await dispatch(
        registerUser({
          name,
          username,
          email,
          password,
        }),
      ).unwrap();

      setShowResendButton(true);
      setCooldownSeconds(60);
    } catch (error) {
      console.error("Registration failed:", error);
    }
  };

  // Normal login
  const handleLogin = async () => {
    try {
      await dispatch(loginUser({ email, password })).unwrap();
    } catch (error) {
      const errorMessage =
        typeof error === "object" ? error.message || "" : error || "";

      if (errorMessage.toLowerCase().includes("verif")) {
        setShowResendButton(true);
      }
    }
  };

  // Form submit
  const handleFormSubmit = (event) => {
    event.preventDefault();

    if (userLoginMethod) {
      handleLogin();
    } else {
      handleRegister();
    }
  };

  // Google login
  const handleGoogleLogin = useCallback(
    async (credentialResponse) => {
      try {
        setGoogleError("");

        const credential = credentialResponse?.credential;

        if (!credential) {
          setGoogleError("Google authentication failed. Please try again.");
          return;
        }

        await dispatch(googleLoginUser(credential)).unwrap();
        await dispatch(getAboutUser()).unwrap();

        router.replace("/dashboard");
      } catch (error) {
        console.error("Google login failed:", error);

        setGoogleError(
          error?.message || "Unable to sign in with Google. Please try again.",
        );
      }
    },
    [dispatch, router],
  );

  // Load Google button
  useEffect(() => {
    if (!googleReady || !googleButtonRef.current) return;

    if (!googleClientId) {
      console.error("Google Client ID is not configured.");
      return;
    }

    const googleIdentity = window.google?.accounts?.id;

    if (!googleIdentity) {
      console.error("Google Sign-In could not be loaded.");
      return;
    }

    googleButtonRef.current.innerHTML = "";

    googleIdentity.initialize({
      client_id: googleClientId,
      callback: handleGoogleLogin,
      auto_select: false,
      cancel_on_tap_outside: true,
    });

    googleIdentity.renderButton(googleButtonRef.current, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: "continue_with",
      shape: "rectangular",
      width: 300,
    });
  }, [googleReady, googleClientId, handleGoogleLogin]);

  // Resend verification email
  const handleResendVerification = async () => {
    if (!email.trim()) {
      setResendMessage("Please enter your email address.");
      return;
    }

    if (cooldownSeconds > 0 || resendLoading) return;

    try {
      setResendLoading(true);
      setResendMessage("");

      const response = await dispatch(resendVerificationEmail(email)).unwrap();

      setResendMessage(
        response.message ||
          "If an unverified account exists, a verification email will be sent.",
      );

      setCooldownSeconds(60);
    } catch (error) {
      const retryAfter = Number(error?.retryAfter);

      if (retryAfter > 0) {
        setCooldownSeconds(retryAfter);

        setResendMessage(
          `Please wait ${retryAfter} seconds before requesting another email.`,
        );
      } else {
        setResendMessage(error?.message || "Unable to process your request.");
      }
    } finally {
      setResendLoading(false);
    }
  };

  // Redirect after successful login
  useEffect(() => {
    if (authState.loggedIn) {
      router.replace("/dashboard");
    }
  }, [authState.loggedIn, router]);

  // Check existing session
  useEffect(() => {
    dispatch(getAboutUser())
      .unwrap()
      .then(() => {
        router.replace("/dashboard");
      })
      .catch(() => {
        // No valid session: stay on login page.
      });
  }, [dispatch, router]);

  // Clear messages when switching Login / Signup
  useEffect(() => {
    dispatch(emptyMessage());
  }, [userLoginMethod, dispatch]);

  const displayMessage =
    typeof authState.message === "object"
      ? authState.message?.message
      : authState.message;

  const switchMode = (loginMode) => {
    setUserLoginMethod(loginMode);
    setShowPassword(false);
    setShowResendButton(false);
    setResendMessage("");
    setCooldownSeconds(0);
    setGoogleError("");
  };

  return (
    <main className={styles.container}>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setGoogleReady(true)}
        onError={() => setGoogleError("Unable to load Google Sign-In.")}
      />

      <div className={styles.authLayout}>
        {/* LEFT BRANDING SECTION */}
        <section className={styles.heroSection}>
          <div className={styles.heroContent}>
            <Link href="/" className={styles.brand}>
              <span className={styles.brandLogo}>P</span>

              <span className={styles.brandName}>
                Pro <span>Connect</span>
              </span>
            </Link>

            <p className={styles.brandTagline}>
              Build Your Professional Network
            </p>

            <div className={styles.heroText}>
              <h1>
                Connect <span>•</span> Grow <span>•</span> Belong
              </h1>

              <p>
                Build meaningful connections, share your ideas and grow your
                professional journey with Pro Connect.
              </p>
            </div>

            <div className={styles.featureList}>
              <div className={styles.featureItem}>
                <span className={styles.checkIcon}>✓</span>
                <span>Share your ideas</span>
              </div>

              <div className={styles.featureItem}>
                <span className={styles.checkIcon}>✓</span>
                <span>Build meaningful connections</span>
              </div>

              <div className={styles.featureItem}>
                <span className={styles.checkIcon}>✓</span>
                <span>Grow your career</span>
              </div>
            </div>
          </div>

          <div className={styles.heroDecoration} aria-hidden="true">
            <div className={styles.decorationCircle} />
            <div className={styles.decorationCircleTwo} />
          </div>

          <div className={styles.heroBottom}>
            <span>Connect with people.</span>
            <span>Discover new opportunities.</span>
          </div>
        </section>

        {/* RIGHT AUTH SECTION */}
        <section className={styles.formSection}>
          <div className={styles.formCard}>
            <div className={styles.tabs}>
              <button
                type="button"
                className={`${styles.tab} ${
                  userLoginMethod ? styles.activeTab : ""
                }`}
                onClick={() => switchMode(true)}
              >
                Login
              </button>

              <button
                type="button"
                className={`${styles.tab} ${
                  !userLoginMethod ? styles.activeTab : ""
                }`}
                onClick={() => switchMode(false)}
              >
                Sign Up
              </button>
            </div>

            <div className={styles.formHeading}>
              <h2>{userLoginMethod ? "Welcome Back!" : "Create Account"}</h2>

              <p>
                {userLoginMethod
                  ? "Sign in to continue to Pro Connect"
                  : "Join Pro Connect and build your network"}
              </p>
            </div>

            {displayMessage && (
              <div
                className={`${styles.statusMessage} ${
                  authState.isError
                    ? styles.errorMessage
                    : styles.successMessage
                }`}
                role="status"
              >
                {displayMessage}
              </div>
            )}

            {resendMessage && (
              <div className={styles.resendMessage} role="status">
                {resendMessage}
              </div>
            )}

            {showResendButton && (
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resendLoading || cooldownSeconds > 0}
                className={styles.resendButton}
              >
                {resendLoading
                  ? "Sending..."
                  : cooldownSeconds > 0
                    ? `Resend in ${cooldownSeconds}s`
                    : "Resend Verification Email"}
              </button>
            )}

            <form className={styles.form} onSubmit={handleFormSubmit}>
              {!userLoginMethod && (
                <>
                  <label className={styles.fieldLabel} htmlFor="fullName">
                    Full Name
                  </label>

                  <input
                    id="fullName"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className={styles.inputField}
                    type="text"
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                  />

                  <label className={styles.fieldLabel} htmlFor="username">
                    Username
                  </label>

                  <input
                    id="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    className={styles.inputField}
                    type="text"
                    placeholder="Choose a username"
                    autoComplete="username"
                    required
                  />
                </>
              )}

              <label className={styles.fieldLabel} htmlFor="email">
                Email Address
              </label>

              <input
                id="email"
                value={email}
                onChange={(event) => {
                  setEmailAddress(event.target.value);
                  setResendMessage("");
                }}
                className={styles.inputField}
                type="email"
                placeholder="Enter your email"
                autoComplete="email"
                required
              />

              <label className={styles.fieldLabel} htmlFor="password">
                Password
              </label>

              {/* PASSWORD WITH SHOW / HIDE BUTTON */}
              <div className={styles.passwordInputWrapper}>
                <input
                  id="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={`${styles.inputField} ${styles.passwordField}`}
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  autoComplete={
                    userLoginMethod ? "current-password" : "new-password"
                  }
                  required
                />

                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <svg
                      viewBox="0 0 24 24"
                      width="21"
                      height="21"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 3L21 21M10.6 10.6a2 2 0 002.8 2.8"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9.9 5.2A10.8 10.8 0 0112 5c5.2 0 8.8 4.8 9.5 6-.3.6-1.4 2.2-3.4 3.7M6.2 6.2C3.9 7.7 2.7 9.8 2.5 11c.7 1.2 4.3 6 9.5 6 1 0 2-.2 2.8-.5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      width="21"
                      height="21"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx="12"
                        cy="12"
                        r="2.5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      />
                    </svg>
                  )}
                </button>
              </div>

              <button
                type="submit"
                className={styles.submitButton}
                disabled={authState.isLoading}
              >
                {authState.isLoading
                  ? "Please wait..."
                  : userLoginMethod
                    ? "Sign In →"
                    : "Create Account →"}
              </button>
            </form>

            {/* GOOGLE SIGN IN */}
            <div className={styles.googleAuthSection}>
              <div className={styles.divider}>
                <span>Or continue with</span>
              </div>

              <div
                ref={googleButtonRef}
                className={styles.googleButtonContainer}
              />

              {googleReady && !googleClientId && (
                <p className={styles.googleError}>
                  Google Client ID is not configured.
                </p>
              )}

              {googleError && (
                <p className={styles.googleError}>{googleError}</p>
              )}
            </div>

            <p className={styles.bottomText}>
              {userLoginMethod
                ? "Don't have an account?"
                : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() => switchMode(!userLoginMethod)}
                className={styles.switchButton}
              >
                {userLoginMethod ? "Sign Up" : "Sign In"}
              </button>
            </p>
          </div>

          <p className={styles.footerText}>
            © {new Date().getFullYear()} Pro Connect. All rights reserved.
          </p>
        </section>
      </div>
    </main>
  );
}
