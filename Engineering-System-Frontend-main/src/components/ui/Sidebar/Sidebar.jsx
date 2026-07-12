import React, { useState, useEffect } from "react";
import {
  HiHome,
  HiBuildingOffice2,
  HiShieldCheck,
  HiClipboardDocumentList,
  HiFolderOpen,
  HiUsers,
  HiCog6Tooth,
  HiChartBar,
  HiMagnifyingGlass,
  HiCalendar,
} from "react-icons/hi2";
import {
  MdEngineering,
  MdBusinessCenter,
  MdOutlineAccountBalance,
  MdDashboard,
} from "react-icons/md";
import {
  PiProjectorScreenChartFill,
  PiBuildingsFill,
} from "react-icons/pi";
import {
  BiLogOut,
  BiChevronDown,
  BiChevronUp,
  BiFile,
  BiPackage,
} from "react-icons/bi";
import { 
  FaFileInvoiceDollar, 
  FaBoxes, 
  FaExchangeAlt, 
  FaUser,
  FaUpload,
  FaBell
} from "react-icons/fa";
import { MdEmail, MdSend } from "react-icons/md";
import { useDispatch, useSelector } from "react-redux";
import { NavLink } from "react-router-dom";
import Button from "../Button/Button";
import { logout } from "../../../features/auth/authSlice";
import { hasAnyPermission } from "../../../utils/permission.utils";
import {
  canViewPage,
  hasUiPermissionProfile,
  shouldUseUiPermissionProfile,
} from "../../../utils/uiPermission.utils";

// ============================================
// MENU CONFIGURATION
// ============================================

const MENU_SECTIONS = {
  HOME: "home",
  BATALION_SYSTEM: "batalion-system",
  MANAGEMENT_SYSTEM: "management-system",
  DATA_ENTRY: "data-entry",
  SETTINGS: "settings",
};

// Helper function to normalize office keys
const normalizeOfficeKey = (officeKey = "") => (officeKey === "supplies" ? "supply" : officeKey);
const OFFICE_SCOPED_ROLES = ["Manager", "Employee"];
const UI_RESTRICTED_ROLES = new Set(["Employee"]);

const isManagementDashboardChild = (child) =>
  child.id?.endsWith("-manager") || child.id?.endsWith("-employee");

const isOfficeAllowedForUser = (node, user) =>
  !OFFICE_SCOPED_ROLES.includes(user?.role) ||
  !node.officeKey ||
  normalizeOfficeKey(user.office) === normalizeOfficeKey(node.officeKey);

// ============================================
// MENU STRUCTURE - NEW ORGANIZATION
// ============================================

const menuStructure = [
  // 1- الرئيسية - الصفحة الرئيسية
  {
    id: "home-main",
    label: "الصفحة الرئيسية",
    icon: <HiHome className="size-5" />,
    path: "/",
    section: MENU_SECTIONS.HOME,
  },
  {
    id: "notifications",
    label: "الإشعارات",
    icon: <FaBell className="size-5" />,
    path: "/notifications",
    section: MENU_SECTIONS.HOME,
  },

  // 2- منظومة الكتائب
  {
    id: "companies",
    label: "الشركات",
    icon: <PiBuildingsFill className="size-5" />,
    path: "/companies",
    section: MENU_SECTIONS.BATALION_SYSTEM,
    permissions: ["companies:read", "companies:update", "companies:delete"],
  },
  {
    id: "projects",
    label: "المشاريع",
    icon: <PiProjectorScreenChartFill className="size-5" />,
    path: "/projects",
    section: MENU_SECTIONS.BATALION_SYSTEM,
    permissions: ["projects:read", "projects:update", "projects:delete"],
  },
  {
    id: "bill-of-quantitie",
    label: "المقايسات",
    icon: <FaFileInvoiceDollar className="size-5" />,
    path: "/bill-of-quantitie",
    section: MENU_SECTIONS.BATALION_SYSTEM,
    permissions: [
      "billOfQuantitie:read",
      "billOfQuantitie:update",
      "billOfQuantitie:delete",
    ],
  },
  {
    id: "contracts",
    label: "العقود",
    icon: <BiFile className="size-5" />,
    path: "/contracts",
    section: MENU_SECTIONS.BATALION_SYSTEM,
    permissions: ["contracts:read", "contracts:update", "contracts:delete"],
  },
  {
    id: "subprocurements",
    label: "طلبات التدبير",
    icon: <BiPackage className="size-5" />,
    path: "/subprocurements",
    section: MENU_SECTIONS.BATALION_SYSTEM,
    permissions: [
      "procurements:read",
      "procurements:update",
      "procurements:delete",
    ],
  },
  {
    id: "procurements",
    label: "أوامر التوريد",
    icon: <BiPackage className="size-5" />,
    path: "/procurements",
    section: MENU_SECTIONS.BATALION_SYSTEM,
    permissions: [
      "procurements:read",
      "procurements:update",
      "procurements:delete",
    ],
  },
  {
    id: "extract-advances",
    label: "المستخلصات",
    icon: <FaFileInvoiceDollar className="size-5" />,
    path: "/extract-advances",
    section: MENU_SECTIONS.BATALION_SYSTEM,
    permissions: [
      "extractAdvances:read",
      "extractAdvances:update",
      "extractAdvances:delete",
    ],
  },
  {
    id: "authentication-requests",
    label: "طلبات التصديق",
    icon: <FaFileInvoiceDollar className="size-5" />,
    path: "/authentication-requests",
    section: MENU_SECTIONS.BATALION_SYSTEM,
    permissions: [
      "authenticationRequests:read",
      "authenticationRequests:update",
      "authenticationRequests:delete",
    ],
  },
  {
    id: "materials",
    label: "الخامات",
    icon: <FaBoxes className="size-5" />,
    section: MENU_SECTIONS.BATALION_SYSTEM,
    isParent: true,
    children: [
      {
        id: "authorizations",
        label: "التفاويض",
        icon: <FaFileInvoiceDollar className="size-5" />,
        path: "/authorizations",
        permissions: [
          "authorizations:read",
          "authorizations:update",
          "authorizations:delete",
        ],
      },
      {
        id: "assign-to-companies",
        label: "تسكين علي الشركات",
        icon: <FaBoxes className="size-5" />,
        path: "/materials/assign-to-companies-page",
        permissions: ["materials:read", "materials:update", "materials:delete"],
      },
      {
        id: "assign-to-contracts",
        label: "تسكين علي العقود",
        icon: <FaBoxes className="size-5" />,
        path: "/materials/assign-to-contracts-page",
        permissions: ["materials:read", "materials:update", "materials:delete"],
      },
      {
        id: "internal-transfer",
        label: "تحويل داخلي",
        icon: <FaExchangeAlt className="size-5" />,
        path: "/materials/internal-transfer-page",
        permissions: ["materials:read", "materials:update", "materials:delete"],
      },
      {
        id: "external-transfer",
        label: "تحويل خارجي",
        icon: <FaExchangeAlt className="size-5" />,
        path: "/materials/external-transfer-page",
        permissions: ["materials:read", "materials:update", "materials:delete"],
      },
    ],
  },
  {
    id: "letters",
    label: "الخطابات",
    icon: <MdEmail className="size-5" />,
    section: MENU_SECTIONS.BATALION_SYSTEM,
    isParent: true,
    children: [
      {
        id: "incoming-letters",
        label: "الخطابات الواردة",
        icon: <MdEmail className="size-5" />,
        path: "/incoming-letters",
      },
      {
        id: "outgoing-letters",
        label: "الخطابات الصادرة",
        icon: <MdSend className="size-5" />,
        path: "/outgoing-letters",
      },
    ],
  },

  // 3- منظومة الإدارة - NEW STRUCTURE
  {
    id: "supply-branch",
    label: "فرع التموين",
    icon: <MdBusinessCenter className="size-5" />,
    section: MENU_SECTIONS.MANAGEMENT_SYSTEM,
    isParent: true,
    badge: "8",
    children: [
      {
        id: "accounting-office",
        label: "مكتب الحسابات",
        icon: <MdOutlineAccountBalance className="size-5" />,
        isParent: true,
        children: [
          //{
            //id: "guarantee-letters-register",
            //label: "تسجيل خطابات الضمان",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/guarantee-letters/register",
          //},
          //{
            //id: "guarantee-letters-claims-tracking",
            //label: "متابعة خروج و دخول المستخلصات",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/guarantee-letters/claims-tracking",
          //},
          //{
            //id: "guarantee-letters-reports",
            //label: "التقارير",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/guarantee-letters/reports",
          //},
          {
            id: "accounting-office-manager",
            label: "صفحة المدير",
            icon: <MdDashboard className="size-5" />,
            path: "/accounting-office/manager-dashboard",
            roles: ["SUPER_ADMIN", "Admin", "Manager"],
            officeKey: "accounts",
          },
          {
            id: "accounting-office-employee",
            label: "صفحة الموظف",
            icon: <MdDashboard className="size-5" />,
            path: "/accounting-office/employee-dashboard",
            roles: ["Employee"],
            officeKey: "accounts",
          },
        ],
      },
      {
        id: "procurement-office",
        label: "مكتب المشتريات",
        icon: <BiPackage className="size-5" />,
        isParent: true,
        children: [
          //{
            //id: "procurement-projects-data",
            //label: "بيانات المشروع",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/procurement-office/projects-details",
          //},
          //{
            //id: "Purchases-Project-Procedures",
            //label: "محضر اجراءات الفتح و البت الفني",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/procurement-office/project-procedures",
          //},
          //{
            //id: "Purchases-Financial-Procedures",
            //label: "محضر اجراءات الفتح والبت المالي",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/procurement-office/financial-procedures",
          //},
          {
            id: "procurement-office-manager",
            label: "صفحة المدير",
            icon: <MdDashboard className="size-5" />,
            path: "/procurement-office/manager-dashboard",
            roles: ["SUPER_ADMIN", "Admin", "Manager"],
            officeKey: "purchasing",
          },
          {
            id: "procurement-office-employee",
            label: "صفحة الموظف",
            icon: <MdDashboard className="size-5" />,
            path: "/procurement-office/employee-dashboard",
            roles: ["Employee"],
            officeKey: "purchasing",
          },
        ],
      },
      {
        id: "contracts-office",
        label: "مكتب العقود",
        icon: <BiFile className="size-5" />,
        isParent: true,
        children: [
          //{
            //id: "contracts-projects-data",
            //label: "بيانات المشروع",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/contracts-office/projects-data",
          //},
          //{
            //id: "contracts-projects-details",
            //label: "استكمال بيانات المشروع",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/contracts-office/projects-details",
          //},
          //{
            //id: "contracts-procedures",
            //label: "الاجراءات",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/contracts-office/procedures",
          //},
          //{
            //id: "contracts-financial-registration",
            //label: "تسجيل بيان المشروع",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/contracts-office/financial-registration",
          //},
          //{
            //id: "contracts-booklet-sales",
            //label: "شراء كراسات",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/contracts-office/booklet-sales",
          //},
          //{
            //id: "contracts-financial-procedures",
            //label: "الاجرائات المالية",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/contracts-office/financial-actions",
          //},
          {
            id: "contracts-office-manager",
            label: "صفحة المدير",
            icon: <MdDashboard className="size-5" />,
            path: "/contracts-office/manager-dashboard",
            roles: ["SUPER_ADMIN", "Admin", "Manager"],
            officeKey: "contracts",
          },
          {
            id: "contracts-office-employee",
            label: "صفحة الموظف",
            icon: <MdDashboard className="size-5" />,
            path: "/contracts-office/employee-dashboard",
            roles: ["Employee"],
            officeKey: "contracts",
          },
        ],
      },
      {
        id: "budget-office",
        label: "مكتب الميزانية",
        icon: <MdOutlineAccountBalance className="size-5" />,
        isParent: true,
        children: [
          //{
            //id: "budget-financial-deductions",
            //label: "تسجيل المخصص المالي",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/budget-office/financial-deductions",
          //},
          //{
            //id: "budget-financial-registration",
            //label: "تسجيل الموقف المالي للمشروعات",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/budget-office/financial-status",
          //},
          //{
            //id: "contract-budget-statement-form",
            //label: "نموذج بيان التعاقد/الموازنة/الصرف",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/budget-office/contract-budget-statement/form",
          //},
          {
            id: "budget-office-manager",
            label: "صفحة المدير",
            icon: <MdDashboard className="size-5" />,
            path: "/budget-office/manager-dashboard",
            roles: ["SUPER_ADMIN", "Admin", "Manager"],
            officeKey: "budget",
          },
          {
            id: "budget-office-employee",
            label: "صفحة الموظف",
            icon: <MdDashboard className="size-5" />,
            path: "/budget-office/employee-dashboard",
            roles: ["Employee"],
            officeKey: "budget",
          },
        ],
      },
      {
        id: "supplies-office",
        label: "مكتب التوريدات",
        icon: <BiPackage className="size-5" />,
        isParent: true,
        children: [
          //{
            //id: "supplies-settlements",
            //label: "متابعة التسويات",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/project-collection-followup/settlements",
          //},
          //{
            //id: "supplies-reports",
            //label: "متابعة التقارير",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/project-collection-followup/reports",
          //},
          //{
            //id: "supplies-project-status",
            //label: "تسجيل الموقف المالي للمشروع",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/project-collection-followup/project-status",
          //},
          //{
            //id: "supplies-orders",
            //label: "بيان بأوامر التوريد المرسلة للفرع المالي",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/project-collection-followup",
          //},
          //{
            //id: "supplies-sales-tax",
            //label: "نموذج ضريبة المبيعات - توريدات",
            //icon: <FaFileInvoiceDollar className="size-5" />,
            //path: "/project-collection-followup/sales-tax",
          //},
          {
            id: "supplies-office-manager",
            label: "صفحة المدير",
            icon: <MdDashboard className="size-5" />,
            path: "/supplies-office/manager-dashboard",
            roles: ["SUPER_ADMIN", "Admin", "Manager"],
            officeKey: "supplies",
          },
          {
            id: "supplies-office-employee",
            label: "صفحة الموظف",
            icon: <MdDashboard className="size-5" />,
            path: "/supplies-office/employee-dashboard",
            roles: ["Employee"],
            officeKey: "supplies",
          },
        ],
      },
      {
        id: "follow-up-office",
        label: "مكتب المتابعة",
        icon: <MdOutlineAccountBalance className="size-5" />,
        isParent: true,
        children: [
          {
            id: "follow-up-office-manager",
            label: "صفحة المدير",
            icon: <MdDashboard className="size-5" />,
            path: "/follow-up-office/manager-dashboard",
            roles: ["SUPER_ADMIN", "Admin", "Manager"],
            officeKey: "follow_up",
          },
          {
            id: "follow-up-office-employee",
            label: "صفحة الموظف",
            icon: <MdDashboard className="size-5" />,
            path: "/follow-up-office/employee-dashboard",
            roles: ["Employee"],
            officeKey: "follow_up",
          },
        ],
      },
      {
        id: "maintenance-office",
        label: "مكتب الصيانة",
        icon: <MdEngineering className="size-5" />,
        isParent: true,
        children: [
          {
            id: "maintenance-reports",
            label: "بيان بالمتوقف تحصيله في قسم الصيانة",
            icon: <FaFileInvoiceDollar className="size-5" />,
            path: "/maintenance-reports",
          },
          {
            id: "maintenance-reports-create",
            label: "إضافة تقرير صيانة",
            icon: <FaFileInvoiceDollar className="size-5" />,
            path: "/maintenance-reports/create",
          },
          //{
            //id: "maintenance-office-manager",
            //label: "صفحة المدير",
            //icon: <MdDashboard className="size-5" />,
            //path: "/maintenance-office/manager-dashboard",
            //roles: ["SUPER_ADMIN", "Admin", "Manager"],
            //officeKey: "maintenance",
          //},
          //{
            //id: "maintenance-office-employee",
            //label: "صفحة الموظف",
            //icon: <MdDashboard className="size-5" />,
            //path: "/maintenance-office/employee-dashboard",
            //roles: ["Employee"],
            //officeKey: "maintenance",
          //},
        ],
      },
      {
        id: "publishing-office",
        label: "مكتب النشر",
        icon: <HiBuildingOffice2 className="size-5" />,
        isParent: true,
        children: [
          {
            id: "publishing-office-manager",
            label: "صفحة المدير",
            icon: <MdDashboard className="size-5" />,
            path: "/publishing-office/manager-dashboard",
            roles: ["SUPER_ADMIN", "Admin", "Manager"],
            officeKey: "publishing",
          },
        ],
      },
    ],
  },
  {
    id: "projects-management",
    label: "فرع المشروعات",
    icon: <PiProjectorScreenChartFill className="size-5" />,
    path: "/projects",
    section: MENU_SECTIONS.MANAGEMENT_SYSTEM,
    permissions: ["management-projects:read", "management-projects:update", "management-projects:delete"],
    uiPermissionKey: "sidebar:projects-management",
  },
  {
    id: "security-branch",
    label: "قسم الامن",
    icon: <HiShieldCheck className="size-5" />,
    path: "/companies",
    section: MENU_SECTIONS.MANAGEMENT_SYSTEM,
    permissions: ["management-companies:read", "management-companies:update", "management-companies:delete"],
    uiPermissionKey: "sidebar:security-branch",
  },
  {
    id: "boq-branch",
    label: "قسم المقايسات",
    icon: <HiClipboardDocumentList className="size-5" />,
    section: MENU_SECTIONS.MANAGEMENT_SYSTEM,
    isParent: true,
    badge: "1",
    children: [
      {
        id: "boq-workflow-system",
        label: "نظام فرع المقايسات الشامل",
        icon: <FaFileInvoiceDollar className="size-5" />,
        path: "/boq-workflow",
        permissions: ["boqBranch:read"],
      },
      {
        id: "boq-branch-office-manager",
        label: "صفحة المدير",
        icon: <MdDashboard className="size-5" />,
        path: "/boq-branch-office/manager-dashboard",
        roles: ["SUPER_ADMIN", "Admin", "Manager"],
        officeKey: "boq_branch",
      },
      {
        id: "boq-branch-office-employee",
        label: "صفحة الموظف",
        icon: <MdDashboard className="size-5" />,
        path: "/boq-branch-office/employee-dashboard",
        roles: ["Employee"],
        officeKey: "boq_branch",
      },
    ],
  },
  {
    id: "supply-support-branch",
    label: "قسم الإمداد",
    icon: <MdEngineering className="size-5" />,
    section: MENU_SECTIONS.MANAGEMENT_SYSTEM,
    isParent: true,
    badge: "0",
    showWhenEmpty: true,
    path: "/supply-support-branch",
    children: [],
  },
  {
    id: "committees-branch",
    label: "قسم اللجان",
    icon: <HiUsers className="size-5" />,
    section: MENU_SECTIONS.MANAGEMENT_SYSTEM,
    isParent: true,
    badge: "0",
    showWhenEmpty: true,
    path: "/committees-branch",
    children: [],
  },

  // 4- إدخال البيانات (الربط)
  {
    id: "bulk-import",
    label: "استرداد من إكسيل",
    icon: <FaUpload className="size-5" />,
    path: "/bulk-import",
    section: MENU_SECTIONS.DATA_ENTRY,
    permissions: ["bulkImport:read"],
  },
  {
    id: "data-transfer-new",
    label: "الإرسال والاستقبال",
    icon: <FaExchangeAlt className="size-5" />,
    path: "/data-transfer-new",
    section: MENU_SECTIONS.DATA_ENTRY,
    permissions: ["dataTransfer:read"],
  },
  {
    id: "pull-from-central",
    label: "تحديث تمام الصرف",
    icon: <MdSend className="size-5" />,
    path: "/pull-from-central",
    section: MENU_SECTIONS.DATA_ENTRY,
    permissions: ["centralFetch:read"],
  },

  // 5- الإعدادات
  {
    id: "users",
    label: "المستخدمين",
    icon: <FaUser className="size-5" />,
    path: "/users",
    section: MENU_SECTIONS.SETTINGS,
    permissions: ["users:read", "users:update", "users:delete"],
  },
  {
    id: "permission-groups",
    label: "صلاحيات المستخدمين",
    icon: <HiShieldCheck className="size-5" />,
    path: "/permission-groups",
    section: MENU_SECTIONS.SETTINGS,
    permissions: ["users:read", "users:update"], // Require users mgmt permissions
  },
  {
    id: "task-workflow",
    label: "سير العمل",
    icon: <PiProjectorScreenChartFill className="size-5" />,
    path: "/task-workflow",
    section: MENU_SECTIONS.SETTINGS,
    roles: ["SUPER_ADMIN", "Admin"],
  },
  {
    id: "calendar",
    label: "التقويم",
    icon: <HiCalendar className="size-5" />,
    path: "/calendar",
    section: MENU_SECTIONS.SETTINGS,
  },
  {
    id: "performance-rate-settings",
    label: "إعدادات معدلات الأداء",
    icon: <HiCog6Tooth className="size-5" />,
    path: "/performance-rate-settings",
    section: MENU_SECTIONS.SETTINGS,
    roles: ["SUPER_ADMIN", "Admin"],
  },
  {
    id: "office-settings",
    label: "إعداد المكاتب",
    icon: <HiBuildingOffice2 className="size-5" />,
    path: "/office-settings",
    section: MENU_SECTIONS.SETTINGS,
    roles: ["SUPER_ADMIN", "Admin"],
  },
  {
    id: "organization-units",
    label: "الوحدات التنظيمية",
    icon: <HiBuildingOffice2 className="size-5" />,
    path: "/organization-units",
    section: MENU_SECTIONS.SETTINGS,
    permissions: ["organization-units:read"],
  },
  {
    id: "attachment-edit-mode",
    label: "وضع التعديل للمرفقات",
    icon: <BiFile className="size-5" />,
    path: "/document-attachment-config",
    section: MENU_SECTIONS.SETTINGS,
    roles: ["SUPER_ADMIN"],
  },
  {
    id: "super-admin-edit-mode",
    label: "وضع التعديل الذكي",
    icon: <MdDashboard className="size-5" />,
    path: "/super-admin-edit-mode",
    section: MENU_SECTIONS.SETTINGS,
    roles: ["SUPER_ADMIN"],
  },
  {
    id: "signatures",
    label: "التوقيعات",
    icon: <BiFile className="size-5" />,
    path: "/signatures",
    section: MENU_SECTIONS.SETTINGS,
  },
];

// ============================================
// SEARCH COMPONENT
// ============================================

const SidebarSearch = ({ isOpen, onSearch }) => {
  const [searchTerm, setSearchTerm] = useState("");

  const handleChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    onSearch(value);
  };

  if (!isOpen) return null;

  return (
    <div className="px-3 mb-4">
      <div className="relative">
        <HiMagnifyingGlass className="absolute right-3 top-1/2 transform -translate-y-1/2 text-primary-400 size-4" />
        <input
          type="text"
          placeholder="بحث..."
          value={searchTerm}
          onChange={handleChange}
          className="
            w-full
            rounded-xl
            border
            border-primary-100
            bg-primary-50
            pr-9
            pl-3
            py-2
            text-sm
            outline-none
            focus:ring-2
            focus:ring-primary-400
            focus:border-transparent
            transition-all
            duration-200
          "
        />
      </div>
    </div>
  );
};

// ============================================
// COLLAPSIBLE SECTION HEADER COMPONENT
// ============================================

const CollapsibleSection = ({ title, isOpen, isSidebarOpen, children, onToggle }) => {
  if (!children) return null;

  if (!isSidebarOpen) {
    return (
      <div className="flex flex-col items-center">
        <button
          onClick={onToggle}
          className="w-8 h-8 rounded-lg hover:bg-primary-50 flex items-center justify-center transition-all duration-200"
          title={title}
        >
          <span className="text-primary-600 font-bold text-sm">{title.charAt(0)}</span>
        </button>
        <div className="w-full h-px bg-gradient-to-r from-transparent via-primary-200 to-transparent my-2" />
      </div>
    );
  }

  return (
    <div className="mb-3">
      <button
        onClick={onToggle}
        className="
          w-full flex items-center justify-between px-3 py-2 rounded-xl
          bg-white hover:bg-gradient-to-r hover:from-primary-50 hover:to-primary-100
          border border-transparent hover:border-primary-200
          shadow-sm hover:shadow-md
          transition-all duration-300
          group
        "
      >
        <div className="flex items-center gap-2">
          <div className="w-1 h-5 bg-primary-400 rounded-full transition-all duration-200 group-hover:h-6" />
          <h3 className="text-xs font-bold text-primary-700 uppercase tracking-wider">
            {title}
          </h3>
        </div>
        <span className="text-primary-400 transition-transform duration-200 group-hover:text-primary-600">
          {isOpen ? <BiChevronUp className="size-4" /> : <BiChevronDown className="size-4" />}
        </span>
      </button>
      
      <div
        className={`
          overflow-hidden transition-all duration-300 ease-in-out
          ${isOpen ? "max-h-[2000px] opacity-100 mt-2" : "max-h-0 opacity-0"}
        `}
      >
        <div className="flex flex-col space-y-1 pr-2">
          {children}
        </div>
      </div>
      
      {isOpen && <div className="w-full h-px bg-gradient-to-r from-transparent via-primary-100 to-transparent mt-3" />}
    </div>
  );
};

// ============================================
// MENU ITEM COMPONENT
// ============================================

// Check if any of the user's permission groups directly grants this path or custom key
const hasGroupPageGrant = (user, node) => {
  if (!user?.permissionGroups?.length || !node) return false;

  // If node has a custom uiPermissionKey, ONLY check that key (not shared path)
  if (node.uiPermissionKey) {
    return user.permissionGroups.some((group) => {
      const g = group.uiPermissions?.grants || {};
      return g[node.uiPermissionKey]?.view === true;
    });
  }

  if (!node.path) return false;
  const normalizedPath = String(node.path).replace(/\/+$/, "");
  const pagePrefix = `page:${normalizedPath}/`;
  const routePrefix = `route:${normalizedPath}/`;
  const exactKey = `page:${normalizedPath}`;

  return user.permissionGroups.some((group) => {
    const g = group.uiPermissions?.grants || {};
    if (g[exactKey]?.view === true) return true;
    return Object.keys(g).some((key) =>
      (key.startsWith(pagePrefix) || key.startsWith(routePrefix)) && g[key]?.view === true
    );
  });
};

const isPermissionAllowedForNode = (user, node) => {
  // When user has permission groups, check group grants first (office default exclusion)
  if (user?.permissionGroups?.length && node.path) {
    if (hasGroupPageGrant(user, node)) return true;
    if (node.permissions?.length && hasAnyPermission(user, node.permissions)) return true;
    return false;
  }
  if (node.path && shouldUseUiPermissionProfile(user)) {
    if (canViewPage(user, node.path)) return true;
    return node.permissions?.length
      ? hasAnyPermission(user, node.permissions)
      : false;
  }
  return !node.permissions?.length || hasAnyPermission(user, node.permissions);
};

const getVisibleChildrenFor = (parentItem, user, searchTerm) => {
  if (!parentItem.children) return [];
  
  return parentItem.children.filter((child) => {
    if (child.isParent) {
      const grandChildren = child.children?.filter(grandChild => {
        const roleAllowed = !grandChild.roles?.length || grandChild.roles.includes(user?.role);
        return roleAllowed && isOfficeAllowedForUser(grandChild, user) && isPermissionAllowedForNode(user, grandChild);
      }) || [];
      
      if (grandChildren.length === 0) return false;
      
      if (searchTerm) {
        const matchesSelf = child.label.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesChildren = grandChildren.some(gc => 
          gc.label.toLowerCase().includes(searchTerm.toLowerCase())
        );
        return matchesSelf || matchesChildren;
      }
      
      return true;
    }
    
    const roleAllowed = !child.roles?.length || child.roles.includes(user?.role);
    const officeAllowed = isOfficeAllowedForUser(child, user);
    const permissionAllowed = isPermissionAllowedForNode(user, child);
    const matchesSearch = searchTerm ? 
      child.label.toLowerCase().includes(searchTerm.toLowerCase()) : true;
    
    return roleAllowed && officeAllowed && permissionAllowed && matchesSearch;
  });
};

const hasItemAccess = (item, user) => {
  if (item.roles?.length && !item.roles.includes(user?.role)) return false;
  if (!isOfficeAllowedForUser(item, user)) return false;
  if (item.path && !isPermissionAllowedForNode(user, item)) return false;
  return true;
};

const MenuItem = ({ item, isOpen, user, isChild = false, expandedItems, toggleExpand, searchTerm = "" }) => {
  const hasAccess = () => hasItemAccess(item, user);
  
  if (!hasAccess()) return null;

  // Filter children based on search term
  const getVisibleChildren = (parentItem) => getVisibleChildrenFor(parentItem, user, searchTerm);

  // Parent menu item (has children)
  if (item.isParent) {
    const visibleChildren = getVisibleChildren(item);
    
    // Allow parent items with no children if showWhenEmpty flag is true
    if (visibleChildren.length === 0 && !item.showWhenEmpty) return null;

    const isExpanded = expandedItems[item.id];
    const hasBadge = item.badge && parseInt(item.badge) > 0;

    // If it has no children but showWhenEmpty is true, render as a link instead of a button
    if (visibleChildren.length === 0 && item.showWhenEmpty && item.path) {
      return (
        <NavLink
          to={item.path}
          className={({ isActive }) => `
            group flex items-center gap-2 w-full p-2 rounded-xl transition-all duration-300
            ${isActive 
              ? "bg-gradient-to-r from-primary-600 to-primary-500 text-white shadow-lg shadow-primary-200 border border-primary-400" 
              : "bg-white hover:bg-gradient-to-r hover:from-primary-50 hover:to-primary-100 border border-transparent hover:border-primary-200 shadow-sm hover:shadow-md"
            }
            ${!isOpen ? "justify-center" : ""}
          `}
        >
          <span className="text-primary-600 shrink-0 group-hover:text-primary-700 transition-colors">
            {item.icon}
          </span>
          {isOpen && (
            <>
              <span className="font-medium flex-1 text-right text-gray-700 group-hover:text-primary-700">
                {item.label}
              </span>
              {hasBadge && (
                <span className="
                  px-2 py-0.5
                  text-xs
                  rounded-full
                  bg-primary-100
                  text-primary-700
                  font-bold
                ">
                  {item.badge}
                </span>
              )}
            </>
          )}
        </NavLink>
      );
    }

    return (
      <div className="flex flex-col">
        <div className="flex items-center gap-0 w-full">
          {item.path ? (
            <NavLink
              to={item.path}
              onClick={() => { if (!isOpen) toggleExpand(item.id); }}
              className={({ isActive }) => `
                group flex items-center gap-2 flex-1 p-2 rounded-xl transition-all duration-300
                ${isActive 
                  ? "bg-gradient-to-r from-primary-600 to-primary-500 text-white shadow-lg shadow-primary-200 border border-primary-400" 
                  : "bg-white hover:bg-gradient-to-r hover:from-primary-50 hover:to-primary-100 border border-transparent hover:border-primary-200 shadow-sm hover:shadow-md"
                }
                ${!isOpen ? "justify-center" : ""}
              `}
            >
              <span className="text-primary-600 shrink-0 group-hover:text-primary-700 transition-colors">
                {item.icon}
              </span>
              {isOpen && (
                <>
                  <span className="font-medium flex-1 text-right text-gray-700 group-hover:text-primary-700">
                    {item.label}
                  </span>
                  {hasBadge && (
                    <span className="
                      px-2 py-0.5
                      text-xs
                      rounded-full
                      bg-primary-100
                      text-primary-700
                      font-bold
                    ">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ) : (
            <button
              onClick={() => toggleExpand(item.id)}
              className={`
                group flex items-center gap-2 flex-1 p-2 rounded-xl
                bg-white hover:bg-gradient-to-r hover:from-primary-50 hover:to-primary-100
                border border-transparent hover:border-primary-200
                shadow-sm hover:shadow-md
                transition-all duration-300
                ${!isOpen ? "justify-center" : ""}
              `}
            >
              <span className="text-primary-600 shrink-0 group-hover:text-primary-700 transition-colors">
                {item.icon}
              </span>
              {isOpen && (
                <>
                  <span className="font-medium flex-1 text-right text-gray-700 group-hover:text-primary-700">
                    {item.label}
                  </span>
                  {hasBadge && (
                    <span className="
                      px-2 py-0.5
                      text-xs
                      rounded-full
                      bg-primary-100
                      text-primary-700
                      font-bold
                    ">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </button>
          )}
          {isOpen && visibleChildren.length > 0 && (
            <button
              onClick={() => toggleExpand(item.id)}
              className="shrink-0 p-2 text-primary-400 hover:text-primary-600 rounded-xl transition-colors"
              title={isExpanded ? "إخفاء" : "إظهار"}
            >
              {isExpanded ? <BiChevronUp className="size-4" /> : <BiChevronDown className="size-4" />}
            </button>
          )}
        </div>

        {isOpen && isExpanded && visibleChildren.length > 0 && (
          <div className="flex flex-col mr-3 pr-2 border-r-2 border-primary-100 mt-2 space-y-1">
            {visibleChildren.map((child) => (
              <MenuItem
                key={child.id}
                item={child}
                isOpen={isOpen}
                user={user}
                isChild={true}
                expandedItems={expandedItems}
                toggleExpand={toggleExpand}
                searchTerm={searchTerm}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // Leaf menu item (has path)
  return (
    <NavLink
      to={item.path}
      className={({ isActive }) => `
        group flex items-center gap-2 w-full p-2 rounded-lg transition-all duration-300
        ${isActive 
          ? "bg-gradient-to-r from-primary-600 to-primary-500 text-white shadow-lg shadow-primary-200 border border-primary-400" 
          : "hover:bg-primary-50 hover:text-primary-700"
        }
        ${!isOpen ? "justify-center" : ""}
        ${isChild ? "text-sm pr-3" : ""}
      `}
    >
      <span className={`shrink-0 transition-colors ${!isChild && "text-primary-500"} group-hover:text-inherit`}>
        {item.icon}
      </span>
      {isOpen && <span className="font-medium">{item.label}</span>}
    </NavLink>
  );
};

// ============================================
// MAIN SIDEBAR COMPONENT
// ============================================

export default function Sidebar() {
  const { user } = useSelector((state) => state.auth);
  const isOpen = useSelector((state) => state.sidebar.isOpen);
  const dispatch = useDispatch();

  const [expandedItems, setExpandedItems] = useState({});
  const [expandedSections, setExpandedSections] = useState(() => {
    const saved = localStorage.getItem("sidebar-expanded-sections");
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      [MENU_SECTIONS.HOME]: true,
      [MENU_SECTIONS.BATALION_SYSTEM]: true,
      [MENU_SECTIONS.MANAGEMENT_SYSTEM]: true,
      [MENU_SECTIONS.DATA_ENTRY]: true,
      [MENU_SECTIONS.SETTINGS]: true,
    };
  });
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    localStorage.setItem("sidebar-expanded-sections", JSON.stringify(expandedSections));
  }, [expandedSections]);

  const toggleExpand = (itemId) => {
    setExpandedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const toggleSection = (sectionKey) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  };

  const filterBySearch = (items) => {
    if (!searchTerm) return items;
    
    return items.filter(item => {
      if (item.label.toLowerCase().includes(searchTerm.toLowerCase())) return true;
      if (item.isParent && item.children) {
        return item.children.some(child => 
          child.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (child.isParent && child.children?.some(gc => 
            gc.label.toLowerCase().includes(searchTerm.toLowerCase())
          ))
        );
      }
      return false;
    });
  };

  // Group menu items by section
  const groupedMenu = {
    [MENU_SECTIONS.HOME]: menuStructure.filter(item => item.section === MENU_SECTIONS.HOME),
    [MENU_SECTIONS.BATALION_SYSTEM]: menuStructure.filter(item => item.section === MENU_SECTIONS.BATALION_SYSTEM),
    [MENU_SECTIONS.MANAGEMENT_SYSTEM]: menuStructure.filter(item => item.section === MENU_SECTIONS.MANAGEMENT_SYSTEM),
    [MENU_SECTIONS.DATA_ENTRY]: menuStructure.filter(item => item.section === MENU_SECTIONS.DATA_ENTRY),
    [MENU_SECTIONS.SETTINGS]: menuStructure.filter(item => item.section === MENU_SECTIONS.SETTINGS),
  };

  const sectionTitles = {
    [MENU_SECTIONS.HOME]: "الرئيسية",
    [MENU_SECTIONS.BATALION_SYSTEM]: "منظومة الكتائب - الأولوية",
    [MENU_SECTIONS.MANAGEMENT_SYSTEM]: "منظومة الإدارة",
    [MENU_SECTIONS.DATA_ENTRY]: "إدخال البيانات (الربط)",
    [MENU_SECTIONS.SETTINGS]: "الإعدادات",
  };

  const renderSectionContent = (sectionKey) => {
    let items = groupedMenu[sectionKey];
    if (!items || items.length === 0) return null;
    
    items = filterBySearch(items);
    if (items.length === 0) return null;
    
    const visibleItems = items.filter(item => {
      if (item.isParent) {
        const hasVisibleChildren = getVisibleChildrenFor(item, user, "").length > 0;
        if (!hasVisibleChildren && !item.showWhenEmpty) return false;
        return hasItemAccess(item, user);
      } else {
        return hasItemAccess(item, user);
      }
    });

    if (visibleItems.length === 0) return null;

    if (sectionKey === MENU_SECTIONS.HOME) {
      return (
        <div key={sectionKey} className="mb-2">
          {visibleItems.map((item) => (
            <MenuItem
              key={item.id}
              item={item}
              isOpen={isOpen}
              user={user}
              expandedItems={expandedItems}
              toggleExpand={toggleExpand}
              searchTerm={searchTerm}
            />
          ))}
          {isOpen && <div className="w-full h-px bg-gradient-to-r from-transparent via-primary-100 to-transparent mt-3" />}
        </div>
      );
    }

    return (
      <CollapsibleSection
        key={sectionKey}
        title={sectionTitles[sectionKey]}
        isOpen={expandedSections[sectionKey]}
        isSidebarOpen={isOpen}
        onToggle={() => toggleSection(sectionKey)}
      >
        {visibleItems.map((item) => (
          <MenuItem
            key={item.id}
            item={item}
            isOpen={isOpen}
            user={user}
            expandedItems={expandedItems}
            toggleExpand={toggleExpand}
            searchTerm={searchTerm}
          />
        ))}
      </CollapsibleSection>
    );
  };

  // User Profile Link Component
  const UserProfileLink = () => {
    return (
      <NavLink
        to="/profile"
        className={({ isActive }) => `
          flex items-center gap-3 rounded-xl transition-all mb-3 p-2
          ${isActive 
            ? "bg-gradient-to-r from-primary-600 to-primary-500 text-white shadow-lg shadow-primary-200" 
            : "hover:bg-primary-50 hover:shadow-md"
          }
          ${!isOpen ? "justify-center" : ""}
        `}
      >
        <div className="border-2 border-primary-200 rounded-full w-9 h-9 bg-white shadow-sm shrink-0 overflow-hidden">
          <img
            src={user?.avatar || "/default-avatar.png"}
            alt={user?.fullNameArabic || "User"}
            className="object-cover w-full h-full"
          />
        </div>
        {isOpen && (
          <div className="flex flex-col flex-1 min-w-0">
            <span className="font-bold text-sm truncate text-gray-800">
              {user.fullNameArabic?.split(" ")[0] || "User"}
            </span>
            <span className="text-xs text-primary-600 truncate font-medium">
              {user.role || "User"}
            </span>
          </div>
        )}
      </NavLink>
    );
  };

  return (
    <aside
      className={`
        h-screen transition-all duration-300 overflow-hidden text-nowrap 
        bg-white border-l border-primary-100 shadow-xl
        ${isOpen ? "w-80" : "w-16"}
      `}
    >
      <div className="flex flex-col justify-between h-full">
        {/* Main Navigation */}
        <nav className="flex flex-col h-full overflow-y-auto py-4 px-2 space-y-1">
          <SidebarSearch isOpen={isOpen} onSearch={setSearchTerm} />
          {renderSectionContent(MENU_SECTIONS.HOME)}
          {renderSectionContent(MENU_SECTIONS.BATALION_SYSTEM)}
          {renderSectionContent(MENU_SECTIONS.MANAGEMENT_SYSTEM)}
          {renderSectionContent(MENU_SECTIONS.DATA_ENTRY)}
          {renderSectionContent(MENU_SECTIONS.SETTINGS)}
        </nav>

        {/* User Profile & Logout */}
        <div className="border-t border-primary-100 py-4 px-2 bg-gradient-to-t from-primary-50/30 to-transparent">
          {user && <UserProfileLink />}

          <Button
            type="button"
            variant="danger"
            className={`w-full transition-all shadow-sm hover:shadow-md rounded-xl ${isOpen ? "gap-2" : "justify-center"}`}
            onClick={() => dispatch(logout())}
          >
            <BiLogOut className="size-5" />
            {isOpen && <span>تسجيل الخروج</span>}
          </Button>
        </div>
      </div>
    </aside>
  );
}
