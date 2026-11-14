import axios from "axios";

export default async function handler(req, res) {
  if (req.method !== "GET") {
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

    const response = await axios.get(`${process.env.BACKEND_URL}/posts`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "x-bff-secret": process.env.BFF_SHARED_SECRET,
      },
    });

    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(error.response?.status || 500).json(
      error.response?.data || {
        message: "Unable to fetch posts.",
      },
    );
  }
}
