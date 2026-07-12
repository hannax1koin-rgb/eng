import React, { useState } from "react";
import { FaChevronDown } from "react-icons/fa6";
import getFileUrl from "../../../utils/getDownladLink";
import { FaCheck, FaDownload, FaFile, FaUser, FaEdit } from "react-icons/fa";
import Button from "../../ui/Button/Button";
import toast from "react-hot-toast";
import Can from "../../common/Can/Can";

export default function ProtocolCard({
  organizationalUnit,
  protocol,
  onUpdate,                // for full protocol edit
  onUpdatePercentage,      // (id, data) => Promise – calls the PATCH endpoint
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [showPercentageForm, setShowPercentageForm] = useState(false);
  const [newPercentage, setNewPercentage] = useState("");
  const [newDate, setNewDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Helper to format date nicely
  const formatDate = (dateString) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    return date.toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Helper to get user name from populated updatedBy
  const getUserName = (updatedBy) => {
    if (!updatedBy) return "غير معروف";
    if (typeof updatedBy === "object" && updatedBy.name) return updatedBy.name;
    return updatedBy.toString().slice(-6); // fallback: last 6 chars of ID
  };

  // Sort history by date descending (newest first)
  const sortedHistory = protocol.executionHistory
    ? [...protocol.executionHistory].sort(
        (a, b) => new Date(b.date) - new Date(a.date)
      )
    : [];

  // Handle percentage update submission
  const handlePercentageSubmit = async (e) => {
    e.preventDefault();
    const percentage = parseFloat(newPercentage);
    if (isNaN(percentage) || percentage < 0 || percentage > 100) {
      toast.error("الرجاء إدخال نسبة صحيحة بين 0 و 100");
      return;
    }
    // Ensure date is always provided – default to today if empty
    const dateToSend = newDate || new Date().toISOString().split('T')[0];
    setIsSubmitting(true);
    try {
      await onUpdatePercentage(protocol._id, {
        currentPercentage: percentage,
        currentDate: dateToSend,
      });
      setShowPercentageForm(false);
      setNewPercentage("");
    } catch (error) {
      toast.error("حدث خطأ أثناء تحديث النسبة");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="my-3 rounded-lg border border-primary-500 bg-primary-50 text-primary-content-50 dark:bg-primary-900 dark:text-primary-content-900">
      {/* Header */}
      <div
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center justify-between p-4 cursor-pointer select-none"
      >
        <div className="flex gap-4 items-center">
          <div className="pe-2 border-e border-primary-500">
            <h6 className="text-lg font-semibold">
              اسم البروتوكول:
              <span className="ms-2 font-normal">{protocol.name}</span>
            </h6>
            <p className="text-sm opacity-80">
              قيمة البروتوكول:
              <span className="ms-2">{protocol.value}</span>
            </p>
          </div>
          <span className="bg-primary-200/40 dark:bg-primary-700/40 px-4 py-1 border border-primary-500 rounded-full text-xs">
            <span className="me-2">نسبة التنفيذ الحالية</span>
            {protocol.currentPercentage ?? 0} %
          </span>
        </div>

        <div className="flex items-center gap-4">
          <Can action={"projects:update:protocol"} unitId={organizationalUnit}>
            <Button
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onUpdate(protocol);
              }}
            >
              تعديل
            </Button>
          </Can>
          <FaChevronDown
            className={`transition-transform duration-300 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>

      {/* Body */}
      <div
        className={`overflow-hidden transition-all duration-300 ${
          isOpen ? "max-h-[2000px] p-4 pt-0" : "max-h-0"
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Protocol file */}
          <div className="rounded-md border border-primary-600 p-3 h-fit col-span-full">
            <h6 className="mb-3 font-semibold border-b border-primary-600 pb-1">
              ملف البروتوكول
            </h6>
            <div className="p-3 rounded-md shadow flex justify-between items-center mb-4">
              <div>
                <Button
                  variant="outline"
                  onClick={() =>
                    window.open(getFileUrl(protocol.file), "_blank")
                  }
                >
                  <FaDownload />
                </Button>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-end">
                  <span className="text-sm font-light">
                    {protocol.file?.split("/").pop()?.split("-")[1] ||
                      "ملف البروتوكول"}
                  </span>
                </div>
                <div>
                  <FaFile size={20} className="text-primary-500" />
                </div>
              </div>
            </div>
          </div>

          {/* Planning Budget */}
          <div className="rounded-md border border-primary-600 p-3 h-fit">
            <h6 className="mb-3 font-semibold border-b border-primary-600 pb-1">
              الموازنة التخطيطية
            </h6>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Info
                label="أعمال عاجلة"
                value={protocol.planningBudget?.urgentWorksPercentage}
                after="%"
              />
              <Info
                label="حوافز"
                value={protocol.planningBudget?.incentivesPercentage}
                after="%"
              />
              <Info
                label="إهلاك عمالة"
                value={protocol.planningBudget?.laborDepreciationPercentage}
                after="%"
              />
              <Info
                label="فائض عام"
                value={protocol.planningBudget?.generalSurplusPercentage}
                after="%"
              />
              <Info
                label="الإجمالي"
                value={protocol.planningBudget?.total}
                className="col-span-full"
                after="%"
              />
            </div>
          </div>

          {/* Cash Flows */}
          <div className="rounded-md border border-primary-600 p-3 h-fit">
            <h6 className="mb-3 font-semibold border-b border-primary-600 pb-1">
              التدفقات المالية
            </h6>
            {protocol.cashFlows?.length ? (
              <div className="flex flex-col gap-2 text-sm">
                {protocol.cashFlows.map((flow, index) => (
                  <div
                    key={index}
                    className="rounded bg-primary-100 text-primary-content-100 p-2 dark:bg-primary-800 dark:text-primary-content-800"
                  >
                    <p>ملاحظة: {flow.notes || "---"}</p>
                    <p>نسبة التنفيذ: {flow.completionPercentage || "---"}%</p>
                    <p>نسبة الصرف: {flow.withdrawalPercentage || "---"}%</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm opacity-70">لا توجد تدفقات مالية</p>
            )}
          </div>

          {/* Payment Orders */}
          <div className="rounded-md border border-primary-600 p-3 h-fit col-span-full">
            <h6 className="mb-3 font-semibold border-b border-primary-600 pb-1">
              أوامر الدفع
            </h6>
            {protocol.paymentOrders?.length ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {protocol.paymentOrders.map((p, index) => (
                  <div
                    key={index}
                    className="rounded bg-primary-100 text-primary-content-100 p-2 dark:bg-primary-800 dark:text-primary-content-800"
                  >
                    <Info label="رقم أمر الدفع" value={p.number} />
                    <Info label="قيمة أمر الدفع" value={p.value} />
                    <Info label="تاريخ أمر الدفع" value={formatDate(p.date)} />
                    <div className="p-2 border rounded my-2 flex items-center justify-between">
                      <span>ملف أمر الدفع</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          window.open(getFileUrl(p.file), "_blank")
                        }
                      >
                        <FaDownload />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm opacity-70">لا توجد أوامر دفع</p>
            )}
          </div>

          {/* Execution History */}
          <div className="rounded-md border border-primary-600 p-3 h-fit col-span-full">
            <div className="flex items-center justify-between mb-3 border-b border-primary-600 pb-1">
              <h6 className="font-semibold">سجل التنفيذ</h6>
              <Can
                action={"projects:update:protocol"}
                unitId={organizationalUnit}
              >
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowPercentageForm((prev) => !prev);
                  }}
                  className="flex items-center gap-1 text-sm"
                >
                  <FaEdit />
                  <span>تحديث النسبة</span>
                </Button>
              </Can>
            </div>

            {/* Inline update form */}
            {showPercentageForm && (
              <form
                onSubmit={handlePercentageSubmit}
                className="mb-4 p-3 bg-primary-100 dark:bg-primary-800 rounded-md border border-primary-400"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm mb-1">
                      النسبة الجديدة (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={newPercentage}
                      onChange={(e) => setNewPercentage(e.target.value)}
                      required
                      className="w-full p-2 rounded border border-primary-300 dark:bg-primary-700 dark:border-primary-500"
                      placeholder="0-100"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">
                      التاريخ (اختياري)
                    </label>
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full p-2 rounded border border-primary-300 dark:bg-primary-700 dark:border-primary-500"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowPercentageForm(false)}
                  >
                    إلغاء
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "جاري التحديث..." : "تحديث"}
                  </Button>
                </div>
              </form>
            )}

            {sortedHistory.length > 0 ? (
              <ol className="relative border-s border-primary-300 ms-4">
                {sortedHistory.map((entry, index) => (
                  <li className="mb-8 ms-6" key={index}>
                    <span className="absolute flex items-center justify-center w-6 h-6 bg-primary-200 text-primary-content-200 rounded-full -start-3 ring-2 ring-primary-50 dark:ring-primary-900">
                      <FaCheck size={12} />
                    </span>
                    <time className="bg-neutral-secondary-medium border border-default-medium text-heading text-xs font-medium px-2 py-0.5 rounded">
                      {formatDate(entry.date)}
                    </time>
                    <div className="mt-3 text-sm space-y-1">
                      <p className="flex items-center gap-2">
                        <span className="font-semibold">نسبة التنفيذ:</span>
                        <span className="bg-primary-200/50 px-2 py-0.5 rounded">
                          {entry.percentage}%
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <FaUser className="text-primary-600" size={14} />
                        <span className="text-gray-600 dark:text-gray-300">
                          {getUserName(entry.updatedBy)}
                        </span>
                      </p>
                      {entry.updatedAt && (
                        <p className="text-xs opacity-60">
                          تم التحديث في: {formatDate(entry.updatedAt)}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm opacity-70">لا توجد سجلات تنفيذ سابقة</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, className, after }) {
  return (
    <div
      className={`flex justify-between bg-primary-100 text-primary-content-100 rounded px-2 py-1 dark:bg-primary-800 dark:text-primary-content-800 ${className}`}
    >
      <span>{label}</span>
      <span className="font-semibold">
        {value !== undefined && value !== null
          ? `${value}${after || ""}`
          : "---"}
      </span>
    </div>
  );
}