import axios from "axios";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method not allowed.",
    });
  }

  // Validate request origin
  const allowedOrigin = process.env.FRONTEND_ORIGIN;

  if (!allowedOrigin || req.headers.origin !== allowedOrigin) {
    return res.status(403).json({
      message: "Invalid request origin.",
    });
  }

  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const response = await axios.post(
      `${process.env.BACKEND_URL}/login`,
      {
        email: email.trim(),
        password,
      },
      {
        headers: {
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    // console.log(
    //   "Backend login response keys:",
    //   Object.keys(response.data || {}),
    // );

    const { token, expiresAt } = response.data || {};

    if (!token || !expiresAt) {
      console.error("Invalid authentication response:", {
        hasToken: Boolean(token),
        hasExpiresAt: Boolean(expiresAt),
      });

      return res.status(500).json({
        message: "Invalid authentication response.",
      });
    }

    const maxAge = Math.floor(
      (new Date(expiresAt).getTime() - Date.now()) / 1000,
    );

    if (!Number.isFinite(maxAge) || maxAge <= 0) {
      return res.status(401).json({
        message: "Session expired.",
      });
    }

    const secureCookie =
      process.env.NODE_ENV === "production" ? " Secure;" : "";

    res.setHeader(
      "Set-Cookie",
      `session=${token}; HttpOnly;${secureCookie} SameSite=Lax; Path=/; Max-Age=${maxAge}`,
    );

    return res.status(200).json({
      message: "Login successful.",
    });
  } catch (error) {
    console.error("Login BFF diagnostic:", {
      message: error.message,
      code: error.code,
      status: error.response?.status,
      data: error.response?.data,
    });

    return res.status(error.response?.status || 500).json({
      message: error.response?.data?.message || "Login failed.",
    });
  }
}
