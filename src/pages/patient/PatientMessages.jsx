import {
  MessageCircle,
  Search,
  Send,
  UserRound,
} from "lucide-react";

import { useState } from "react";

import PatientPageLayout from "../../Components/dashboard/PatientPageLayout";

function PatientMessages() {

  const [message, setMessage] = useState("");

  const doctors = [
    {
      id: 1,
      name: "Dr. Ahmed Khan",
      department: "Cardiologist",
      lastMessage: "Please continue your medication.",
      time: "10:30 AM",
      unread: 2,
    },
    {
      id: 2,
      name: "Dr. Sara Ali",
      department: "Neurologist",
      lastMessage: "Your report looks good.",
      time: "Yesterday",
      unread: 0,
    },
    {
      id: 3,
      name: "Dr. Usman Malik",
      department: "Orthopedic Surgeon",
      lastMessage: "See you at your appointment.",
      time: "20 Aug",
      unread: 0,
    },
  ];

  return (
    <PatientPageLayout title="Messages">

      <div className="mb-8">

        <p className="text-sm font-semibold text-blue-600">
          COMMUNICATION
        </p>

        <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
          Messages
        </h1>

        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Communicate with your healthcare providers.
        </p>

      </div>

      {/* Messages Container */}
      <div className="grid overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950 lg:grid-cols-3">

        {/* Doctors List */}
        <div className="border-b border-gray-200 dark:border-gray-800 lg:border-b-0 lg:border-r">

          {/* Search */}
          <div className="border-b border-gray-200 p-4 dark:border-gray-800">

            <div className="flex items-center gap-3 rounded-lg bg-gray-100 px-3 py-2.5 dark:bg-gray-900">

              <Search size={18} className="text-gray-400" />

              <input
                type="text"
                placeholder="Search doctors..."
                className="w-full bg-transparent text-sm text-gray-900 outline-none dark:text-white"
              />

            </div>

          </div>

          {/* Doctors */}
          <div className="divide-y divide-gray-200 dark:divide-gray-800">

            {doctors.map((doctor) => (

              <button
                key={doctor.id}
                className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-gray-50 dark:hover:bg-gray-900"
              >

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  <UserRound size={21} />
                </div>

                <div className="min-w-0 flex-1">

                  <div className="flex justify-between gap-2">

                    <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                      {doctor.name}
                    </h3>

                    <span className="text-xs text-gray-400">
                      {doctor.time}
                    </span>

                  </div>

                  <p className="text-xs text-blue-600">
                    {doctor.department}
                  </p>

                  <p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">
                    {doctor.lastMessage}
                  </p>

                </div>

                {doctor.unread > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                    {doctor.unread}
                  </span>
                )}

              </button>

            ))}

          </div>

        </div>

        {/* Chat */}
        <div className="flex min-h-125 flex-col lg:col-span-2">

          {/* Chat Header */}
          <div className="flex items-center gap-3 border-b border-gray-200 p-5 dark:border-gray-800">

            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              <UserRound size={21} />
            </div>

            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Dr. Ahmed Khan
              </h2>

              <p className="text-xs text-green-600">
                Online
              </p>
            </div>

          </div>

          {/* Chat Messages */}
          <div className="flex-1 space-y-4 p-5">

            <div className="max-w-md rounded-2xl rounded-tl-none bg-gray-100 p-4 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-200">
              Hello Umair, how are you feeling today?
            </div>

            <div className="ml-auto max-w-md rounded-2xl rounded-tr-none bg-blue-600 p-4 text-sm text-white">
              I'm feeling much better, doctor. Thank you.
            </div>

            <div className="max-w-md rounded-2xl rounded-tl-none bg-gray-100 p-4 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-200">
              That's good to hear. Please continue your medication.
            </div>

          </div>

          {/* Message Input */}
          <div className="border-t border-gray-200 p-4 dark:border-gray-800">

            <div className="flex gap-3">

              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />

              <button
                className="flex items-center justify-center rounded-xl bg-blue-600 px-5 text-white transition hover:bg-blue-700"
              >
                <Send size={18} />
              </button>

            </div>

          </div>

        </div>

      </div>

    </PatientPageLayout>
  );
}

export default PatientMessages;