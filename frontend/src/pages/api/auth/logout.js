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

  const cookie = req.headers.cookie || "";
  const token = cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("session="))
    ?.slice("session=".length);

  const isProduction = process.env.NODE_ENV === "production";

  const clearCookie = () => {
    res.setHeader(
      "Set-Cookie",
      `session=; HttpOnly; ${isProduction ? "Secure; " : ""}SameSite=Lax; Path=/; Max-Age=0`,
    );
  };

  if (!token) {
    clearCookie();
    return res.status(200).json({
      message: "Logout successful.",
    });
  }

  try {
    await axios.post(
      `${process.env.BACKEND_URL}/auth/logout`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-bff-secret": process.env.BFF_SHARED_SECRET,
        },
      },
    );

    clearCookie();

    return res.status(200).json({
      message: "Logout successful.",
    });
  } catch (error) {
    console.error("BFF logout error:", error.response?.data || error.message);

    // Clear the browser cookie even if backend revocation fails.
    clearCookie();

    return res.status(200).json({
      message: "Logged out from this browser.",
    });
  }
}
