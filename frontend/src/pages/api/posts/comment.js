import axios from "axios";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method not allowed.",
    });
  }

  res.setHeader("Cache-Control", "no-store");

  const allowedOrigin = process.env.FRONTEND_ORIGIN;

  if (!allowedOrigin || req.headers.origin !== allowedOrigin) {
    return res.status(403).json({
      message: "Invalid request origin.",
    });
  }

  try {
    const cookies = req.headers.cookie || "";

    const sessionCookie = cookies
      .split(";")
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith("session="));

    const token = sessionCookie
      ? decodeURIComponent(sessionCookie.substring("session=".length))
      : null;

    if (!token) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const { post_id, commentBody } = req.body || {};

    if (
      typeof post_id !== "string" ||
      !post_id.trim() ||
      typeof commentBody !== "string" ||
      !commentBody.trim()
    ) {
      return res.status(400).json({
        message: "Post ID and comment are required.",
      });
    }

    const response = await axios.post(
      `${process.env.BACKEND_URL}/comment`,
      {
        post_id: post_id.trim(),
        commentBody: commentBody.trim(),
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    return res.status(response.status).json(response.data);
  } catch (error) {
    return res.status(error.response?.status || 500).json(
      error.response?.data || {
        message: "Unable to add comment.",
      },
    );
  }
}
