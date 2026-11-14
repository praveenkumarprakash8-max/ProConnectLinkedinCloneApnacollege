import axios from "axios";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method not allowed.",
    });
  }

  // Validate request origin
  const allowedOrigin = process.env.FRONTEND_ORIGIN;

  if (!allowedOrigin || req.headers.origin !== allowedOrigin) {
    return res.status(403).json({
      message: "Invalid request origin.",
    });
  }

  try {
    const { token } = req.body || {};

    if (typeof token !== "string" || !token.trim()) {
      return res.status(400).json({
        message: "Verification token is required.",
      });
    }

    const response = await axios.post(
      `${process.env.BACKEND_URL}/verify-email`,
      {
        token: token.trim(),
      },
      {
        headers: {
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    return res.status(200).json({
      message: response.data?.message || "Email verified successfully.",
    });
  } catch (error) {
    console.error("Email verification BFF error:", {
      message: error.message,
      status: error.response?.status,
    });

    return res.status(error.response?.status || 500).json({
      message: error.response?.data?.message || "Email verification failed.",
    });
  }
}
