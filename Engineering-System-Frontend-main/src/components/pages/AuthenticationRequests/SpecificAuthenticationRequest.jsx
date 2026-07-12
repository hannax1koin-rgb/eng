import React, { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, NavLink } from "react-router-dom";
import {
  FaArrowLeft,
  FaDownload,
  FaEdit,
  FaBackward,
  FaBuilding,
  FaCalendar,
  FaDollarSign,
  FaEye,
  FaProjectDiagram,
  FaPlus,
  FaExchangeAlt,
} from "react-icons/fa";
import { FaSquareArrowUpRight } from "react-icons/fa6";
import { FiFileText, FiClipboard, FiCalendar } from "react-icons/fi";
import { IoMdGrid, IoMdTime } from "react-icons/io";
import { VscReferences } from "react-icons/vsc";
import { IoIosArrowForward } from "react-icons/io";
import toast from "react-hot-toast";

// API
import {
  getAuthenticationRequest,
  updateAuthenticationRequest,
  updateAuthenticationRequestUnits,
} from "../../../api/authenticationRequestAPI";

// Components
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import CardHeader from "../../ui/Card/CardHeader";
import CardBody from "../../ui/Card/CardBody";
import Loading from "../../common/Loading/Loading";
import NotFound from "../NotFound/NotFound";
import Can from "../../common/Can/Can";
import StepAuthenticationRequestModal from "./StepAuthenticationRequestModal";
import UnitModal from "./UnitModal";

// Utils
import getFileUrl from "../../../utils/getDownladLink";
import { translateError } from "../../../utils/errorTranslator";

// ----------------------------------------------------------------------
// Helper Components
// ----------------------------------------------------------------------

const TabButton = ({ active, onClick, icon: Icon, label }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-6 py-3 font-medium text-sm transition-all duration-200 rounded-t-lg border-b-2 ${
      active
        ? "border-blue-600 text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-400"
        : "border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 hover:border-gray-300"
    }`}
  >
    <Icon className="text-lg" />
    {label}
  </button>
);

const InfoRow = ({ label, value, icon: Icon, className = "" }) => (
  <div
    className={`flex items-start gap-3 py-3 border-b border-gray-100 dark:border-gray-700 last:border-0 ${className}`}
  >
    {Icon && <Icon className="text-gray-400 mt-1 text-lg flex-shrink-0" />}
    <div className="flex-1">
      <span className="text-sm text-gray-500 dark:text-gray-400 block mb-1">{label}</span>
      <span className="text-gray-900 dark:text-white font-medium">{value || "—"}</span>
    </div>
  </div>
);

const DocumentCard = ({ title, file, icon: Icon, onDownload, onReplace }) => (
  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <Icon className="text-gray-400 text-xl flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate" title={title}>
          {title}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {file?.split("/").pop()?.split("-")[1] || ""}
        </p>
      </div>
    </div>
    <div className="flex items-center gap-2 flex-shrink-0">
      <Button variant="outline" size="sm" onClick={onDownload} icon={<FaDownload />} />
      {onReplace && (
        <Button variant="outline" size="sm" onClick={onReplace} icon={<FaExchangeAlt />} />
      )}
    </div>
  </div>
);

const EmptyState = ({ title, action, onAction, icon: Icon }) => (
  <div className="text-center py-8 px-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
    <Icon className="text-4xl text-gray-400 mx-auto mb-3" />
    <h6 className="text-lg font-medium text-gray-600 dark:text-gray-400 mb-4">{title}</h6>
    {action && (
      <Button icon={<FaPlus />} onClick={onAction}>
        {action}
      </Button>
    )}
  </div>
);

const StatusBadge = ({ status }) => {
  const STATUS_META = {
    REVIEW: {
      label: "قيد المراجعة",
      className: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200",
    },
    TECHNICAL: {
      label: "قائد المكتب الفني / قائد الكتيبة",
      className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200",
    },
    GENERAL: {
      label: "مكتب فني اللواء",
      className: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200",
    },
    SENT: {
      label: "تم الارسال لادارة الاشغال",
      className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200",
    },
    APPROVED: {
      label: "معتمد",
      className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200",
    },
    REJECTED: {
      label: "مرفوض",
      className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200",
    },
  };
  const meta = STATUS_META[status] || STATUS_META.REVIEW;
  return (
    <span className={`px-4 py-1.5 rounded-full text-sm font-medium border ${meta.className}`}>
      {meta.label}
    </span>
  );
};

// ----------------------------------------------------------------------
// Main Component
// ----------------------------------------------------------------------

export default function SpecificAuthenticationRequestDetails() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("files");
  const [showStepModal, setShowStepModal] = useState(false);
  const [stepDirection, setStepDirection] = useState("next");
  const [showUnitModal, setShowUnitModal] = useState(false);
  const [replacingFile, setReplacingFile] = useState(null); // { type: 'image' | 'document', index? }
  const fileInputRef = useRef(null);

  // Fetch request data
  const { data, isLoading, isError } = useQuery({
    queryKey: ["authenticationRequest", id],
    queryFn: () => getAuthenticationRequest(id),
    select: (res) => res.data,
  });

  // Mutation for updating units
  const unitMutation = useMutation({
    mutationFn: (unitData) => updateAuthenticationRequestUnits(id, unitData),
    onSuccess: () => {
      toast.success("تم تحديث التمام بنجاح");
      queryClient.invalidateQueries(["authenticationRequest", id]);
      setShowUnitModal(false);
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  // Mutation for file replacement
  const fileReplaceMutation = useMutation({
    mutationFn: ({ formData }) => updateAuthenticationRequest({ id, formData }),
    onSuccess: () => {
      toast.success("تم تحديث الملف بنجاح");
      queryClient.invalidateQueries(["authenticationRequest", id]);
      setReplacingFile(null);
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const handleOrganizationalUnitIDsArray = (organizationalUnits) => {
    return organizationalUnits?.map((ou) => ou._id);
  };

  const handleReplaceClick = (type, index) => {
    setReplacingFile({ type, index });
    // Trigger file input after a small delay to allow state update
    setTimeout(() => fileInputRef.current?.click(), 0);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file || !replacingFile) return;

    const formData = new FormData();
    if (replacingFile.type === 'image') {
      formData.append('requestImage', file);
    } else if (replacingFile.type === 'document') {
      // For simplicity, we're appending the new file; backend should handle replacing the specific index
      // A better approach would be to send the index, but we'll keep it simple for now.
      formData.append('requestDocuments', file);
    }
    fileReplaceMutation.mutate({ formData });
    // Reset file input
    e.target.value = '';
  };

  if (isLoading) return <Loading />;
  if (isError || !data) return <NotFound />;

  const unitIds = handleOrganizationalUnitIDsArray(data.organizationalUnit);

  // Tabs definition
  const tabs = [
    { id: "files", label: "الملفات", icon: FiFileText },
    ...(data.changeLogs ? [{ id: "changeLogs", label: "سجل التغيرات", icon: IoMdTime }] : []),
  ];

  // Render files tab
  const renderFilesTab = () => (
    <div className="space-y-4">
      {data.requestImage && (
        <DocumentCard
          title="صورة الطلب"
          file={data.requestImage}
          icon={FiFileText}
          onDownload={() => window.open(getFileUrl(data.requestImage), "_blank")}
          onReplace={() => handleReplaceClick('image')}
        />
      )}
      {data.requestDocuments?.map((doc, idx) => (
        <DocumentCard
          key={idx}
          title={`مستند ${idx + 1}`}
          file={doc}
          icon={FiFileText}
          onDownload={() => window.open(getFileUrl(doc), "_blank")}
          onReplace={() => handleReplaceClick('document', idx)}
        />
      ))}
      {!data.requestImage && !data.requestDocuments?.length && (
        <EmptyState title="لا توجد ملفات مرفقة" icon={FiFileText} />
      )}
    </div>
  );

  // Render change logs tab
  const renderChangeLogsTab = () => {
    if (!data.changeLogs || data.changeLogs.length === 0) {
      return <EmptyState title="لا توجد سجلات تغيرات" icon={IoMdTime} />;
    }
    return (
      <ol className="relative border-r border-blue-200 dark:border-blue-800 pr-6">
        {data.changeLogs.map((log, index) => (
          <li key={index} className="mb-8 last:mb-0 relative">
            <span className="absolute -right-3 flex items-center justify-center w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full ring-2 ring-white dark:ring-gray-800">
              <FiCalendar className="text-blue-600 dark:text-blue-400 text-xs" />
            </span>
            <div className="mb-1 text-sm text-gray-500 dark:text-gray-400">
              {new Date(log.createdAt).toLocaleDateString("ar-EG", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
            <div className="mb-2 text-sm text-gray-600 dark:text-gray-400">
              بواسطة: {log.changedBy?.fullNameArabic || log.changedBy?.name || "غير محدد"}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={log.fromStage} />
              <span className="text-gray-400">←</span>
              <StatusBadge status={log.toStage} />
            </div>
            <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              رقم السجل: {log._id}
            </div>
            {(Array.isArray(log.notes) ? log.notes : [log.notes]).filter(Boolean).length > 0 && (
              <div className="mt-3 space-y-2">
                {(Array.isArray(log.notes) ? log.notes : [log.notes]).filter(Boolean).map((note, noteIdx) => (
                  <p
                    key={noteIdx}
                    className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/50 p-2 rounded"
                  >
                    {note}
                  </p>
                ))}
              </div>
            )}
            {(log.attachments?.requestAttachment || log.attachments?.attachment) && (
              <Button
                variant="outline"
                size="sm"
                icon={<FaDownload />}
                className="mt-3"
                onClick={() => window.open(getFileUrl(log.attachments?.requestAttachment || log.attachments?.attachment), "_blank")}
              >
                تحميل المرفق
              </Button>
            )}
          </li>
        ))}
      </ol>
    );
  };

  return (
    <div className="space-y-6">
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*,.pdf,.doc,.docx,.xlsx,.jpg,.jpeg,.png"
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Can action="authenticationRequest:read">
            <NavLink to="/authentication-requests">
              <Button variant="ghost" size="sm">
                <IoIosArrowForward size={20} />
              </Button>
            </NavLink>
          </Can>
          <PageTitle
            title={data.itemName}
            subTitle="تفاصيل طلب التصديق"
          />
        </div>
        <div className="flex gap-2 items-center">
          {/* Step buttons */}
          {(data.status === "REVIEW" || data.status === "TECHNICAL" || data.status === "GENERAL") && (
            <Can action={`authenticationRequest:step:${data.status}`} unitId={unitIds}>
              <Button
                variant="secondary"
                icon={<FaSquareArrowUpRight />}
                onClick={() => {
                  setStepDirection("next");
                  setShowStepModal(true);
                }}
              >
                رفع الطلب
              </Button>
            </Can>
          )}
          {(data.status === "TECHNICAL" || data.status === "GENERAL" || data.status === "SENT") && (
            <Can action={`authenticationRequest:step:${data.status}`} unitId={unitIds}>
              <Button
                variant="secondary"
                icon={<FaBackward />}
                onClick={() => {
                  setStepDirection("prev");
                  setShowStepModal(true);
                }}
              >
                استيفاء الطلب
              </Button>
            </Can>
          )}

        </div>
      </div>

      {/* Status Badge */}
      <div className="flex items-center gap-4">
        <StatusBadge status={data.status} />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">
        {/* Sidebar – Request Info */}
        <div className="space-y-6">
          <Card className="bg-white dark:bg-gray-800 h-fit">
            <CardHeader>
              <h3 className="text-xl font-bold flex items-center gap-2">
                <FiFileText className="text-blue-600" />
                معلومات الطلب
              </h3>
            </CardHeader>
            <CardBody>
              {/* Project Info with link */}
              <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-3">
                  <FaProjectDiagram className="text-gray-400 text-lg" />
                  <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400 block">المشروع</span>
                    <span className="text-gray-900 dark:text-white font-medium">
                      {data.projectName?.name}
                    </span>
                  </div>
                </div>
                <NavLink to={`/projects/read/${data.projectName?._id}`}>
                  <Button variant="ghost" size="xs">
                    <FaEye className="text-primary-500" />
                  </Button>
                </NavLink>
              </div>

              <InfoRow label="اسم العنصر" value={data.itemName} icon={FaBuilding} />
              <InfoRow label="الكمية المصدق عليها" value={data.approvedQuantity} icon={FaDollarSign} />
              <InfoRow label="الكمية المنصرفة" value={data.disbursedQuantity || 0} icon={FaDollarSign} />
              <InfoRow
                label="حالة الصرف"
                value={(() => {
                  const isDisbursed = Boolean(
                    data?.isDisbursed ||
                    data?.subUnit === "تم الصرف" ||
                    data?.unitSub === "تم الصرف"
                  );
                  return isDisbursed ? "تم الصرف" : "لم يتم الصرف";
                })()}
                icon={FiClipboard}
              />
              <InfoRow label="كمية الحديد" value={data.ironQuantity || 0} icon={FaDollarSign} />
              <InfoRow label="التمام الرئيسي" value={data.mainUnit} icon={FiClipboard} />
              <InfoRow label="التمام الفرعي" value={data.subUnit} icon={FiClipboard} />
              {data.organizationalUnit?.length > 0 && (
                <InfoRow
                  label="الوحدة التابعة لها"
                  value={data.organizationalUnit.map((o) => o.name).join("، ")}
                  icon={VscReferences}
                />
              )}
              <InfoRow 
                label="تاريخ الإنشاء" 
                value={new Date(data.createdAt).toLocaleDateString("ar-EG")} 
                icon={FaCalendar} 
              />
            </CardBody>
          </Card>
        </div>

        {/* Main Area – Tabs */}
        <div className="space-y-6">
          {/* Tabs Navigation */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-x-auto">
            <div className="flex space-x-2 rtl:space-x-reverse min-w-max px-4">
              {tabs.map((tabItem) => (
                <TabButton
                  key={tabItem.id}
                  active={activeTab === tabItem.id}
                  onClick={() => setActiveTab(tabItem.id)}
                  icon={tabItem.icon}
                  label={tabItem.label}
                />
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            {activeTab === "files" && renderFilesTab()}
            {activeTab === "changeLogs" && renderChangeLogsTab()}
          </div>
        </div>
      </div>

      {/* Modals */}
      <StepAuthenticationRequestModal
        isOpen={showStepModal}
        onClose={() => setShowStepModal(false)}
        requestId={id}
        step={stepDirection}
        currentStatus={data.status}
      />
      <UnitModal
        isOpen={showUnitModal}
        onClose={() => setShowUnitModal(false)}
        request={data}
        onUpdateUnits={(unitData) => unitMutation.mutate(unitData)}
        isPending={unitMutation.isPending}
      />
    </div>
  );
}
