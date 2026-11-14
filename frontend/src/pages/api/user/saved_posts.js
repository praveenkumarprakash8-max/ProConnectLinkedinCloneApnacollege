import axios from "axios";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      message: "Method not allowed.",
    });
  }

  const allowedOrigin = process.env.FRONTEND_ORIGIN;
  const origin = req.headers.origin;

  if (!allowedOrigin || (origin && origin !== allowedOrigin)) {
    return res.status(403).json({
      message: "Forbidden origin.",
    });
  }

  try {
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

    const BACKEND_URL = process.env.BACKEND_URL;
    const BFF_SECRET = process.env.BFF_SHARED_SECRET;

    if (!BACKEND_URL || !BFF_SECRET) {
      return res.status(500).json({
        message: "Server configuration error.",
      });
    }

    const response = await axios.get(`${BACKEND_URL}/user/saved_posts`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "x-bff-secret": BFF_SECRET,
      },
      timeout: 15000,
    });

    return res.status(200).json(response.data);
  } catch (error) {
    console.error(
      "Get saved posts BFF error:",
      error.response?.data || error.message,
    );

    return res.status(error.response?.status || 500).json(
      error.response?.data || {
        message: "Unable to fetch saved posts.",
      },
    );
  }
}
