import axios from "axios";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method not allowed.",
    });
  }

  const allowedOrigin = process.env.FRONTEND_ORIGIN;

  if (!allowedOrigin || req.headers.origin !== allowedOrigin) {
    return res.status(403).json({
      message: "Invalid request origin.",
    });
  }

  const { email } = req.body || {};

  if (typeof email !== "string" || !email.trim()) {
    return res.status(400).json({
      message: "Valid email is required.",
    });
  }

  try {
    const backendUrl = process.env.BACKEND_URL;

    if (!backendUrl || !process.env.BFF_SHARED_SECRET) {
      return res.status(500).json({
        message: "Server configuration error.",
      });
    }

    const response = await axios.post(
      `${backendUrl.replace(/\/+$/, "")}/resend-verification-email`,
      {
        email: email.trim().toLowerCase(),
      },
      {
        headers: {
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
        timeout: 15000,
      },
    );

    return res.status(response.status).json(response.data);
  } catch (error) {
    console.error(
      "Resend verification BFF error:",
      error.response?.data?.message || error.message,
    );

    return res.status(error.response?.status || 500).json({
      message:
        error.response?.data?.message || "Unable to process your request.",
    });
  }
}
