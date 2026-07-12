import React, { useState, useEffect, useMemo } from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";
import { HiMagnifyingGlass } from "react-icons/hi2";
import DirectorHomeTab from "./tabs/DirectorHomeTab";
import DirectorPrioritiesTab from "./tabs/DirectorPrioritiesTab";
import DirectorPaymentStatementTab from "./tabs/DirectorPaymentStatementTab";
import DirectorMainDashboardTab from "./tabs/DirectorMainDashboardTab";
import BranchDepartmentMonitoringTab from "./tabs/BranchDepartmentMonitoringTab";
import PerformanceRatesPage from "../PerformanceRates/PerformanceRatesPage";
import { useAuth } from "../../../hooks/useAuth";
import { shouldUseUiPermissionProfile } from "../../../utils/uiPermission.utils";
import { DashboardSearchModal } from "../Home/Home";
import toast from "react-hot-toast";

const tabs = [
  { id: "followup", label: "الصفحة الرئيسية", gold: true },
  { id: "priorities", label: "الأولويات" },
  { id: "payment", label: "بيان الصرف" },
  { id: "home", label: "متابعة المهام والمواقف" },
  { id: "performance", label: "معدلات الأداء" },
  { id: "monitoring", label: "متابعة الأفرع والأقسام" },
];

export default function ManagementDirector() {
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem("directorActiveTab") || "followup");
  const [globalSearchTerm, setGlobalSearchTerm] = useState(() => localStorage.getItem("directorSearchTerm") || "");
  const [searchQuery, setSearchQuery] = useState("");
  const { user, canViewTab } = useAuth();

  const visibleTabs = useMemo(
    () => shouldUseUiPermissionProfile(user)
      ? tabs.filter((tab) => canViewTab("/management-director", tab.id))
      : tabs,
    [canViewTab, user]
  );
  const safeActiveTab = visibleTabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : visibleTabs[0]?.id;
  const isActiveTabVisible = !!safeActiveTab;

  useEffect(() => { localStorage.setItem("directorSearchTerm", globalSearchTerm); }, [globalSearchTerm]);
  useEffect(() => { localStorage.setItem("directorActiveTab", activeTab); }, [activeTab]);
  const [notifications, setNotifications] = useState([
    { id: 1, message: "مستخلص رقم 123 تم الصرف من خارج الأولويات", isRead: false },
  ]);

  const clearNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <section className="flex flex-col h-full relative">
      <div className="mb-4">
        <PageTitle title="لوحة التحكم" />
      </div>

      {/* Fixed Search Box */}
      <div className="mb-6">
        <div className="relative max-w-2xl mx-auto">
          <HiMagnifyingGlass className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 size-6" />
          <input
            type="text"
            placeholder="بحث في وحدتك التنظيمية (عقود، مقايسات، شركات، مشاريع...)"
            value={globalSearchTerm}
            onChange={(e) => {
              const nextValue = e.target.value;
              setGlobalSearchTerm(nextValue);
              if (!nextValue.trim()) {
                setSearchQuery("");
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const nextSearch = globalSearchTerm.trim();
                if (!nextSearch) {
                  toast.error("اكتب قيمة للبحث أولا");
                  return;
                }
                setSearchQuery(nextSearch);
              }
            }}
            className="w-full rounded-2xl border-2 border-amber-300 bg-amber-50 pr-12 pl-4 py-3 text-base outline-none focus:ring-4 focus:ring-amber-200 focus:border-amber-500 shadow-sm transition-all duration-200 text-gray-900 placeholder-gray-500"
            style={{ color: '#1a202c', backgroundColor: '#fffbeb' }}
          />
        </div>
      </div>

      {searchQuery && (
        <div className="mb-6">
          <DashboardSearchModal
            isOpen={Boolean(searchQuery)}
            inline
            searchTerm={searchQuery}
            user={user}
            onClose={() => setSearchQuery("")}
          />
        </div>
      )}

      {/* Top Buttons (Tabs) */}
      <div className="flex flex-wrap gap-2 mb-6 justify-center">
        {visibleTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 min-w-[120px] max-w-[200px] px-4 py-2.5 rounded-xl text-sm font-bold shadow transition-all duration-200 border-2 text-center ${
              safeActiveTab === tab.id
                ? "bg-gradient-to-l from-primary-500 via-primary-600 to-primary-700 text-white border-primary-600"
                : "bg-white text-primary-600 border-primary-200 hover:bg-primary-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 bg-white rounded-xl shadow-sm border border-base-200 p-4 min-h-[500px] overflow-x-auto overflow-y-auto">
        {visibleTabs.length === 0 && (
          <div className="p-8 text-center text-gray-500">لا توجد تبويبات متاحة لهذا المستخدم</div>
        )}
        {isActiveTabVisible && safeActiveTab === "home" && <DirectorMainDashboardTab />}
        {isActiveTabVisible && safeActiveTab === "priorities" && <DirectorPrioritiesTab searchTerm={""} />}
        {isActiveTabVisible && safeActiveTab === "payment" && <DirectorPaymentStatementTab />}
        {isActiveTabVisible && safeActiveTab === "followup" && <DirectorHomeTab searchTerm={""} />}
        {isActiveTabVisible && safeActiveTab === "performance" && <PerformanceRatesPage />}
        {isActiveTabVisible && safeActiveTab === "monitoring" && <BranchDepartmentMonitoringTab />}
      </div>
    </section>
  );
}
