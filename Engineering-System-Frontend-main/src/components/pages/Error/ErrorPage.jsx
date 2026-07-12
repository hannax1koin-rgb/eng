import React from "react";
import { Link, useRouteError } from "react-router-dom";
import { FiAlertTriangle, FiHome } from "react-icons/fi";

const ErrorPage = () => {
  const error = useRouteError();
  const message = error?.message || error?.statusText || "حدث خطأ غير متوقع";

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4 py-12">
      <div className="max-w-xl w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-3xl p-10 shadow-lg">
        <div className="flex flex-col items-center text-center gap-4">
          <div className="flex items-center justify-center w-20 h-20 rounded-full bg-red-100 dark:bg-red-900 text-red-600">
            <FiAlertTriangle className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-semibold text-gray-900 dark:text-white">حدث خطأ</h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">عذرًا، حدث خطأ أثناء تحميل الصفحة.</p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded-xl p-4 w-full text-left">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">تفاصيل الخطأ:</p>
            <pre className="text-sm text-gray-700 dark:text-gray-200 whitespace-pre-wrap break-words">{message}</pre>
          </div>
          <div className="flex gap-3 mt-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary-600 text-white hover:bg-primary-700"
            >
              <FiHome className="w-4 h-4" /> العودة إلى الصفحة الرئيسية
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ErrorPage;
