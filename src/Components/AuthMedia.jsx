import { useEffect, useMemo, useState } from "react";
import { CalendarCheck, ShieldCheck, Stethoscope } from "lucide-react";

/* ------------------------------------------------------------------ *
 *  OPTIONAL BACKGROUND VIDEO
 *  1. Download a free hospital / medical video (Pexels or Pixabay).
 *  2. Put it in  public/videos/hospital.mp4  (keep it under ~8 MB).
 *  3. Set VIDEO_SRC = "/videos/hospital.mp4"
 *  Leave it empty and the animated photo slideshow is used instead.
 *  If the video file is missing or fails, the slideshow shows automatically.
 * ------------------------------------------------------------------ */
const VIDEO_SRC = "";

/* ------------------------------------------------------------------ *
 *  SLIDES
 *  FASTEST OPTION: download these images, save them in  public/auth/
 *  (slide-1.jpg ... slide-5.jpg) and change each `src` to "/auth/slide-1.jpg".
 *  Local files load instantly and never depend on an external site.
 *  A slide whose image fails to load is skipped automatically.
 * ------------------------------------------------------------------ */
const SLIDES = [
  {
    src: "https://plus.unsplash.com/premium_photo-1681843129112-f7d11a2f17e3?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    title: "Care that comes to you",
    text: "Book appointments and meet your doctor in just a few clicks.",
  },
  {
    src: "https://images.unsplash.com/photo-1758691461990-03b49d969495?q=80&w=1032&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    title: "Experienced specialists",
    text: "Connect with qualified doctors across every department.",
  },
  {
    src: "https://images.pexels.com/photos/6129507/pexels-photo-6129507.jpeg?auto=compress&cs=tinysrgb&w=900",
    title: "Your health, in one place",
    text: "Appointments, records and prescriptions, always within reach.",
  },
  {
    src: "https://images.pexels.com/photos/6129660/pexels-photo-6129660.jpeg?auto=compress&cs=tinysrgb&w=900",
    title: "Modern, trusted facilities",
    text: "Technology and compassion working together for you.",
  },
  // 5th slide (optional): put your own photo at public/auth/slide-5.jpg
  {
    src: "/auth/slide-5.jpg",
    title: "Compassion at every step",
    text: "A caring team supporting you from check-in to recovery.",
  },
];

const SLIDE_MS = 6500;

function rotate(list, by) {
  const n = by % list.length;
  return [...list.slice(n), ...list.slice(0, n)];
}

function AuthMedia({ variant = "login" }) {
  // Login and Register start on different slides
  const order = useMemo(() => rotate(SLIDES, variant === "register" ? 2 : 0), [variant]);

  const [loaded, setLoaded] = useState(() => new Set());
  const [failed, setFailed] = useState(() => new Set());
  const [index, setIndex] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  // Preload: first slide immediately, the rest right after it, so the panel
  // paints as soon as possible and later slides come straight from cache.
  useEffect(() => {
    let cancelled = false;

    const load = (src) =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          if (!cancelled) setLoaded((p) => new Set(p).add(src));
          resolve();
        };
        img.onerror = () => {
          if (!cancelled) setFailed((p) => new Set(p).add(src));
          resolve();
        };
        img.src = src;
      });

    load(order[0].src).then(() => {
      if (cancelled) return;
      order.slice(1).forEach((s) => load(s.src));
    });

    return () => {
      cancelled = true;
    };
  }, [order]);

  // Only slides that have really loaded take part in the rotation
  const ready = order.filter((s) => loaded.has(s.src) && !failed.has(s.src));
  const active = ready.length ? index % ready.length : 0;
  const current = ready[active];

  // Auto-advance (skipped when the user prefers reduced motion)
  useEffect(() => {
    if (ready.length < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => i + 1), SLIDE_MS);
    return () => window.clearInterval(id);
  }, [ready.length]);

  const useVideo = Boolean(VIDEO_SRC) && !videoFailed;

  return (
    <div className="relative hidden min-w-0 overflow-hidden bg-gradient-to-br from-blue-900 via-slate-900 to-slate-950 lg:block">
      <style>{`
        @keyframes authKenBurns { from { transform: scale(1) } to { transform: scale(1.12) } }
        @keyframes authFloat { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
        @keyframes authFadeUp { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
        @keyframes authEcg { to { stroke-dashoffset: -400 } }
        @keyframes authProgress { from { transform: scaleX(0) } to { transform: scaleX(1) } }
        @keyframes authShow { from { opacity: 0 } to { opacity: 1 } }
        @media (prefers-reduced-motion: reduce) { .auth-anim { animation: none !important } }
      `}</style>

      {/* Slideshow (crossfade + slow zoom). Images render only once loaded. */}
      {ready.map((s, i) => {
        const isActive = i === active;
        return (
          <img
            key={s.src}
            src={s.src}
            alt=""
            aria-hidden="true"
            decoding="async"
            fetchpriority={i === 0 ? "high" : "auto"}
            className={`auth-anim absolute inset-0 h-full w-full object-cover will-change-transform transition-opacity duration-[1400ms] ease-in-out ${
              isActive ? "opacity-100" : "opacity-0"
            }`}
            style={
              isActive
                ? { animation: `authKenBurns ${SLIDE_MS + 2500}ms ease-out forwards` }
                : { transform: "scale(1.12)" }
            }
          />
        );
      })}

      {/* Optional video, fades in over the slideshow once it can play */}
      {useVideo && (
        <video
          src={VIDEO_SRC}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          onCanPlay={() => setVideoReady(true)}
          onError={() => setVideoFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
            videoReady ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Readability overlays */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/20 to-blue-900/30" />
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/30 via-transparent to-transparent" />

      {/* Top-left: appointment card */}
      <div
        className="auth-anim absolute left-6 top-6 w-56"
        style={{ animation: "authFloat 6s ease-in-out infinite" }}
      >
        <div className="rounded-2xl border border-white/20 bg-white/15 p-3 text-white shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 shadow-md shadow-blue-900/40">
              <CalendarCheck size={17} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight">Appointment Review</p>
              <p className="mt-0.5 text-[11px] text-blue-100">09:30am – 10:30am</p>
            </div>
            <span className="relative ml-auto flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
          </div>
        </div>
      </div>

      {/* Right: verified doctors chip (hidden on short screens) */}
      <div
        className="auth-anim absolute right-6 top-[38%] [@media(max-height:700px)]:hidden"
        style={{ animation: "authFloat 7s ease-in-out -2s infinite" }}
      >
        <div className="flex items-center gap-2 rounded-full border border-white/20 bg-white/15 py-1.5 pl-1.5 pr-3.5 text-white shadow-xl backdrop-blur-md">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-blue-700">
            <Stethoscope size={15} />
          </span>
          <span className="text-xs font-semibold">Verified doctors</span>
          <ShieldCheck size={14} className="text-emerald-300" />
        </div>
      </div>

      {/* Bottom: ECG line, caption and slide indicators */}
      <div className="absolute inset-x-0 bottom-0 px-7 pb-7 text-white">
        <svg
          viewBox="0 0 400 40"
          preserveAspectRatio="none"
          className="mb-4 h-8 w-full [@media(max-height:620px)]:hidden"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M0 20 H110 L125 20 L135 4 L148 36 L160 12 L168 20 H400"
            pathLength="400"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
          <path
            className="auth-anim"
            d="M0 20 H110 L125 20 L135 4 L148 36 L160 12 L168 20 H400"
            pathLength="400"
            stroke="#60a5fa"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="90 310"
            vectorEffect="non-scaling-stroke"
            style={{ animation: "authEcg 3.2s linear infinite" }}
          />
        </svg>

        {current && (
          <div
            key={current.src}
            className="auth-anim min-h-[76px]"
            style={{ animation: "authFadeUp 0.8s ease-out both" }}
          >
            <h2 className="text-2xl font-semibold leading-snug tracking-tight">{current.title}</h2>
            <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-white/75">{current.text}</p>
          </div>
        )}

        {ready.length > 1 && (
          <div className="mt-5 flex gap-2" role="tablist" aria-label="Slides">
            {ready.map((s, i) => (
              <button
                key={s.src}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Show slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className="relative h-1 flex-1 overflow-hidden rounded-full bg-white/25 transition hover:bg-white/40"
              >
                {i === active && (
                  <span
                    key={`${s.src}-${index}`}
                    className="auth-anim absolute inset-0 origin-left rounded-full bg-white"
                    style={{ animation: `authProgress ${SLIDE_MS}ms linear forwards` }}
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AuthMedia;