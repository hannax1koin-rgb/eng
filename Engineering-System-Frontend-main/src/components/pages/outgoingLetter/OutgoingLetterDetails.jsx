import { useQuery } from "@tanstack/react-query";
import React, { useState } from "react";
import { useNavigate, useParams, NavLink } from "react-router-dom";
import { getOutgoingLetterById } from "../../../api/outgoingLettersAPI";
import Loading from "../../common/Loading/Loading";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import getFileUrl from "../../../utils/getDownladLink";
import { BsDownload } from "react-icons/bs";
import { FiFileText, FiCalendar, FiHash } from "react-icons/fi";
import { BiCategory, BiMessageDetail } from "react-icons/bi";
import { IoIosArrowForward } from "react-icons/io";
import { FaEdit, FaFilePdf, FaFileWord } from "react-icons/fa";
import Can from "../../common/Can/Can";
import Card from "../../ui/Card/Card";
import CardHeader from "../../ui/Card/CardHeader";
import CardBody from "../../ui/Card/CardBody";

// ----------------------------------------------------------------------
// Reusable styled components (identical to incoming version)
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

const DocumentCard = ({ title, fileUrl, onDownload, icon: Icon }) => (
  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
    <div className="flex items-center gap-3 min-w-0 flex-1">
      {Icon ? <Icon className="text-gray-400 text-xl flex-shrink-0" /> : <FiFileText className="text-gray-400 text-xl flex-shrink-0" />}
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate" title={title}>
          {title}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {fileUrl?.split("/").pop()?.slice(-20) || ""}
        </p>
      </div>
    </div>
    <Button variant="outline" size="sm" onClick={onDownload} icon={<BsDownload />} />
  </div>
);

const EmptyState = ({ title }) => (
  <div className="text-center py-8 px-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
    <FiFileText className="text-4xl text-gray-400 mx-auto mb-3" />
    <h6 className="text-lg font-medium text-gray-600 dark:text-gray-400">{title}</h6>
  </div>
);

// ----------------------------------------------------------------------
// Main Component
// ----------------------------------------------------------------------

export default function OutgoingLetterDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("subject"); // "subject" or "files"

  const { data: letter, isLoading, isError } = useQuery({
    queryKey: ["outgoingLetter", id],
    queryFn: () => getOutgoingLetterById(id),
    select: (res) => res.data,
  });

  if (isLoading) return <Loading />;
  if (isError || !letter) {
    toast.error("حدث خطأ أثناء جلب الخطاب الصادر");
    navigate("/outgoing-letters");
    return null;
  }

  // Format date
  const formattedDate = letter.createdAt
    ? new Date(letter.createdAt).toLocaleDateString("ar-EG", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "—";

  // Tabs definition
  const tabs = [
    { id: "subject", label: "الوصف", icon: BiMessageDetail },
    { id: "files", label: "الملفات", icon: FiFileText },
  ];

  // Render subject tab
  const renderSubjectTab = () => (
    <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
      <p className="text-gray-900 dark:text-white text-lg leading-relaxed whitespace-pre-wrap">
        {letter.subject || "—"}
      </p>
    </div>
  );

  // Render files tab
  const renderFilesTab = () => {
    const hasPDF = !!letter.filePDF;
    const hasWord = !!letter.fileWord;

    if (!hasPDF && !hasWord) {
      return <EmptyState title="لا توجد ملفات" />;
    }

    return (
      <div className="space-y-3">
        {hasPDF && (
          <DocumentCard
            title="ملف PDF"
            fileUrl={getFileUrl(letter.filePDF)}
            onDownload={() => window.open(getFileUrl(letter.filePDF), "_blank")}
            icon={FaFilePdf}
          />
        )}
        {hasWord && (
          <DocumentCard
            title="ملف Word"
            fileUrl={getFileUrl(letter.fileWord)}
            onDownload={() => window.open(getFileUrl(letter.fileWord), "_blank")}
            icon={FaFileWord}
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header with back button and title */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <NavLink to="/outgoing-letters">
            <Button variant="ghost" size="sm">
              <IoIosArrowForward size={20} />
            </Button>
          </NavLink>
          <PageTitle
            title="تفاصيل الخطاب الصادر"
            subTitle={`رقم القيد: ${letter.registrationNumber}`}
          />
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">
        {/* Left column – Letter info */}
        <Card className="bg-white dark:bg-gray-800 h-fit">
          <CardHeader>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <FiHash className="text-blue-600" />
              بيانات الخطاب
            </h3>
          </CardHeader>
          <CardBody>
            <InfoRow
              label="رقم القيد"
              value={letter.registrationNumber}
              icon={FiHash}
            />
            <InfoRow
              label="المشروع"
              value={letter.projectId?.name}
              icon={BiCategory}
            />
            <InfoRow
              label="الوصف"
              value={letter.subject}
              icon={BiMessageDetail}
            />
            <InfoRow
              label="تاريخ الإنشاء"
              value={formattedDate}
              icon={FiCalendar}
            />
          </CardBody>
        </Card>

        {/* Right column – Tabs */}
        <div className="space-y-6">
          {/* Tabs Navigation */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-x-auto">
            <div className="flex space-x-2 rtl:space-x-reverse min-w-max px-4">
              {tabs.map((tab) => (
                <TabButton
                  key={tab.id}
                  active={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  icon={tab.icon}
                  label={tab.label}
                />
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            {activeTab === "subject" && renderSubjectTab()}
            {activeTab === "files" && renderFilesTab()}
          </div>
        </div>
      </div>
    </div>
  );
}