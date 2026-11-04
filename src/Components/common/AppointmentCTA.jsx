import { ArrowRight, CalendarCheck } from "lucide-react";
import { Link } from "react-router-dom";

function AppointmentCTA() {
  return (
    <section className="px-6 py-20  bg-gray-50 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl">
        <div className="overflow-hidden rounded-2xl bg-blue-600 px-8 py-12 text-white md:px-16">

          <div className="flex flex-col items-center justify-between gap-8 md:flex-row">

            {/* Content */}
            <div className="max-w-2xl">
              <div className="mb-4 flex items-center gap-2">
                <CalendarCheck size={22} />

                <span className="font-medium">
                  BOOK AN APPOINTMENT
                </span>
              </div>

              <h2 className="text-3xl font-bold md:text-4xl">
                Need Medical Assistance?
              </h2>

              <p className="mt-4 leading-7 text-blue-100">
                Schedule an appointment with our experienced
                healthcare specialists and get the care you deserve.
              </p>
            </div>

            {/* Button */}
            <Link
              to="/login"
              className="flex shrink-0 items-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-blue-600 transition hover:bg-blue-50"
            >
              Book Appointment
              <ArrowRight size={18} />
            </Link>

          </div>

        </div>
      </div>
    </section>
  );
}

export default AppointmentCTA;