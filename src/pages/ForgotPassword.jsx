import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { apiRequest } from "../api/api";
import AuthLayout from "../Components/layout/AuthLayout";
import {
  labelClass,
  inputClass,
  toggleClass,
  primaryBtnClass,
  errorClass,
} from "../Components/authStyles";

const RESEND_COOLDOWN_SECONDS = 30;

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [otpStep, setOtpStep] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Countdown for the "Resend code" button
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const normalizedEmail = email.trim().toLowerCase();

  // Step 1: Request password reset OTP
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);

    try {
      await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: normalizedEmail }),
      });

      setOtpStep(true);
      setMessage(
        `If an account exists for ${normalizedEmail}, a reset code has been sent.`
      );
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(err.message || "Unable to send reset code.");
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return;

    setError("");
    setResending(true);

    try {
      await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: normalizedEmail }),
      });

      setOtp("");
      setMessage("A new reset code has been sent if the account exists.");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(err.message || "Unable to resend the code. Try again later.");
    } finally {
      setResending(false);
    }
  };

  // Step 2: Verify OTP and reset password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit code.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const data = await apiRequest("/auth/reset-password-otp", {
        method: "POST",
        body: JSON.stringify({
          email: normalizedEmail,
          otp,
          password,
        }),
      });

      navigate("/login", {
        state: {
          message:
            data?.message ||
            "Password reset successfully. Please log in with your new password.",
        },
      });
    } catch (err) {
      setError(err.message || "Unable to reset password.");
    } finally {
      setLoading(false);
    }
  };

  // Password strength (0-4)
  const strength = (() => {
    const p = password;
    if (!p) return 0;
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++;
    if (/\d/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    return score;
  })();

  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][strength];
  const strengthColor = [
    "",
    "bg-red-500",
    "bg-orange-500",
    "bg-yellow-500",
    "bg-blue-600",
  ][strength];

  const passwordsMatch = confirmPassword && password === confirmPassword;

  return (
    <AuthLayout
      footer={
        <>
          Remembered your password?{" "}
          <Link
            to="/login"
            className="font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Sign in
          </Link>
        </>
      }
    >
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">
          {otpStep ? "Reset your password" : "Forgot password?"}
        </h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          {otpStep
            ? "Enter the 6-digit code from your email and choose a new password"
            : "Enter your email and we'll send you a reset code"}
        </p>
      </div>

      {!otpStep ? (
        <form onSubmit={handleRequestOtp} className="mt-6" noValidate>
          {error && (
            <div role="alert" className={errorClass}>
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              placeholder="you@example.com"
              autoComplete="email"
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`mt-6 ${primaryBtnClass}`}
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Sending code...
              </>
            ) : (
              "Send reset code"
            )}
          </button>

          <Link
            to="/login"
            className="mt-4 block text-center text-sm text-gray-500 hover:text-blue-600 hover:underline dark:text-gray-400 dark:hover:text-blue-400"
          >
            Back to login
          </Link>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="mt-6" noValidate>
          {message && !error && (
            <p
              role="status"
              className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-center text-sm text-green-700 dark:bg-green-500/10 dark:text-green-400"
            >
              {message}
            </p>
          )}

          {error && (
            <div role="alert" className={errorClass}>
              {error}
            </div>
          )}

          <div>
            <label htmlFor="otp" className={labelClass}>
              Reset code
            </label>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                setError("");
              }}
              placeholder="000000"
              className={`${inputClass} text-center text-xl font-semibold tracking-[0.5em]`}
            />
          </div>

          <div className="mt-4">
            <label htmlFor="password" className={labelClass}>
              New password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                placeholder="Create a new password"
                autoComplete="new-password"
                className={`${inputClass} pr-16`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className={toggleClass}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {password && (
              <div className="mt-2 px-1">
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        i <= strength
                          ? strengthColor
                          : "bg-gray-300 dark:bg-gray-700"
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {strengthLabel} · use at least 8 characters
                </p>
              </div>
            )}
          </div>

          <div className="mt-4">
            <label htmlFor="confirmPassword" className={labelClass}>
              Confirm new password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError("");
                }}
                placeholder="Confirm your new password"
                autoComplete="new-password"
                className={`${inputClass} pr-16`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className={toggleClass}
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>
            {confirmPassword && (
              <p
                className={`ml-1 mt-1 text-[11px] ${
                  passwordsMatch
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-red-500 dark:text-red-400"
                }`}
              >
                {passwordsMatch ? "Passwords match" : "Passwords do not match"}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className={`mt-6 ${primaryBtnClass}`}
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Resetting password...
              </>
            ) : (
              "Reset password"
            )}
          </button>

          <div className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
            Didn't get the code?{" "}
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={cooldown > 0 || resending}
              className="font-semibold text-blue-600 hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50 dark:text-blue-400"
            >
              {resending
                ? "Sending..."
                : cooldown > 0
                ? `Resend in ${cooldown}s`
                : "Resend code"}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setOtpStep(false);
              setOtp("");
              setPassword("");
              setConfirmPassword("");
              setError("");
              setMessage("");
              setCooldown(0);
            }}
            className="mt-3 w-full text-sm text-gray-500 hover:text-blue-600 hover:underline dark:text-gray-400 dark:hover:text-blue-400"
          >
            Change email address
          </button>
        </form>
      )}
    </AuthLayout>
  );
}