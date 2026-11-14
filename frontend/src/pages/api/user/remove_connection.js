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
      message: "Forbidden request.",
    });
  }

  const { connectedUserId } = req.body || {};

  if (
    typeof connectedUserId !== "string" ||
    !/^[a-fA-F0-9]{24}$/.test(connectedUserId)
  ) {
    return res.status(400).json({
      message: "Valid connected user ID is required.",
    });
  }

  const cookie = req.headers.cookie || "";

  const token = cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("session="))
    ?.slice("session=".length);

  if (!token) {
    return res.status(401).json({
      message: "Authentication required.",
    });
  }

  try {
    const response = await axios.delete(
      `${process.env.BACKEND_URL}/user/remove_connection`,
      {
        data: { connectedUserId },
        headers: {
          Authorization: `Bearer ${token}`,
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    return res.status(200).json(response.data);
  } catch (error) {
    console.error(
      "BFF remove connection error:",
      error.response?.data || error.message,
    );

    return res.status(error.response?.status || 500).json({
      message: error.response?.data?.message || "Unable to remove connection.",
    });
  }
}
