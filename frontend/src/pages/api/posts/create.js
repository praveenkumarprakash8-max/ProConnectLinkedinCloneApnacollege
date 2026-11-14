import axios from "axios";

export const config = {
  api: {
    bodyParser: false,
  },
};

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

    const contentType = req.headers["content-type"];

    if (!contentType?.includes("multipart/form-data")) {
      return res.status(400).json({
        message: "Multipart form data is required.",
      });
    }

    const response = await axios.post(`${process.env.BACKEND_URL}/post`, req, {
      headers: {
        "Content-Type": contentType,
        ...(req.headers["content-length"]
          ? {
              "Content-Length": req.headers["content-length"],
            }
          : {}),
        Authorization: `Bearer ${token}`,
        "x-bff-secret": process.env.BFF_SHARED_SECRET,
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });

    return res.status(response.status).json(response.data);
  } catch (error) {
    console.error("Create post BFF error:", error.message);

    return res.status(error.response?.status || 500).json(
      error.response?.data || {
        message: "Unable to create post.",
      },
    );
  }
}
