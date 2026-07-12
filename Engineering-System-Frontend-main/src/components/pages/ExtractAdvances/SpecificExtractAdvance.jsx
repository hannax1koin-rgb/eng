import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { getExtractAdvance, updateExtractAdvanceStep } from "../../../api/extractAdvancesApi";
import Loading from "../../common/Loading/Loading";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import ApprovalChecklist from "./ApprovalChecklist";
import InitialReceiptCommittee from "./InitialReceiptCommittee";
import Can from "../../common/Can/Can";
import { FaBackward } from "react-icons/fa";
import { FaSquareArrowUpRight } from "react-icons/fa6";
import StepActionModal from "../../common/StepActionModal";
import { translateError } from "../../../utils/errorTranslator";

export default function SpecificExtractAdvance() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('details');
  const [showStepModal, setShowStepModal] = useState(false);
  const [stepDirection, setStepDirection] = useState("next");
  const queryClient = useQueryClient();

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ["extractAdvance", id],
    queryFn: async () => {
      const result = await getExtractAdvance(id);
      return result;
    },
    onError: (error) => {
      toast.error("حدث خطاء اثناء جلب المستخلص/السلفة");
      navigate("/extract-advances");
    },
  });

  const extractAdvance = response?.data;

  const stepMutation = useMutation({
    mutationFn: ({ stepName, payload }) => updateExtractAdvanceStep(id, stepName, payload),
    onSuccess: () => {
      toast.success("تم تحديث حالة المستخلص بنجاح");
      queryClient.invalidateQueries({ queryKey: ["extractAdvance", id] });
      refetch();
      setShowStepModal(false);
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const unitIds = Array.isArray(extractAdvance?.organizationalUnit)
    ? extractAdvance.organizationalUnit.map((u) => (typeof u === "string" ? u : u?._id)).filter(Boolean)
    : [];

  const canGoNext = ["REVIEW", "TECHNICAL", "GENERAL"].includes(extractAdvance?.status);
  const canGoPrev = ["TECHNICAL", "GENERAL", "SENT"].includes(extractAdvance?.status);

  if (isLoading) return <Loading />;

  if (!extractAdvance) {
    return (
      <section>
        <PageTitle title="خطأ" />
        <div className="text-center text-red-600">لم يتم العثور على المستخلص</div>
      </section>
    );
  }

  const statusMap = {
    'registered': { label: 'مسجل', color: 'bg-gray-100 text-gray-800' },
    'underReview': { label: 'تحت المراجعة', color: 'bg-yellow-100 text-yellow-800' },
    'sentToBrigade': { label: 'مرسل للكتيبة', color: 'bg-blue-100 text-blue-800' },
    'fulfilled': { label: 'مكتمل', color: 'bg-green-100 text-green-800' },
    'sentToAdmin': { label: 'مرسل للإدارة', color: 'bg-purple-100 text-purple-800' }
  };

  const status = statusMap[extractAdvance.status] || { label: extractAdvance.status, color: 'bg-gray-100 text-gray-800' };

  const downloadFile = (filePath, filename) => {
    if (!filePath) {
      toast.error("الملف غير متاح");
      return;
    }
    const link = document.createElement('a');
    link.href = filePath;
    link.download = filename;
    link.click();
  };

  return (
    <>
      <section>
        <div className="mb-4 flex justify-between items-center">
          <PageTitle title="تفاصيل المستخلص/السلفة" />
          <div className="flex gap-2 items-center">
            {canGoNext && (
              <Can any={[`extractAdvances:step:${extractAdvance.status}`, "extractAdvances:update"]} unitId={unitIds}>
                <Button
                  variant="secondary"
                  icon={<FaSquareArrowUpRight />}
                  disabled={stepMutation.isPending}
                  onClick={() => {
                    setStepDirection("next");
                    setShowStepModal(true);
                  }}
                >
                  رفع المستخلص
                </Button>
              </Can>
            )}
            {canGoPrev && (
              <Can any={[`extractAdvances:step:${extractAdvance.status}`, "extractAdvances:update"]} unitId={unitIds}>
                <Button
                  variant="secondary"
                  icon={<FaBackward />}
                  disabled={stepMutation.isPending}
                  onClick={() => {
                    setStepDirection("prev");
                    setShowStepModal(true);
                  }}
                >
                  استيفاء المستخلص
                </Button>
              </Can>
            )}
            <Button variant="secondary" onClick={() => navigate(-1)}>
              العودة
            </Button>
          </div>
        </div>

        {/* Status Badge */}
        <div className="mb-6 flex items-center gap-3">
          <span className={`text-sm font-bold px-3 py-1 rounded-full ${status.color}`}>
            {status.label}
          </span>
          <span className="text-sm text-gray-600">
            رقم المستخلص: {extractAdvance.paymentNumber}
          </span>
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b">
          <div className="flex gap-4 flex-wrap">
            <button
              onClick={() => setActiveTab('details')}
              className={`px-4 py-2 font-semibold border-b-2 transition ${
                activeTab === 'details'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-600 hover:text-gray-800'
              }`}
            >
              التفاصيل
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              className={`px-4 py-2 font-semibold border-b-2 transition ${
                activeTab === 'documents'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-600 hover:text-gray-800'
              }`}
            >
              المرفقات
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div>
          {/* Details Tab */}
          {activeTab === 'details' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Basic Info */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="font-bold text-lg mb-4 text-gray-800">المعلومات الأساسية</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">رقم اللجنة</p>
                    <p className="font-semibold">{extractAdvance.committeeNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">رقم العقد</p>
                    <p className="font-semibold">{extractAdvance.contractNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">اسم العقد</p>
                    <p className="font-semibold">{extractAdvance.contractName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">اسم المشروع</p>
                    <p className="font-semibold">{extractAdvance.projectName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">اسم الشركة</p>
                    <p className="font-semibold">{extractAdvance.companyName}</p>
                  </div>
                </div>
              </div>

              {/* Financial Info */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="font-bold text-lg mb-4 text-gray-800">المعلومات المالية</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">قيمة العقد</p>
                    <p className="font-semibold text-lg">{extractAdvance.contractValue?.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">السابق صرفه</p>
                    <p className="font-semibold">{extractAdvance.previousDisbursed?.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">قيمة المستخلص</p>
                    <p className="font-semibold">{extractAdvance.extractValue?.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">الخامات المخصمة</p>
                    <p className="font-semibold">{extractAdvance.deductedMaterials?.toFixed(2)}</p>
                  </div>
                  <div className="pt-3 border-t">
                    <p className="text-sm text-gray-600">صافي المستخلص</p>
                    <p className="font-bold text-lg text-primary-600">{extractAdvance.netExtract?.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Extract Type & Details */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="font-bold text-lg mb-4 text-gray-800">نوع المستخلص</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">النوع</p>
                    <p className={`font-semibold px-3 py-1 rounded-full inline-block ${
                      extractAdvance.extractType === 'سلفة' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                    }`}>
                      {extractAdvance.extractType}
                    </p>
                  </div>
                  {extractAdvance.extractType === 'سلفة' && (
                    <>
                      <div>
                        <p className="text-sm text-gray-600">نسبة السلفة</p>
                        <p className="font-semibold">{extractAdvance.advancePercentage}%</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">قيمة السلفة</p>
                        <p className="font-semibold">{extractAdvance.advanceValue?.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">نسبة التنفيذ</p>
                        <p className="font-semibold">{extractAdvance.executionPercentage}%</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Calculated Fields */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="font-bold text-lg mb-4 text-gray-800">الحقول المحسوبة</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">اجمالي المنصرف</p>
                    <p className="font-semibold">{extractAdvance.totalDisbursed?.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">الخامات المتبقية</p>
                    <p className="font-semibold">{extractAdvance.totalRemainingMaterials?.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">صافي المستخلص التالي</p>
                    <p className="font-semibold">{extractAdvance.nextNetExtract?.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">عدد الأيام</p>
                    <p className="font-semibold">{extractAdvance.daysCount || "---"}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Documents Tab */}
          {activeTab === 'documents' && (
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-bold text-lg mb-4 text-gray-800">المرفقات</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { key: 'extractDocument', label: 'المستخلص' },
                  { key: 'materialsCertificate', label: 'شهادة الخامات' },
                  { key: 'initialReceiptCommitteeRequest', label: 'طلب اللجنة' },
                  { key: 'advanceDocument', label: 'السلفة' },
                  { key: 'executionCertificate', label: 'شهادة التنفيذ' },
                ].map(doc => (
                  <div key={doc.key} className="border rounded-lg p-4">
                    <p className="font-semibold text-gray-800 mb-2">{doc.label}</p>
                    {extractAdvance.attachments?.[doc.key] ? (
                      <button
                        onClick={() => downloadFile(extractAdvance.attachments[doc.key], doc.label)}
                        className="px-3 py-2 bg-primary-600 text-white rounded text-sm hover:bg-primary-700 transition"
                      >
                        تحميل الملف
                      </button>
                    ) : (
                      <p className="text-gray-500 text-sm">غير متاح</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Committee Tab */}
          {activeTab === 'committee' && (
            <Can action="extractAdvances:update" unitId={extractAdvance.organizationalUnit}>
              <InitialReceiptCommittee
                extractAdvanceId={id}
                currentData={extractAdvance.initialReceiptCommittee}
                onSuccess={() => refetch()}
              />
            </Can>
          )}

          {/* Checklist Tab */}
          {activeTab === 'checklist' && (
            <Can action="extractAdvances:update" unitId={extractAdvance.organizationalUnit}>
              <ApprovalChecklist
                extractAdvanceId={id}
                currentChecklist={extractAdvance.approvalChecklist}
                onSuccess={() => refetch()}
              />
            </Can>
          )}
        </div>
      </section>
      <StepActionModal
        isOpen={showStepModal}
        onClose={() => setShowStepModal(false)}
        title={stepDirection === "next" ? "رفع المستخلص" : "استيفاء المستخلص"}
        submitLabel={stepDirection === "next" ? "رفع للمرحلة التالية" : "إرجاع للاستيفاء"}
        fileLabel="مرفق المستخلص (اختياري)"
        isSubmitting={stepMutation.isPending}
        onSubmit={(payload) => stepMutation.mutate({ stepName: stepDirection, payload })}
      />
    </>
  );
}
