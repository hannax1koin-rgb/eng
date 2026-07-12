import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import AppSelect from "../../../ui/AppSelect/AppSelect";
import formatNumber from "../../../../utils/formatNumber";
import { getAllContracts } from "../../../../api/contractAPI";
import { getExtractAdvances } from "../../../../api/extractAdvancesApi";
import { getAllPaymentOrders } from "../../../../api/paymentOrder";
import { getCompanies } from "../../../../api/companyAPI";
import { useExport } from "../ExportContext";
import DataTable from "../../../common/DataTabel/DataTable";
import ColumnSelector from "../../../common/ColumnSelector/ColumnSelector";
import TableEnterSearch from "./TableEnterSearch";
import { rowMatchesSearch } from "./tableSearchUtils";
import { getVisibleColumnKeys, usePersistentColumnVisibility } from "./useTablePreferences";
import {
  getFirstOrganizationalUnitName,
  getLastOrganizationalUnitName,
} from "../../../../utils/organizationalUnitDisplay";

const EMPTY = "—";
const MAX_VISIBLE_COLUMNS = 10;

/**
 * @typedef {Object} ContractsDisbursementRow
 * @property {string} committeeNumber
 * @property {string} contractNumber
 * @property {string} contractName
 * @property {string} formNumber
 * @property {string} company
 * @property {string} registrationNumber
 * @property {string} mainOrganizationalUnit
 * @property {string} subOrganizationalUnit
 * @property {string} project
 * @property {number} commitmentValue
 * @property {number} contractValue
 * @property {number} paid
 * @property {number} deductedRawMaterials
 * @property {number} remainingRawMaterials
 * @property {number} paidExcludingRaw
 * @property {number} actualPaid
 * @property {number} lastExtractNetUnpaid
 * @property {number} lastExtractDeductedRaw
 * @property {number} lastExtractNetUnpaidNoRaw
 * @property {number} availableForDisbursement
 * @property {string} paymentNumberOrStatus
 * @property {string} mainUnit
 * @property {string} subUnit
 * @property {string} notes
 */

/** @type {ContractsDisbursementRow[]} */
const seedRows = [
  {
    committeeNumber: "8",
    contractNumber: "342168",
    contractName: "أعمال الاستشارات الهندسية والإشراف على تنفيذ أعمال التشطيبات لعدد (63) عمارة نموذج (F) أرقام من (44 إلى 45)، (47)، (50 إلى 65)، (74 إلى 110)، (138 إلى 144) بجوهرة العاصمة بالعاصمة الإدارية الجديدة",
    formNumber: null,
    company: "برفكت للاستشارات الهندسية",
    registrationNumber: "666542",
    mainOrganizationalUnit: "اللواء 150",
    subOrganizationalUnit: "الكتيبة 577",
    project: "ضاحية ديما",
    commitmentValue: 23252002,
    contractValue: 23252002,
    paid: 23252002,
    deductedRawMaterials: 0,
    remainingRawMaterials: 0,
    paidExcludingRaw: 23252002,
    actualPaid: 23252002,
    lastExtractNetUnpaid: 0,
    lastExtractDeductedRaw: 0,
    lastExtractNetUnpaidNoRaw: 0,
    availableForDisbursement: 700000,
    paymentNumberOrStatus: "",
    mainUnit: "إدارة",
    subUnit: "تأمينات",
    notes: "",
  },
  {
    committeeNumber: "",
    contractNumber: "521/22/مبانى",
    contractName: "توريد رخام لزوم المشايات لنموذج عمارات (F) لمشروع إنشاء تجمع سكني جديد (جوهرة العاصمة) بالعاصمة الإدارية الجديدة",
    formNumber: null,
    company: "مصنع الجلالة للرخام والجرانيت",
    registrationNumber: "34456",
    mainOrganizationalUnit: "اللواء 151",
    subOrganizationalUnit: "الكتيبة 578",
    project: "ضاحية ديما",
    commitmentValue: 20333820,
    contractValue: 20333820,
    paid: 20333820,
    deductedRawMaterials: 40,
    remainingRawMaterials: 0,
    paidExcludingRaw: 20333780,
    actualPaid: 20333780,
    lastExtractNetUnpaid: 0,
    lastExtractDeductedRaw: 0,
    lastExtractNetUnpaidNoRaw: 0,
    availableForDisbursement: 700000,
    paymentNumberOrStatus: "1234",
    mainUnit: "هيئة",
    subUnit: "تأمينات",
    notes: "",
  },
];

const columns = [
  { key: "committeeNumber", header: "رقم اللجنة" },
  { key: "contractNumber", header: "رقم العقد" },
  { key: "contractName", header: "اسم العقد / أمر التوريد", longText: true },
  { key: "formNumber", header: "رقم الاستمارة" },
  { key: "company", header: "الشركة", filterable: true },
  { key: "registrationNumber", header: "رقم السجل" },
  { key: "mainOrganizationalUnit", header: "الوحدة الرئيسية", filterable: true },
  { key: "subOrganizationalUnit", header: "الوحدة الفرعية", filterable: true },
  { key: "project", header: "المشروع", filterable: true },
  { key: "commitmentValue", header: "قيمة الارتباط", numeric: true },
  { key: "contractValue", header: "قيمة التعاقد", numeric: true },
  { key: "paid", header: "المنصرف", numeric: true },
  { key: "deductedRawMaterials", header: "الخامات المخصمة", numeric: true },
  { key: "remainingRawMaterials", header: "الخامات المتبقية", numeric: true },
  { key: "paidExcludingRaw", header: "المنصرف بدون خامات", numeric: true },
  { key: "actualPaid", header: "المنصرف الفعلي", numeric: true },
  { key: "lastExtractNetUnpaid", header: "صافي آخر مستخلص غير منصرف", numeric: true },
  { key: "lastExtractDeductedRaw", header: "الخامات المخصمة على آخر مستخلص", numeric: true },
  { key: "lastExtractNetUnpaidNoRaw", header: "صافي آخر مستخلص غير منصرف بدون خامات", numeric: true },
  { key: "availableForDisbursement", header: "قيمة المتاح للصرف بالمشروع", numeric: true },
  { key: "paymentNumberOrStatus", header: "رقم الدفعة / حالة التسوية" },
  { key: "mainUnit", header: "التمام الرئيسي", filterable: true },
  { key: "subUnit", header: "التمام الفرعي", filterable: true },
  { key: "notes", header: "الملاحظات" },
];
const SUB_COMPLETION_GUARDED_FIELDS = new Set([
  "paid",
  "paidExcludingRaw",
  "actualPaid",
  "lastExtractNetUnpaid",
  "lastExtractDeductedRaw",
  "lastExtractNetUnpaidNoRaw",
  "availableForDisbursement",
]);

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const extractId = (entity) => entity?._id || entity?.id || entity;

const matchesColumnFilter = (cellValue, filterValue) => {
  const normalizedCell = String(cellValue ?? "").toLowerCase();
  if (Array.isArray(filterValue)) {
    if (filterValue.length === 0) return true;
    return filterValue.some((value) => normalizedCell === String(value ?? "").toLowerCase());
  }
  const normalizedFilter = String(filterValue ?? "").trim().toLowerCase();
  if (!normalizedFilter) return true;
  return normalizedCell.includes(normalizedFilter);
};

export default function ContractsAndDisbursement() {
  const { registerTabData, unregisterTabData } = useExport();
  const [pageSize, setPageSize] = useState(10);
  const [pageIndex, setPageIndex] = useState(0);
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
  const [filters] = useState({
    company: [],
    mainOrganizationalUnit: [],
    subOrganizationalUnit: [],
    project: [],
    mainUnit: [],
    subUnit: [],
  });

  const { data: contractsRes, isLoading: contractsLoading } = useQuery({
    queryKey: ["contractsAndDisbursementContracts"],
    queryFn: () => getAllContracts({ page: 1, limit: 2000 }),
  });

  const { data: extractsRes, isLoading: extractsLoading } = useQuery({
    queryKey: ["contractsAndDisbursementExtracts"],
    queryFn: () => getExtractAdvances({ page: 1, limit: 3000 }),
  });

  const { data: paymentOrdersRes, isLoading: paymentOrdersLoading } = useQuery({
    queryKey: ["contractsAndDisbursementPaymentOrders"],
    queryFn: () => getAllPaymentOrders({ page: 1, limit: 3000 }),
  });

  const { data: companiesRes, isLoading: companiesLoading } = useQuery({
    queryKey: ["contractsAndDisbursementCompanies"],
    queryFn: () => getCompanies({ page: 1, limit: 3000 }),
  });

  const rows = useMemo(() => {
    const contracts = contractsRes?.data || [];
    const extracts = extractsRes?.data || [];
    const paymentOrders = paymentOrdersRes || [];
    const companies = companiesRes?.data || [];
    const companyRegisterById = new Map(companies.map((company) => [company._id, company.commercialRegister]));

    if (!contracts.length) return seedRows;

    return contracts.map((contract) => {
      const contractId = contract._id;
      const contractExtracts = extracts.filter((extract) => extractId(extract.contract) === contractId);
      const contractPaymentOrders = paymentOrders.filter((paymentOrder) => extractId(paymentOrder.contract) === contractId);

      const sortedExtracts = [...contractExtracts].sort((a, b) => {
        const dateA = new Date(a.createdAt || a.receiptDate || 0);
        const dateB = new Date(b.createdAt || b.receiptDate || 0);
        return dateB - dateA;
      });

      const latestExtract = sortedExtracts[0];
      const totalExtractsValue = contractExtracts.reduce((sum, extract) => sum + toNumber(extract.extractValue), 0);
      const totalPaymentOrdersValue = contractPaymentOrders.reduce((sum, paymentOrder) => sum + toNumber(paymentOrder.amount), 0);
      const paid = totalExtractsValue + totalPaymentOrdersValue;
      const deductedRawMaterials = contractExtracts.reduce((sum, extract) => sum + toNumber(extract.totalDeductedMaterials || extract.deductedMaterials), 0);
      const remainingRawMaterials = toNumber(contract.totalUnsettledMaterials);
      const paidExcludingRaw = paid - deductedRawMaterials;
      const actualPaid = toNumber(contract.totalDisbursed) || paidExcludingRaw;
      const lastExtractNetUnpaid = toNumber(latestExtract?.netExtract || latestExtract?.extractValue);
      const lastExtractDeductedRaw = toNumber(latestExtract?.totalDeductedMaterials || latestExtract?.deductedMaterials);
      const lastExtractNetUnpaidNoRaw = latestExtract?.netExtractWithoutMaterials !== undefined
        ? toNumber(latestExtract.netExtractWithoutMaterials)
        : lastExtractNetUnpaid - lastExtractDeductedRaw;
      const hasSubCompletion = contract.subCompletion === true;

      return {
        committeeNumber: contract.committeeNumber || contract.securityApprovalCode || "",
        contractNumber: contract.contractNumber || "",
        contractName: contract.contractName || "",
        formNumber: latestExtract?.extractType || "",
        company: contract.companyName || contract.company?.companyName || "",
        registrationNumber: companyRegisterById.get(String(extractId(contract.company))) || "",
        mainOrganizationalUnit: getFirstOrganizationalUnitName(contract.organizationalUnit, ""),
        subOrganizationalUnit: getLastOrganizationalUnitName(contract.organizationalUnit, ""),
        project: contract.projectName || contract.project?.name || "",
        commitmentValue: toNumber(contract.contractValue),
        contractValue: toNumber(contract.contractValue),
        paid: hasSubCompletion ? paid : 0,
        deductedRawMaterials,
        remainingRawMaterials,
        paidExcludingRaw: hasSubCompletion ? paidExcludingRaw : 0,
        actualPaid: hasSubCompletion ? actualPaid : 0,
        lastExtractNetUnpaid: hasSubCompletion ? lastExtractNetUnpaid : 0,
        lastExtractDeductedRaw: hasSubCompletion ? lastExtractDeductedRaw : 0,
        lastExtractNetUnpaidNoRaw: hasSubCompletion ? lastExtractNetUnpaidNoRaw : 0,
        availableForDisbursement: hasSubCompletion ? Math.max(0, toNumber(contract.contractValue) - paid) : 0,
        paymentNumberOrStatus: latestExtract?.paymentNumber || contractPaymentOrders[0]?.paymentNumber || contractPaymentOrders[0]?.status || "",
        mainUnit: contract.mainUnit || "",
        subUnit: contract.subUnit || "",
        notes: contract.notes || "",
        hasSubCompletion,
      };
    });
  }, [contractsRes, extractsRes, paymentOrdersRes, companiesRes]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) =>
      (filters.company.length === 0 || filters.company.includes(row.company))
      && (filters.mainOrganizationalUnit.length === 0 || filters.mainOrganizationalUnit.includes(row.mainOrganizationalUnit))
      && (filters.subOrganizationalUnit.length === 0 || filters.subOrganizationalUnit.includes(row.subOrganizationalUnit))
      && (filters.project.length === 0 || filters.project.includes(row.project))
      && (filters.mainUnit.length === 0 || filters.mainUnit.includes(row.mainUnit))
      && (filters.subUnit.length === 0 || filters.subUnit.includes(row.subUnit)),
    );
  }, [rows, filters]);

  const filteredData = useMemo(() => {
    if (!columnFilters.length) return filteredRows;
    return filteredRows.filter((row) =>
      columnFilters.every((f) => {
        const val = row[f.id];
        return matchesColumnFilter(val, f.value);
      }),
    );
  }, [filteredRows, columnFilters]);
  const visibleColumnIds = useMemo(() => columns.map((column) => column.key), []);
  const defaultVisibleColumnIds = useMemo(() => columns.slice(0, MAX_VISIBLE_COLUMNS).map((column) => column.key), []);
  const { columnVisibility, setColumnVisibility } = usePersistentColumnVisibility({
    tableId: "contracts_and_disbursement",
    columns: visibleColumnIds.map((id) => ({ id })),
    defaultVisibleColumnIds,
  });
  const visibleColumnKeys = useMemo(() => getVisibleColumnKeys(visibleColumnIds.map((id) => ({ id })), columnVisibility), [visibleColumnIds, columnVisibility]);

  const searchedData = useMemo(
    () => filteredData.filter((row) => rowMatchesSearch(row, searchTerm, visibleColumnKeys)),
    [filteredData, searchTerm, visibleColumnKeys],
  );

  const displayedColumns = columns.filter((column) => columnVisibility[column.key] !== false);
  const isLoading = contractsLoading || extractsLoading || paymentOrdersLoading || companiesLoading;
  const pageCount = Math.max(1, Math.ceil(searchedData.length / pageSize));
  const pagedData = searchedData.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
  useEffect(() => {
    registerTabData("ContractsAndDisbursement", searchedData, displayedColumns);
    return () => unregisterTabData("ContractsAndDisbursement");
  }, [searchedData]);

  return (
    <section className="p-4" dir="rtl">
      <h2 className="text-xl text-primary-500 font-bold mb-4">التعاقدات والصرف</h2>
      <TableEnterSearch
        value={searchTerm}
        onChange={(value) => { setSearchTerm(value); setPageIndex(0); }}
        placeholder="بحث..."
      />
      <div className="mb-3 flex justify-end">
        <ColumnSelector
          columns={columns.map((column) => ({ id: column.key, header: column.header }))}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          isOpen={isColumnSelectorOpen}
          setIsOpen={setIsColumnSelectorOpen}
          buttonLabel="الاعمدة"
        />
      </div>

      <DataTable
        data={pagedData}
        columnFilterMode="dropdown"
        disableServerSuggestions={true}
        filterOptionRows={filteredRows}
        columns={displayedColumns.map((column) => ({
          accessorKey: column.key,
          header: column.header,
          meta: { filterType: column.numeric ? "number" : "text" },
          cell: ({ getValue, row }) => {
            const value = getValue();
            if (column.numeric) {
              if (!row.original?.hasSubCompletion && SUB_COMPLETION_GUARDED_FIELDS.has(column.key)) {
                return EMPTY;
              }
              return formatNumber(toNumber(value));
            }
            return value || EMPTY;
          },
        }))}
        loading={isLoading}
        pageCount={pageCount}
        totalRecords={searchedData.length}
        pageIndex={pageIndex}
        pageSize={pageSize}
        sorting={sorting}
        onPageChange={setPageIndex}
        onPageSizeChange={(size) => { setPageSize(size); setPageIndex(0); }}
        onSortingChange={setSorting}
        columnFilters={columnFilters}
        onColumnFiltersChange={(filters) => { setColumnFilters(filters); setPageIndex(0); }}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={setColumnVisibility}
        highlightFirstRow={Boolean(searchTerm)}
        showTableToolbar={false}
      />
    </section>
  );
}

