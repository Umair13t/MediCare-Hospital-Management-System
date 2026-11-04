
import { useState } from "react";
import { Stethoscope } from "lucide-react";

function DoctorCard({
  name,
  specialization,
  experience,
  available,
  image,
}) {
  const [imageError, setImageError] = useState(false);

  const imageSrc =
    typeof image === "string" && image.trim() !== "" && !imageError
      ? image
      : null;

  return (
    <article className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-gray-700 dark:bg-gray-800">
      <div className="relative h-56 overflow-hidden bg-gradient-to-br from-blue-50 to-slate-100 dark:from-gray-700 dark:to-gray-800">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={name ? `Portrait of ${name}` : "Doctor portrait"}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(event) => {
  console.error("Doctor image failed to load:", imageSrc);
  console.error("Image error:", event.currentTarget.src);
  setImageError(true);
}}
            className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-blue-600 dark:text-blue-300">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-sm dark:bg-gray-700">
              <Stethoscope size={38} strokeWidth={1.5} />
            </div>
            <span className="text-sm font-medium">Doctor profile</span>
          </div>
        )}

        <span
          className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${
            available
              ? "bg-green-100 text-green-700"
              : "bg-gray-100 text-gray-700"
          }`}
        >
          {available ? "Available" : "Unavailable"}
        </span>
      </div>

      <div className="p-5">
        <h3 className="truncate text-lg font-semibold text-gray-900 dark:text-white">
          {name || "Doctor"}
        </h3>

        <p className="mt-2 text-sm font-medium text-blue-600 dark:text-blue-400">
          {specialization || "Specialist"}
        </p>

        {Number.isFinite(Number(experience)) && experience !== "" && experience != null && (
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            {experience} years of experience
          </p>
        )}
      </div>
    </article>
  );
}

export default DoctorCard;
