import axios from "axios";

export default async function handler(req, res) {
  if (req.method !== "DELETE") {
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

    const { comment_id } = req.body || {};

    if (typeof comment_id !== "string" || !comment_id.trim()) {
      return res.status(400).json({
        message: "Valid comment ID is required.",
      });
    }

    const response = await axios.delete(
      `${process.env.BACKEND_URL}/delete_comment`,
      {
        data: {
          comment_id: comment_id.trim(),
        },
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
        message: "Unable to delete comment.",
      },
    );
  }
}
