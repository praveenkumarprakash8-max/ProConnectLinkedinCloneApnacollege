import axios from "axios";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      message: "Method not allowed.",
    });
  }

  res.setHeader("Cache-Control", "no-store");

  const allowedOrigin = process.env.FRONTEND_ORIGIN;

  if (
    !allowedOrigin ||
    (req.headers.origin && req.headers.origin !== allowedOrigin)
  ) {
    return res.status(403).json({
      message: "Invalid request origin.",
    });
  }

  try {
    const userId = req.query.user_id;

    if (!userId || typeof userId !== "string") {
      return res.status(400).json({
        message: "Valid user ID is required.",
      });
    }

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
      `${process.env.BACKEND_URL}/user/download_resume`,
      {
        params: {
          user_id: userId,
        },
        responseType: "arraybuffer",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="resume.pdf"');

    return res.status(200).send(Buffer.from(response.data));
  } catch (error) {
    console.error("Resume BFF error:", error.message);

    if (error.response?.data) {
      try {
        const errorData = JSON.parse(
          Buffer.from(error.response.data).toString("utf8"),
        );

        return res.status(error.response.status).json({
          message: errorData.message || "Unable to download resume.",
        });
      } catch {
        // Use the generic error response below.
      }
    }

    return res.status(error.response?.status || 500).json({
      message: "Unable to download resume.",
    });
  }
}
