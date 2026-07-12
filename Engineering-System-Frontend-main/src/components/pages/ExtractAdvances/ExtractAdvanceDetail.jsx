import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { NavLink, useNavigate, useParams } from "react-router";
import { FaDownload, FaFileAlt, FaMoneyBillWave, FaProjectDiagram } from "react-icons/fa";
import { FiFileText, FiPackage, FiTrendingUp, FiUsers } from "react-icons/fi";
import { HiOutlineClipboardCheck, HiOutlineDocumentText } from "react-icons/hi";
import { MdOutlinePendingActions } from "react-icons/md";
import { getExtractAdvance } from "../../../api/extractAdvancesApi";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import Button from "../../ui/Button/Button";
import ApprovalChecklist from "./ApprovalChecklist";
import InitialReceiptCommittee from "./InitialReceiptCommittee";
import Can from "../../common/Can/Can";
import getFileUrl from "../../../utils/getDownladLink";
import formatCurrency from "../../../utils/formatCurrency";
import formatDate from "../../../utils/formatDate";

const TabButton = ({ active, onClick, icon, label }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-3 font-medium text-sm transition-all duration-200 rounded-t-lg border-b-2 ${
      active
        ? "border-blue-600 text-blue-600 bg-blue-50"
        : "border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300"
    }`}
  >
    <span className="text-base">{icon}</span>
    {label}
  </button>
);

const StatCard = ({ title, value, icon, color = "blue" }) => {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500 mb-1">{title}</p>
          <p className="text-xl font-bold text-gray-900">{value ?? "----"}</p>
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color] || colorClasses.blue}`}>
          <span className="text-xl">{icon}</span>
        </div>
      </div>
    </div>
  );
};

const InfoRow = ({ label, value }) => (
  <div className="flex justify-between items-center py-3 border-b border-gray-100 last:border-0 gap-4">
    <span className="text-sm text-gray-500">{label}</span>
    <span className="text-sm font-semibold text-gray-900 text-left">{value || "----"}</span>
  </div>
);

const SECTION_TABS = [
  { id: "overview", label: "نظرة عامة", icon: FiFileText },
  { id: "financial", label: "البيانات المالية", icon: FaMoneyBillWave },
  { id: "materials", label: "الخامات", icon: FiPackage },
  { id: "documents", label: "المرفقات", icon: HiOutlineDocumentText },
  { id: "workflow", label: "المتابعة", icon: MdOutlinePendingActions },
];

export default function ExtractAdvanceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ["extractAdvance", id],
    queryFn: () => getExtractAdvance(id),
  });

  const extractAdvance = response?.data;

  const statusMap = {
    registered: { label: "مسجل", color: "bg-gray-100 text-gray-800" },
    underReview: { label: "تحت المراجعة", color: "bg-yellow-100 text-yellow-800" },
    sentToBrigade: { label: "مرسل للكتيبة", color: "bg-blue-100 text-blue-800" },
    fulfilled: { label: "مكتمل", color: "bg-green-100 text-green-800" },
    sentToAdmin: { label: "مرسل للإدارة", color: "bg-purple-100 text-purple-800" },
  };

  const status = statusMap[extractAdvance?.status] || {
    label: extractAdvance?.status || "----",
    color: "bg-gray-100 text-gray-800",
  };

  const materials = useMemo(() => extractAdvance?.materials || [], [extractAdvance?.materials]);

  const attachments = [
    { key: "extractDocument", label: "المستخلص" },
    { key: "materialsCertificate", label: "شهادة الخامات" },
    { key: "initialReceiptCommitteeRequest", label: "طلب اللجنة" },
    { key: "advanceDocument", label: "السلفة" },
    { key: "executionCertificate", label: "شهادة التنفيذ" },
  ];

  if (isLoading) return <Loading />;

  if (!extractAdvance) {
    return (
      <section>
        <PageTitle title="خطأ" />
        <div className="text-center text-red-600">لم يتم العثور على المستخلص</div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle title="تفاصيل المستخلص/السلفة" />
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate(-1)}>
            العودة
          </Button>
          <Can action="extractAdvances:update" unitId={extractAdvance.organizationalUnit}>
            <Button onClick={() => navigate(`/extract-advances/edit/${id}`)}>تعديل</Button>
          </Can>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <span className={`text-sm font-bold px-3 py-1 rounded-full ${status.color}`}>{status.label}</span>
          <span className="text-sm text-gray-600">رقم المستخلص: {extractAdvance.paymentNumber || "----"}</span>
          <span className="text-sm text-gray-500">
            تاريخ الاستلام: {extractAdvance.receiptDate ? formatDate(extractAdvance.receiptDate) : "----"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard title="قيمة العقد" value={formatCurrency(extractAdvance.contractValue)} icon={<FaProjectDiagram />} />
          <StatCard title="قيمة المستخلص" value={formatCurrency(extractAdvance.extractValue)} icon={<FaMoneyBillWave />} color="green" />
          <StatCard title="صافي المستخلص" value={formatCurrency(extractAdvance.netExtract)} icon={<FiTrendingUp />} color="purple" />
          <StatCard title="الخامات المخصمة" value={formatCurrency(extractAdvance.deductedMaterials)} icon={<FiPackage />} color="orange" />
        </div>
      </div>

      <div className="border-b">
        <div className="flex flex-wrap gap-2">
          {SECTION_TABS.map((tab) => (
            <TabButton
              key={tab.id}
              active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              icon={<tab.icon />}
              label={tab.label}
            />
          ))}
        </div>
      </div>

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-lg font-bold mb-3">البيانات الأساسية</h3>
            <InfoRow label="رقم اللجنة" value={extractAdvance.committeeNumber} />
            <InfoRow label="رقم العقد" value={extractAdvance.contractNumber} />
            <InfoRow label="اسم العقد" value={extractAdvance.contractName} />
            <InfoRow label="اسم المشروع" value={extractAdvance.projectName} />
            <InfoRow label="اسم الشركة" value={extractAdvance.companyName} />
            <InfoRow label="نوع المستخلص" value={extractAdvance.extractType} />
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-lg font-bold mb-3">الربط مع البيانات ذات الصلة</h3>
            <div className="space-y-3">
              {extractAdvance.project?._id && (
                <NavLink to={`/projects/read/${extractAdvance.project._id}`} className="flex items-center justify-between border rounded-lg p-3 hover:bg-gray-50">
                  <span className="flex items-center gap-2 font-medium text-gray-700"><FaProjectDiagram /> المشروع</span>
                  <span className="text-sm text-blue-600">فتح</span>
                </NavLink>
              )}
              {extractAdvance.contract?._id && (
                <NavLink to={`/contracts/read/${extractAdvance.contract._id}`} className="flex items-center justify-between border rounded-lg p-3 hover:bg-gray-50">
                  <span className="flex items-center gap-2 font-medium text-gray-700"><HiOutlineClipboardCheck /> العقد</span>
                  <span className="text-sm text-blue-600">فتح</span>
                </NavLink>
              )}
              {extractAdvance.company?._id && (
                <NavLink to={`/companies/read/${extractAdvance.company._id}`} className="flex items-center justify-between border rounded-lg p-3 hover:bg-gray-50">
                  <span className="flex items-center gap-2 font-medium text-gray-700"><FiUsers /> الشركة</span>
                  <span className="text-sm text-blue-600">فتح</span>
                </NavLink>
              )}
              {!extractAdvance.project?._id && !extractAdvance.contract?._id && !extractAdvance.company?._id && (
                <div className="text-sm text-gray-500 border rounded-lg p-3">لا توجد معرفات بيانات مرتبطة متاحة.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "financial" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-lg font-bold mb-3">التفاصيل المالية</h3>
            <InfoRow label="قيمة العقد" value={formatCurrency(extractAdvance.contractValue)} />
            <InfoRow label="السابق صرفه" value={formatCurrency(extractAdvance.previousDisbursed)} />
            <InfoRow label="قيمة المستخلص" value={formatCurrency(extractAdvance.extractValue)} />
            <InfoRow label="الخامات المخصمة" value={formatCurrency(extractAdvance.deductedMaterials)} />
            <InfoRow label="صافي المستخلص" value={formatCurrency(extractAdvance.netExtract)} />
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-lg font-bold mb-3">قيم محسوبة</h3>
            <InfoRow label="إجمالي المنصرف" value={formatCurrency(extractAdvance.totalDisbursed)} />
            <InfoRow label="الخامات المتبقية" value={formatCurrency(extractAdvance.totalRemainingMaterials)} />
            <InfoRow label="صافي المستخلص التالي" value={formatCurrency(extractAdvance.nextNetExtract)} />
            <InfoRow label="عدد الأيام" value={extractAdvance.daysCount} />
            {extractAdvance.extractType === "سلفة" && (
              <>
                <InfoRow label="نسبة السلفة" value={`${extractAdvance.advancePercentage || 0}%`} />
                <InfoRow label="قيمة السلفة" value={formatCurrency(extractAdvance.advanceValue)} />
                <InfoRow label="نسبة التنفيذ" value={`${extractAdvance.executionPercentage || 0}%`} />
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === "materials" && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 overflow-x-auto">
          <h3 className="text-lg font-bold mb-3">الخامات المرتبطة</h3>
          {materials.length === 0 ? (
            <div className="text-sm text-gray-500">لا توجد خامات مرتبطة بهذا المستخلص.</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">اسم الخام</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">الكمية</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">القيمة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {materials.map((material, idx) => (
                  <tr key={material._id || idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-700">{material.materialName || material.name || "----"}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{material.quantity ?? "----"}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{formatCurrency(material.value || material.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === "documents" && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="text-lg font-bold mb-3">المرفقات</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {attachments.map((doc) => {
              const file = extractAdvance.attachments?.[doc.key];
              return (
                <div key={doc.key} className="border rounded-lg p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 flex items-center gap-2"><FaFileAlt />{doc.label}</p>
                    <p className="text-xs text-gray-500 mt-1 truncate">{file?.split("/").pop() || "غير متاح"}</p>
                  </div>
                  {file ? (
                    <Button variant="outline" size="sm" onClick={() => window.open(getFileUrl(file), "_blank")} icon={<FaDownload />}>
                      تحميل
                    </Button>
                  ) : (
                    <span className="text-xs text-gray-400">---</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === "workflow" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <Can action="extractAdvances:update" unitId={extractAdvance.organizationalUnit}>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <h3 className="text-lg font-bold mb-3">اللجنة الابتدائية</h3>
              <InitialReceiptCommittee
                extractAdvanceId={id}
                currentData={extractAdvance.initialReceiptCommittee}
                onSuccess={() => refetch()}
              />
            </div>
          </Can>

          <Can action="extractAdvances:update" unitId={extractAdvance.organizationalUnit}>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <h3 className="text-lg font-bold mb-3">قائمة التحقق</h3>
              <ApprovalChecklist
                extractAdvanceId={id}
                currentChecklist={extractAdvance.approvalChecklist}
                onSuccess={() => refetch()}
              />
            </div>
          </Can>
        </div>
      )}
    </section>
  );
}
