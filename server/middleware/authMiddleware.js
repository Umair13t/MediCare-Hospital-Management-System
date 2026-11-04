const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Session = require("../models/Session");

const protect = async (req, res, next) => {
  try {
    // Get access token from HTTP-only cookie
  const token = req.cookies?.accessToken;

if (!token) {
  return res.status(401).json({
    success: false,
    message: "Authentication required",
  });
}

const decoded = jwt.verify(
  token,
  process.env.JWT_ACCESS_SECRET,
  { algorithms: ["HS256"] }
);
    // Find user
    // Validate the access token's session
if (!decoded.sessionId) {
  return res.status(401).json({
    success: false,
    message: "Invalid session. Please log in again.",
  });
}

const session = await Session.findOne({
  _id: decoded.sessionId,
  user: decoded.userId,
  revokedAt: null,
  expiresAt: { $gt: new Date() },
});

if (!session) {
  return res.status(401).json({
    success: false,
    message: "Session expired or revoked. Please log in again.",
  });
}

// Find user
const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists",
      });
    }

    // Check account status
    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is not active",
      });
    }

    // Attach user to request
    req.user = user;

    next();
  } catch (error) {
    // Invalid / expired token
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired access token",
      });
    }

    console.error("Authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  protect,
};