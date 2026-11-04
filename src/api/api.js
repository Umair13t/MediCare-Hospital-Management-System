
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Share one refresh request between simultaneous API failures.
let refreshPromise = null;

const shouldAttemptRefresh = (endpoint) => {
  const publicAuthEndpoints = [
    "/auth/login",
    "/auth/register",
    "/auth/google",
    "/auth/refresh",
    "/auth/logout",
   "/auth/forgot-password",
"/auth/reset-password",
"/auth/verify-email",
"/auth/verify-email-otp",
"/auth/resend-verification",
  ];

  return !publicAuthEndpoints.some((path) =>
    endpoint.startsWith(path)
  );
};

const refreshAccessToken = async () => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });

        return response.ok;
      } catch (error) {
        console.error("Session refresh request failed:", error);
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
};

export const apiRequest = async (endpoint, options = {}) => {
  const request = () =>
    fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body instanceof FormData
          ? {}
          : options.body != null
            ? { "Content-Type": "application/json" }
            : {}),
        ...(options.headers || {}),
      },
    });

  try {
    let response = await request();

    // Refresh only once per failed request.
    if (
      response.status === 401 &&
      shouldAttemptRefresh(endpoint)
    ) {
      const refreshed = await refreshAccessToken();

      if (refreshed) {
        response = await request();
      }
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(
        data.message || `Request failed with status ${response.status}`
      );

      error.status = response.status;
      error.data = data;

      throw error;
    }

    return data;
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
};
