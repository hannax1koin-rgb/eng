import React from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";

export default function UnderDevelopment() {
  return (
    <section className="flex flex-col h-full">
      <PageTitle title="تحت الدراسة و التطوير" />
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center p-12 bg-amber-50 rounded-2xl border-2 border-amber-200 shadow-sm max-w-lg">
          <span className="text-6xl mb-4 block">⚙️</span>
          <h2 className="text-2xl font-bold text-amber-700 mb-2">تحت الدراسة و التطوير</h2>
          <p className="text-amber-600">هذه الخدمة قيد الدراسة وإعادة التطوير وسيتم إطلاقها قريباً</p>
        </div>
      </div>
    </section>
  );
}
