import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HiChevronLeft, HiChevronRight, HiPlus, HiTrash, HiPencil } from "react-icons/hi2";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import { getHolidays, createHoliday, deleteHoliday, updateHoliday } from "../../../api/holidayAPI";

const MONTHS = ["يناير", "فبراير", "مارس", "إبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const DAYS = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

function CalendarPage() {
  const queryClient = useQueryClient();
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [showAddModal, setShowAddModal] = useState(false);
  const [editHoliday, setEditHoliday] = useState(null);
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayDesc, setHolidayDesc] = useState("");
  const yearRange = useMemo(() => {
    const y = today.getFullYear();
    return [y - 2, y - 1, y, y + 1, y + 2];
  }, []);

  const { data: holidays, isLoading } = useQuery({
    queryKey: ["holidays", currentYear],
    queryFn: () => getHolidays({ year: currentYear }),
  });

  const holidayDates = useMemo(() => {
    if (!holidays) return new Map();
    const map = new Map();
    for (const h of holidays) {
      const d = new Date(h.date);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      map.set(key, h);
    }
    return map;
  }, [holidays]);

  const createMutation = useMutation({
    mutationFn: createHoliday,
    onSuccess: () => {
      toast.success("تم إضافة الإجازة");
      queryClient.invalidateQueries(["holidays"]);
      setShowAddModal(false);
      setHolidayDate("");
      setHolidayDesc("");
    },
    onError: (err) => toast.error(err.response?.data?.message || "حدث خطأ"),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteHoliday,
    onSuccess: () => {
      toast.success("تم حذف الإجازة");
      queryClient.invalidateQueries(["holidays"]);
    },
    onError: (err) => toast.error(err.response?.data?.message || "حدث خطأ"),
  });

  const prevMonth = () => {
    if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear((y) => y - 1); }
    else setCurrentMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear((y) => y + 1); }
    else setCurrentMonth((m) => m + 1);
  };

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();

  const handleDayClick = (day) => {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const key = `${currentYear}-${currentMonth}-${day}`;
    const existing = holidayDates.get(key);
    if (existing) {
      if (window.confirm(`حذف إجازة "${existing.description || existing.date}"؟`)) {
        deleteMutation.mutate(existing._id);
      }
    } else {
      setHolidayDate(dateStr);
      setHolidayDesc("");
      setShowAddModal(true);
    }
  };

  const isHoliday = (day) => {
    const key = `${currentYear}-${currentMonth}-${day}`;
    return holidayDates.has(key);
  };

  const isFriday = (day) => {
    const date = new Date(currentYear, currentMonth, day);
    return date.getDay() === 5;
  };

  const isSaturday = (day) => {
    const date = new Date(currentYear, currentMonth, day);
    return date.getDay() === 6;
  };

  const isToday = (day) => {
    return day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
  };

  if (isLoading) return <Loading />;

  const days = [];
  for (let i = 0; i < firstDayOfWeek; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  return (
    <section className="space-y-4" dir="rtl">
      <PageTitle title="التقويم" subTitle={`${MONTHS[currentMonth]} ${currentYear}`} />

      <div className="bg-white rounded-xl shadow border border-base-200 p-4">
        {/* Navigation */}
        <div className="flex items-center justify-between mb-4 gap-2">
          <div className="flex items-center gap-1">
            <button onClick={prevMonth} className="p-2 hover:bg-gray-100 rounded-full transition" title="الشهر السابق">
              <HiChevronRight className="size-6 text-gray-600" />
            </button>
            <button onClick={nextMonth} className="p-2 hover:bg-gray-100 rounded-full transition" title="الشهر التالي">
              <HiChevronLeft className="size-6 text-gray-600" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={currentYear}
              onChange={(e) => setCurrentYear(Number(e.target.value))}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm font-bold bg-white focus:ring-2 focus:ring-primary-400 outline-none"
            >
              {yearRange.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <h2 className="text-xl font-bold">{MONTHS[currentMonth]}</h2>
          </div>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {DAYS.map((d) => (
            <div key={d} className="text-center text-sm font-bold text-gray-500 py-2">{d}</div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-1">
          {days.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} />;
            const fri = isFriday(day);
            const sat = isSaturday(day);
            const hol = isHoliday(day);
            const todayFlag = isToday(day);
            return (
              <button
                key={day}
                onClick={() => handleDayClick(day)}
                className={`relative p-3 text-center rounded-lg transition min-h-[60px] ${
                  todayFlag ? "bg-primary-100 border-2 border-primary-500 font-bold" : ""
                } ${
                  hol || fri || sat
                    ? "bg-red-50 text-red-700 hover:bg-red-100"
                    : "hover:bg-gray-100"
                }`}
                title={hol ? "إجازة - اضغط للحذف" : "اضغط لإضافة إجازة"}
              >
                <span className="text-sm">{day}</span>
                {(hol || fri || sat) && (
                  <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-red-500 rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Holidays list */}
      <div className="bg-white rounded-xl shadow border border-base-200 p-4">
        <h3 className="font-bold text-lg mb-3">الإجازات الرسمية</h3>
        {(!holidays || holidays.length === 0) ? (
          <div className="text-center text-gray-500 py-4">لا توجد إجازات مسجلة. اضغط على تاريخ لإضافة إجازة.</div>
        ) : (
          <div className="space-y-2">
            {holidays.map((h) => (
              <div key={h._id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                <div>
                  <span className="font-bold">{new Date(h.date).toLocaleDateString("ar-EG")}</span>
                  {h.description && <span className="mr-2 text-gray-600">- {h.description}</span>}
                </div>
                <button
                  onClick={() => deleteMutation.mutate(h._id)}
                  className="text-red-500 hover:text-red-700 p-1"
                >
                  <HiTrash className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Holiday Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={() => setShowAddModal(false)}>
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-4">إضافة إجازة</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-bold mb-1">التاريخ</label>
                <input type="date" value={holidayDate} readOnly className="w-full p-2 border rounded-lg bg-gray-50" />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">الوصف (اختياري)</label>
                <input
                  type="text"
                  value={holidayDesc}
                  onChange={(e) => setHolidayDesc(e.target.value)}
                  placeholder="سبب الإجازة"
                  className="w-full p-2 border rounded-lg"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => createMutation.mutate({ date: holidayDate, description: holidayDesc })}
                  disabled={createMutation.isPending}
                  className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition"
                >
                  إضافة
                </button>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="bg-gray-200 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default CalendarPage;
