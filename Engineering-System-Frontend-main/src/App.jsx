import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider, useParams } from "react-router";
import MainLayout from "./components/layouts/MainLayout/MainLayout";
import GuestLayout from "./components/layouts/GuestLayout/GuestLayout";
import Loading from "./components/common/Loading/Loading";
import ProtectedRoute from "./components/common/ProtectedRoute/ProtectedRoute";
import { Provider } from "react-redux";
import store from "./app/store";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "react-hot-toast";
import ErrorPage from "./components/pages/Error/ErrorPage";

const Home = lazy(() => import("./components/pages/Home/Home"));
const Login = lazy(() => import("./components/pages/Login/Login"));
const Company = lazy(() => import("./components/pages/Company/Company"));
const AddCompany = lazy(() => import("./components/pages/Company/AddCompany"));
const UpdateCompany = lazy(() => import("./components/pages/Company/UpdateCompany"));
const NotFound = lazy(() => import("./components/pages/NotFound/NotFound"));
const Forbidden = lazy(() => import("./components/pages/Forbidden/Forbidden"));
const Profile = lazy(() => import("./components/pages/Profile/Profile"));
const UpdateProfile = lazy(() => import("./components/pages/Profile/UpdateProfile"));
const ChangePassword = lazy(() => import("./components/pages/Profile/ChangePassword"));
const User = lazy(() => import("./components/pages/User/User"));
const AddUser = lazy(() => import("./components/pages/User/AddUser"));
const OwnerEntityProjectsPage = lazy(() => import("./components/pages/Project/OwnerEntityProjectsPage"));
const UpdateUser = lazy(() => import("./components/pages/User/UpdateUser"));
const AssignOfficeUsers = lazy(() => import("./components/pages/User/AssignOfficeUsers"));
const UserPermissions = lazy(() => import("./components/pages/UserPermissions/UserPermissions"));
const PermissionGroups = lazy(() => import("./components/pages/PermissionGroups/PermissionGroups"));
const SpecificCompany = lazy(() => import("./components/pages/Company/SpecificCompany"));
const OrganizationUnits = lazy(() => import("./components/pages/OrganizationUnits/OrganizationUnits"));
const AddOrganizationUnits = lazy(() => import("./components/pages/OrganizationUnits/AddOrganizationUnits"));
const Project = lazy(() => import("./components/pages/Project/Project"));
const SpecificUser = lazy(() => import("./components/pages/User/SpecificUser"));
const CivilianProjectsPage = lazy(() => import("./components/pages/Project/CivilianProjectsPage"));
const MilitaryProjectsPage = lazy(() => import("./components/pages/Project/MilitaryProjectsPage"));
const BudgetProjectsPage = lazy(() => import("./components/pages/Project/BudgetProjectsPage"));
const SpecificProject = lazy(() => import("./components/pages/Project/SpecificProject"));
const ProjectForm = lazy(() => import("./components/pages/Project/ProjectForm"));
const BillOfQuantitie = lazy(() => import("./components/pages/BillOfQuantitie/BillOfQuantitie"));
const BillOfQuantitieForm = lazy(() => import("./components/pages/BillOfQuantitie/BillOfQuantitieForm"));
const SpecificBillOfQuantitie = lazy(() => import("./components/pages/BillOfQuantitie/SpecificBillOfQuantitie"));
const BOQBranchList = lazy(() => import("./components/pages/BOQBranch/BOQBranch"));
const BOQBranchForm = lazy(() => import("./components/pages/BOQBranch/BOQBranchForm"));
const SpecificBOQBranch = lazy(() => import("./components/pages/BOQBranch/SpecificBOQBranch"));
const BOQBranchStepPage = lazy(() => import("./components/pages/BOQBranch/BOQBranchStepPage"));
const BOQWorkflow = lazy(() => import("./components/pages/BOQWorkflow/BOQWorkflow"));
const BOQWorkflowStepNew = lazy(() => import("./components/pages/BOQWorkflow/BOQWorkflowStepNew"));
const BOQWorkflowStagePage = lazy(() => import("./components/pages/BOQWorkflow/BOQWorkflowStagePage"));
const BOQWorkflowStagePageNew = lazy(() => import("./components/pages/BOQWorkflow/BOQWorkflowStagePageNew"));
const ExtractAdvancesPage = lazy(() => import("./components/pages/ExtractAdvances/ExtractAdvancesPage"));
const ExtractAdvanceForm = lazy(() => import("./components/pages/ExtractAdvances/ExtractAdvanceForm"));
const SpecificExtractAdvance = lazy(() => import("./components/pages/ExtractAdvances/SpecificExtractAdvance"));
const ProcurementUpdate = lazy(() => import("./components/pages/Procurements/ProcurementUpdate"));
const Contracts = lazy(() => import("./components/pages/Contracts/Contracts"));
const Subprocurements = lazy(() => import("./components/pages/Subprocurements/Procurements"));
const SubprocurementsForm = lazy(() => import("./components/pages/Subprocurements/ProcurementsForm"));
const SubprocurementUpdate = lazy(() => import("./components/pages/Subprocurements/ProcurementUpdate"));
const SubprocurementDetail = lazy(() => import("./components/pages/Subprocurements/ProcurementDetail"));
const AddContract = lazy(() => import("./components/pages/Contracts/AddContract"));
const UpdateContract = lazy(() => import("./components/pages/Contracts/UpdateContract"));
const SpecificContract = lazy(() => import("./components/pages/Contracts/SpecificContract"));
const VariationOrder = lazy(() => import("./components/pages/Contracts/VariationOrder"));
const Materials = lazy(() => import("./components/pages/Materials/Materials"));
const MaterialsForm = lazy(() => import("./components/pages/Materials/MaterialsForm"));
const AddingTransactionForm = lazy(() => import("./components/pages/Materials/Forms/AddingTransactionForm"));
const AssignToCompaniesForm = lazy(() => import("./components/pages/Materials/Forms/AssignToCompaniesForm"));
const InternalTransferForm = lazy(() => import("./components/pages/Materials/Forms/InternalTransferForm"));
const ExternalTransferForm = lazy(() => import("./components/pages/Materials/Forms/ExternalTransferForm"));
const AssignToContractsForm = lazy(() => import("./components/pages/Materials/Forms/AssignToContractsForm"));
const MaterialUpdate = lazy(() => import("./components/pages/Materials/MaterialUpdate"));
const MaterialTransactionDetail = lazy(() => import("./components/pages/Materials/MaterialTransactionDetail"));
const AssignToCompaniesPage = lazy(() => import("./components/pages/Materials/AssignToCompaniesPage"));
const InternalTransferPage = lazy(() => import("./components/pages/Materials/InternalTransferPage"));
const ExternalTransferPage = lazy(() => import("./components/pages/Materials/ExternalTransferPage"));
const AssignToContractsPage = lazy(() => import("./components/pages/Materials/AssignToContractsPage"));
const Procurements = lazy(() => import("./components/pages/Procurements/Procurements"));
const ProcurementsForm = lazy(() => import("./components/pages/Procurements/ProcurementsForm"));
const ProcurementDetail = lazy(() => import("./components/pages/Procurements/ProcurementDetail"));
const ExtractAdvanceEdit = lazy(() => import("./components/pages/ExtractAdvances/ExtractAdvanceEdit"));
const AuthenticationRequests = lazy(() => import("./components/pages/AuthenticationRequests/AuthenticationRequests"));
const AddAuthenticationRequest = lazy(() => import("./components/pages/AuthenticationRequests/AddAuthenticationRequest"));
const UpdateAuthenticationRequest = lazy(() => import("./components/pages/AuthenticationRequests/UpdateAuthenticationRequest"));
const SpecificAuthenticationRequest = lazy(() => import("./components/pages/AuthenticationRequests/SpecificAuthenticationRequest"));
const IncomingLetter = lazy(() => import("./components/pages/incomingLetter/incomingLetter"));
const IncomingLetterForm = lazy(() => import("./components/pages/incomingLetter/IncomingLetterForm"));
const IncomingLetterDetails = lazy(() => import("./components/pages/incomingLetter/IncomingLetterDetails"));
const IncomingLetterUpdate = lazy(() => import("./components/pages/incomingLetter/IncomingLetterUpdate"));
const OutgoingLetter = lazy(() => import("./components/pages/outgoingLetter/outgoingLetter"));
const OutgoingLetterForm = lazy(() => import("./components/pages/outgoingLetter/OutgoingLetterForm"));
const OutgoingLetterDetails = lazy(() => import("./components/pages/outgoingLetter/OutgoingLetterDetails"));
const OutgoingLetterUpdate = lazy(() => import("./components/pages/outgoingLetter/OutgoingLetterUpdate"));
const Panels = lazy(() => import("./components/pages/panels/panels"));
const PanelsForm = lazy(() => import("./components/pages/panels/PanelsForm"));
const PanelsDetails = lazy(() => import("./components/pages/panels/PanelsDetails"));
const PanelsUpdate = lazy(() => import("./components/pages/panels/PanelsUpdate"));
const BulkImportForm = lazy(() => import("./components/pages/bulkImport/BulkImportForm"));
const SpecificContractConsultantValue = lazy(() => import("./components/pages/Contracts/SpecificContractConsultantValue"));
const ProjectFinancialTransferForm = lazy(() => import("./components/pages/ProjectFinancialTransfer/ProjectFinancialTransferForm"));
const ProjectFinancialTransferList = lazy(() => import("./components/pages/ProjectFinancialTransfer/ProjectFinancialTransferList"));
const Authorizations = lazy(() => import("./components/pages/Authorization/Authorizations"));
const AuthorizationForm = lazy(() => import("./components/pages/Authorization/AuthorizationForm"));
const AuthorizationDetails = lazy(() => import("./components/pages/Authorization/AuthorizationDetails"));
const AuthorizationUpdate = lazy(() => import("./components/pages/Authorization/AuthorizationUpdate"));
const ProjectsDetails = lazy(() => import("./components/pages/PublishingOffice/ProjectsDetails"));
const ProjectsData = lazy(() => import("./components/pages/PublishingOffice/ProjectsData"));
const FinancialRegistration = lazy(() => import("./components/pages/BillOfQuantities/FinancialRegistration"));
const FinancialTransactions = lazy(() => import("./components/pages/FinancialTransactions/FinancialTransactions"));
const Procedures = lazy(() => import("./components/pages/Procedures/Procedures"));
const CreateProcedureForm = lazy(() => import("./components/pages/Procedures/CreateProcedureForm"));
const FinancialProcedures = lazy(() => import("./components/pages/FinancialProcedures/FinancialProcedures"));
const CreateFinancialProcedureForm = lazy(() => import("./components/pages/FinancialProcedures/CreateFinancialProcedureForm"));
const FinancialStatus = lazy(() => import("./components/pages/FinancialStatus/FinancialStatus"));
const CreateFinancialStatusForm = lazy(() => import("./components/pages/FinancialStatus/CreateFinancialStatusForm"));
const ProjectPublication = lazy(() => import("./components/pages/ProjectPublication/ProjectPublication"));
const Collections = lazy(() => import("./components/pages/Collections/Collections"));
const BookletSales = lazy(() => import("./components/pages/BookletSales/BookletSales"));
const PublicationMemos = lazy(() => import("./components/pages/PublicationMemos/PublicationMemos"));
const TaskActivityReport = lazy(() => import("./components/pages/TaskActivityReport/TaskActivityReport"));
const EmployeeTaskStats = lazy(() => import("./components/pages/EmployeeTaskStats/EmployeeTaskStats"));
const MaintenanceReports = lazy(() => import("./components/pages/Maintenance/MaintenanceReports"));
const CreateMaintenanceReportForm = lazy(() => import("./components/pages/Maintenance/CreateMaintenanceReportForm"));
const ContractBudgetStatement = lazy(() => import("./components/pages/BudgetOffice/ContractBudgetStatement"));
const ContractBudgetStatementFormPage = lazy(() => import("./components/pages/BudgetOffice/ContractBudgetStatement/ContractBudgetStatementFormPage"));
const FinancialDeductions = lazy(() => import("./components/pages/BudgetOffice/FinancialDeductions"));
const ProjectCollectionFollowupHome = lazy(() => import("./components/pages/ProjectCollectionFollowup/ProjectCollectionFollowupHome"));
const ReportsPrintPage = lazy(() => import("./components/pages/ProjectCollectionFollowup/ReportsPrintPage"));
const ProjectStatusRegisterPage = lazy(() => import("./components/pages/ProjectCollectionFollowup/ProjectStatusRegisterPage"));
const SalesTaxFormPage = lazy(() => import("./components/pages/ProjectCollectionFollowup/SalesTaxFormPage"));
const GuaranteeLettersHome = lazy(() => import("./components/pages/GuaranteeLetters/GuaranteeLettersHome"));
const ClaimsTrackingPage = lazy(() => import("./components/pages/GuaranteeLetters/ClaimsTrackingPage"));
const GuaranteeReportsPage = lazy(() => import("./components/pages/GuaranteeLetters/GuaranteeReportsPage"));
const RegisterGuaranteeLettersPage = lazy(() => import("./components/pages/GuaranteeLetters/RegisterGuaranteeLettersPage"));
const ProcurementMemos = lazy(() => import("./components/pages/ProcurementMemos/ProcurementMemos"));
const SettlementsFollowupPage = lazy(() => import("./components/pages/ProjectCollectionFollowup/SettlementsFollowupPage"));
const SuperAdminEditMode = lazy(() => import("./components/pages/SuperAdminEditMode/SuperAdminEditMode"));
const SuperAdminEditModeArabic = lazy(() => import("./components/pages/SuperAdminEditMode/SuperAdminEditModeArabic"));
const ProjectProcedures = lazy(() => import("./components/pages/ProjectProcedures/ProjectProcedures"));
const PurchasesProjectProcedures = lazy(() => import("./components/pages/PurchasesProjectProcedures/PurchasesProjectProcedures"));
const PurchasesFinancialProcedures = lazy(() => import("./components/pages/PurchasesFinancialProcedures/PurchasesFinancialProcedures"));
const FinancialActions = lazy(() => import("./components/pages/FinancialActions/FinancialActions"));
const ManagementDirector = lazy(() => import("./components/pages/ManagementDirector/ManagementDirector"));
const NotificationsPage = lazy(() => import("./components/pages/Notifications/NotificationsPage"));
const ProjectFinancialStatus = lazy(() => import("./components/pages/ProjectFinancialStatus/ProjectFinancialStatus"));
const TaskWorkflow = lazy(() => import("./components/pages/TaskWorkflow/TaskWorkflow"));
const ManagerDashboard = lazy(() => import("./components/pages/ManagerDashboard/ManagerDashboard"));
const TaskDetailView = lazy(() => import("./components/pages/ManagerDashboard/TaskDetailView"));
const EmployeeDashboard = lazy(() => import("./components/pages/EmployeeDashboard/EmployeeDashboard"));
const DataTransferPage = lazy(() => import("./components/pages/DataTransferPage/DataTransferPage"));
const DataTransferNewPage = lazy(() => import("./components/pages/DataTransferNewPage/DataTransferNewPage"));
const CalendarPage = lazy(() => import("./components/pages/Calendar/CalendarPage"));
const PerformanceRateSettingsPage = lazy(() => import("./components/pages/PerformanceRateSettings/PerformanceRateSettingsPage"));
const OfficeSettings = lazy(() => import("./components/pages/OfficeSettings/OfficeSettings"));
const OfficeSubCompletionTypes = lazy(() => import("./components/pages/OfficeSettings/OfficeSubCompletionTypes"));
const TaskDetailViewPage = lazy(() => import("./components/pages/TaskDetailView/TaskDetailViewPage"));
const EmployeeTaskDetail = lazy(() => import("./components/pages/EmployeeTaskDetail/EmployeeTaskDetail"));
const UnderDevelopment = lazy(() => import("./components/pages/UnderDevelopment/UnderDevelopment"));
const DocumentAttachmentConfig = lazy(() => import("./components/pages/DocumentAttachmentConfig/DocumentAttachmentConfig"));
const TasksPage = lazy(() => import("./components/pages/Tasks/TasksPage"));
const SupplySupportBranch = lazy(() => import("./components/pages/SupplySupportBranch/SupplySupportBranch"));
const CommitteesBranch = lazy(() => import("./components/pages/CommitteesBranch/CommitteesBranch"));
const PerformanceRatesPage = lazy(() => import("./components/pages/PerformanceRates/PerformanceRatesPage"));
const PerformanceOfficeTasks = lazy(() => import("./components/pages/PerformanceRates/OfficeTaskListPage"));
const DailyPerformance = lazy(() => import("./components/pages/PerformanceRates/DailyPerformancePage"));
const WeeklyPerformance = lazy(() => import("./components/pages/PerformanceRates/WeeklyPerformancePage"));
const MonthlyPerformance = lazy(() => import("./components/pages/PerformanceRates/MonthlyPerformancePage"));
const ProjectStatus = lazy(() => import("./components/pages/ProjectStatus/ProjectStatus"));
const CompanyStatus = lazy(() => import("./components/pages/CompanyStatus/CompanyStatus"));
const FinancialContractStatus = lazy(() => import("./components/pages/FinancialContractStatus/FinancialContractStatus"));
const ExpenseForms = lazy(() => import("./components/pages/ExpenseForms/ExpenseForms"));
const MaterialsCompanyStatus = lazy(() => import("./components/pages/MaterialsCompanyStatus/MaterialsCompanyStatus"));
const MaterialsProjectStatus = lazy(() => import("./components/pages/MaterialsProjectStatus/MaterialsProjectStatus"));
const AttachmentEditMode = lazy(() => import("./components/pages/AttachmentEditMode/AttachmentEditMode"));
const PullFromCentral = lazy(() => import("./components/pages/PullFromCentral/PullFromCentral"));
const Signatures = lazy(() => import("./components/pages/Signatures/Signatures"));

const EMPLOYEE_TASK_PERMISSION_PATHS = {
  follow_up: "/follow-up-office/employee-dashboard",
  boq_branch: "/boq-branch-office/employee-dashboard",
  publishing: "/publishing-office/employee-dashboard",
  contracts: "/contracts-office/employee-dashboard",
  supplies: "/supplies-office/employee-dashboard",
  purchasing: "/procurement-office/employee-dashboard",
  maintenance: "/maintenance-office/employee-dashboard",
  budget: "/budget-office/employee-dashboard",
  accounts: "/accounting-office/employee-dashboard",
};

const MANAGER_TASK_PERMISSION_PATHS = {
  follow_up: "/follow-up-office/manager-dashboard",
  boq_branch: "/boq-branch-office/manager-dashboard",
  publishing: "/publishing-office/manager-dashboard",
  contracts: "/contracts-office/manager-dashboard",
  supplies: "/supplies-office/manager-dashboard",
  purchasing: "/procurement-office/manager-dashboard",
  maintenance: "/maintenance-office/manager-dashboard",
  budget: "/budget-office/manager-dashboard",
  accounts: "/accounting-office/manager-dashboard",
};

function ManagerTaskDetailRoute() {
  const { officeKey } = useParams();

  return (
    <ProtectedRoute
      roles={["SUPER_ADMIN", "Admin", "Manager"]}
      uiPermissionPath={MANAGER_TASK_PERMISSION_PATHS[officeKey] || "/"}
    >
      <TaskDetailView />
    </ProtectedRoute>
  );
}

function EmployeeTaskDetailRoute() {
  const { officeKey } = useParams();

  return (
    <ProtectedRoute
      roles={["Employee"]}
      uiPermissionPath={EMPLOYEE_TASK_PERMISSION_PATHS[officeKey] || "/"}
    >
      <TaskDetailView />
    </ProtectedRoute>
  );
}

const router = createBrowserRouter([
  {
    path: "/login",
    element: <GuestLayout />,
    errorElement: <ErrorPage />,
    children: [{ index: true, element: <Login /> }],
  },
  {
    path: "/",
    element: <MainLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        index: true,
        element: (
          <ProtectedRoute>
            <ManagementDirector />
          </ProtectedRoute>
        ),
      },
      {
        path: "notifications",
        element: (
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "calendar",
        element: (
          <ProtectedRoute>
            <CalendarPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "performance-rate-settings",
        element: (
          <ProtectedRoute>
            <PerformanceRateSettingsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "performance-rates",
        element: (
          <ProtectedRoute>
            <PerformanceRatesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "performance-rates/office/:officeKey/tasks",
        element: (
          <ProtectedRoute>
            <PerformanceOfficeTasks />
          </ProtectedRoute>
        ),
      },
      {
        path: "performance-rates/office/:officeKey/daily",
        element: (
          <ProtectedRoute>
            <DailyPerformance />
          </ProtectedRoute>
        ),
      },
      {
        path: "performance-rates/office/:officeKey/weekly",
        element: (
          <ProtectedRoute>
            <WeeklyPerformance />
          </ProtectedRoute>
        ),
      },
      {
        path: "performance-rates/office/:officeKey/monthly",
        element: (
          <ProtectedRoute>
            <MonthlyPerformance />
          </ProtectedRoute>
        ),
      },
      {
        path: "management-director",
        element: (
          <ProtectedRoute>
            <ManagementDirector />
          </ProtectedRoute>
        ),
      },
      {
        path: "incoming-letters",
        element: (
          <ProtectedRoute>
            <IncomingLetter />
          </ProtectedRoute>
        ),
      },
      {
        path: "authorizations",
        element: (
          <ProtectedRoute>
            <Authorizations />
          </ProtectedRoute>
        ),
      },
      {
        path: "authorizations/create",
        element: (
          <ProtectedRoute>
            <AuthorizationForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "authorizations/read/:id",
        element: (
          <ProtectedRoute>
            <AuthorizationDetails />
          </ProtectedRoute>
        ),
      },
      {
        path: "authorizations/update/:id",
        element: (
          <ProtectedRoute>
            <AuthorizationUpdate />
          </ProtectedRoute>
        ),
      },
      {
        path: "incoming-letters/create",
        element: (
          <ProtectedRoute>
            <IncomingLetterForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "incoming-letters/read/:id",
        element: (
          <ProtectedRoute>
            <IncomingLetterDetails />
          </ProtectedRoute>
        ),
      },
      {
        path: "subprocurements",
        element: (
          <ProtectedRoute requirePermissions={["procurements:read"]}>
            <Subprocurements />
          </ProtectedRoute>
        ),
      },
      {
        path: "subprocurements/create",
        element: (
          <ProtectedRoute requirePermissions={["procurements:create"]}>
            <SubprocurementsForm mode="create" />
          </ProtectedRoute>
        ),
      },
      {
        path: "subprocurements/update/:id",
        element: (
          <ProtectedRoute requirePermissions={["procurements:update"]}>
            <SubprocurementUpdate />
          </ProtectedRoute>
        ),
      },
      {
        path: "subprocurements/read/:id",
        element: (
          <ProtectedRoute requirePermissions={["procurements:read"]}>
            <SubprocurementDetail />
          </ProtectedRoute>
        ),
      },
      {
        path: "incoming-letters/update/:id",
        element: (
          <ProtectedRoute>
            <IncomingLetterUpdate />
          </ProtectedRoute>
        ),
      },
      {
        path: "outgoing-letters",
        element: (
          <ProtectedRoute>
            <OutgoingLetter />
          </ProtectedRoute>
        ),
      },
      {
        path: "outgoing-letters/create",
        element: (
          <ProtectedRoute>
            <OutgoingLetterForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "outgoing-letters/read/:id",
        element: (
          <ProtectedRoute>
            <OutgoingLetterDetails />
          </ProtectedRoute>
        ),
      },
      {
        path: "outgoing-letters/update/:id",
        element: (
          <ProtectedRoute>
            <OutgoingLetterUpdate />
          </ProtectedRoute>
        ),
      },
      {
        path: "panels",
        element: (
          <ProtectedRoute>
            <Panels />
          </ProtectedRoute>
        ),
      },
      {
        path: "panels/create",
        element: (
          <ProtectedRoute>
            <PanelsForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "panels/read/:id",
        element: (
          <ProtectedRoute>
            <PanelsDetails />
          </ProtectedRoute>
        ),
      },
      {
        path: "panels/update/:id",
        element: (
          <ProtectedRoute>
            <PanelsUpdate />
          </ProtectedRoute>
        ),
      },
      {
        path: "bulk-import",
        element: (
          <ProtectedRoute requirePermissions={["bulkImport:read"]}>
            <BulkImportForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "super-admin-edit-mode",
        element: (
          <ProtectedRoute>
            <SuperAdminEditModeArabic />
          </ProtectedRoute>
        ),
      },

      {
        path: "data-transfer",
        element: (
          <ProtectedRoute requirePermissions={["dataTransfer:read"]}>
            <DataTransferPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "data-transfer-new",
        element: (
          <ProtectedRoute requirePermissions={["dataTransfer:read"]}>
            <DataTransferNewPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "project-status",
        element: (
          <ProtectedRoute>
            <ProjectStatus />
          </ProtectedRoute>
        ),
      },
      {
        path: "company-status",
        element: (
          <ProtectedRoute>
            <CompanyStatus />
          </ProtectedRoute>
        ),
      },
      {
        path: "financial-contract-status",
        element: (
          <ProtectedRoute>
            <FinancialContractStatus />
          </ProtectedRoute>
        ),
      },
      {
        path: "expense-forms",
        element: (
          <ProtectedRoute>
            <ExpenseForms />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials-company-status",
        element: (
          <ProtectedRoute>
            <MaterialsCompanyStatus />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials-project-status",
        element: (
          <ProtectedRoute>
            <MaterialsProjectStatus />
          </ProtectedRoute>
        ),
      },
      {
        path: "attachment-edit-mode",
        element: (
          <ProtectedRoute roles={["SUPER_ADMIN"]}>
            <AttachmentEditMode />
          </ProtectedRoute>
        ),
      },
      {
        path: "pull-from-central",
        element: (
          <ProtectedRoute requirePermissions={["centralFetch:read"]}>
            <PullFromCentral />
          </ProtectedRoute>
        ),
      },
      {
        path: "under-development",
        element: (
          <ProtectedRoute>
            <UnderDevelopment />
          </ProtectedRoute>
        ),
      },
      {
        path: "tasks",
        element: (
          <ProtectedRoute>
            <TasksPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "supply-support-branch",
        element: (
          <ProtectedRoute>
            <SupplySupportBranch />
          </ProtectedRoute>
        ),
      },
      {
        path: "committees-branch",
        element: (
          <ProtectedRoute>
            <CommitteesBranch />
          </ProtectedRoute>
        ),
      },
      {
        path: "forbidden",
        element: (
          <ProtectedRoute>
            <Forbidden />
          </ProtectedRoute>
        ),
      },
      {
        path: "profile/change-password",
        element: (
          <ProtectedRoute>
            <ChangePassword />
          </ProtectedRoute>
        ),
      },
      {
        path: "profile/edit",
        element: (
          <ProtectedRoute>
            <UpdateProfile />
          </ProtectedRoute>
        ),
      },
      {
        path: "organization-units",
        element: (
          <ProtectedRoute>
            <OrganizationUnits />
          </ProtectedRoute>
        ),
      },
      {
        path: "organization-units/new",
        element: (
          <ProtectedRoute>
            <AddOrganizationUnits />
          </ProtectedRoute>
        ),
      },
      {
        path: "permission-groups",
        element: (
          <ProtectedRoute requirePermissions={["users:read"]}>
            <PermissionGroups />
          </ProtectedRoute>
        ),
      },
      {
        path: "companies",
        element: (
          <ProtectedRoute requirePermissions={["companies:read"]}>
            <Company />
          </ProtectedRoute>
        ),
      },
      {
        path: "companies/create",
        element: (
          <ProtectedRoute requirePermissions={["companies:create"]}>
            <AddCompany />
          </ProtectedRoute>
        ),
      },
      {
        path: "companies/update/:id",

        element: (
          <ProtectedRoute requirePermissions={["companies:update"]}>
            <UpdateCompany />
          </ProtectedRoute>
        ),
      },
      {
        path: "/companies/read/:id",
        element: (
          <ProtectedRoute requirePermissions={["companies:read"]}>
            <SpecificCompany />
          </ProtectedRoute>
        ),
      },
      {
        path: "projects",
        element: (
          <ProtectedRoute requirePermissions={["projects:read"]}>
            <Project />
          </ProtectedRoute>
        ),
      },
      {
        path: "projects/owner-entity/:ownerEntityId",
        element: (
          <ProtectedRoute requirePermissions={["projects:read"]}>
            <OwnerEntityProjectsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "projects/military",
        element: (
          <ProtectedRoute requirePermissions={["projects:read"]}>
            <MilitaryProjectsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "projects/civilian",
        element: (
          <ProtectedRoute requirePermissions={["projects:read"]}>
            <CivilianProjectsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "projects/budget",
        element: (
          <ProtectedRoute requirePermissions={["projects:read"]}>
            <BudgetProjectsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "projects/create",
        element: (
          <ProtectedRoute requirePermissions={["projects:create:project"]}>
            <ProjectForm mode="create" />
          </ProtectedRoute>
        ),
      },
      {
        path: "projects/update/:id",
        element: (
          <ProtectedRoute requirePermissions={["projects:update:project"]}>
            <ProjectForm mode="update" />
          </ProtectedRoute>
        ),
      },
      {
        path: "projects/read/:id",
        element: (
          <ProtectedRoute requirePermissions={["projects:read"]}>
            <SpecificProject />
          </ProtectedRoute>
        ),
      },
      {
        path: "bill-of-quantitie",
        element: (
          <ProtectedRoute requirePermissions={["billOfQuantitie:read"]}>
            <BillOfQuantitie />
          </ProtectedRoute>
        ),
      },
      {
        path: "bill-of-quantitie/:id",
        element: (
          <ProtectedRoute requirePermissions={["billOfQuantitie:read"]}>
            <SpecificBillOfQuantitie />
          </ProtectedRoute>
        ),
      },
      {
        path: "bill-of-quantitie/update/:id",
        element: (
          <ProtectedRoute
            requirePermissions={["billOfQuantitie:update:billOfQuantitie"]}
          >
            <BillOfQuantitieForm mode="update" />
          </ProtectedRoute>
        ),
      },
      {
        path: "bill-of-quantitie/create",
        element: (
          <ProtectedRoute requirePermissions={["billOfQuantitie:create"]}>
            <BillOfQuantitieForm mode="create" />
          </ProtectedRoute>
        ),
      },
      {
        path: "boq-workflow",
        element: (
          <ProtectedRoute requirePermissions={["billOfQuantitie:read"]}>
            <BOQWorkflow />
          </ProtectedRoute>
        ),
      },
      {
        path: "boq-workflow/steps/:stageKey",
        element: (
          <ProtectedRoute requirePermissions={["billOfQuantitie:read"]}>
            <BOQWorkflowStepNew />
          </ProtectedRoute>
        ),
      },
      {
        path: "boq-workflow/steps/:stageKey/:id",
        element: (
          <ProtectedRoute requirePermissions={["billOfQuantitie:read", "billOfQuantitie:update"]}>
            <BOQWorkflowStagePageNew />
          </ProtectedRoute>
        ),
      },
      {
        path: "boq-workflow/steps/:stageKey/:id/branch/:branchKey",
        element: (
          <ProtectedRoute requirePermissions={["billOfQuantitie:read"]}>
            <BOQWorkflowStagePage />
          </ProtectedRoute>
        ),
      },
      {
        path: "boq-workflow/steps/:stageKey/:id/branch/:branchKey/employee/:employeeKey",
        element: (
          <ProtectedRoute requirePermissions={["billOfQuantitie:read"]}>
            <BOQWorkflowStagePage />
          </ProtectedRoute>
        ),
      },
      {
        path: "boq-branch",
        element: (
          <ProtectedRoute requirePermissions={["boqBranch:read"]}>
            <BOQBranchList />
          </ProtectedRoute>
        ),
      },
      {
        path: "boq-branch/create",
        element: (
          <ProtectedRoute requirePermissions={["boqBranch:create"]}>
            <BOQBranchForm mode="create" />
          </ProtectedRoute>
        ),
      },
      {
        path: "boq-branch/update/:id",
        element: (
          <ProtectedRoute requirePermissions={["boqBranch:update:boqBranch"]}>
            <BOQBranchForm mode="update" />
          </ProtectedRoute>
        ),
      },
      {
        path: "boq-branch/:id",
        element: (
          <ProtectedRoute requirePermissions={["boqBranch:read"]}>
            <SpecificBOQBranch />
          </ProtectedRoute>
        ),
      },
      {
        path: "boq-branch/steps/:stepNumber",
        element: (
          <ProtectedRoute requirePermissions={["boqBranch:read"]}>
            <BOQBranchStepPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "extract-advances",
        element: (
          <ProtectedRoute requirePermissions={["extractAdvances:read"]}>
            <ExtractAdvancesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "extract-advances/:id",
        element: (
          <ProtectedRoute requirePermissions={["extractAdvances:read"]}>
            <SpecificExtractAdvance />
          </ProtectedRoute>
        ),
      },
      {
        path: "extract-advances/edit/:id",
        element: (
          <ProtectedRoute requirePermissions={["extractAdvances:update"]}>
            <ExtractAdvanceEdit />
          </ProtectedRoute>
        ),
      },
      {
        path: "extract-advances/create",
        element: (
          <ProtectedRoute requirePermissions={["extractAdvances:create"]}>
            <ExtractAdvanceForm mode="create" />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts",
        element: (
          <ProtectedRoute requirePermissions={["contracts:read"]}>
            <Contracts />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts/create",
        element: (
          <ProtectedRoute requirePermissions={["contracts:create"]}>
            <AddContract />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts/update/:id",
        element: (
          <ProtectedRoute requirePermissions={["contracts:update"]}>
            <UpdateContract />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts/read/:id",
        element: (
          <ProtectedRoute requirePermissions={["contracts:read"]}>
            <SpecificContract />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts/variation/:id",
        element: (
          <ProtectedRoute requirePermissions={["contracts:update"]}>
            <VariationOrder />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts/consultant-value/:id",
        element: (
          <ProtectedRoute requirePermissions={["contracts:read"]}>
            <SpecificContractConsultantValue></SpecificContractConsultantValue>
          </ProtectedRoute>
        ),
      },
      {
        path: "materials",
        element: (
          <ProtectedRoute requirePermissions={["materials:read"]}>
            <Materials />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials/create",
        element: (
          <ProtectedRoute requirePermissions={["materials:create"]}>
            <AddingTransactionForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials/assign-to-companies",
        element: (
          <ProtectedRoute requirePermissions={["materials:create"]}>
            <AssignToCompaniesForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials/internal-transfer",
        element: (
          <ProtectedRoute requirePermissions={["materials:create"]}>
            <InternalTransferForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials/external-transfer",
        element: (
          <ProtectedRoute requirePermissions={["materials:create"]}>
            <ExternalTransferForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials/assign-to-contracts",
        element: (
          <ProtectedRoute requirePermissions={["materials:create"]}>
            <AssignToContractsForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials/assign-to-companies-page",
        element: (
          <ProtectedRoute requirePermissions={["materials:read"]}>
            <AssignToCompaniesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials/internal-transfer-page",
        element: (
          <ProtectedRoute requirePermissions={["materials:read"]}>
            <InternalTransferPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials/external-transfer-page",
        element: (
          <ProtectedRoute requirePermissions={["materials:read"]}>
            <ExternalTransferPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials/assign-to-contracts-page",
        element: (
          <ProtectedRoute requirePermissions={["materials:read"]}>
            <AssignToContractsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials/update/:id",
        element: (
          <ProtectedRoute requirePermissions={["materials:update"]}>
            <MaterialUpdate />
          </ProtectedRoute>
        ),
      },
      {
        path: "materials/read/:id",
        element: (
          <ProtectedRoute requirePermissions={["materials:read"]}>
            <MaterialTransactionDetail />
          </ProtectedRoute>
        ),
      },
      {
        path: "projects/:id/transfer-funds",
        element: (
          <ProtectedRoute requirePermissions={["projects:update:project"]}>
            <ProjectFinancialTransferForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "/projects/financial-transfer/:id",
        element: (
          <ProtectedRoute requirePermissions={["projects:update:project"]}>
            <ProjectFinancialTransferForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "procurements",
        element: (
          <ProtectedRoute requirePermissions={["procurements:read"]}>
            <Procurements />
          </ProtectedRoute>
        ),
      },
      {
        path: "procurements/create",
        element: (
          <ProtectedRoute requirePermissions={["procurements:create"]}>
            <ProcurementsForm mode="create" />
          </ProtectedRoute>
        ),
      },
      {
        path: "procurements/update/:id",
        element: (
          <ProtectedRoute requirePermissions={["procurements:update"]}>
            <ProcurementUpdate />
          </ProtectedRoute>
        ),
      },
      {
        path: "procurements/read/:id",
        element: (
          <ProtectedRoute requirePermissions={["procurements:read"]}>
            <ProcurementDetail />
          </ProtectedRoute>
        ),
      },
      {
        path: "project-financial-transfers",
        element: (
          <ProtectedRoute requirePermissions={["projects:read"]}>
            <ProjectFinancialTransferList />
          </ProtectedRoute>
        ),
      },
      {
        path: "users",
        element: (
          <ProtectedRoute requirePermissions="users:read">
            <User />
          </ProtectedRoute>
        ),
      },
      {
        path: "users/assign-office",
        element: (
          <ProtectedRoute requirePermissions="users:update">
            <AssignOfficeUsers />
          </ProtectedRoute>
        ),
      },
      {
        path: "user-permissions",
        element: (
          <ProtectedRoute roles={["SUPER_ADMIN", "Admin"]} uiPermissionPath="/user-permissions">
            <UserPermissions />
          </ProtectedRoute>
        ),
      },
      {
        path: "task-workflow",
        element: (
          <ProtectedRoute roles={["SUPER_ADMIN", "Admin"]}>
            <TaskWorkflow />
          </ProtectedRoute>
        ),
      },
      {
        path: "office-settings",
        element: (
          <ProtectedRoute roles={["SUPER_ADMIN", "Admin"]}>
            <OfficeSettings />
          </ProtectedRoute>
        ),
      },
      {
        path: "office-settings/:officeKey/sub-completions",
        element: (
          <ProtectedRoute roles={["SUPER_ADMIN", "Admin"]}>
            <OfficeSubCompletionTypes />
          </ProtectedRoute>
        ),
      },
      {
        path: "document-attachment-config",
        element: (
          <ProtectedRoute roles={["SUPER_ADMIN", "Admin"]}>
            <DocumentAttachmentConfig />
          </ProtectedRoute>
        ),
      },
      {
        path: "follow-up-office/manager-dashboard",
        element: <ProtectedRoute roles={["SUPER_ADMIN", "Admin", "Manager"]}><ManagerDashboard officeKey="follow_up" /></ProtectedRoute>,
      },
      {
        path: "boq-branch-office/manager-dashboard",
        element: <ProtectedRoute roles={["SUPER_ADMIN", "Admin", "Manager"]}><ManagerDashboard officeKey="boq_branch" /></ProtectedRoute>,
      },
      {
        path: "publishing-office/manager-dashboard",
        element: <ProtectedRoute roles={["SUPER_ADMIN", "Admin", "Manager"]}><ManagerDashboard officeKey="publishing" /></ProtectedRoute>,
      },
      {
        path: "contracts-office/manager-dashboard",
        element: <ProtectedRoute roles={["SUPER_ADMIN", "Admin", "Manager"]}><ManagerDashboard officeKey="contracts" /></ProtectedRoute>,
      },
      {
        path: "supplies-office/manager-dashboard",
        element: <ProtectedRoute roles={["SUPER_ADMIN", "Admin", "Manager"]}><ManagerDashboard officeKey="supplies" /></ProtectedRoute>,
      },
      {
        path: "procurement-office/manager-dashboard",
        element: <ProtectedRoute roles={["SUPER_ADMIN", "Admin", "Manager"]}><ManagerDashboard officeKey="purchasing" /></ProtectedRoute>,
      },
      {
        path: "maintenance-office/manager-dashboard",
        element: <ProtectedRoute roles={["SUPER_ADMIN", "Admin", "Manager"]}><ManagerDashboard officeKey="maintenance" /></ProtectedRoute>,
      },
      {
        path: "budget-office/manager-dashboard",
        element: <ProtectedRoute roles={["SUPER_ADMIN", "Admin", "Manager"]}><ManagerDashboard officeKey="budget" /></ProtectedRoute>,
      },
      {
        path: "accounting-office/manager-dashboard",
        element: <ProtectedRoute roles={["SUPER_ADMIN", "Admin", "Manager"]}><ManagerDashboard officeKey="accounts" /></ProtectedRoute>,
      },
      {
        path: "follow-up-office/employee-dashboard",
        element: <ProtectedRoute roles={["Employee"]}><EmployeeDashboard officeKey="follow_up" /></ProtectedRoute>,
      },
      {
        path: "boq-branch-office/employee-dashboard",
        element: <ProtectedRoute roles={["Employee"]}><EmployeeDashboard officeKey="boq_branch" /></ProtectedRoute>,
      },
      {
        path: "publishing-office/employee-dashboard",
        element: <ProtectedRoute roles={["Employee"]}><EmployeeDashboard officeKey="publishing" /></ProtectedRoute>,
      },
      {
        path: "contracts-office/employee-dashboard",
        element: <ProtectedRoute roles={["Employee"]}><EmployeeDashboard officeKey="contracts" /></ProtectedRoute>,
      },
      {
        path: "supplies-office/employee-dashboard",
        element: <ProtectedRoute roles={["Employee"]}><EmployeeDashboard officeKey="supplies" /></ProtectedRoute>,
      },
      {
        path: "procurement-office/employee-dashboard",
        element: <ProtectedRoute roles={["Employee"]}><EmployeeDashboard officeKey="purchasing" /></ProtectedRoute>,
      },
      {
        path: "maintenance-office/employee-dashboard",
        element: <ProtectedRoute roles={["Employee"]}><EmployeeDashboard officeKey="maintenance" /></ProtectedRoute>,
      },
      {
        path: "budget-office/employee-dashboard",
        element: <ProtectedRoute roles={["Employee"]}><EmployeeDashboard officeKey="budget" /></ProtectedRoute>,
      },
      {
        path: "accounting-office/employee-dashboard",
        element: <ProtectedRoute roles={["Employee"]}><EmployeeDashboard officeKey="accounts" /></ProtectedRoute>,
      },
      {
        path: "manager-dashboard/:officeKey/task/:id",
        element: <ManagerTaskDetailRoute />,
      },
      {
        path: "employee-dashboard/:officeKey/task/:id",
        element: <EmployeeTaskDetailRoute />,
      },
      {
        path: "task-detail-view",
        element: (
          <ProtectedRoute>
            <TaskDetailViewPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "users/read/:id",
        element: (
          <ProtectedRoute requirePermissions="users:read">
            <SpecificUser />
          </ProtectedRoute>
        ),
      },
      {
        path: "users/create",
        element: (
          <ProtectedRoute requirePermissions="users:create">
            <AddUser />
          </ProtectedRoute>
        ),
      },
      {
        path: "users/permissions/:id",
        element: (
          <ProtectedRoute requirePermissions="users:updatePermissions">
            <UserPermissions />
          </ProtectedRoute>
        ),
      },
      {
        path: "users/update/:id",
        element: (
          <ProtectedRoute requirePermissions="users:update">
            <UpdateUser />
          </ProtectedRoute>
        ),
      },
      {
        path: "authentication-requests",
        element: (
          <ProtectedRoute requirePermissions={["authenticationRequests:read"]}>
            <AuthenticationRequests />
          </ProtectedRoute>
        ),
      },
      {
        path: "authentication-requests/create",
        element: (
          <ProtectedRoute requirePermissions={["authenticationRequests:create"]}>
            <AddAuthenticationRequest />
          </ProtectedRoute>
        ),
      },
      {
        path: "authentication-requests/:id",
        element: (
          <ProtectedRoute requirePermissions={["authenticationRequests:read"]}>
            <SpecificAuthenticationRequest />
          </ProtectedRoute>
        ),
      },
      {
        path: "authentication-requests/update/:id",
        element: (
          <ProtectedRoute requirePermissions={["authenticationRequests:update"]}>
            <UpdateAuthenticationRequest />
          </ProtectedRoute>
        ),
      },
      {
        path: "publishing-office/projects-details",
        element: (
          <ProtectedRoute>
            <ProjectsDetails />
          </ProtectedRoute>
        ),
      },
      {
        path: "publishing-office/projects-data",
        element: (
          <ProtectedRoute>
            <ProjectsData />
          </ProtectedRoute>
        ),
      },
      {
        path: "financial-registration",
        element: (
          <ProtectedRoute>
            <FinancialRegistration />
          </ProtectedRoute>
        ),
      },
      {
        path: "financial-transactions",
        element: (
          <ProtectedRoute>
            <FinancialTransactions />
          </ProtectedRoute>
        ),
      },
      {
        path: "procedures",
        element: (
          <ProtectedRoute>
            <Procedures />
          </ProtectedRoute>
        ),
      },
      {
        path: "procedures/create",
        element: (
          <ProtectedRoute>
            <CreateProcedureForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "financial-procedures",
        element: (
          <ProtectedRoute>
            <FinancialProcedures />
          </ProtectedRoute>
        ),
      },
      {
        path: "ProjectFinancialStatus",
        element: (
          <ProtectedRoute>
            <ProjectFinancialStatus />
          </ProtectedRoute>
        ),
      },
      {
        path: "financial-procedures/create",
        element: (
          <ProtectedRoute>
            <CreateFinancialProcedureForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "financial-status",
        element: (
          <ProtectedRoute>
            <FinancialStatus />
          </ProtectedRoute>
        ),
      },
      {
        path: "financial-status/create",
        element: (
          <ProtectedRoute>
            <CreateFinancialStatusForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "project-publication",
        element: (
          <ProtectedRoute>
            <ProjectPublication />
          </ProtectedRoute>
        ),
      },
      {
        path: "collections",
        element: (
          <ProtectedRoute>
            <Collections />
          </ProtectedRoute>
        ),
      },
      {
        path: "booklet-sales",
        element: (
          <ProtectedRoute>
            <BookletSales />
          </ProtectedRoute>
        ),
      },
      {
        path: "publication-memos",
        element: (
          <ProtectedRoute>
            <PublicationMemos />
          </ProtectedRoute>
        ),
      },
      {
        path: "task-activity-report",
        element: (
          <ProtectedRoute>
            <TaskActivityReport />
          </ProtectedRoute>
        ),
      },
      {
        path: "employee-task-stats",
        element: (
          <ProtectedRoute>
            <EmployeeTaskStats />
          </ProtectedRoute>
        ),
      },
      {
        path: "employee-task-detail/:id",
        element: (
          <ProtectedRoute roles={["SUPER_ADMIN", "Admin", "Manager"]}>
            <EmployeeTaskDetail />
          </ProtectedRoute>
        ),
      },
      {
        path: "maintenance-reports",
        element: (
          <ProtectedRoute>
            <MaintenanceReports />
          </ProtectedRoute>
        ),
      },
      {
        path: "maintenance-reports/create",
        element: (
          <ProtectedRoute>
            <CreateMaintenanceReportForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "budget-office/contract-budget-statement",
        element: (
          <ProtectedRoute>
            <ContractBudgetStatement />
          </ProtectedRoute>
        ),
      },
      {
        path: "ProjectProcedures",
        element: (
          <ProtectedRoute>
            <ProjectProcedures />
          </ProtectedRoute>
        ),
      },
      {
        path: "PurchasesProjectProcedures",

        element: (
          <ProtectedRoute>
            <PurchasesProjectProcedures />
          </ProtectedRoute>
        ),
      },
      {
        path: "procurement-office/project-procedures",
        element: (
          <ProtectedRoute>
            <PurchasesProjectProcedures />
          </ProtectedRoute>
        ),
      },
      {
        path: "PurchasesFinancialProcedures",
        element: (
          <ProtectedRoute>
            <PurchasesFinancialProcedures />
          </ProtectedRoute>
        ),
      },
      {
        path: "procurement-office/financial-procedures",
        element: (
          <ProtectedRoute>
            <PurchasesFinancialProcedures />
          </ProtectedRoute>
        ),
      },
      {
        path: "procurement-office/projects-details",
        element: (
          <ProtectedRoute>
            <ProjectsDetails />
          </ProtectedRoute>
        ),
      },

      {
        path: "FinancialActions",
        element: (
          <ProtectedRoute>
            <FinancialActions />
          </ProtectedRoute>
        ),
      },

      {
        path: "budget-office/contract-budget-statement/form",
        element: (
          <ProtectedRoute>
            <ContractBudgetStatementFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "budget-office/contract-budget-statement/form/:statementId",
        element: (
          <ProtectedRoute>
            <ContractBudgetStatementFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "budget-office/financial-deductions",
        element: (
          <ProtectedRoute>
            <FinancialDeductions />
          </ProtectedRoute>
        ),
      },
      {
        path: "project-collection-followup",
        element: (
          <ProtectedRoute>
            <ProjectCollectionFollowupHome />
          </ProtectedRoute>
        ),
      },
      {
        path: "project-collection-followup/settlements",
        element: (
          <ProtectedRoute>
            <SettlementsFollowupPage />
          </ProtectedRoute>
        ),
      },

      {
        path: "project-collection-followup/reports",
        element: (
          <ProtectedRoute>
            <ReportsPrintPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "project-collection-followup/project-status",
        element: (
          <ProtectedRoute>
            <ProjectStatusRegisterPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "project-collection-followup/sales-tax",
        element: (
          <ProtectedRoute>
            <SalesTaxFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "project-collection-followup/sales-tax/:projectId",
        element: (
          <ProtectedRoute>
            <SalesTaxFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "project-collection-followup/project-status/:id",
        element: (
          <ProtectedRoute>
            <ProjectStatusRegisterPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "guarantee-letters",
        element: (
          <ProtectedRoute>
            <GuaranteeLettersHome />
          </ProtectedRoute>
        ),
      },
      {
        path: "guarantee-letters/claims-tracking",
        element: (
          <ProtectedRoute>
            <ClaimsTrackingPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "guarantee-letters/reports",
        element: (
          <ProtectedRoute>
            <GuaranteeReportsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "guarantee-letters/register",
        element: (
          <ProtectedRoute>
            <RegisterGuaranteeLettersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "procurement/memos",
        element: (
          <ProtectedRoute>
            <ProcurementMemos />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts-office/projects-details",
        element: (
          <ProtectedRoute>
            <ProjectsDetails />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts-office/projects-data",
        element: (
          <ProtectedRoute>
            <ProjectsData />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts-office/procedures",
        element: (
          <ProtectedRoute>
            <ProjectProcedures />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts-office/booklet-sales",
        element: (
          <ProtectedRoute>
            <BookletSales />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts-office/financial-registration",
        element: (
          <ProtectedRoute>
            <FinancialRegistration />
          </ProtectedRoute>
        ),
      },
      {
        path: "contracts-office/financial-actions",
        element: (
          <ProtectedRoute>
            <FinancialActions />
          </ProtectedRoute>
        ),
      },
      {
        path: "budget-office/financial-status",
        element: (
          <ProtectedRoute>
            <ProjectFinancialStatus />
          </ProtectedRoute>
        ),
      },
      {
        path: "signatures",
        element: (
          <ProtectedRoute>
            <Signatures />
          </ProtectedRoute>
        ),
      },
      {
        path: "*",
        element: (
          <ProtectedRoute>
            <NotFound />
          </ProtectedRoute>
        ),
      },
    ],
  },
]);

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Provider store={store}>
        <Toaster position="bottom-right" />
        <Suspense fallback={<Loading />}>
          <RouterProvider router={router} />
        </Suspense>
        <ReactQueryDevtools initialIsOpen={false} />
      </Provider>
    </QueryClientProvider>
  );
}
