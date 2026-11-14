import axios from "axios";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      message: "Method not allowed.",
    });
  }

  const allowedOrigin = process.env.FRONTEND_ORIGIN;

  if (!allowedOrigin) {
    return res.status(403).json({
      message: "Invalid request origin.",
    });
  }

  // Validate Origin or same-origin Referer
  try {
    const requestOrigin = req.headers.origin;

    if (requestOrigin) {
      if (requestOrigin !== allowedOrigin) {
        return res.status(403).json({
          message: "Invalid request origin.",
        });
      }
    } else {
      const referer = req.headers.referer;

      if (!referer || new URL(referer).origin !== allowedOrigin) {
        return res.status(403).json({
          message: "Invalid request origin.",
        });
      }
    }
  } catch {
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

    const response = await axios.get(
      `${process.env.BACKEND_URL}/user/get_connection_requests`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    return res.status(200).json(response.data);
  } catch (error) {
    console.error(
      "Get connection requests BFF error:",
      error.response?.data || error.message,
    );

    return res.status(error.response?.status || 500).json({
      message:
        error.response?.data?.message || "Unable to fetch connection requests.",
    });
  }
}
