import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Camera,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Stethoscope,
  User,
  XCircle,
} from "lucide-react";
import LoadingState from "../Components/common/LoadingState";
import ErrorState from "../Components/common/ErrorState";
import DoctorSidebar from "../Components/dashboard/DoctorSidebar";
import DoctorTopbar from "../Components/dashboard/DoctorTopbar";
import { apiRequest } from "../api/api";

/* --------------------------------- helpers --------------------------------- */

const BIO_LIMIT = 500;

const toForm = (d = {}) => ({
  name: d.user?.name || "",
  email: d.user?.email || "",
  phone: d.user?.phone || d.phone || "",
  specialization: d.specialization || "",
  qualification: d.qualification || "",
  licenseNumber: d.licenseNumber || "",
  experience: String(d.experience ?? ""),
    bio: d.bio || "",
  image: d.image || "",
});

const COMPLETENESS = [
  ["name", "Full name"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["specialization", "Specialization"],
  ["qualification", "Qualification"],
  ["licenseNumber", "License number"],
  ["experience", "Experience"],
  ["bio", "Professional bio"],
];

const validate = (p) => {
  const errors = {};
  if (!p.name.trim()) errors.name = "Name is required.";
  if (!/^\S+@\S+\.\S+$/.test(p.email.trim())) errors.email = "Enter a valid email address.";
  if (p.phone && !/^\+?[\d\s()-]{7,18}$/.test(p.phone.trim())) errors.phone = "Enter a valid phone number.";
  if (p.experience !== "" && (Number(p.experience) < 0 || Number(p.experience) > 70 || Number.isNaN(Number(p.experience))))
    errors.experience = "Enter years between 0 and 70.";
  if (p.bio.length > BIO_LIMIT) errors.bio = `Keep the bio under ${BIO_LIMIT} characters.`;
  return errors;
};

const passwordScore = (pw) =>
  [pw.length >= 8, /[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;

const STRENGTH = [
  { label: "Too weak", bar: "bg-red-500" },
  { label: "Weak", bar: "bg-red-500" },
  { label: "Fair", bar: "bg-amber-500" },
  { label: "Good", bar: "bg-blue-500" },
  { label: "Strong", bar: "bg-green-500" },
];

/* ------------------------------- UI pieces ------------------------------- */

function Toast({ toast }) {
  if (!toast) return null;
  const error = toast.type === "error";
  return (
    <div
      role="status"
      className={`fixed right-6 top-24 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
        error ? "bg-red-600" : "bg-gray-900 dark:bg-gray-700"
      }`}
    >
      {error ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
      {toast.text}
    </div>
  );
}

function Section({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
          <Icon size={19} />
        </div>
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white">{title}</h2>
          {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({ id, label, icon: Icon, error, hint, trailing, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </label>
      <div className="relative">
        {Icon && <Icon size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />}
        <input
          id={id}
          aria-invalid={Boolean(error)}
          {...props}
          className={`w-full rounded-xl border bg-gray-50 py-2.5 text-sm text-gray-900 outline-none transition focus:bg-white focus:ring-4 dark:bg-gray-900 dark:text-white dark:focus:bg-gray-950 ${
            Icon ? "pl-10" : "pl-4"
          } ${trailing ? "pr-11" : "pr-4"} ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-500/10"
              : "border-gray-200 focus:border-blue-500 focus:ring-blue-500/10 dark:border-gray-700"
          }`}
        />
        {trailing && <div className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</div>}
      </div>
      {error ? (
        <p className="mt-1 text-xs text-red-500">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>
      )}
    </div>
  );
}

function ProgressRing({ value }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="48" cy="48" r={r} fill="none" strokeWidth="9" className="stroke-gray-100 dark:stroke-gray-800" />
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          className={value === 100 ? "stroke-green-500" : "stroke-blue-600"}
          strokeDasharray={`${(value / 100) * c} ${c}`}
          style={{ transition: "stroke-dasharray 600ms ease" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-lg font-bold tabular-nums text-gray-900 dark:text-white">
        {value}%
      </span>
    </div>
  );
}

/* --------------------------------- page --------------------------------- */

function DoctorProfile() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [saved, setSaved] = useState(null); // last version stored on the server
  const [profile, setProfile] = useState(null); // current draft
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
const [imagePreview, setImagePreview] = useState("");
const fileInputRef = useRef(null);

  const [showPassword, setShowPassword] = useState(false);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [reveal, setReveal] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(false);
      const res = await apiRequest("/doctors/me");
      const doctor = res.data?.doctor || res.doctor || res.data || null;
      if (!doctor) throw new Error("Doctor profile not found");
      const form = toForm(doctor);
      setSaved(form);
      setProfile(form);
    } catch (err) {
      console.error("Failed to fetch doctor profile:", err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(id);
  }, [toast]);

  const dirty = useMemo(
  () =>
    Boolean(
      saved &&
        profile &&
        (
          JSON.stringify(saved) !== JSON.stringify(profile) ||
          selectedImage
        )
    ),
  [saved, profile, selectedImage],
);

  // Warn before leaving with unsaved edits
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const completeness = useMemo(() => {
    if (!profile) return { percent: 0, missing: [] };
    const missing = COMPLETENESS.filter(([key]) => !String(profile[key]).trim()).map(([, label]) => label);
    return {
      percent: Math.round(((COMPLETENESS.length - missing.length) / COMPLETENESS.length) * 100),
      missing,
    };
  }, [profile]);

  const set = (field) => (e) => {
    setProfile((p) => ({ ...p, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  /* Save: sends the edited fields to the server (previously this only re-fetched). */

const handleSave = async (e) => {
  e?.preventDefault();

  const found = validate(profile);
  setErrors(found);

  if (Object.keys(found).length) {
    setToast({
      type: "error",
      text: "Please fix the highlighted fields.",
    });
    return;
  }

  try {
    setSaving(true);

    const res = await apiRequest("/doctors/me", {
      method: "PUT",
      body: JSON.stringify({
        name: profile.name.trim(),
        email: profile.email.trim(),
        phone: profile.phone.trim(),
        specialization: profile.specialization.trim(),
        qualification: profile.qualification.trim(),
        licenseNumber: profile.licenseNumber.trim(),
        experience:
          profile.experience === ""
            ? undefined
            : Number(profile.experience),
        bio: profile.bio.trim(),
        image: profile.image.trim(),
      }),
    });

    let updated = res?.data?.doctor || res?.doctor;

    if (selectedImage) {
      const formData = new FormData();
      formData.append("image", selectedImage);

      const imageRes = await apiRequest("/doctors/me/image", {
        method: "POST",
        body: formData,
      });

      updated =
        imageRes?.data?.doctor ||
        imageRes?.doctor ||
        updated;

      setSelectedImage(null);
      setImagePreview("");
      
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }

    let next = updated ? toForm(updated) : profile;

// Ensure the latest saved image is fetched from the backend.
if (selectedImage) {
  const latestRes = await apiRequest("/doctors/me");
  const latestDoctor =
    latestRes?.data?.doctor ||
    latestRes?.doctor ||
    latestRes?.data;

  if (latestDoctor) {
    next = toForm(latestDoctor);
  }
}

    setSaved(next);
    setProfile(next);

    setToast({
      type: "success",
      text: "Profile updated successfully.",
    });
  } catch (err) {
    console.error("Update doctor profile error:", err);

    setToast({
      type: "error",
      text: err.message || "Failed to update profile.",
    });
  } finally {
    setSaving(false);
  }
};


  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError("");

    if (!pw.currentPassword || !pw.newPassword || !pw.confirmPassword) {
      setPwError("Please fill all password fields.");
      return;
    }
    if (pw.newPassword.length < 8) {
      setPwError("New password must be at least 8 characters.");
      return;
    }
    if (pw.newPassword !== pw.confirmPassword) {
      setPwError("New passwords do not match.");
      return;
    }
    if (pw.newPassword === pw.currentPassword) {
      setPwError("New password must be different from the current one.");
      return;
    }

    try {
      setPwLoading(true);
      const res = await apiRequest("/auth/change-password", {
        method: "PUT",
        body: JSON.stringify({ currentPassword: pw.currentPassword, newPassword: pw.newPassword }),
      });
      setToast({ type: "success", text: res?.message || "Password changed successfully." });
      setPw({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setShowPassword(false);
    } catch (err) {
      setPwError(err.message || "Failed to change password.");
    } finally {
      setPwLoading(false);
    }
  };

  if (loading) return <LoadingState message="Loading doctor profile..." />;

  if (loadError || !profile) {
    return <ErrorState title="Unable to load profile" message="We couldn't load your doctor profile." onRetry={fetchProfile} />;
  }

  const initials =
    saved.name
      .replace(/^dr\.?\s+/i, "")
      .split(" ")
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "DR";

  const score = passwordScore(pw.newPassword);
  const eyeButton = (
    <button
      type="button"
      onClick={() => setReveal((r) => !r)}
      aria-label={reveal ? "Hide passwords" : "Show passwords"}
      className="rounded-lg p-1.5 text-gray-400 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:text-gray-200"
    >
      {reveal ? <EyeOff size={17} /> : <Eye size={17} />}
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <DoctorSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      <main className="lg:ml-64">
        <DoctorTopbar setSidebarOpen={setSidebarOpen} />

        <div className={`mx-auto max-w-6xl px-4 py-8 sm:px-6 ${dirty ? "pb-28" : ""}`}>
          {/* ------------------------------ Hero ------------------------------ */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="relative overflow-hidden bg-linear-to-br from-blue-700 via-blue-600 to-indigo-700 px-6 py-8 text-white sm:px-8">
              <Stethoscope
                size={190}
                className="pointer-events-none absolute -right-8 -top-10 text-white/10"
                aria-hidden="true"
              />

              <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
                <div className="relative h-24 w-24 shrink-0">
  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-white/15 text-3xl font-bold ring-2 ring-white/30">
    {imagePreview || profile.image ? (
      <img
        src={imagePreview || profile.image}
        alt="Doctor profile"
        className="h-full w-full object-cover"
      />
    ) : (
      initials
    )}
  </div>

  <button
    type="button"
    onClick={() => fileInputRef.current?.click()}
    aria-label="Change profile photo"
    className="absolute -bottom-2 -right-2 rounded-full bg-white p-2 text-blue-700 shadow-md hover:bg-blue-50"
  >
    <Camera size={17} />
  </button>

  <input
    ref={fileInputRef}
    type="file"
    accept="image/png,image/jpeg,image/webp"
    className="hidden"
    onChange={(e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setToast({ type: "error", text: "Choose a JPG, PNG, or WebP image." });
        e.target.value = "";
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setToast({ type: "error", text: "Image must be smaller than 5 MB." });
        e.target.value = "";
        return;
      }

      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
    }}
  />
</div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">Doctor profile</p>
                  <h1 className="mt-1 wrap-break-word text-2xl font-bold sm:text-3xl">
                    {/^dr\.?\s/i.test(saved.name) ? saved.name : `Dr. ${saved.name}`}
                  </h1>
                  <p className="mt-1 text-blue-100">{saved.specialization || "Specialization not recorded"}</p>

                  <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                    {saved.licenseNumber && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
                        <BadgeCheck size={13} />
                        License on file
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
                      <ShieldCheck size={13} />
                      Profile {completeness.percent}% complete
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 divide-x divide-y divide-gray-200 border-t border-gray-200 dark:divide-gray-800 dark:border-gray-800 md:grid-cols-4 md:divide-y-0">
              {[
                { icon: Briefcase, label: "Experience", value: saved.experience ? `${saved.experience} years` : "—" },
                { icon: GraduationCap, label: "Qualification", value: saved.qualification || "—" },
                { icon: BadgeCheck, label: "License no.", value: saved.licenseNumber || "—" },
                { icon: Phone, label: "Phone", value: saved.phone || "—" },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-3 px-5 py-4">
                  <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
                    <dd className="truncate text-sm font-semibold text-gray-900 dark:text-white">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {/* ------------------------------ Forms ------------------------------ */}
            <div className="space-y-6 lg:col-span-2">
              <form id="profile-form" onSubmit={handleSave} noValidate className="space-y-6">
                <Section icon={User} title="Personal information" subtitle="How patients and staff reach you.">
                  <div className="grid gap-5 md:grid-cols-2">
                    <Field id="name" label="Full name" icon={User} value={profile.name} onChange={set("name")} error={errors.name} autoComplete="name" />
                    <Field id="email" label="Email" icon={Mail} type="email" value={profile.email} onChange={set("email")} error={errors.email} autoComplete="email" />
                    <Field id="phone" label="Phone" icon={Phone} type="tel" value={profile.phone} onChange={set("phone")} error={errors.phone} placeholder="+92 300 1234567" autoComplete="tel" />
                  </div>
                </Section>

                <Section icon={Award} title="Professional details" subtitle="Credentials shown on your public profile.">
                  <div className="grid gap-5 md:grid-cols-2">
                    <Field id="specialization" label="Specialization" icon={Stethoscope} value={profile.specialization} onChange={set("specialization")} placeholder="e.g. Cardiology" />
                    <Field id="qualification" label="Qualification" icon={GraduationCap} value={profile.qualification} onChange={set("qualification")} placeholder="e.g. MBBS, FCPS" />
                    <Field id="license" label="License number" icon={BadgeCheck} value={profile.licenseNumber} onChange={set("licenseNumber")} />
                    <Field id="experience" label="Experience (years)" icon={Briefcase} type="number" min="0" max="70" value={profile.experience} onChange={set("experience")} error={errors.experience} />
                  </div>
           

                  <div className="mt-5">
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="bio" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Professional bio
                      </label>
                      <span className={`text-xs tabular-nums ${profile.bio.length > BIO_LIMIT ? "text-red-500" : "text-gray-400"}`}>
                        {profile.bio.length}/{BIO_LIMIT}
                      </span>
                    </div>
                    <textarea
                      id="bio"
                      rows={5}
                      value={profile.bio}
                      onChange={set("bio")}
                      placeholder="Tell patients about your approach, expertise and areas of interest."
                      className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:bg-gray-950"
                    />
                    {errors.bio && <p className="mt-1 text-xs text-red-500">{errors.bio}</p>}
                  </div>
                </Section>
              </form>

              {/* Security */}
              <Section icon={Lock} title="Password & security" subtitle="Keep your account protected.">
                {!showPassword ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPassword(true);
                      setPwError("");
                    }}
                    className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:border-blue-500 hover:text-blue-600 dark:border-gray-700 dark:text-gray-300"
                  >
                    Change password
                  </button>
                ) : (
                  <form onSubmit={handleChangePassword} className="space-y-4">
                    <Field
                      id="current-password"
                      label="Current password"
                      type={reveal ? "text" : "password"}
                      value={pw.currentPassword}
                      onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                      autoComplete="current-password"
                      trailing={eyeButton}
                    />
                    <div className="grid gap-4 md:grid-cols-2">
                      <Field
                        id="new-password"
                        label="New password"
                        type={reveal ? "text" : "password"}
                        value={pw.newPassword}
                        onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                        autoComplete="new-password"
                      />
                      <Field
                        id="confirm-password"
                        label="Confirm new password"
                        type={reveal ? "text" : "password"}
                        value={pw.confirmPassword}
                        onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })}
                        autoComplete="new-password"
                      />
                    </div>

                    {pw.newPassword && (
                      <div>
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4].map((i) => (
                            <span
                              key={i}
                              className={`h-1.5 flex-1 rounded-full ${i <= score ? STRENGTH[score].bar : "bg-gray-200 dark:bg-gray-800"}`}
                            />
                          ))}
                        </div>
                        <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                          Strength: <span className="font-medium">{STRENGTH[score].label}</span>. Use 8+ characters with
                          upper and lower case, a number and a symbol.
                        </p>
                      </div>
                    )}

                    {pwError && (
                      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                        {pwError}
                      </p>
                    )}

                    <div className="flex gap-3">
                      <button
                        type="submit"
                        disabled={pwLoading}
                        className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {pwLoading ? "Updating..." : "Update password"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPassword(false);
                          setPw({ currentPassword: "", newPassword: "", confirmPassword: "" });
                          setPwError("");
                        }}
                        className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </Section>
            </div>

            {/* ------------------------------ Side ------------------------------ */}
            <aside className="space-y-6">
              <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">
                <div className="flex items-center gap-4">
                  <ProgressRing value={completeness.percent} />
                  <div>
                    <h2 className="font-semibold text-gray-900 dark:text-white">Profile strength</h2>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {completeness.percent === 100
                        ? "Your profile is complete."
                        : "A complete profile builds patient trust."}
                    </p>
                  </div>
                </div>

                {completeness.missing.length > 0 && (
                  <div className="mt-5 border-t border-gray-200 pt-4 dark:border-gray-800">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">To complete</p>
                    <ul className="mt-3 space-y-2">
                      {completeness.missing.map((m) => (
                        <li key={m} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          Add {m.toLowerCase()}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                  <ShieldCheck size={18} className="text-green-600" />
                  Account
                </div>
                <dl className="mt-4 space-y-3 text-sm">
                  {[
                    ["Email", saved.email || "—"],
                    ["Phone", saved.phone || "—"],
                    ["License", saved.licenseNumber || "—"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4">
                      <dt className="text-gray-500 dark:text-gray-400">{k}</dt>
                      <dd className="truncate font-medium text-gray-900 dark:text-white">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Unsaved changes bar */}
      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur dark:border-gray-800 dark:bg-gray-950/95 lg:left-64">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <p className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
              You have unsaved changes
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setProfile(saved);
                  setErrors({});
                }}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
              >
                Discard
              </button>
              <button
                type="submit"
                form="profile-form"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
}

export default DoctorProfile;