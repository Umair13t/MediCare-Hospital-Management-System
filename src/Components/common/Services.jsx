import {
  Ambulance,
  ClipboardPlus,
  FlaskConical,
  HeartPulse,
  Pill,
  Stethoscope,
} from "lucide-react";

import ServiceCard from "./ServiceCard";

function Services() {
  const services = [
    {
      title: "Emergency Care",
      description: "24/7 emergency medical services for urgent situations.",
      icon: <HeartPulse size={24} />,
    },
    {
      title: "Doctor Consultation",
      description: "Connect with experienced doctors and healthcare specialists.",
      icon: <Stethoscope size={24} />,
    },
    {
      title: "Pharmacy",
      description: "Access prescribed medicines through our hospital pharmacy.",
      icon: <Pill size={24} />,
    },
    {
      title: "Laboratory",
      description: "Modern laboratory services with reliable test results.",
      icon: <FlaskConical size={24} />,
    },
    {
      title: "Ambulance",
      description: "Fast and reliable ambulance services when you need them.",
      icon: <Ambulance size={24} />,
    },
    {
      title: "Medical Records",
      description: "Securely manage and access your medical records.",
      icon: <ClipboardPlus size={24} />,
    },
  ];

  return (
    <section id="services" className="bg-white dark:bg-gray-900 px-6 py-20">
      <div className="mx-auto max-w-7xl">

        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="font-semibold text-blue-600">
            OUR SERVICES
          </p>

          <h2 className="mt-2 text-3xl font-bold text-gray-900 dark:text-white md:text-4xl">
            Complete Healthcare Services
          </h2>

          <p className="mt-4 text-gray-600 dark:text-gray-50">
            Everything you need to manage your healthcare journey
            in one place.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <ServiceCard
              key={service.title}
              title={service.title}
              description={service.description}
              icon={service.icon}
            />
          ))}
        </div>

      </div>
    </section>
  );
}

export default Services;