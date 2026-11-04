import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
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

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // OTP step
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [success, setSuccess] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Countdown for the "Resend code" button
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.name ||
      !formData.email ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setError("");
      setLoading(true);

      await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
        }),
      });

      setOtpStep(true);
      setSuccess(`A verification code has been sent to ${formData.email}.`);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setError("");
      setVerifying(true);

      await apiRequest("/auth/verify-email-otp", {
        method: "POST",
        body: JSON.stringify({
          email: formData.email,
          otp,
        }),
      });

      navigate("/login", {
        state: {
          message: "Email verified successfully. You can now log in.",
        },
      });
    } catch (err) {
      setError(err.message || "OTP verification failed.");
    } finally {
      setVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return;

    try {
      setError("");
      setResending(true);

      await apiRequest("/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email: formData.email }),
      });

      setOtp("");
      setSuccess("If your account needs verification, a new code will be sent to your email.");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(err.message || "Unable to resend the code. Try again later.");
    } finally {
      setResending(false);
    }
  };

  // Password strength (0-4)
  const strength = (() => {
    const p = formData.password;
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

  const passwordsMatch =
    formData.confirmPassword && formData.password === formData.confirmPassword;

  return (
    <AuthLayout
      variant="register"
      footer={
        <>
          Have an account?{" "}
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
          {otpStep ? "Verify your email" : "Create an account"}
        </h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          {otpStep
            ? "Enter the 6-digit code we sent to your email"
            : "Sign up and manage your health with MediCare"}
        </p>
      </div>

      {!otpStep ? (
        <form onSubmit={handleSubmit} className="mt-6" noValidate>
          {error && (
            <div role="alert" className={errorClass}>
              {error}
            </div>
          )}

          <div>
            <label htmlFor="name" className={labelClass}>
              Full name
            </label>
            <input
              id="name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your full name"
              autoComplete="name"
              className={inputClass}
            />
          </div>

          <div className="mt-4">
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              autoComplete="email"
              className={inputClass}
            />
          </div>

          <div className="mt-4">
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a password"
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

            {formData.password && (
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
              Confirm password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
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
            {formData.confirmPassword && (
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
            disabled={loading}
            className={`mt-6 ${primaryBtnClass}`}
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Creating account...
              </>
            ) : (
              "Create account"
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="mt-6" noValidate>
          {success && !error && (
            <p
              role="status"
              className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-center text-sm text-green-700 dark:bg-green-500/10 dark:text-green-400"
            >
              {success}
            </p>
          )}

          {error && (
            <div role="alert" className={errorClass}>
              {error}
            </div>
          )}

          <div>
            <label htmlFor="otp" className={labelClass}>
              Email verification code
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

          <button
            type="submit"
            disabled={verifying || otp.length !== 6}
            className={`mt-6 ${primaryBtnClass}`}
          >
            {verifying ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Verifying...
              </>
            ) : (
              "Verify Email"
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
              setError("");
              setSuccess("");
              setCooldown(0);
            }}
            className="mt-3 w-full text-sm text-gray-500 hover:text-blue-600 hover:underline dark:text-gray-400 dark:hover:text-blue-400"
          >
            Back to registration
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

export default Register;