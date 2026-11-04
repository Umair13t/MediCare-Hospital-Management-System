import {
  HeartPulse,
  ShieldCheck,
  Users,
  Clock3,
  Stethoscope,
  Activity,
  Target,
  Eye,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";

function About() {
  const { darkMode } = useTheme();

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        darkMode
          ? "bg-gray-900 text-white"
          : "bg-white text-gray-900"
      }`}
    >
      {/* <Navbar /> */}

      <section
        className={`relative overflow-hidden ${
          darkMode
            ? "bg-gray-900"
            : "bg-blue-50"
        }`}
      >
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 lg:py-28">

          {/* Content */}
          <div>
            <span className="inline-flex items-center rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
              About MediCare
            </span>

            <h1
              className={`mt-6 text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl ${
                darkMode ? "text-white" : "text-gray-900"
              }`}
            >
              Transforming Healthcare
              <span className="block text-blue-600">
                Through Technology
              </span>
            </h1>

            <p
              className={`mt-6 max-w-xl text-lg leading-8 ${
                darkMode
                  ? "text-gray-300"
                  : "text-gray-600"
              }`}
            >
              MediCare is a modern healthcare management platform
              designed to connect patients, doctors, and healthcare
              services through one simple and reliable digital
              experience.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
              >
                Get In Touch
                <ArrowRight size={18} />
              </Link>

              <Link
                to="/"
                className={`rounded-lg border px-6 py-3 font-semibold transition ${
                  darkMode
                    ? "border-gray-700 text-gray-200 hover:bg-gray-800"
                    : "border-gray-300 text-gray-700 hover:bg-gray-50"
                }`}
              >
                Explore Services
              </Link>
            </div>
          </div>

          {/* Visual Card */}
          <div className="relative">
            <div className="rounded-3xl bg-blue-600 p-1 shadow-2xl">
              <div
                className={`rounded-[22px] p-8 ${
                  darkMode
                    ? "bg-gray-800"
                    : "bg-white"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="rounded-2xl bg-blue-100 p-4">
                    <HeartPulse
                      size={42}
                      className="text-blue-600"
                    />
                  </div>

                  <div>
                    <h3 className="text-xl font-bold">
                      Healthcare Made Simple
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      Better technology. Better care.
                    </p>
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-blue-50 p-5">
                    <Users className="text-blue-600" />
                    <p className="mt-3 text-2xl font-bold text-gray-900">
                      10K+
                    </p>
                    <p className="text-sm text-gray-500">
                      Patients
                    </p>
                  </div>

                  <div className="rounded-xl bg-blue-50 p-5">
                    <Stethoscope className="text-blue-600" />
                    <p className="mt-3 text-2xl font-bold text-gray-900">
                      500+
                    </p>
                    <p className="text-sm text-gray-500">
                      Doctors
                    </p>
                  </div>

                  <div className="rounded-xl bg-blue-50 p-5">
                    <Activity className="text-blue-600" />
                    <p className="mt-3 text-2xl font-bold text-gray-900">
                      50K+
                    </p>
                    <p className="text-sm text-gray-500">
                      Consultations
                    </p>
                  </div>

                  <div className="rounded-xl bg-blue-50 p-5">
                    <Clock3 className="text-blue-600" />
                    <p className="mt-3 text-2xl font-bold text-gray-900">
                      24/7
                    </p>
                    <p className="text-sm text-gray-500">
                      Support
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ================= ABOUT ================= */}
      <section
        className={`py-20 ${
          darkMode ? "bg-gray-800" : "bg-white"
        }`}
      >
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-2">

          <div>
            <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Who We Are
            </span>

            <h2
              className={`mt-3 text-3xl font-bold sm:text-4xl ${
                darkMode ? "text-white" : "text-gray-900"
              }`}
            >
              Building a smarter and more connected healthcare
              experience.
            </h2>

            <p
              className={`mt-6 leading-8 ${
                darkMode
                  ? "text-gray-300"
                  : "text-gray-600"
              }`}
            >
              MediCare was created with a simple idea: healthcare
              should be easier to access, easier to manage, and
              more connected. Traditional healthcare systems can
              often involve complicated processes, long waiting
              times, and disconnected information.
            </p>

            <p
              className={`mt-5 leading-8 ${
                darkMode
                  ? "text-gray-300"
                  : "text-gray-600"
              }`}
            >
              Our platform brings essential healthcare services
              together in one place. Patients can discover doctors,
              explore healthcare services, and manage appointments,
              while healthcare professionals can provide better
              and more organized care.
            </p>

            <div className="mt-8 space-y-4">
              {[
                "Patient-focused digital healthcare",
                "Secure and reliable healthcare management",
                "Simple appointment experience",
                "Modern technology for healthcare professionals",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3"
                >
                  <CheckCircle2
                    size={21}
                    className="shrink-0 text-blue-600"
                  />

                  <span
                    className={
                      darkMode
                        ? "text-gray-200"
                        : "text-gray-700"
                    }
                  >
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Side */}
          <div className="grid gap-5 sm:grid-cols-2">

            <div
              className={`rounded-2xl border p-7 ${
                darkMode
                  ? "border-gray-700 bg-gray-900"
                  : "border-gray-100 bg-blue-50"
              }`}
            >
              <div className="mb-5 inline-flex rounded-xl bg-blue-600 p-3 text-white">
                <Target size={26} />
              </div>

              <h3 className="text-xl font-bold">
                Our Mission
              </h3>

              <p
                className={`mt-3 leading-7 ${
                  darkMode
                    ? "text-gray-400"
                    : "text-gray-600"
                }`}
              >
                To make quality healthcare more accessible,
                efficient, and patient-centered through
                innovative technology.
              </p>
            </div>

            <div
              className={`rounded-2xl border p-7 ${
                darkMode
                  ? "border-gray-700 bg-gray-900"
                  : "border-gray-100 bg-blue-50"
              }`}
            >
              <div className="mb-5 inline-flex rounded-xl bg-blue-600 p-3 text-white">
                <Eye size={26} />
              </div>

              <h3 className="text-xl font-bold">
                Our Vision
              </h3>

              <p
                className={`mt-3 leading-7 ${
                  darkMode
                    ? "text-gray-400"
                    : "text-gray-600"
                }`}
              >
                To build a connected healthcare ecosystem where
                technology helps people receive better care,
                faster and more conveniently.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* ================= WHY MEDICARE ================= */}
      <section
        className={`py-20 ${
          darkMode
            ? "bg-gray-900"
            : "bg-gray-50"
        }`}
      >
        <div className="mx-auto max-w-7xl px-6">

          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Why MediCare
            </span>

            <h2
              className={`mt-3 text-3xl font-bold sm:text-4xl ${
                darkMode ? "text-white" : "text-gray-900"
              }`}
            >
              Designed around people, powered by technology.
            </h2>

            <p
              className={`mt-5 leading-7 ${
                darkMode
                  ? "text-gray-400"
                  : "text-gray-600"
              }`}
            >
              Every part of MediCare is designed to improve the
              healthcare experience for both patients and
              professionals.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">

            {[
              {
                icon: HeartPulse,
                title: "Patient First",
                text: "We put patient needs, comfort, and accessibility at the center of our platform.",
              },
              {
                icon: ShieldCheck,
                title: "Security",
                text: "We focus on building reliable systems designed to protect sensitive healthcare information.",
              },
              {
                icon: Stethoscope,
                title: "Expert Care",
                text: "We connect users with qualified healthcare professionals and meaningful medical services.",
              },
              {
                icon: Activity,
                title: "Innovation",
                text: "We continuously use modern technology to improve the way healthcare is delivered.",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className={`rounded-2xl border p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lg ${
                    darkMode
                      ? "border-gray-700 bg-gray-800"
                      : "border-gray-100 bg-white"
                  }`}
                >
                  <div className="inline-flex rounded-xl bg-blue-100 p-3">
                    <Icon
                      size={26}
                      className="text-blue-600"
                    />
                  </div>

                  <h3 className="mt-5 text-lg font-bold">
                    {item.title}
                  </h3>

                  <p
                    className={`mt-3 text-sm leading-7 ${
                      darkMode
                        ? "text-gray-400"
                        : "text-gray-600"
                    }`}
                  >
                    {item.text}
                  </p>
                </div>
              );
            })}

          </div>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="bg-blue-600">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 px-6 py-16 text-center md:flex-row md:text-left">

          <div>
            <h2 className="text-3xl font-bold text-white">
              Your health deserves better technology.
            </h2>

            <p className="mt-3 max-w-2xl text-blue-100">
              Discover a simpler way to connect with healthcare
              services and professionals through MediCare.
            </p>
          </div>

          <Link
            to="/contact"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-blue-600 transition hover:bg-blue-50"
          >
            Contact Us
            <ArrowRight size={18} />
          </Link>

        </div>
      </section>

      {/* <Footer /> */}
    </div>
  );
}

export default About;