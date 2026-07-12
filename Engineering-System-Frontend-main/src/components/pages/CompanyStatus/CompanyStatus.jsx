import React from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";

export default function CompanyStatus() {
  return (
    <section className="flex flex-col h-full">
      <PageTitle title="موقف الشركات" />
      <div className="flex-1 flex items-center justify-center">
        <p className="text-gray-500 text-lg">قيد الإنشاء</p>
      </div>
    </section>
  );
}
