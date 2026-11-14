import axios from "axios";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      message: "Method not allowed.",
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
      `${process.env.BACKEND_URL}/get_all_user_profiles`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    return res.status(200).json(response.data);
  } catch (error) {
    console.error("Get all users BFF error:", error.message);

    return res.status(error.response?.status || 500).json({
      message:
        error.response?.data?.message || "Unable to fetch user profiles.",
    });
  }
}
