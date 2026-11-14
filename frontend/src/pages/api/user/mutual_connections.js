import axios from "axios";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      message: "Method not allowed.",
    });
  }

  // Origin validation
  const allowedOrigin = process.env.FRONTEND_ORIGIN;
  const origin = req.headers.origin;

  if (!allowedOrigin || (origin && origin !== allowedOrigin)) {
    return res.status(403).json({
      message: "Forbidden origin.",
    });
  }

  try {
    // Validate user ID
    const userId = req.query.userId;

    if (typeof userId !== "string" || !/^[a-fA-F0-9]{24}$/.test(userId)) {
      return res.status(400).json({
        message: "Invalid user ID.",
      });
    }

    // Get session cookie
    const sessionCookie = req.headers.cookie
      ?.split(";")
      .find((cookie) => cookie.trim().startsWith("session="));

    const token = sessionCookie
      ? decodeURIComponent(sessionCookie.split("=").slice(1).join("="))
      : null;

    if (!token) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    console.log("BFF CONFIG CHECK:", {
      backendUrlExists: Boolean(process.env.BACKEND_URL),
      bffSecretExists: Boolean(process.env.BFF_SECRET),
    });

    // Backend configuration
    const BACKEND_URL = process.env.BACKEND_URL;
    const BFF_SECRET = process.env.BFF_SHARED_SECRET;

    if (!BACKEND_URL || !BFF_SECRET) {
      return res.status(500).json({
        message: "Server configuration error.",
      });
    }

    // Request backend API
    const response = await axios.get(`${BACKEND_URL}/user/mutual_connections`, {
      params: { userId },
      headers: {
        Authorization: `Bearer ${token}`,
        "x-bff-secret": BFF_SECRET,
      },
      timeout: 15000,
    });

    return res.status(200).json(response.data);
  } catch (error) {
    console.error(
      "Mutual connections BFF error:",
      error.response?.data || error.message,
    );

    return res.status(error.response?.status || 500).json(
      error.response?.data || {
        message: "Unable to fetch mutual connections.",
      },
    );
  }
}
