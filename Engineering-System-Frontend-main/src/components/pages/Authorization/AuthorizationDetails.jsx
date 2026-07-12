import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useNavigate, NavLink } from "react-router-dom";
import {
  FaEdit,
  FaBuilding,
  FaDollarSign,
  FaEye,
  FaProjectDiagram,
  FaBalanceScale,
  FaTruck,
  FaUserTie,
  FaFileInvoice,
} from "react-icons/fa";
import { FiFileText, FiCalendar } from "react-icons/fi";
import { IoMdGrid } from "react-icons/io";
import { IoIosArrowForward } from "react-icons/io";
import { BiPackage } from "react-icons/bi";

// API
import { getAuthorization } from "../../../api/authorizationAPI";

// Components
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import CardHeader from "../../ui/Card/CardHeader";
import CardBody from "../../ui/Card/CardBody";
import Loading from "../../common/Loading/Loading";
import NotFound from "../NotFound/NotFound";

// ----------------------------------------------------------------------
// Helper Components
// ----------------------------------------------------------------------

const InfoRow = ({ label, value, icon: Icon, className = "" }) => (
  <div
    className={`flex items-start gap-3 py-3 border-b border-gray-100 dark:border-gray-700 last:border-0 ${className}`}
  >
    {Icon && <Icon className="text-gray-400 mt-1 text-lg flex-shrink-0" />}
    <div className="flex-1">
      <span className="text-sm text-gray-500 dark:text-gray-400 block mb-1">
        {label}
      </span>
      <span className="text-gray-900 dark:text-white font-medium">
        {value || "—"}
      </span>
    </div>
  </div>
);

const StatusBadge = ({ status }) => {
  const STATUS_META = {
    جارية: {
      className:
        "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200",
    },
    منتهية: {
      className:
        "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 border-gray-200",
    },
    ملغاة: {
      className:
        "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200",
    },
  };
  const meta = STATUS_META[status] || STATUS_META.جارية;
  return (
    <span
      className={`px-4 py-1.5 rounded-full text-sm font-medium border ${meta.className}`}
    >
      {status}
    </span>
  );
};

// ----------------------------------------------------------------------
// Helper Functions
// ----------------------------------------------------------------------

const formatDate = (dateString) => {
  if (!dateString) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateString));
};

// ----------------------------------------------------------------------
// Main Component
// ----------------------------------------------------------------------

export default function AuthorizationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Fetch authorization data (populated with procurement)
  const { data: res, isLoading, isError } = useQuery({
    queryKey: ["authorization", id],
    queryFn: () => getAuthorization(id),
    enabled: !!id,
  });

  const auth = res?.data;

  if (isLoading) return <Loading />;
  if (isError || !auth) return <NotFound />;

  // Computed values
  const remaining =
    (auth.authorizedQuantity || 0) - (auth.disbursedQuantity || 0);
  const disbursedPercentage = auth.authorizedQuantity
    ? Math.round((auth.disbursedQuantity / auth.authorizedQuantity) * 100)
    : 0;

  // Build procurement display (same style as project)
  const procurement = auth.supplyOrderNumber;
  let procurementDisplay = "—";

  if (procurement) {
    if (typeof procurement === "object" && procurement._id) {
      // Linked procurement: show name + view button
      procurementDisplay = (
        <div className="flex items-center justify-between w-full">
          <span>{procurement.name || procurement.approvalCode}</span>
          <NavLink to={`/procurements/read/${procurement._id}`}>
            <Button variant="ghost" size="xs">
              <FaEye className="text-primary-500" />
            </Button>
          </NavLink>
        </div>
      );
    } else if (typeof procurement === "string") {
      // Legacy string data
      procurementDisplay = procurement;
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <NavLink to="/authorizations">
            <Button variant="ghost" size="sm">
              <IoIosArrowForward size={20} />
            </Button>
          </NavLink>
          <PageTitle
            title={` ${auth.authorizationNumber}`}
            subTitle="عرض تفاصيل التفويض"
          />
        </div>
      </div>

      {/* Status Badge */}
      <div className="flex items-center gap-4">
        <StatusBadge status={auth.status} />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">
        {/* Sidebar – Quick Info */}
        <div className="space-y-6">
          <Card className="bg-white dark:bg-gray-800 h-fit">
            <CardHeader>
              <h3 className="text-xl font-bold flex items-center gap-2">
                <FiFileText className="text-blue-600" />
                بيانات التفويض
              </h3>
            </CardHeader>
            <CardBody>
              <InfoRow
                label="رقم التفويض"
                value={auth.authorizationNumber}
                icon={FiFileText}
              />
              <InfoRow
                label="رقم أمر التوريد"
                value={procurementDisplay}
                icon={FaFileInvoice}
              />
              <InfoRow
                label="الوحدة الرئيسية"
                value={auth.mainUnit?.name}
                icon={FaBuilding}
              />
              <InfoRow
                label="الوحدة الفرعية"
                value={auth.subUnit?.name}
                icon={FaBuilding}
              />
              <InfoRow
                label="المشروع"
                value={
                  <div className="flex items-center justify-between w-full">
                    <span>{auth.project?.name}</span>
                    <NavLink to={`/projects/read/${auth.project?._id}`}>
                      <Button variant="ghost" size="xs">
                        <FaEye className="text-primary-500" />
                      </Button>
                    </NavLink>
                  </div>
                }
                icon={FaProjectDiagram}
              />
              <InfoRow
                label="نوع الخام"
                value={auth.materialType}
                icon={BiPackage}
              />
              <InfoRow
                label="الكمية المصرح بها"
                value={auth.authorizedQuantity?.toLocaleString("ar-EG")}
                icon={IoMdGrid}
              />
              <InfoRow
                label="المنصرف"
                value={auth.disbursedQuantity?.toLocaleString("ar-EG")}
                icon={IoMdGrid}
              />
              <InfoRow
                label="المتبقي"
                value={remaining.toLocaleString("ar-EG")}
                icon={IoMdGrid}
              />
            </CardBody>
          </Card>
        </div>

        {/* Main Area – Detailed Information */}
        <div className="space-y-6">
          {/* Card: Factory & Transport */}
          <Card className="bg-white dark:bg-gray-800">
            <CardHeader>
              <h3 className="text-xl font-bold flex items-center gap-2">
                <FaTruck className="text-blue-600" />
                بيانات المصنع والنقل
              </h3>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoRow
                  label="اسم المصنع"
                  value={auth.factoryName}
                  icon={FaBuilding}
                />
                <InfoRow
                  label="شركة النقل"
                  value={auth.transportCompany || "—"}
                  icon={FaTruck}
                />
              </div>
            </CardBody>
          </Card>

          {/* Card: Officers & Registration */}
          <Card className="bg-white dark:bg-gray-800">
            <CardHeader>
              <h3 className="text-xl font-bold flex items-center gap-2">
                <FaUserTie className="text-blue-600" />
                الضباط والتسجيل
              </h3>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoRow
                  label="الضباط المسؤولون"
                  value={
                    Array.isArray(auth.responsibleOfficer) &&
                    auth.responsibleOfficer.length > 0
                      ? auth.responsibleOfficer.map(o => typeof o === "object" ? (o.name || o.fullNameArabic || o.fullNameEnglish || "") : o).filter(Boolean).join("، ")
                      : "—"
                  }
                  icon={FaUserTie}
                />
                <InfoRow
                  label="أنشئ بواسطة"
                  value={auth.createdBy?.fullNameArabic}
                  icon={FaUserTie}
                />
                <InfoRow
                  label="تاريخ الإنشاء"
                  value={formatDate(auth.createdAt)}
                  icon={FiCalendar}
                />
                <InfoRow
                  label="آخر تحديث"
                  value={formatDate(auth.updatedAt)}
                  icon={FiCalendar}
                />
              </div>
            </CardBody>
          </Card>

          {/* Card: Quantities & Progress */}
          <Card className="bg-white dark:bg-gray-800">
            <CardHeader>
              <h3 className="text-xl font-bold flex items-center gap-2">
                <IoMdGrid className="text-blue-600" />
                موقف الكميات
              </h3>
            </CardHeader>
            <CardBody>
              {/* Quantity Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-5 text-center border border-blue-100 dark:border-blue-800">
                  <p className="text-sm text-blue-600 dark:text-blue-400 mb-2">
                    كمية التفويض
                  </p>
                  <p className="text-3xl font-bold text-blue-700 dark:text-blue-300">
                    {auth.authorizedQuantity?.toLocaleString("ar-EG")}
                  </p>
                </div>
                <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-5 text-center border border-orange-100 dark:border-orange-800">
                  <p className="text-sm text-orange-600 dark:text-orange-400 mb-2">
                    المنصرف
                  </p>
                  <p className="text-3xl font-bold text-orange-600 dark:text-orange-300">
                    {(auth.disbursedQuantity || 0).toLocaleString("ar-EG")}
                  </p>
                </div>
                <div
                  className={`rounded-lg p-5 text-center border ${
                    remaining > 0
                      ? "bg-green-50 dark:bg-green-900/20 border-green-100 dark:border-green-800"
                      : "bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-800"
                  }`}
                >
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    المتبقي
                  </p>
                  <p
                    className={`text-3xl font-bold ${
                      remaining > 0
                        ? "text-green-700 dark:text-green-300"
                        : "text-red-700 dark:text-red-300"
                    }`}
                  >
                    {remaining.toLocaleString("ar-EG")}
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-6">
                <h4 className="text-base font-semibold mb-4">نسبة الصرف</h4>
                <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
                  <span>تم صرف {disbursedPercentage}%</span>
                  <span>{disbursedPercentage}%</span>
                </div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      disbursedPercentage >= 100 ? "bg-red-500" : "bg-blue-600"
                    }`}
                    style={{ width: `${Math.min(disbursedPercentage, 100)}%` }}
                  />
                </div>
              </div>

              {/* Financial Values (if available) */}
              {(auth.authorizedValue > 0 || auth.disbursedValue > 0) && (
                <div>
                  <h4 className="text-base font-semibold mb-4 flex items-center gap-2">
                    <FaDollarSign className="text-blue-600" />
                    القيم المالية
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <InfoRow
                      label="قيمة التفويض"
                      value={auth.authorizedValue?.toLocaleString("ar-EG")}
                      icon={FaDollarSign}
                    />
                    <InfoRow
                      label="القيمة المنصرفة"
                      value={auth.disbursedValue?.toLocaleString("ar-EG")}
                      icon={FaDollarSign}
                    />
                    <InfoRow
                      label="القيمة المتبقية"
                      value={(
                        (auth.authorizedValue || 0) - (auth.disbursedValue || 0)
                      ).toLocaleString("ar-EG")}
                      icon={FaBalanceScale}
                    />
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}