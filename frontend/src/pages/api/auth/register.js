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

  try {
    const { name, username, email, password } = req.body || {};

    if (
      typeof name !== "string" ||
      typeof username !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !username.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    const response = await axios.post(
      `${process.env.BACKEND_URL}/register`,
      {
        name: name.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
      },
      {
        headers: {
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    return res.status(response.status).json(response.data);
  } catch (error) {
    console.error("Registration BFF error:", error.message);

    return res.status(error.response?.status || 500).json({
      message: error.response?.data?.message || "Registration failed.",
    });
  }
}
