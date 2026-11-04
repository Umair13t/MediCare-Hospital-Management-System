import {
  HeartPulse,
  Stethoscope,
  CalendarCheck,
  FlaskConical,
  Pill,
  Ambulance,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";

// import Navbar from "../Components/layout/Navbar"
// import Footer from "../Components/layout/Footer"

const services = [
  {
    title: "Emergency Care",
    description:
      "24/7 emergency medical services with experienced healthcare professionals ready to provide immediate care.",
    icon: Ambulance,
  },
  {
    title: "Doctor Consultation",
    description:
      "Connect with qualified doctors and receive professional medical consultation based on your healthcare needs.",
    icon: Stethoscope,
  },
  {
    title: "Cardiology",
    description:
      "Comprehensive heart care including diagnosis, treatment, monitoring, and preventive cardiac services.",
    icon: HeartPulse,
  },
  {
    title: "Laboratory Services",
    description:
      "Reliable laboratory testing and diagnostic services to help doctors make accurate medical decisions.",
    icon: FlaskConical,
  },
  {
    title: "Pharmacy",
    description:
      "Convenient access to prescribed medicines and professional pharmaceutical support.",
    icon: Pill,
  },
  {
    title: "Online Appointments",
    description:
      "Book appointments with specialists quickly and manage your healthcare schedule online.",
    icon: CalendarCheck,
  },
];

function ServicesPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* <Navbar/> */}

      {/* Header */}
      <section className="px-6 py-20 text-center">
        <div className="mx-auto max-w-3xl">

          <p className="font-semibold text-blue-600">
            OUR SERVICES
          </p>

          <h1 className="mt-3 text-4xl font-bold text-gray-900 dark:text-white md:text-5xl">
            Complete Healthcare Services
          </h1>

          <p className="mt-5 leading-7 text-gray-600 dark:text-gray-300">
            We provide a wide range of healthcare services designed
            to make quality medical care accessible, convenient,
            and patient-focused.
          </p>

        </div>
      </section>

      {/* Services */}
      <section className="px-6 pb-20">
        <div className="mx-auto grid max-w-7xl gap-6 sm:grid-cols-2 lg:grid-cols-3">

          {services.map((service) => {
            const Icon = service.icon;

            return (
              <div
                key={service.title}
                className="group rounded-2xl border border-gray-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-gray-700 dark:bg-gray-800"
              >

                {/* Icon */}
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-100 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white dark:bg-blue-900/40 dark:text-blue-400">
                  <Icon size={28} />
                </div>

                {/* Content */}
                <h2 className="mt-6 text-xl font-semibold text-gray-900 dark:text-white">
                  {service.title}
                </h2>

                <p className="mt-3 leading-7 text-gray-600 dark:text-gray-300">
                  {service.description}
                </p>

                {/* <button className="mt-5 font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
                  Learn More →
                </button> */}

              </div>
            );
          })}

        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-20">
        <div className="mx-auto max-w-7xl rounded-2xl bg-blue-600 px-8 py-12 text-center text-white md:px-16">

          <h2 className="text-3xl font-bold">
            Need Medical Assistance?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-blue-100">
            Book an appointment with one of our experienced
            healthcare specialists today.
          </p>

          <button className="mt-7 rounded-lg bg-white px-6 py-3 font-semibold text-blue-600 transition hover:bg-blue-50">
            <Link to="/appointments">
            Book Appointment
            </Link>
          </button>

        </div>
      </section>
 {/* <Footer/> */}
    </div>
  );
}

export default ServicesPage;