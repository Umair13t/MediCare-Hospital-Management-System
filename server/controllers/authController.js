const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const Session = require("../models/Session");
const User = require("../models/User");
const Patient = require("../models/Patient");
const { buildOtpEmail } = require("../utils/otpEmailTemplate");

const { OAuth2Client } = require("google-auth-library");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const {
  generateAccessToken,
  generateRefreshToken,
} = require("../utils/generateToken");

const { hashToken } = require("../utils/tokenHash");
const { hashAuthToken } = require("../utils/authToken");
const { sendEmail } = require("../utils/emailService");

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;

const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

// Accounts that must verify their email before logging in:
// all patients + newly created doctors flagged by emailVerificationRequired.
const needsEmailVerification = (user) =>
  user.role === "patient" ||
  (user.role === "doctor" && user.emailVerificationRequired);

// REGISTER USER
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    // 2. Normalize input
    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    // 3. Validate name
    if (normalizedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must be at least 2 characters",
      });
    }

    // 4. Validate password strength
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    // 5. Check existing user
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    // 6. Create user with a hashed 6-digit OTP.
    // IMPORTANT:
    // Do NOT accept role from req.body.
    // Public registration always creates a patient.
    const otp = generateOtp();

    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password,
      role: "patient",
      emailVerified: false,
      emailVerificationTokenHash: hashAuthToken(otp),
      emailVerificationExpiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
      emailVerificationAttempts: 0,
    });

    await Patient.create({
      user: user._id,
    });

    // 7. Send verification OTP.
    // If sending fails, the account still exists; the user can use
    // "resend verification" instead of getting a false 500.
    try {
      await sendEmail({
        to: user.email,
        subject: "Your MediCare verification code",
        html: buildOtpEmail({
          title: "Email verification",
          heading: "Verify your email address",
          message:
            "Enter this one-time code in MediCare to activate your account.",
          otp,
          expiryText: "This code expires in 10 minutes.",
        }),
      });
        } catch (mailError) {
      console.error("Verification email delivery failed:", mailError.message);

      user.emailVerificationTokenHash = undefined;
      user.emailVerificationExpiresAt = undefined;
      user.emailVerificationAttempts = 0;

      await user.save();

      return res.status(503).json({
        success: false,
        message:
          "Account created, but verification email could not be sent. Please try resending the code.",
      });
    }
    // 8. Safe response
    return res.status(201).json({
      success: true,
      message: "Account created. Check your email for the verification code.",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    console.error("Register error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ===============================
// LOGIN USER
// ===============================
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // 2. Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // 3. Find user + explicitly select password
    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    // 4. Generic error message
    // Don't reveal whether email exists
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // 5. Check account status
    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is not active",
      });
    }

    // 6. Compare password
    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Email verification guard.
    // Patients must verify their email.
    // Newly created doctor accounts must also verify their email.
    if (needsEmailVerification(user) && !user.emailVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before logging in.",
        code: "EMAIL_NOT_VERIFIED",
      });
    }

    // 7. Generate tokens
    const refreshToken = generateRefreshToken(user._id);

    const session = await Session.create({
      user: user._id,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const accessToken = generateAccessToken(user._id, session._id);

    const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
  path: "/",
};

    // 9. Store refresh token in HTTP-only cookie
    res.cookie("refreshToken", refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // 10. Store access token in HTTP-only cookie
    res.cookie("accessToken", accessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000,
    });

    // 11. Safe response
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        },
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// GOOGLE LOGIN
const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "Google credential is required",
      });
    }

    // 1. Verify Google ID token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      return res.status(401).json({
        success: false,
        message: "Google account could not be verified",
      });
    }

    const googleId = payload.sub;
    const email = payload.email.trim().toLowerCase();
    const name = (payload.name || "").trim();

    // 2. Find existing account by stable Google ID first
    let user = await User.findOne({ googleId });

    if (!user) {
      // 3. If the email already belongs to an account, do NOT auto-link.
      // Automatic linking could let a Google login take over an existing
      // admin/doctor account.
      const emailOwner = await User.findOne({ email });

      if (emailOwner) {
        return res.status(409).json({
          success: false,
          message:
            "An account already exists with this email. Please log in using your existing method.",
        });
      }

      // 4. New public Google registrations are patients only.
      // Google already verified this email.
      user = await User.create({
        name: name || email.split("@")[0],
        email,
        googleId,
        role: "patient",
        emailVerified: true,
      });
    }

    // 5. Never allow inactive/suspended accounts to sign in
    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is not active",
      });
    }

    // 6. Ensure patient profile exists without duplicating it
    if (user.role === "patient") {
      await Patient.findOneAndUpdate(
        { user: user._id },
        { $setOnInsert: { user: user._id } },
        { upsert: true, new: true }
      );
    }

    // 7. Issue MediCare's own JWTs
    const refreshToken = generateRefreshToken(user._id);

    const session = await Session.create({
      user: user._id,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const accessToken = generateAccessToken(user._id, session._id);

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    };

    res.cookie("refreshToken", refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.cookie("accessToken", accessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Google login successful",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        },
      },
    });
  } catch (error) {
    console.error("Google login error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Google authentication failed",
    });
  }
};

// ===============================
// GET CURRENT USER
// ===============================
const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        status: req.user.status,
      },
    },
  });
};

// Logout
const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      await Session.findOneAndUpdate(
        {
          refreshTokenHash: hashToken(refreshToken),
          revokedAt: null,
        },
        {
          revokedAt: new Date(),
        }
      );
    }

    const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};

res.clearCookie("accessToken", cookieOptions);
res.clearCookie("refreshToken", cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ===============================
// REFRESH ACCESS TOKEN
// ===============================
const refresh = async (req, res) => {
  try {
    // 1. Get refresh token from HTTP-only cookie
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh token required",
      });
    }

    // 2. Verify refresh token
    let decoded;

    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET,  { algorithms: ["HS256"] });
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired refresh token",
      });
    }

    // 3. Hash refresh token
    const tokenHash = hashToken(refreshToken);

    // 4. Find the session associated with this refresh token
    const session = await Session.findOne({
      user: decoded.userId,
      refreshTokenHash: tokenHash,
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session expired or revoked",
      });
    }

    // A parallel refresh request may reuse a token that was just rotated.
    // Do not revoke every active session because of a possible race.
    if (session.revokedAt) {
      const recentlyRotated =
        Date.now() - new Date(session.revokedAt).getTime() <= 30_000;

      if (recentlyRotated) {
        return res.status(401).json({
          success: false,
          message:
            "Session refresh already completed. Retry with the latest session.",
          code: "REFRESH_RACE",
        });
      }

      // Older revoked-token reuse may indicate token theft.
      await Session.updateMany(
        {
          user: decoded.userId,
          revokedAt: null,
        },
        {
          $set: { revokedAt: new Date() },
        }
      );

      return res.status(401).json({
        success: false,
        message: "Session security check failed. Please log in again.",
      });
    }

    if (session.expiresAt <= new Date()) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please log in again.",
      });
    }

    // 5. Find user
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account no longer exists.",
      });
    }

    if (user.status !== "active") {
      await Session.updateMany(
        {
          user: user._id,
          revokedAt: null,
        },
        {
          $set: { revokedAt: new Date() },
        }
      );

      const inactiveCookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
      };

      res.clearCookie("accessToken", inactiveCookieOptions);
      res.clearCookie("refreshToken", inactiveCookieOptions);

      return res.status(403).json({
        success: false,
        message: "Your account is inactive. Contact the administrator.",
      });
    }

    // 6. Generate NEW tokens
    const newRefreshToken = generateRefreshToken(user._id);
    const newRefreshTokenHash = hashToken(newRefreshToken);

    // 7. Revoke old session
    session.revokedAt = new Date();
    await session.save();

    // 8. Create new session
    const newSession = await Session.create({
      user: user._id,
      refreshTokenHash: newRefreshTokenHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    // 9. Generate access token linked to new session
    const newAccessToken = generateAccessToken(user._id, newSession._id);

    // 10. Set both rotated tokens as HTTP-only cookies.
    const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
  path: "/",
};
    res.cookie("refreshToken", newRefreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.cookie("accessToken", newAccessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Access token refreshed",
    });
  } catch (error) {
    console.error("Refresh Token Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// ===============================
// CHANGE PASSWORD
// ===============================
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters",
      });
    }

    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    user.password = newPassword;
    await user.save();

    // Revoke all existing sessions after password change
    await Session.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    // Clear authentication cookies from the current browser
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    };

    res.clearCookie("accessToken", cookieOptions);
    res.clearCookie("refreshToken", cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Password changed successfully. Please log in again.",
    });
  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to change password",
    });
  }
};

// =====================================
// VERIFY EMAIL (OTP)
// POST /api/auth/verify-email-otp
// =====================================
const verifyEmailOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const otp = String(req.body.otp || "").trim();

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Valid email and 6-digit OTP are required.",
      });
    }

    const user = await User.findOne({ email }).select(
      "+emailVerificationTokenHash +emailVerificationExpiresAt"
    );

    if (
      !user ||
      user.status !== "active" ||
      user.emailVerified ||
      !needsEmailVerification(user)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification request. Request a new code if needed.",
      });
    }

    if (
      !user.emailVerificationTokenHash ||
      !user.emailVerificationExpiresAt ||
      user.emailVerificationExpiresAt <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "OTP expired. Request a new verification code.",
      });
    }

    if ((user.emailVerificationAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Request a new code.",
      });
    }

    if (hashAuthToken(otp) !== user.emailVerificationTokenHash) {
      user.emailVerificationAttempts =
        (user.emailVerificationAttempts || 0) + 1;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP.",
      });
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpiresAt = undefined;
    user.emailVerificationAttempts = 0;

    await user.save();

    return res.json({
      success: true,
      message: "Email verified successfully. You can now log in.",
    });
  } catch (error) {
    console.error("verifyEmailOtp:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify email right now.",
    });
  }
};

// =====================================
// RESEND VERIFICATION OTP
// POST /api/auth/resend-verification
// =====================================
const resendVerificationEmail = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();

    // Same response avoids revealing whether an account exists.
    const genericResponse = {
      success: true,
      message:
        "If an unverified account exists for this email, a verification code will be sent.",
    };

    if (!email) {
      return res.json(genericResponse);
    }

    const user = await User.findOne({ email });

    if (
      !user ||
      user.status !== "active" ||
      user.emailVerified ||
      !needsEmailVerification(user)
    ) {
      return res.json(genericResponse);
    }

    const otp = generateOtp();

    user.emailVerificationTokenHash = hashAuthToken(otp);
    user.emailVerificationExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    user.emailVerificationAttempts = 0;

    await user.save();

    try {
      await sendEmail({
        to: user.email,
        subject: "Your MediCare verification code",
        html: buildOtpEmail({
          title: "Email verification",
          heading: "Your new verification code",
          message: "Enter this code in MediCare to verify your email address.",
          otp,
          expiryText: "This code expires in 10 minutes.",
        }),
      });
       } catch (mailError) {
      console.error("Verification email delivery failed:", mailError.message);

      user.emailVerificationTokenHash = undefined;
      user.emailVerificationExpiresAt = undefined;
      user.emailVerificationAttempts = 0;

      await user.save();

      return res.status(503).json({
        success: false,
        message:
          "Email delivery is temporarily unavailable. Please try again later.",
      });
    }

    return res.json(genericResponse);
  } catch (error) {
    console.error("resendVerificationEmail:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to send the email right now. Try again later.",
    });
  }
};

// =====================================
// REQUEST PASSWORD RESET OTP
// POST /api/auth/forgot-password
// =====================================
const forgotPassword = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();

    const genericResponse = {
      success: true,
      message:
        "If an account exists for this email, a password reset code will be sent.",
    };

    if (!email) {
      return res.json(genericResponse);
    }

    const user = await User.findOne({ email });

    if (!user || user.status !== "active") {
      return res.json(genericResponse);
    }

    const otp = generateOtp();

    user.passwordResetTokenHash = hashAuthToken(otp);
    user.passwordResetExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    user.passwordResetAttempts = 0;

    await user.save();

    try {
      await sendEmail({
        to: user.email,
        subject: "Your MediCare password reset code",
        html: buildOtpEmail({
          title: "Password recovery",
          heading: "Reset your password",
          message:
            "Enter this one-time code in MediCare to reset your account password.",
          otp,
          expiryText: "This code expires in 10 minutes.",
        }),
      });
    }      catch (mailError) {
      console.error(
        "Password reset email delivery failed:",
        mailError.message
      );

      user.passwordResetTokenHash = undefined;
      user.passwordResetExpiresAt = undefined;
      user.passwordResetAttempts = 0;
      await user.save();

      return res.status(503).json({
        success: false,
        message:
          "Unable to send password reset email. Please try again later.",
      });
    }

    return res.json(genericResponse);
  } catch (error) {
    console.error("forgotPassword:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to process the request right now. Try again later.",
    });
  }
};

// =====================================
// RESET PASSWORD WITH OTP
// POST /api/auth/reset-password-otp
// =====================================
const resetPasswordWithOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const otp = String(req.body.otp || "").trim();
    const password = req.body.password;

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Email and valid 6-digit OTP are required.",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    const user = await User.findOne({
      email,
      status: "active",
    }).select("+passwordResetTokenHash +passwordResetExpiresAt");

    if (!user || !user.passwordResetTokenHash) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP. Request a new code.",
      });
    }

    if (
      !user.passwordResetExpiresAt ||
      user.passwordResetExpiresAt <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "OTP expired. Request a new code.",
      });
    }

    if ((user.passwordResetAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Request a new code.",
      });
    }

    if (hashAuthToken(otp) !== user.passwordResetTokenHash) {
      user.passwordResetAttempts = (user.passwordResetAttempts || 0) + 1;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP.",
      });
    }

    user.password = password;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    user.passwordResetAttempts = 0;

    // User model's pre-save middleware hashes the password.
    await user.save();

    // Invalidate existing sessions after password reset.
    await Session.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    };

    res.clearCookie("accessToken", cookieOptions);
    res.clearCookie("refreshToken", cookieOptions);

    return res.json({
      success: true,
      message: "Password reset successfully. Please log in again.",
    });
  } catch (error) {
    console.error("resetPasswordWithOtp:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password right now.",
    });
  }
};

module.exports = {
  register,
  login,
  googleLogin,
  getMe,
  logout,
  refresh,
  changePassword,
  verifyEmailOtp,
  resendVerificationEmail,
  forgotPassword,
  resetPasswordWithOtp,
};