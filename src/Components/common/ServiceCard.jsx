function ServiceCard({ title, description, icon }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white dark:bg-gray-900 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 dark:bg-gray-700 text-blue-600">
        {icon}
      </div>

      <h3 className="text-xl font-semibold text-gray-900 dark:text-blue-600">
        {title}
      </h3>

      <p className="mt-3 leading-6 text-gray-600">
        {description}
      </p>
    </div>
  );
}

export default ServiceCard;