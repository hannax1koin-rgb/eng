/**
 * BOQ Workflow Step - List all BOQs at a specific stage
 * Shows all BOQs in a particular workflow stage with filtering and actions
 */

import React, { useMemo, useState } from "react";
import { useParams, NavLink, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaFilter, FaArrowLeft, FaEdit, FaEye } from "react-icons/fa";

import { getBillOfQuantities } from "../../../api/billOfQuantitieAPI";
import {
  boqWorkflowStages,
  calculateOverrun,
  formatMoney,
  getDaysBadgeClass,
} from "../../../constants/boqWorkflow";
import {
  getDaysInCurrentStage,
  isBoqOverdue,
  getCurrentStage,
  getSpecializationReviewSummary,
  getStageFormConfig,
} from "../../../utils/boqWorkflowUtils";

import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import LoadingSpinner from "../../ui/LoadingSpinner/LoadingSpinner";
import SectionDivider from "../../ui/SectionDivider/SectionDivider";

function FilterCard({ stageKey, boqs, onFilterChange }) {
  const [filters, setFilters] = useState({
    overdue: false,
    searchTerm: "",
  });

  React.useEffect(() => {
    onFilterChange(filters);
  }, [filters, onFilterChange]);

  return (
    <Card className="rounded-2xl p-6 shadow-sm">
      <h3 className="mb-4 flex items-center gap-2 text-lg font-black text-slate-900">
        <FaFilter /> تصفية النتائج
      </h3>

      <div className="space-y-4">
        <div>
          <label className="mb-2 block text-sm font-bold text-slate-700">
            البحث بالاسم أو رقم المقايسة
          </label>
          <input
            type="text"
            placeholder="اكتب اسم المقايسة..."
            value={filters.searchTerm}
            onChange={(e) =>
              setFilters({ ...filters, searchTerm: e.target.value })
            }
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <label className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
          <input
            type="checkbox"
            checked={filters.overdue}
            onChange={(e) =>
              setFilters({ ...filters, overdue: e.target.checked })
            }
            className="h-5 w-5"
          />
          <span className="font-bold text-slate-700">
            عرض المتأخرة فقط (7+ أيام)
          </span>
        </label>
      </div>
    </Card>
  );
}

function BoqRow({ boq, stageKey }) {
  const stage = getCurrentStage(boq);
  const daysInStage = getDaysInCurrentStage(boq);
  const isOverdue = isBoqOverdue(boq);
  const reviewSummary = getSpecializationReviewSummary(boq);
  const value = boq.totalValue || boq.managementValue || 0;

  return (
    <tr
      key={boq._id}
      className={`border-t border-slate-100 ${isOverdue ? "bg-red-50" : "hover:bg-blue-50"}`}
    >
      <td className="p-4">
        <div>
          <p className="font-bold text-slate-900">{boq.boqNumber || boq.name}</p>
          <p className="text-xs text-slate-500">{boq.name}</p>
        </div>
      </td>

      <td className="p-4">
        <p className="text-sm font-bold text-slate-700">
          {boq.project?.name || "—"}
        </p>
      </td>

      <td className="p-4">
        <p className="text-sm text-slate-600">
          {boq.company?.companyName || boq.company?.name || "—"}
        </p>
      </td>

      <td className="p-4">
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${getDaysBadgeClass(daysInStage)}`}>
          {isOverdue ? "⚠️ " : ""}
          {daysInStage} يوم
        </span>
      </td>

      <td className="p-4 text-right text-sm font-bold text-slate-900">
        {formatMoney(value)}
      </td>

      {stageKey === "REVIEWER_REVIEW" && (
        <td className="p-4">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-bold text-green-800">
              {reviewSummary.completed}/{reviewSummary.total}
            </span>
          </div>
        </td>
      )}

      <td className="p-4 text-right">
        <div className="flex items-center justify-end gap-2">
          <NavLink
            to={`/boq-workflow/steps/${stageKey}/${boq._id}`}
            className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"
          >
            <FaEdit className="mr-1 inline" /> تعديل
          </NavLink>
          <NavLink
            to={`/bill-of-quantitie/${boq._id}`}
            className="rounded-lg bg-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-300"
          >
            <FaEye className="mr-1 inline" /> عرض
          </NavLink>
        </div>
      </td>
    </tr>
  );
}

export default function BOQWorkflowStep() {
  const { stageKey } = useParams();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ overdue: false, searchTerm: "" });

  // Get stage info
  const stage = useMemo(
    () => boqWorkflowStages.find((s) => s.key === stageKey),
    [stageKey]
  );
  const stageConfig = getStageFormConfig(stageKey);

  // Fetch BOQs
  const { data: boqsData, isLoading } = useQuery({
    queryKey: ["boqs-list-stage", stageKey],
    queryFn: () =>
      getBillOfQuantities({
        page: 1,
        limit: 500,
        sortBy: "updatedAt",
        sortOrder: "desc",
      }),
  });

  // Filter BOQs for current stage
  const filteredBoqs = useMemo(() => {
    if (!boqsData?.data) return [];

    let boqs = boqsData.data.filter((boq) => {
      const currentStage = getCurrentStage(boq);
      return currentStage?.key === stageKey;
    });

    // Apply filters
    if (filters.overdue) {
      boqs = boqs.filter((boq) => isBoqOverdue(boq));
    }

    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      boqs = boqs.filter(
        (boq) =>
          boq.boqNumber?.toLowerCase().includes(searchLower) ||
          boq.name?.toLowerCase().includes(searchLower)
      );
    }

    return boqs;
  }, [boqsData?.data, stageKey, filters]);

  if (!stage) return <div className="p-4">المرحلة غير موجودة</div>;

  if (stage.isWorkPage === false) {
    return (
      <main dir="rtl" className="min-h-screen bg-slate-50 p-4 md:p-6">
        <div className="mx-auto max-w-3xl">
          <Card className="rounded-2xl p-8 text-center shadow-sm">
            <h1 className="text-2xl font-black text-slate-900">{stage.owner}</h1>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              هذه حالة تسليم داخلية وليست صفحة عمل داخل فرع المقايسات. تابع المقايسة من workflows مكاتب الإدارة.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <NavLink to="/task-workflow">
                <Button variant="primary">فتح workflows المكاتب</Button>
              </NavLink>
              <NavLink to="/boq-workflow">
                <Button variant="secondary">العودة لفرع المقايسات</Button>
              </NavLink>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Back button */}
        <button
          onClick={() => navigate("/boq-workflow")}
          className="mb-6 flex items-center gap-2 rounded-lg bg-slate-700 px-4 py-2 text-white hover:bg-slate-800"
        >
          <FaArrowLeft /> العودة
        </button>

        {/* Stage Header */}
        <Card className="rounded-2xl bg-gradient-to-r from-indigo-50 to-blue-50 p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black text-slate-900">
                {stage.order}. {stage.owner}
              </h1>
              <p className="mt-2 text-slate-600">{stage.description}</p>
              <p className="mt-3 text-sm text-slate-500">
                {stageConfig.title}
              </p>
            </div>
            <div className="rounded-xl bg-white p-6 text-center shadow-sm">
              <p className="text-4xl font-black text-indigo-600">
                {filteredBoqs.length}
              </p>
              <p className="mt-1 text-xs font-bold text-slate-500">
                مقايسة في هذه المرحلة
              </p>
            </div>
          </div>
        </Card>

        {/* Filter Card */}
        <FilterCard
          stageKey={stageKey}
          boqs={filteredBoqs}
          onFilterChange={setFilters}
        />

        {/* Stage Requirements */}
        {stageConfig.requirements && stageConfig.requirements.length > 0 && (
          <Card className="rounded-2xl border-l-4 border-blue-500 bg-blue-50 p-6">
            <h3 className="mb-3 font-black text-blue-900">متطلبات المرحلة</h3>
            <ul className="space-y-2">
              {stageConfig.requirements.map((req) => (
                <li
                  key={req}
                  className="flex items-start gap-2 text-sm text-blue-800"
                >
                  <span className="mt-1 inline-block h-2 w-2 rounded-full bg-blue-600" />
                  {req}
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* BOQs Table */}
        <Card className="overflow-hidden rounded-2xl shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="sticky top-0 bg-slate-100 text-slate-700">
                <tr>
                  <th className="p-4 font-bold">المقايسة</th>
                  <th className="p-4 font-bold">المشروع</th>
                  <th className="p-4 font-bold">الشركة</th>
                  <th className="p-4 font-bold">الأيام</th>
                  <th className="p-4 font-bold">القيمة</th>
                  {stageKey === "REVIEWER_REVIEW" && (
                    <th className="p-4 font-bold">التقدم</th>
                  )}
                  <th className="p-4 font-bold">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr>
                    <td colSpan="7" className="p-8 text-center">
                      <LoadingSpinner />
                    </td>
                  </tr>
                )}

                {!isLoading && filteredBoqs.length === 0 && (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-slate-500">
                      لا توجد مقايسات في هذه المرحلة
                    </td>
                  </tr>
                )}

                {!isLoading &&
                  filteredBoqs.map((boq) => (
                    <BoqRow
                      key={boq._id}
                      boq={boq}
                      stageKey={stageKey}
                    />
                  ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <NavLink to="/bill-of-quantitie/create" className="flex-1 md:flex-initial">
            <Button variant="primary" className="w-full">
              إنشاء مقايسة جديدة
            </Button>
          </NavLink>
          <NavLink to="/boq-workflow" className="flex-1 md:flex-initial">
            <Button variant="secondary" className="w-full">
              العودة للوحة التحكم
            </Button>
          </NavLink>
        </div>
      </div>
    </main>
  );
}
