import { validateSession } from "../services/session.service.js";

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token || token.split(/\s+/).length !== 1) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    const result = await validateSession(token);

    if (!result || !result.user || !result.session) {
      return res.status(401).json({
        message: "Invalid or expired session.",
      });
    }

    req.user = result.user;
    req.session = result.session;

    return next();
  } catch (error) {
    console.error("Authentication middleware error:", error.message);

    return res.status(500).json({
      message: "Authentication failed.",
    });
  }
};

export default authMiddleware;
