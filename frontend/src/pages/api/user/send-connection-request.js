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
      .find((cookie) => cookie.trim().startsWith("session="));

    const token = sessionCookie
      ? sessionCookie.trim().substring("session=".length)
      : null;

    if (!token) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const { connectionId } = req.body || {};

    if (!connectionId) {
      return res.status(400).json({
        message: "Connection ID is required.",
      });
    }

    const response = await axios.post(
      `${process.env.BACKEND_URL}/user/send_connection_request`,
      { connectionId },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(error.response?.status || 500).json({
      message:
        error.response?.data?.message || "Unable to send connection request.",
    });
  }
}
