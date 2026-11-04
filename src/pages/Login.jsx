import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { apiRequest } from "../api/api";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../Components/layout/AuthLayout";
import {
  labelClass,
  inputClass,
  toggleClass,
  primaryBtnClass,
  errorClass,
} from "../Components/authStyles";

function Login() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const googleButtonRef = useRef(null);
  const location = useLocation();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(location.state?.message || "");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [verifying, setVerifying] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const redirectByRole = (user) => {
    if (user.role === "patient") navigate("/patient-dashboard");
    else if (user.role === "doctor") navigate("/doctor-dashboard");
    else if (user.role === "admin") navigate("/admin-dashboard");
    else setError("Your account role is not recognized.");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email || !formData.password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setError("");
      setLoading(true);

      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      const user = data.user || data.data?.user;

      if (!user) {
        setError("Login successful, but user information was not returned.");
        return;
      }

      setUser(user);
      redirectByRole(user);
    } catch (err) {
      if (err.data?.code === "EMAIL_NOT_VERIFIED") {
        setOtpStep(true);
        setOtp("");
        setError("");
        setMessage(
          "Your email is not verified. Enter the 6-digit OTP sent to your email."
        );
      } else {
        setError(err.message || "Login failed. Please try again.");
      }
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
          email: formData.email.trim(),
          otp,
        }),
      });

      setOtpStep(false);
      setOtp("");
      setMessage("Email verified successfully. Please login with your password.");
    } catch (err) {
      setError(err.message || "OTP verification failed.");
    } finally {
      setVerifying(false);
    }
  };

  const handleResendVerification = async () => {
    if (!formData.email.trim()) {
      setError("Enter your email first.");
      return;
    }

    if (cooldown > 0 || resending) return;

    try {
      setError("");
      setMessage("");
      setResending(true);

      const data = await apiRequest("/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email: formData.email.trim() }),
      });

      setMessage(
        data.message || "If an unverified account exists, a new OTP will be sent."
      );
      setCooldown(60);
    } catch (err) {
      setError(err.message || "Unable to resend OTP.");
    } finally {
      setResending(false);
    }
  };

  const handleGoogleLogin = async (response) => {
    try {
      setError("");

      const data = await apiRequest("/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential: response.credential }),
      });

      const user = data.data?.user || data.user;

      if (!user) {
        setError("Google login succeeded, but user information is missing.");
        return;
      }

      setUser(user);
      redirectByRole(user);
    } catch (err) {
      setError(err.message || "Google login failed. Please try again.");
    }
  };

  // Resend-OTP cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    let intervalId;

    const initializeGoogle = () => {
      if (!window.google?.accounts?.id || !googleButtonRef.current) {
        return false;
      }

      window.google.accounts.id.initialize({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        callback: handleGoogleLogin,
      });

      const buttonWidth = Math.min(
        384,
        Math.max(220, googleButtonRef.current.parentElement.clientWidth)
      );

      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        width: buttonWidth,
      });
      return true;
    };

    if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
      setError("Google Client ID is not configured.");
      return;
    }

    if (!initializeGoogle()) {
      intervalId = window.setInterval(() => {
        if (initializeGoogle()) window.clearInterval(intervalId);
      }, 200);
    }

    return () => {
      if (intervalId) window.clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthLayout
      footer={
        <>
          Don't have an account?{" "}
          <Link
            to="/register"
            className="font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Sign up
          </Link>
        </>
      }
    >
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          Login to your MediCare account
        </p>
      </div>

      <form
        onSubmit={otpStep ? handleVerifyOtp : handleSubmit}
        className="mt-8"
        noValidate
      >
        {error && (
          <div role="alert" className={errorClass}>
            {error}
          </div>
        )}

        {message && (
          <p
            role="status"
            className="mb-4 text-sm text-blue-700 dark:text-blue-400"
          >
            {message}
          </p>
        )}

        {otpStep ? (
          <>
            <div className="mb-6 text-center">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Verify your email
              </h2>

              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                Enter the 6-digit verification code sent to:
              </p>

              <p className="mt-1 font-semibold text-blue-600 dark:text-blue-400">
                {formData.email}
              </p>
            </div>

            <label htmlFor="login-otp" className={labelClass}>
              Verification OTP
            </label>

            <input
              id="login-otp"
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

            <button
              type="submit"
              disabled={verifying || otp.length !== 6}
              className={`mt-6 ${primaryBtnClass}`}
            >
              {verifying ? "Verifying..." : "Verify OTP"}
            </button>

            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resending || cooldown > 0}
              className="mt-4 w-full text-sm font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50 dark:text-blue-400"
            >
              {resending
                ? "Sending OTP..."
                : cooldown > 0
                  ? `Resend OTP in ${cooldown}s`
                  : "Resend OTP"}
            </button>

            <button
              type="button"
              onClick={() => {
                setOtpStep(false);
                setOtp("");
                setError("");
                setMessage("");
              }}
              className="mt-3 w-full text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400"
            >
              Back to Login
            </button>
          </>
        ) : (
          <>
            <div>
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
                  placeholder="Enter your password"
                  autoComplete="current-password"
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
            </div>

            <div className="mt-4 flex items-center justify-between px-1 text-xs">
              <label className="flex cursor-pointer items-center gap-2 text-gray-600 dark:text-gray-300">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800"
                />
                Remember me
              </label>
              <Link
                to="/forgot-password"
                className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`mt-6 ${primaryBtnClass}`}
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                "Login"
              )}
            </button>
          </>
        )}
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-gray-300 dark:bg-gray-700" />
        <span className="text-xs text-gray-500 dark:text-gray-400">OR</span>
        <div className="h-px flex-1 bg-gray-300 dark:bg-gray-700" />
      </div>

      <div className="flex w-full justify-center overflow-hidden">
        <div ref={googleButtonRef} className="max-w-full" />
      </div>
    </AuthLayout>
  );
}

export default Login;