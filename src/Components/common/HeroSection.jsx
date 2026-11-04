import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  ShieldCheck,
  HeartPulse,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

/* Marketing tag text: edit freely */
const MARKETING_TAG = {
  title: "Free First Consultation",
  sub: "Limited offer · Book online today",
};

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/* ---------- Live weekend calendar (real dates + ticking clock) ---------- */
function useNow(intervalMs = 15000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function WeekendCalendar() {
  const now = useNow();
  const day = now.getDay();
  // On Sunday show the weekend that is happening now; otherwise the upcoming one
  const satOffset = day === 0 ? -1 : 6 - day;
  const days = [0, 1].map(
    (i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + satOffset + i)
  );

  const hours = now.getHours();
  const h12 = hours % 12 || 12;
  const mins = String(now.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";

  return (
    <div className="hs-float absolute -right-4 -top-10 hidden w-56 rounded-2xl border border-gray-100 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-800 sm:block md:-right-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="hs-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            Weekend · Open
          </p>
        </div>
        <p className="text-xs font-bold tabular-nums text-gray-900 dark:text-white">
          {h12}
          <span className="hs-blink">:</span>
          {mins} {ampm}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {days.map((d) => {
          const today = d.toDateString() === now.toDateString();
          return (
            <Link
              key={d.toISOString()}
              to="/appointments"
              className={`rounded-xl px-3 py-2 text-center transition hover:shadow-md ${
                today
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                  : "bg-slate-100 text-gray-800 hover:bg-blue-50 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
              }`}
            >
              <p className={`text-[11px] font-semibold uppercase ${today ? "text-blue-100" : "text-gray-500 dark:text-slate-300"}`}>
                {today ? "Today" : DAY_NAMES[d.getDay()]}
              </p>
              <p className="text-2xl font-extrabold leading-tight">{d.getDate()}</p>
              <p className={`text-[11px] ${today ? "text-blue-100" : "text-gray-500 dark:text-slate-300"}`}>
                {DAY_NAMES[d.getDay()]} · {MONTH_NAMES[d.getMonth()]}
              </p>
            </Link>
          );
        })}
      </div>

      <p className="mt-3 text-center text-[11px] text-gray-500 dark:text-slate-400">
        Weekend slots available
      </p>
    </div>
  );
}

/* ---------- Animated counter (runs once when scrolled into view) ---------- */
function useCountUp(end, duration = 1600) {
  const ref = useRef(null);
  const [value, setValue] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(end);
      return;
    }

    let raf;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        setValue(Math.round(end * (1 - Math.pow(1 - p, 3)))); // easeOutCubic
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [end, duration]);

  return [ref, value];
}

function Stat({ end, suffix = "", label }) {
  const [ref, value] = useCountUp(end);
  return (
    <div ref={ref}>
      <p className="text-2xl font-bold text-gray-900 dark:text-white md:text-3xl">
        {value.toLocaleString()}
        <span className="text-blue-600 dark:text-blue-400">{suffix}</span>
      </p>
      <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

const STATS = [
  { end: 50, suffix: "K+", label: "Patients served" },
  { end: 200, suffix: "+", label: "Expert doctors" },
  { end: 98, suffix: "%", label: "Satisfaction rate" },
];

function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden bg-slate-50 dark:bg-gray-950">
      {/* Scoped animations (no extra dependencies, respects reduced motion) */}
      <style>{`
        @keyframes hs-fade-up { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes hs-fade-left { from { opacity: 0; transform: translateX(32px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes hs-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
        @keyframes hs-blob { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(30px,-20px) scale(1.12); } }
        @keyframes hs-ecg { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
        @keyframes hs-ping { 0% { transform: scale(1); opacity: .6; } 100% { transform: scale(2.4); opacity: 0; } }
        @keyframes hs-shine { to { background-position: 200% center; } }
        @keyframes hs-blink { 0%,100% { opacity: 1; } 50% { opacity: .25; } }
        .hs-blink { animation: hs-blink 1s steps(1) infinite; }
        .hs-up { opacity: 0; animation: hs-fade-up .7s cubic-bezier(.2,.7,.2,1) forwards; }
        .hs-left { opacity: 0; animation: hs-fade-left .9s cubic-bezier(.2,.7,.2,1) .25s forwards; }
        .hs-float { animation: hs-float 6s ease-in-out infinite; }
        .hs-float-slow { animation: hs-float 8s ease-in-out infinite reverse; }
        .hs-blob { animation: hs-blob 14s ease-in-out infinite; }
        .hs-ecg { stroke-dasharray: 35 65; animation: hs-ecg 2.4s linear infinite; }
        .hs-ping { animation: hs-ping 1.8s ease-out infinite; }
        .hs-gradient-text {
          background-image: linear-gradient(90deg, #2563eb, #06b6d4, #2563eb);
          background-size: 200% auto; -webkit-background-clip: text; background-clip: text;
          color: transparent; animation: hs-shine 5s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .hs-up, .hs-left { opacity: 1; animation: none; }
          .hs-float, .hs-float-slow, .hs-blob, .hs-ecg, .hs-ping, .hs-blink, .hs-gradient-text { animation: none; }
        }
      `}</style>

      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 [background-image:linear-gradient(to_right,rgba(100,116,139,.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(100,116,139,.08)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_75%)]"
      />
      <div aria-hidden="true" className="hs-blob pointer-events-none absolute -left-24 top-0 -z-10 h-96 w-96 rounded-full bg-blue-400/30 blur-3xl dark:bg-blue-600/20" />
      <div aria-hidden="true" className="hs-blob pointer-events-none absolute -right-24 bottom-0 -z-10 h-96 w-96 rounded-full bg-cyan-300/30 blur-3xl [animation-delay:-6s] dark:bg-cyan-500/15" />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-12 md:py-16 lg:grid-cols-2 lg:gap-16">
        {/* ---------- Left: copy ---------- */}
        <div>
          <div className="hs-up mb-6 inline-flex items-center gap-2 rounded-full border border-blue-600/20 bg-blue-50 px-4 py-1.5 dark:border-blue-400/20 dark:bg-blue-500/10">
            <ShieldCheck size={14} className="text-blue-600 dark:text-blue-400" />
            <p className="text-xs font-semibold tracking-wide text-blue-700 dark:text-blue-300">
              ACCREDITED HEALTHCARE NETWORK
            </p>
          </div>

          <h1
            className="hs-up text-4xl font-extrabold leading-tight tracking-tight text-gray-900 dark:text-slate-50 md:text-6xl"
            style={{ animationDelay: "100ms" }}
          >
            Better Healthcare,
            <br />
            <span className="hs-gradient-text">Better Life</span>
          </h1>

          <p
            className="hs-up mt-6 max-w-xl text-lg leading-8 text-gray-600 dark:text-slate-300"
            style={{ animationDelay: "200ms" }}
          >
            Manage patients, doctors, appointments and medical records through
            one modern, secure healthcare platform.
          </p>

          <ul
            className="hs-up mt-6 space-y-2 text-sm text-gray-700 dark:text-slate-300"
            style={{ animationDelay: "280ms" }}
          >
            {["Instant online appointment booking", "Secure, centralized medical records", "Trusted specialists across every field"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />
                {t}
              </li>
            ))}
          </ul>

          <div className="hs-up mt-8 flex flex-wrap gap-4" style={{ animationDelay: "360ms" }}>
            <Link
              to="/appointments"
              className="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-600/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              Book Appointment
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </Link>

            <Link
              to="/services"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-7 py-3.5 font-semibold text-gray-700 transition hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <CalendarCheck size={18} />
              Our Services
            </Link>
          </div>

          <div
            className="hs-up mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-gray-200 pt-8 dark:border-slate-800"
            style={{ animationDelay: "460ms" }}
          >
            {STATS.map((s) => (
              <Stat key={s.label} {...s} />
            ))}
          </div>
        </div>

        {/* ---------- Right: animated showcase ---------- */}
        <div className="hs-left relative mx-auto w-full max-w-lg">
          {/* Main card */}
          <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-blue-600 via-blue-600 to-cyan-500 p-8 text-white shadow-2xl shadow-blue-600/30">
            <div aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
            <div aria-hidden="true" className="absolute -bottom-12 -left-8 h-44 w-44 rounded-full bg-white/10" />

            <div className="relative flex items-center gap-3">
              <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                <span aria-hidden="true" className="hs-ping absolute inset-0 rounded-xl bg-white/40" />
                <HeartPulse size={22} className="relative" />
              </span>
              <div>
                <p className="text-sm text-blue-100">Live monitoring</p>
                <p className="font-semibold">Patient Vitals</p>
              </div>
            </div>

            <h2 className="relative mt-8 text-2xl font-bold">Your Health, Our Priority</h2>
            <p className="relative mt-3 leading-7 text-blue-100">
              Connect with healthcare professionals and manage your healthcare
              journey from one place.
            </p>

            {/* ECG line */}
            <div className="relative mt-6 rounded-2xl bg-white/10 p-4 backdrop-blur">
              <div className="mb-1 flex items-end justify-between">
                <span className="text-xs text-blue-100">Heart rate</span>
                <span className="text-lg font-bold">
                  72 <span className="text-xs font-normal text-blue-100">bpm</span>
                </span>
              </div>
              <svg viewBox="0 0 200 80" className="h-16 w-full" fill="none" aria-hidden="true">
                <path d="M0 40H40L50 40L58 10L68 70L78 40H120L130 40L138 20L146 55L154 40H200" stroke="rgba(255,255,255,.25)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path className="hs-ecg" pathLength="100" d="M0 40H40L50 40L58 10L68 70L78 40H120L130 40L138 20L146 55L154 40H200" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>

          {/* Floating: live weekend calendar */}
          <WeekendCalendar />

          {/* Floating: marketing tag */}
          <Link
            to="/appointments"
            className="hs-float-slow group absolute -bottom-8 -left-3 hidden items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3.5 shadow-xl transition-shadow hover:shadow-2xl dark:border-slate-700 dark:bg-slate-800 sm:flex md:-left-8"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-amber-400 to-orange-500 text-white shadow-md shadow-orange-500/30">
              <Sparkles size={20} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{MARKETING_TAG.title}</p>
                <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none text-white">
                  New
                </span>
              </div>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">{MARKETING_TAG.sub}</p>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;