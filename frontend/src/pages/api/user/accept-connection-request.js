import axios from "axios";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed." });
  }

  const origin = req.headers.origin;

  if (origin !== process.env.FRONTEND_ORIGIN) {
    return res.status(403).json({ message: "Invalid origin." });
  }

  const cookies = req.headers.cookie || "";
  const sessionCookie = cookies
    .split("; ")
    .find((cookie) => cookie.startsWith("session="));

  const token = sessionCookie?.split("=")[1];

  if (!token) {
    return res.status(401).json({ message: "Authentication required." });
  }

  const { connectionId, accept_type } = req.body || {};

  if (!connectionId || !["accepted", "rejected"].includes(accept_type)) {
    return res.status(400).json({ message: "Invalid request data." });
  }

  try {
    const response = await axios.post(
      `${process.env.BACKEND_URL}/user/accept_connection_request`,
      { connectionId, accept_type },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    return res.status(response.status).json(response.data);
  } catch (error) {
    return res.status(error.response?.status || 500).json(
      error.response?.data || {
        message: "Unable to process connection request.",
      },
    );
  }
}
