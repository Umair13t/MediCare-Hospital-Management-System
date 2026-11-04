import { memo, useCallback, useMemo, useState } from "react";
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import PatientSidebar from "../../Components/dashboard/PatientSidebar";
import PatientTopbar from "../../Components/dashboard/PatientTopbar";
import { apiRequest } from "../../api/api";
import { useAuth } from "../../context/AuthContext";

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const CHANGE_PASSWORD_ENDPOINT = "/auth/change-password";
const PROFILE_ROUTE = "/patient/profile";
const NOTIFICATION_STORAGE_KEY = "patient-notification-preferences";

const TABS = [
  { id: "account", label: "Account", icon: UserRound },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: ShieldCheck },
];

const NOTIFICATION_OPTIONS = [
  {
    id: "appointments",
    title: "Appointment updates",
    description: "Confirmations, reschedules and cancellations.",
  },
  {
    id: "reminders",
    title: "Appointment reminders",
    description: "A reminder before each scheduled visit.",
  },
  {
    id: "prescriptions",
    title: "Prescriptions and records",
    description: "When a new prescription or record is added.",
  },
];

const DEFAULT_PREFS = {
  appointments: true,
  reminders: true,
  prescriptions: true,
};

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

const PASSWORD_RULES = [
  { id: "length", label: "At least 8 characters", test: (v) => v.length >= 8 },
  { id: "case", label: "Upper and lower case letters", test: (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { id: "number", label: "At least one number", test: (v) => /\d/.test(v) },
  { id: "symbol", label: "At least one symbol", test: (v) => /[^A-Za-z0-9]/.test(v) },
];

const STRENGTH = [
  { label: "Too weak", bar: "bg-red-500", text: "text-red-600 dark:text-red-400" },
  { label: "Weak", bar: "bg-red-500", text: "text-red-600 dark:text-red-400" },
  { label: "Fair", bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" },
  { label: "Good", bar: "bg-blue-600", text: "text-blue-600 dark:text-blue-400" },
  { label: "Strong", bar: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400" },
];

function loadPrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem(NOTIFICATION_STORAGE_KEY));
    return saved ? { ...DEFAULT_PREFS, ...saved } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

/* -------------------------------------------------------------------------- */
/* Small building blocks                                                      */
/* -------------------------------------------------------------------------- */

const SectionCard = memo(function SectionCard({ title, description, children, footer }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="border-b border-slate-100 px-6 py-5 dark:border-slate-800">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
        {description && (
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>
        )}
      </div>
      <div className="px-6 py-5">{children}</div>
      {footer && (
        <div className="flex items-center justify-end gap-3 rounded-b-xl border-t border-slate-100 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/50">
          {footer}
        </div>
      )}
    </section>
  );
});

const Banner = memo(function Banner({ type, children }) {
  const isError = type === "error";
  const Icon = isError ? AlertCircle : CheckCircle2;
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${
        isError
          ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
      }`}
    >
      <Icon size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
});

const Switch = memo(function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${
        checked ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-700"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-5.5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
});

const PasswordField = memo(function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  error,
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
          aria-invalid={Boolean(error)}
          className={`${INPUT_CLASS} pr-11 ${error ? "border-red-500 focus:border-red-500 focus:ring-red-500/20" : ""}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-400 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:hover:text-slate-200"
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {error && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
});

function ReadOnlyField({ label, value }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 truncate text-sm font-medium text-slate-900 dark:text-white">
        {value || "Not provided"}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Sections                                                                   */
/* -------------------------------------------------------------------------- */

const AccountSection = memo(function AccountSection({ user }) {
  const name = user?.name || "Patient";
  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "PT";

  return (
    <SectionCard
      title="Account"
      description="Your personal information as it appears on your records."
      footer={
        <Link
          to={PROFILE_ROUTE}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          Edit profile
        </Link>
      }
    >
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-600 text-lg font-semibold text-white">
          {initials}
        </span>
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-slate-900 dark:text-white">{name}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">Patient account</p>
        </div>
      </div>

      <dl className="mt-6 grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2 dark:border-slate-800">
        <ReadOnlyField label="Full name" value={user?.name} />
        <ReadOnlyField label="Email address" value={user?.email} />
        <ReadOnlyField label="Phone number" value={user?.phone} />
      </dl>
    </SectionCard>
  );
});

const NotificationsSection = memo(function NotificationsSection() {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [saved, setSaved] = useState(false);

  const toggle = useCallback((id) => {
    setSaved(false);
    setPrefs((p) => ({ ...p, [id]: !p[id] }));
  }, []);

  const save = () => {
    try {
      localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      /* storage unavailable */
    }
    // TODO: send `prefs` to your API once an endpoint exists.
    setSaved(true);
  };

  return (
    <SectionCard
      title="Notifications"
      description="Choose which updates you want to receive."
      footer={
        <>
          {saved && (
            <span role="status" className="mr-auto flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400">
              <Check size={16} aria-hidden="true" /> Preferences saved
            </span>
          )}
          <button
            type="button"
            onClick={save}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            Save preferences
          </button>
        </>
      }
    >
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {NOTIFICATION_OPTIONS.map(({ id, title, description }) => (
          <li key={id} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">{title}</p>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>
            </div>
            <Switch checked={prefs[id]} onChange={() => toggle(id)} label={title} />
          </li>
        ))}
      </ul>
    </SectionCard>
  );
});

const SecuritySection = memo(function SecuritySection() {
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [status, setStatus] = useState(null); // { type, message }
  const [submitting, setSubmitting] = useState(false);

  const setField = (key) => (e) => {
    setStatus(null);
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };

  const passed = useMemo(() => PASSWORD_RULES.map((r) => r.test(form.next)), [form.next]);
  const score = form.next ? passed.filter(Boolean).length : 0;
  const strength = STRENGTH[score];

  const mismatch = form.confirm && form.next !== form.confirm;
  const sameAsCurrent = form.next && form.next === form.current;
  const canSubmit =
    !submitting &&
    form.current &&
    form.next.length >= 8 &&
    form.next === form.confirm &&
    !sameAsCurrent;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setStatus(null);

    try {
      const response = await apiRequest(CHANGE_PASSWORD_ENDPOINT, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: form.current,
          newPassword: form.next,
        }),
      });

      setStatus({
        type: "success",
        message:
          response?.message ||
          response?.data?.message ||
          "Your password has been updated.",
      });
      setForm({ current: "", next: "", confirm: "" });
    } catch (error) {
      console.error("Change password error:", error);
      setStatus({
        type: "error",
        message: error?.message || "We couldn't change your password. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <SectionCard
        title="Change password"
        description="Use a strong password you don't use on other sites."
        footer={
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-slate-950"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Updating
              </>
            ) : (
              <>
                <LockKeyhole size={16} aria-hidden="true" /> Update password
              </>
            )}
          </button>
        }
      >
        <div className="space-y-5">
          {status && <Banner type={status.type}>{status.message}</Banner>}

          <PasswordField
            id="current-password"
            label="Current password"
            value={form.current}
            onChange={setField("current")}
            autoComplete="current-password"
            placeholder="Enter your current password"
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <PasswordField
              id="new-password"
              label="New password"
              value={form.next}
              onChange={setField("next")}
              autoComplete="new-password"
              placeholder="Create a new password"
              error={sameAsCurrent ? "New password must be different from the current one." : null}
            />
            <PasswordField
              id="confirm-password"
              label="Confirm new password"
              value={form.confirm}
              onChange={setField("confirm")}
              autoComplete="new-password"
              placeholder="Repeat the new password"
              error={mismatch ? "Passwords do not match." : null}
            />
          </div>

          {/* Strength + rules */}
          <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-900/60">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">Password strength</span>
              <span className={`font-semibold ${form.next ? strength.text : "text-slate-400"}`}>
                {form.next ? strength.label : "Not set"}
              </span>
            </div>

            <div className="mb-4 grid grid-cols-4 gap-1.5" aria-hidden="true">
              {PASSWORD_RULES.map((rule, i) => (
                <span
                  key={rule.id}
                  className={`h-1.5 rounded-full transition-colors ${
                    i < score ? strength.bar : "bg-slate-200 dark:bg-slate-700"
                  }`}
                />
              ))}
            </div>

            <ul className="grid gap-2 sm:grid-cols-2">
              {PASSWORD_RULES.map((rule, i) => (
                <li
                  key={rule.id}
                  className={`flex items-center gap-2 text-xs ${
                    passed[i] ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <Check size={14} className={passed[i] ? "" : "opacity-30"} aria-hidden="true" />
                  {rule.label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SectionCard>
    </form>
  );
});

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

function PatientSettings() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("account");

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <PatientSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      <main className="lg:ml-64">
        <PatientTopbar setSidebarOpen={setSidebarOpen} />

        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Header */}
          <header className="mb-6">
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">Settings</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Manage your account, notifications and security.
            </p>
          </header>

          <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
            {/* Section navigation */}
            <nav
              role="tablist"
              aria-label="Settings sections"
              aria-orientation="vertical"
              className="flex gap-1 overflow-x-auto lg:flex-col lg:self-start lg:overflow-visible"
            >
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    id={`tab-${id}`}
                    aria-selected={active}
                    aria-controls={`panel-${id}`}
                    onClick={() => setActiveTab(id)}
                    className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      active
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon size={17} aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Active section */}
            <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
              {activeTab === "account" && <AccountSection user={user} />}
              {activeTab === "notifications" && <NotificationsSection />}
              {activeTab === "security" && <SecuritySection />}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default PatientSettings;