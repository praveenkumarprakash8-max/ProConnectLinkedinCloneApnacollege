import axios from "axios";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method not allowed.",
    });
  }

  res.setHeader("Cache-Control", "no-store");

  try {
    const cookie = req.headers.cookie || "";

    const sessionCookie = cookie
      .split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith("session="));

    const token = sessionCookie
      ? decodeURIComponent(sessionCookie.substring("session=".length))
      : null;

    if (!token) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const { post_id } = req.body || {};

    if (!post_id || typeof post_id !== "string") {
      return res.status(400).json({
        message: "Valid post ID is required.",
      });
    }

    const response = await axios.post(
      `${process.env.BACKEND_URL}/get_comment`,
      { post_id },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(error.response?.status || 500).json(
      error.response?.data || {
        message: "Unable to fetch comments.",
      },
    );
  }
}
