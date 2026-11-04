
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api/api";

export default function VerifyEmail() {
  const { token } = useParams();
  const [message, setMessage] = useState("Verifying your email...");
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      try {
        const data = await apiRequest(
          `/auth/verify-email/${encodeURIComponent(token)}`,
          { method: "GET" }
        );

        if (!cancelled) {
          setMessage(data.message || "Email verified successfully.");
        }
      } catch (err) {
        if (!cancelled) {
          setError(true);
          setMessage(
            err.message || "Verification link is invalid or expired."
          );
        }
      }
    };

    verify();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <section className="w-full max-w-md space-y-4 rounded-2xl bg-white p-8 text-center shadow">
        <h1 className="text-2xl font-bold text-slate-900">
          Email Verification
        </h1>

        <p className={error ? "text-red-600" : "text-slate-700"}>
          {message}
        </p>

        {error && (
          <p className="text-sm text-slate-600">
            You can return to login and request a new verification email.
          </p>
        )}

        <Link
          to="/login"
          className="inline-block rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white"
        >
          Go to Login
        </Link>
      </section>
    </main>
  );
}
