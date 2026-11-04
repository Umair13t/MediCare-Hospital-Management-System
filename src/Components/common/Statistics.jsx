function Statistics() {
  const stats = [
    {
      number: "10,000+",
      label: "Patients",
    },
    {
      number: "150+",
      label: "Doctors",
    },
    {
      number: "50+",
      label: "Departments",
    },
    {
      number: "98%",
      label: "Patient Satisfaction",
    },
  ];

  return (
    <section className="bg-white dark:bg-gray-900 px-6 py-12">
      
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 md:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-gray-200 p-6 text-center shadow-sm"
          >
            <h3 className="text-3xl font-bold text-blue-600">
              {stat.number}
            </h3>

            <p className="mt-2 text-sm text-gray-600">
              {stat.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Statistics;