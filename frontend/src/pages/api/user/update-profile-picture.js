import axios from "axios";

export const config = {
  api: {
    bodyParser: false,
  },
};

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
    const contentType = req.headers["content-type"];

    if (!contentType?.includes("multipart/form-data")) {
      return res.status(400).json({
        message: "Multipart form data is required.",
      });
    }

    const response = await axios.post(
      `${process.env.BACKEND_URL}/update_profile_picture`,
      req,
      {
        headers: {
          "Content-Type": contentType,
          ...(req.headers["content-length"]
            ? { "Content-Length": req.headers["content-length"] }
            : {}),
          Authorization: `Bearer ${token}`,
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      },
    );

    return res.status(response.status).json(response.data);
  } catch (error) {
    console.error(
      "Profile picture BFF error:",
      error.response?.data || error.message,
    );

    return res.status(error.response?.status || 500).json(
      error.response?.data || {
        message: "Profile picture upload failed.",
      },
    );
  }
}
