import { LoaderCircle } from "lucide-react";

function LoadingState({ message = "Loading..." }) {
  return (
    <div className="flex min-h-75 flex-col items-center justify-center px-6 text-center">
      <LoaderCircle
        size={42}
        className="animate-spin text-blue-600"
      />

      <p className="mt-4 text-sm font-medium text-gray-600 dark:text-gray-300">
        {message}
      </p>
    </div>
  );
}

export default LoadingState;