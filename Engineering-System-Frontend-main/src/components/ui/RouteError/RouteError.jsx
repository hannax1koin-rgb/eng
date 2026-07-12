import React from "react";
import { Link, useRouteError } from "react-router-dom";

export default function RouteError() {
  const error = useRouteError();
  const message = error?.message || "حدث خطأ غير متوقع أثناء تحميل الصفحة.";

  return (
    <main dir="rtl" className="min-h-screen bg-[#F4F6F9] p-6 text-slate-900">
      <div className="mx-auto max-w-3xl rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-black text-rose-700">حدث خطأ غير متوقع</h1>
        <p className="mt-3 text-sm text-slate-700">{message}</p>
        <div className="mt-5 flex gap-2">
          <Link className="rounded-lg bg-[#1B3A6B] px-4 py-2 text-white" to="/boq-workflow/battalion-registration">العودة لشاشة تسجيل الكتيبة</Link>
          <Link className="rounded-lg bg-slate-700 px-4 py-2 text-white" to="/">الرئيسية</Link>
        </div>
      </div>
    </main>
  );
}
