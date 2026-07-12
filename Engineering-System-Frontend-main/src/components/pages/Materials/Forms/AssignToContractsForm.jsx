import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import { translateError } from "../../../../utils/errorTranslator";
import {
  FaSave,
  FaTimes,
  FaMagic,
  FaList,
  FaFilter,
  FaTimesCircle,
  FaCheckSquare,
  FaSquare,
  FaTrash,
} from "react-icons/fa";
import { FiRefreshCcw } from "react-icons/fi";

import {
  allocateToContracts,
  getMaterialTransactions,
} from "../../../../api/materialsAPI";
import { getProjects } from "../../../../api/projectApi";
import { getContractsByCompanies, updateContract } from "../../../../api/contractAPI";
import Button from "../../../ui/Button/Button";
import AppSelect from "../../../ui/AppSelect/AppSelect";
import PageTitle from "../../../ui/PageTitle/PageTitle";
import Loading from "../../../common/Loading/Loading";
import Can from "../../../common/Can/Can";

// ----------------------------------------------------------------------
// Constants
// ----------------------------------------------------------------------
const MATERIAL_TABS = [
  { id: "حديد", label: "حديد" },
  { id: "اسمنت", label: "اسمنت" },
  { id: "طوب", label: "طوب" },
  { id: "سيراميك", label: "سيراميك" },
  { id: "خرسانة", label: "خرسانة" },
  { id: "اخشاب", label: "اخشاب" },
  { id: "صحي", label: "صحي" },
  { id: "متنوع", label: "متنوع" },
];

const QUANTITY_BASED_TABS = ["حديد", "اسمنت"];

// ----------------------------------------------------------------------
// Helper: get category (steelPrice / cementPrice)
// ----------------------------------------------------------------------
function getCategory(rowData, materialType) {
  if (materialType === "حديد") {
    return rowData.steelPrice || rowData.entitySteelPrice || 0;
  }
  if (materialType === "اسمنت") {
    return rowData.cementPrice || rowData.entityCementPrice || 0;
  }
  return 0;
}

// ----------------------------------------------------------------------
// Non‑deducted details modal
// ----------------------------------------------------------------------
function NonDeductedModal({ isOpen, onClose, contractId, contractName }) {
  const { data: transactionsRes, isLoading } = useQuery({
    queryKey: ["contractTransactions", contractId],
    queryFn: () =>
      getMaterialTransactions({
        contract: contractId,
        page: 1,
        limit: 10000,
      }),
    enabled: isOpen && !!contractId,
  });

  const aggregatedData = useMemo(() => {
    if (!transactionsRes?.data) return [];
    const materialMap = new Map();
    transactionsRes.data.forEach((trans) => {
      if (!trans.contractAllocations) return;
      trans.contractAllocations.forEach((alloc) => {
        const allocContractId = alloc.contract?._id || alloc.contract;
        if (String(allocContractId) !== String(contractId)) return;
        const materialType = trans.materialType;
        const category = trans.category || 0;
        const allocatedQuantity = alloc.allocatedQuantity || 0;
        const allocatedValue = alloc.allocatedValue || 0;
        const deductedValue = alloc.deductedValue || 0;
        if (!materialMap.has(materialType)) {
          materialMap.set(materialType, {
            materialType,
            category,
            totalAllocatedQuantity: 0,
            totalAllocatedValue: 0,
            totalDeducted: 0,
          });
        }
        const record = materialMap.get(materialType);
        record.totalAllocatedQuantity += allocatedQuantity;
        record.totalAllocatedValue += allocatedValue;
        record.totalDeducted += deductedValue;
        record.category = category;
      });
    });
    return Array.from(materialMap.values()).map((item) => ({
      ...item,
      remaining: item.totalAllocatedValue - item.totalDeducted,
    }));
  }, [transactionsRes, contractId]);

  const totalRemaining = useMemo(
    () => aggregatedData.reduce((sum, item) => sum + item.remaining, 0),
    [aggregatedData]
  );
  const formatNumber = (num) => (num || 0).toLocaleString();

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl p-6 max-w-5xl w-full mx-4 max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-800">
            تفاصيل الخامات غير المخصومة - {contractName}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl font-bold"
          >
            ×
          </button>
        </div>
        {isLoading ? (
          <div className="text-center py-8">جاري التحميل...</div>
        ) : aggregatedData.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-right">نوع الخام</th>
                    <th className="px-3 py-2 text-center">الكمية المسكنة</th>
                    <th className="px-3 py-2 text-center">الفئة</th>
                    <th className="px-3 py-2 text-center">اجمالي التسكين</th>
                    <th className="px-3 py-2 text-center">اجمالي الخصم</th>
                    <th className="px-3 py-2 text-center">اجمالي المتبقي</th>
                  </tr>
                </thead>
                <tbody>
                  {aggregatedData.map((item, i) => (
                    <tr key={i} className="border-t hover:bg-gray-50">
                      <td className="px-3 py-2">{item.materialType}</td>
                      <td className="px-3 py-2 text-center">
                        {formatNumber(item.totalAllocatedQuantity)}
                      </td>
                      <td className="px-3 py-2 text-center">{formatNumber(item.category)}</td>
                      <td className="px-3 py-2 text-center">
                        {formatNumber(item.totalAllocatedValue)}
                      </td>
                      <td className="px-3 py-2 text-center">{formatNumber(item.totalDeducted)}</td>
                      <td className="px-3 py-2 text-center font-bold text-green-700">
                        {formatNumber(item.remaining)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 text-left font-bold text-lg border-t pt-4">
              الإجمالي المتبقي: {formatNumber(totalRemaining)} ج.م
            </div>
          </>
        ) : (
          <p className="text-gray-500 text-center py-4">لا توجد بيانات</p>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// Filter Input Component (inline under header)
// ----------------------------------------------------------------------
function FilterInput({ active, columnKey, value, onChange, onClear, placeholder = "فلتر..." }) {
  if (!active) return null;
  return (
    <div className="mt-1 flex items-center gap-1">
      <input
        type="text"
        placeholder={placeholder}
        className="w-full px-2 py-1 text-xs border rounded focus:ring-blue-500 focus:border-blue-500"
        value={value || ""}
        onChange={(e) => onChange(columnKey, e.target.value)}
        autoFocus
      />
      {value && (
        <button
          type="button"
          onClick={() => onClear(columnKey)}
          className="text-red-500 hover:text-red-700"
        >
          <FaTimesCircle size={14} />
        </button>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// Table Row Component (without memo to ensure updates)
// ----------------------------------------------------------------------
function TableRow({
  contract,
  materialType,
  isQuantityBased,
  index,
  companyAssignedTotals,
  getCompanyCurrentSum,
  getCurrentAllocation,
  contractNonDeductedTotals,
  getEffectiveCategory,
  categoryOverrides,
  setCategoryOverrides,
  watch,
  setValue,
  control,
  toggleRowSelection,
  isSelected,
  handleNonDeductedClick,
}) {
  const companyId = String(contract.company?._id || contract.company || "");
  const assignedToCompany = companyAssignedTotals[companyId]?.assignedToCompany || 0;
  const currentCompanySum = getCompanyCurrentSum(companyId);
  const remainingLive = assignedToCompany - currentCompanySum;

  const currentAlloc = getCurrentAllocation(contract._id) || { quantity: 0, value: 0 };
  const currentQuantity = parseFloat(currentAlloc.quantity) || 0;
  const currentValue = parseFloat(currentAlloc.value) || 0;

  const category = isQuantityBased ? getEffectiveCategory(contract._id, contract) : 0;
  const contractStatus = contract.isContracted ? "تم" : "لم يتم";
  const statusBadgeClass = contract.isContracted
    ? "bg-green-100 text-green-800"
    : "bg-red-100 text-red-800";

  const availableCategories = [];
  if (materialType === "حديد") {
    if (contract.steelPrice > 0)
      availableCategories.push({ label: "سعر الحديد", value: contract.steelPrice });
    if (contract.entitySteelPrice > 0)
      availableCategories.push({ label: "سعر جهة الإسناد", value: contract.entitySteelPrice });
    if (contract.indicativeCategory > 0)
      availableCategories.push({ label: "فئة إرشادية", value: contract.indicativeCategory });
  } else if (materialType === "اسمنت") {
    if (contract.cementPrice > 0)
      availableCategories.push({ label: "سعر الاسمنت", value: contract.cementPrice });
    if (contract.entityCementPrice > 0)
      availableCategories.push({ label: "سعر جهة الإسناد", value: contract.entityCementPrice });
    if (contract.indicativeCategory > 0)
      availableCategories.push({ label: "فئة إرشادية", value: contract.indicativeCategory });
  }

  const totalNonDeducted = contractNonDeductedTotals[String(contract._id)] || 0;

  return (
    <tr className={`hover:bg-gray-50 transition-colors ${!contract.isContracted ? "bg-yellow-50/30" : ""}`}>
      <td className="px-3 py-3 text-center">
        <button type="button" onClick={() => toggleRowSelection(contract._id)}>
          {isSelected ? (
            <FaCheckSquare className="text-blue-500" />
          ) : (
            <FaSquare className="text-gray-400" />
          )}
        </button>
      </td>
      <td className="px-3 py-3 whitespace-nowrap font-medium text-gray-900">
        {contract.companyName || contract.company?.companyName}
      </td>
      {isQuantityBased ? (
        <>
          <td className="px-3 py-3 text-center">{assignedToCompany.toLocaleString()}</td>
          <td className="px-3 py-3 text-center font-bold text-blue-600">
            {currentCompanySum.toLocaleString()}
          </td>
          <td className="px-3 py-3 text-center font-bold text-red-600">
            {remainingLive.toLocaleString()}
          </td>
          <td className="px-3 py-3 text-gray-700">{contract.contractName}</td>
          <td className="px-3 py-3 text-gray-500">{contract.committeeNumber}</td>
          <td className="px-3 py-3 text-center">{contract.contractValue?.toLocaleString()}</td>

          <td className="px-3 py-3 text-center">
            <div className="flex flex-col items-center gap-1">
              {categoryOverrides[contract._id] !== undefined ? (
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.01"
                    className="w-20 border border-indigo-400 rounded px-1 py-0.5 text-sm text-center focus:ring-indigo-500 focus:border-indigo-500"
                    value={categoryOverrides[contract._id]}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      setCategoryOverrides((prev) => ({ ...prev, [contract._id]: val }));
                      const qty = parseFloat(watch(`contractAllocations.${index}.quantity`)) || 0;
                      if (qty > 0) {
                        setValue(`contractAllocations.${index}.value`, (qty * val).toFixed(2));
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="text-xs text-red-400 hover:text-red-600"
                    onClick={() =>
                      setCategoryOverrides((prev) => {
                        const copy = { ...prev };
                        delete copy[contract._id];
                        return copy;
                      })
                    }
                    title="استعادة القيمة الأصلية"
                  >
                    ↩
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-1">
                  <span className="font-semibold text-indigo-700">
                    {category > 0 ? category.toLocaleString() : "—"}
                  </span>
                  {category > 0 && (
                    <button
                      type="button"
                      className="text-gray-400 hover:text-indigo-600 text-xs"
                      onClick={() =>
                        setCategoryOverrides((prev) => ({ ...prev, [contract._id]: category }))
                      }
                      title="تعديل يدوي"
                    >
                      ✏️
                    </button>
                  )}
                </div>
              )}
              {availableCategories.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1 justify-center">
                  {availableCategories.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded border border-gray-300"
                      onClick={() => {
                        setCategoryOverrides((prev) => ({ ...prev, [contract._id]: opt.value }));
                        const qty = parseFloat(watch(`contractAllocations.${index}.quantity`)) || 0;
                        if (qty > 0) {
                          setValue(`contractAllocations.${index}.value`, (qty * opt.value).toFixed(2));
                        }
                      }}
                    >
                      {opt.label} ({opt.value})
                    </button>
                  ))}
                </div>
              )}
            </div>
          </td>

          <td className="px-3 py-3 text-center">
            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusBadgeClass}`}>
              {contractStatus}
            </span>
          </td>

          <td className="px-3 py-3 whitespace-nowrap">
            {index >= 0 && (
              <Controller
                name={`contractAllocations.${index}.quantity`}
                control={control}
                defaultValue={0}
                render={({ field }) => (
                  <input
                    {...field}
                    type="number"
                    className="w-24 border rounded px-2 py-1 text-sm text-center focus:ring-blue-500 focus:border-blue-500"
                    step="0.001"
                    value={field.value ?? 0}
                    onChange={(e) => {
                      const q = parseFloat(e.target.value) || 0;
                      field.onChange(e);
                      const effectiveCat = getEffectiveCategory(contract._id, contract);
                      setValue(`contractAllocations.${index}.value`, (q * effectiveCat).toFixed(2));
                    }}
                  />
                )}
              />
            )}
          </td>

          <td className="px-3 py-3 text-center">{currentValue.toLocaleString()} ج.م</td>

          <td className="px-3 py-3 text-center">
            <button
              type="button"
              className="text-blue-600 hover:text-blue-800 underline flex items-center gap-1 mx-auto"
              onClick={() => handleNonDeductedClick(contract._id, contract.contractName)}
            >
              <FaList size={12} />
              {totalNonDeducted.toLocaleString()} ج.م
            </button>
          </td>

          <td className="px-3 py-3 text-center font-bold text-orange-600">
            {contract.remainingValue?.toLocaleString()} ج.م
          </td>
        </>
      ) : (
        // Non‑quantity based columns
        <>
          <td className="px-3 py-3 text-center">{assignedToCompany.toLocaleString()} ج.م</td>
          <td className="px-3 py-3 text-center font-bold text-blue-600">
            {currentCompanySum.toLocaleString()} ج.م
          </td>
          <td className="px-3 py-3 text-center font-bold text-red-600">
            {remainingLive.toLocaleString()} ج.م
          </td>
          <td className="px-3 py-3 text-gray-700">{contract.contractName}</td>
          <td className="px-3 py-3 text-gray-500">{contract.committeeNumber}</td>
          <td className="px-3 py-3 text-center">{contract.contractValue?.toLocaleString()} ج.م</td>
          <td className="px-3 py-3 text-center">
            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusBadgeClass}`}>
              {contractStatus}
            </span>
          </td>
          <td className="px-3 py-3 whitespace-nowrap">
            {index >= 0 && (
              <Controller
                name={`contractAllocations.${index}.value`}
                control={control}
                defaultValue={0}
                render={({ field }) => (
                  <input
                    {...field}
                    type="number"
                    className="w-28 border rounded px-2 py-1 text-sm text-center focus:ring-blue-500 focus:border-blue-500"
                    step="0.01"
                    value={field.value ?? 0}
                  />
                )}
              />
            )}
          </td>
          <td className="px-3 py-3 text-center">
            <button
              type="button"
              className="text-blue-600 hover:text-blue-800 underline flex items-center gap-1 mx-auto"
              onClick={() => handleNonDeductedClick(contract._id, contract.contractName)}
            >
              <FaList size={12} />
              {totalNonDeducted.toLocaleString()} ج.م
            </button>
          </td>
          <td className="px-3 py-3 text-center font-bold text-orange-600">
            {contract.remainingValue?.toLocaleString()} ج.م
          </td>
        </>
      )}
    </tr>
  );
}

// ----------------------------------------------------------------------
// Main form
// ----------------------------------------------------------------------
function MaterialTabForm({ materialType, projectsRes }) {
  const navigate = useNavigate();
  const isQuantityBased = QUANTITY_BASED_TABS.includes(materialType);

  // State
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [showOnlyContracts, setShowOnlyContracts] = useState(false);
  const [nonDeductedModal, setNonDeductedModal] = useState({
    isOpen: false,
    contractId: null,
    contractName: "",
  });
  const [categoryOverrides, setCategoryOverrides] = useState({});
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [filters, setFilters] = useState({
    companyName: "",
    assignedToCompany: "",
    currentAllocated: "",
    remaining: "",
    contractName: "",
    committeeNumber: "",
    contractValue: "",
    category: "",
    contractStatus: "",
    currentQuantity: "",
    totalSettlement: "",
    nonDeducted: "",
    remainingValue: "",
  });
  const [activeFilter, setActiveFilter] = useState(null);
  const hasLoadedInitialData = useRef(false);

  // React Hook Form
  const {
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      transactionType: "تسكين علي العقود",
      project: null,
      companies: [],
      contractAllocations: [],
      transactionId: null,
    },
  });

  const { replace } = useFieldArray({ control, name: "contractAllocations" });
  const project = watch("project");
  const projectId = project?.value || project;
  const contractAllocations = watch("contractAllocations");

  // Helper: get effective category (with overrides)
  const getEffectiveCategory = useCallback(
    (rowId, rowData) => {
      if (categoryOverrides[rowId] !== undefined) return categoryOverrides[rowId];
      return getCategory(rowData, materialType);
    },
    [categoryOverrides, materialType]
  );

  // Queries
  const { data: assignToCompaniesRes, refetch: refetchAssign } = useQuery({
    queryKey: ["assignToCompanies", projectId, materialType],
    queryFn: () =>
      getMaterialTransactions({
        project: projectId,
        materialType,
        transactionType: "تسكين علي الشركات",
        page: 1,
        limit: 10000,
      }),
    enabled: !!projectId,
  });

  const companiesRes = useMemo(() => {
    if (!assignToCompaniesRes?.data) return { data: [] };
    const companyMap = new Map();
    assignToCompaniesRes.data.forEach((t) => {
      if (t.company?._id) companyMap.set(String(t.company._id), t.company);
    });
    return { data: Array.from(companyMap.values()) };
  }, [assignToCompaniesRes]);

  const {
    data: contractsRes,
    isLoading: contractsLoading,
    refetch: refetchContracts,
  } = useQuery({
    queryKey: ["contractsForAllocation", selectedCompanies, projectId, materialType],
    queryFn: () => getContractsByCompanies(selectedCompanies, projectId),
    enabled: selectedCompanies.length > 0 && !!projectId,
  });

  const {
    data: existingAllocationsRes,
    isLoading: allocationsLoading,
    refetch: refetchExistingAllocations,
  } = useQuery({
    queryKey: ["existingAllocations", projectId, materialType],
    queryFn: () =>
      getMaterialTransactions({
        project: projectId,
        materialType,
        transactionType: "تسكين علي العقود",
        page: 1,
        limit: 10000,
      }),
    enabled: !!projectId,
  });

  const {
    data: allContractAllocationsRes,
    isLoading: allAllocationsLoading,
    refetch: refetchAll,
  } = useQuery({
    queryKey: ["allContractAllocations", projectId],
    queryFn: () =>
      getMaterialTransactions({
        project: projectId,
        transactionType: "تسكين علي العقود",
        page: 1,
        limit: 10000,
      }),
    enabled: !!projectId,
  });

  // Derived data
  const companyAssignedTotals = useMemo(() => {
    if (!assignToCompaniesRes?.data) return {};
    const totals = {};
    assignToCompaniesRes.data.forEach((trans) => {
      if (!trans.companyAllocations) return;
      trans.companyAllocations.forEach((alloc) => {
        const companyId = String(alloc.company?._id || alloc.company);
        if (!companyId) return;
        if (!totals[companyId]) totals[companyId] = { assignedToCompany: 0 };
        if (isQuantityBased) {
          totals[companyId].assignedToCompany += alloc.quantity || 0;
        } else {
          totals[companyId].assignedToCompany +=
            (alloc.quantity || 0) * (trans.indicativeValue || 1);
        }
      });
    });
    return totals;
  }, [assignToCompaniesRes, isQuantityBased]);

  const getCompanyCurrentSum = useCallback(
    (companyId) => {
      if (!contractsRes?.data || !contractAllocations) return 0;
      let sum = 0;
      contractsRes.data.forEach((item, index) => {
        const contract = item.data;
        const cId = String(contract.company?._id || contract.company || "");
        if (cId === companyId) {
          const alloc = contractAllocations[index];
          if (alloc) {
            if (isQuantityBased) sum += parseFloat(alloc.quantity) || 0;
            else sum += parseFloat(alloc.value) || 0;
          }
        }
      });
      return sum;
    },
    [contractsRes, contractAllocations, isQuantityBased]
  );

  const getCurrentAllocation = useCallback(
    (contractId) => {
      if (!contractsRes?.data || !contractAllocations) return null;
      const index = contractsRes.data.findIndex(
        (c) => String(c.data._id) === String(contractId)
      );
      if (index === -1) return null;
      return contractAllocations[index];
    },
    [contractsRes, contractAllocations]
  );

  const contractNonDeductedTotals = useMemo(() => {
    if (!allContractAllocationsRes?.data) return {};
    const totals = {};
    allContractAllocationsRes.data.forEach((trans) => {
      if (!trans.contractAllocations) return;
      trans.contractAllocations.forEach((alloc) => {
        const contractId = alloc.contract?._id || alloc.contract;
        if (!contractId) return;
        const id = String(contractId);
        const allocatedValue = alloc.allocatedValue || 0;
        const deductedValue = alloc.deductedValue || 0;
        const nonDeducted = allocatedValue - deductedValue;
        if (!totals[id]) totals[id] = 0;
        totals[id] += nonDeducted;
      });
    });
    return totals;
  }, [allContractAllocationsRes]);

  const lastAllocations = useMemo(() => {
    if (!existingAllocationsRes?.data) return {};
    const sorted = [...existingAllocationsRes.data].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    const lastMap = {};
    sorted.forEach((trans) => {
      if (!trans.contractAllocations) return;
      trans.contractAllocations.forEach((alloc) => {
        const contractId = alloc.contract?._id || alloc.contract;
        if (!contractId) return;
        const id = String(contractId);
        if (!lastMap[id]) {
          lastMap[id] = {
            quantity: alloc.allocatedQuantity || 0,
            value: alloc.allocatedValue || 0,
          };
        }
      });
    });
    return lastMap;
  }, [existingAllocationsRes]);

  const pendingTransaction = useMemo(() => {
    if (!existingAllocationsRes?.data) return null;
    return existingAllocationsRes.data.find((t) => t.status === "pending") || null;
  }, [existingAllocationsRes]);

  const initialAllocations = useMemo(() => {
    if (!contractsRes?.data) return [];
    return contractsRes.data.map((item) => {
      const contractId = String(item.data._id);
      const last = lastAllocations[contractId] || { quantity: 0, value: 0 };
      return { contract: item.data._id, quantity: last.quantity, value: last.value };
    });
  }, [contractsRes, lastAllocations]);

  // Auto-populate companies when assignToCompanies data loads — disabled; user must pick companies manually
  // useEffect removed intentionally

  // Reset hasLoadedInitialData when project changes so form reloads
  useEffect(() => {
    hasLoadedInitialData.current = false;
  }, [projectId]);

  // Reset form once when data loads
  useEffect(() => {
    if (
      contractsLoading ||
      allocationsLoading ||
      !contractsRes?.data ||
      !existingAllocationsRes
    )
      return;
    if (!hasLoadedInitialData.current) {
      const currentCompanies = watch("companies");
      reset({
        transactionType: "تسكين علي العقود",
        project: project || null,
        companies: currentCompanies || [],
        contractAllocations: initialAllocations,
        transactionId: pendingTransaction?._id || null,
      });
      hasLoadedInitialData.current = true;
    }
  }, [
    contractsRes,
    existingAllocationsRes,
    initialAllocations,
    pendingTransaction,
    project,
    contractsLoading,
    allocationsLoading,
    reset,
  ]);

  // Build a mapping from contract ID to its index in contractsRes.data (stable)
  const contractIndexMap = useMemo(() => {
    if (!contractsRes?.data) return new Map();
    const map = new Map();
    contractsRes.data.forEach((item, idx) => {
      map.set(String(item.data._id), idx);
    });
    return map;
  }, [contractsRes]);

  // Filtered contracts
  const filteredContracts = useMemo(() => {
    if (!contractsRes?.data) return [];
    let items = contractsRes.data;
    if (showOnlyContracts) items = items.filter((item) => item.sourceType === "contract");

    return items.filter((item) => {
      const contract = item.data;
      const companyId = String(contract.company?._id || contract.company || "");
      const assignedToCompany = companyAssignedTotals[companyId]?.assignedToCompany || 0;
      const currentCompanySum = getCompanyCurrentSum(companyId);
      const remainingLive = assignedToCompany - currentCompanySum;
      const currentAlloc = getCurrentAllocation(contract._id) || { quantity: 0, value: 0 };
      const currentValue = parseFloat(currentAlloc.value) || 0;
      const category = isQuantityBased ? getEffectiveCategory(contract._id, contract) : 0;
      const totalNonDeducted = contractNonDeductedTotals[String(contract._id)] || 0;

      if (
        filters.companyName &&
        !(contract.companyName || contract.company?.companyName || "")
          .toLowerCase()
          .includes(filters.companyName.toLowerCase())
      )
        return false;
      if (
        filters.assignedToCompany &&
        !assignedToCompany.toString().includes(filters.assignedToCompany)
      )
        return false;
      if (
        filters.currentAllocated &&
        !currentCompanySum.toString().includes(filters.currentAllocated)
      )
        return false;
      if (filters.remaining && !remainingLive.toString().includes(filters.remaining))
        return false;
      if (
        filters.contractName &&
        !(contract.contractName || "").toLowerCase().includes(filters.contractName.toLowerCase())
      )
        return false;
      if (
        filters.committeeNumber &&
        !String(contract.committeeNumber || "").includes(filters.committeeNumber)
      )
        return false;
      if (
        filters.contractValue &&
        !(contract.contractValue || 0).toString().includes(filters.contractValue)
      )
        return false;
      if (isQuantityBased && filters.category && !category.toString().includes(filters.category))
        return false;
      if (filters.contractStatus) {
        const status = contract.isContracted ? "تم" : "لم يتم";
        if (status !== filters.contractStatus) return false;
      }
      if (
        filters.currentQuantity &&
        !(currentValue / (category || 1)).toString().includes(filters.currentQuantity)
      )
        return false;
      if (
        filters.totalSettlement &&
        !currentValue.toString().includes(filters.totalSettlement)
      )
        return false;
      if (
        filters.nonDeducted &&
        !totalNonDeducted.toString().includes(filters.nonDeducted)
      )
        return false;
      if (
        filters.remainingValue &&
        !(contract.remainingValue || 0).toString().includes(filters.remainingValue)
      )
        return false;
      return true;
    });
  }, [
    contractsRes,
    filters,
    isQuantityBased,
    showOnlyContracts,
    companyAssignedTotals,
    getCompanyCurrentSum,
    getCurrentAllocation,
    contractNonDeductedTotals,
    getEffectiveCategory,
  ]);

  // When filters change, remove any selected row that is no longer visible
  useEffect(() => {
    const visibleIds = new Set(filteredContracts.map((item) => item.data._id));
    setSelectedRows((prev) => {
      const newSet = new Set(prev);
      for (const id of newSet) {
        if (!visibleIds.has(id)) {
          newSet.delete(id);
        }
      }
      return newSet;
    });
  }, [filteredContracts]);

  // Selection helpers
  const allFilteredSelected = useMemo(() => {
    if (filteredContracts.length === 0) return false;
    return filteredContracts.every((item) => selectedRows.has(item.data._id));
  }, [filteredContracts, selectedRows]);

  const toggleRowSelection = (contractId) => {
    setSelectedRows((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(contractId)) {
        newSet.delete(contractId);
      } else {
        newSet.add(contractId);
      }
      return newSet;
    });
  };

  const toggleAllFiltered = () => {
    if (allFilteredSelected) {
      // Deselect all visible
      setSelectedRows((prev) => {
        const newSet = new Set(prev);
        filteredContracts.forEach((item) => newSet.delete(item.data._id));
        return newSet;
      });
    } else {
      // Select all visible
      setSelectedRows((prev) => {
        const newSet = new Set(prev);
        filteredContracts.forEach((item) => newSet.add(item.data._id));
        return newSet;
      });
    }
  };

  const clearSelection = () => {
    setSelectedRows(new Set());
  };

  // Mutations
  const updateContractMutation = useMutation({
    mutationFn: ({ contractId, priceData }) => updateContract(contractId, priceData),
    onError: (error) => console.error("Error updating contract price:", error),
  });

  const allocateMutation = useMutation({
    mutationFn: (data) => allocateToContracts(data),
    onSuccess: async () => {
      await updateContractPrices();
      await refetchContracts();
      await refetchExistingAllocations();
      await refetchAll();
      toast.success("تم حفظ التسكين بنجاح");
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ أثناء الحفظ"),
  });

  // Auto allocation handlers
  const handleAutoAllocateByProportion = () => {
    const targetContracts =
      selectedRows.size > 0
        ? filteredContracts.filter((item) => selectedRows.has(item.data._id))
        : filteredContracts;

    if (!targetContracts.length) {
      toast.error("لا توجد عقود متاحة للتسكين");
      return;
    }
    const totalContractValue = targetContracts.reduce(
      (sum, item) => sum + (item.data.contractValue || 0),
      0
    );
    if (totalContractValue === 0) {
      toast.error("إجمالي قيمة العقود يساوي صفر");
      return;
    }

    const newAllocations = [...(contractAllocations || [])];

    targetContracts.forEach((targetItem) => {
      const contract = targetItem.data;
      const index = contractIndexMap.get(String(contract._id));
      if (index === undefined) return;

      const companyId = String(contract.company?._id || contract.company || "");
      const assignedToCompany = companyAssignedTotals[companyId]?.assignedToCompany || 0;
      const currentSum = getCompanyCurrentSum(companyId);
      const companyRemaining = assignedToCompany - currentSum;

      const proportion = (contract.contractValue || 0) / totalContractValue;
      const allocatedValue = companyRemaining * proportion;

      let quantity = 0,
        value = 0;
      if (isQuantityBased) {
        const qty = companyRemaining * proportion;
        const cat = getEffectiveCategory(contract._id, contract);
        value = cat > 0 ? qty * cat : 0;
        quantity = parseFloat(qty.toFixed(3));
        value = parseFloat(value.toFixed(2));
      } else {
        value = parseFloat(allocatedValue.toFixed(2));
      }

      newAllocations[index] = { contract: contract._id, quantity, value };
    });

    replace(newAllocations);
    refetchAssign();
    refetchContracts();
    refetchExistingAllocations();
    refetchAll();
    toast.success("تم التسكين التلقائي بنسبة قيمة العقود");
  };

  const handleAutoAllocateByRemaining = () => {
    const targetContracts =
      selectedRows.size > 0
        ? filteredContracts.filter((item) => selectedRows.has(item.data._id))
        : filteredContracts;

    if (!targetContracts.length) {
      toast.error("لا توجد عقود متاحة للتسكين");
      return;
    }
    const totalRemainingValue = targetContracts.reduce(
      (sum, item) => sum + (item.data.remainingValue || 0),
      0
    );
    if (totalRemainingValue === 0) {
      toast.error("إجمالي المبالغ المتبقية يساوي صفر");
      return;
    }

    const newAllocations = [...(contractAllocations || [])];

    targetContracts.forEach((targetItem) => {
      const contract = targetItem.data;
      const index = contractIndexMap.get(String(contract._id));
      if (index === undefined) return;

      const companyId = String(contract.company?._id || contract.company || "");
      const assignedToCompany = companyAssignedTotals[companyId]?.assignedToCompany || 0;
      const currentSum = getCompanyCurrentSum(companyId);
      const companyRemaining = assignedToCompany - currentSum;

      const proportion = (contract.remainingValue || 0) / totalRemainingValue;
      let allocatedValue = Math.min(
        companyRemaining * proportion,
        contract.remainingValue || 0
      );

      let quantity = 0,
        value = 0;
      if (isQuantityBased) {
        const cat = getEffectiveCategory(contract._id, contract);
        const qty = companyRemaining * proportion;
        quantity = parseFloat(qty.toFixed(3));
        value = cat > 0 ? parseFloat((qty * cat).toFixed(2)) : 0;
      } else {
        value = parseFloat(allocatedValue.toFixed(2));
      }

      newAllocations[index] = { contract: contract._id, quantity, value };
    });

    replace(newAllocations);
    refetchAssign();
    refetchContracts();
    refetchExistingAllocations();
    refetchAll();
    toast.success("تم التسكين التلقائي حسب المبالغ المتبقية");
  };

  const updateContractPrices = async () => {
    if (!isQuantityBased || Object.keys(categoryOverrides).length === 0) return;
    const priceField = materialType === "حديد" ? "steelPrice" : "cementPrice";
    const promises = [];
    Object.entries(categoryOverrides).forEach(([contractId, price]) => {
      if (price && price > 0) {
        const contract = contractsRes?.data.find(
          (item) => String(item.data._id) === String(contractId)
        )?.data;
        const originalPrice =
          materialType === "حديد" ? contract?.steelPrice : contract?.cementPrice;
        if (originalPrice !== price) {
          promises.push(
            updateContractMutation.mutateAsync({ contractId, priceData: { [priceField]: price } })
          );
        }
      }
    });
    if (promises.length > 0) {
      try {
        await Promise.all(promises);
        toast.success(`تم تحديث أسعار ${materialType} بنجاح`);
        await refetchContracts();
      } catch (error) {
        toast.error("حدث خطأ أثناء تحديث الأسعار");
      }
    }
  };

  const onSubmit = async (data) => {
    if (!data.project) {
      toast.error("يرجى اختيار المشروع");
      return;
    }
    if (!data.contractAllocations || data.contractAllocations.length === 0) {
      toast.error("يرجى إدخال كميات التسكين");
      return;
    }

    let allocationsToSubmit = data.contractAllocations;
    if (selectedRows.size > 0) {
      allocationsToSubmit = data.contractAllocations.filter((alloc) =>
        selectedRows.has(alloc.contract)
      );
    }

    const filteredAllocations = allocationsToSubmit.filter((alloc) =>
      isQuantityBased ? parseFloat(alloc.quantity) > 0 : parseFloat(alloc.value) > 0
    );

    if (filteredAllocations.length === 0) {
      toast.error("يرجى إدخال كميات صحيحة في الصفوف المحددة");
      return;
    }

    const sourceTypeMap = {};
    (contractsRes?.data || []).forEach((item) => {
      sourceTypeMap[String(item.data._id)] = item.sourceType || "contract";
    });

    let categoryValue = undefined;
    if (isQuantityBased && filteredAllocations.length > 0) {
      const firstContractId = filteredAllocations[0].contract;
      const firstContract = contractsRes?.data.find(
        (item) => String(item.data._id) === String(firstContractId)
      )?.data;
      if (firstContract) {
        categoryValue = getEffectiveCategory(firstContractId, firstContract);
      }
    }

    const payload = {
      project: data.project.value || data.project,
      materialType,
      allocations: filteredAllocations.map((alloc) => {
        const sourceType = sourceTypeMap[String(alloc.contract)] || "contract";
        return {
          contract: alloc.contract,
          allocatedQuantity: parseFloat(alloc.quantity) || 0,
          allocatedValue: parseFloat(alloc.value) || 0,
          sourceType,
        };
      }),
      category: categoryValue,
      transactionId: data.transactionId,
    };

    allocateMutation.mutate(payload);
  };

  const handleNonDeductedClick = (contractId, contractName) => {
    setNonDeductedModal({ isOpen: true, contractId, contractName });
  };

  const clearFilters = () =>
    setFilters({
      companyName: "",
      assignedToCompany: "",
      currentAllocated: "",
      remaining: "",
      contractName: "",
      committeeNumber: "",
      contractValue: "",
      category: "",
      contractStatus: "",
      currentQuantity: "",
      totalSettlement: "",
      nonDeducted: "",
      remainingValue: "",
    });

  const handleFilterChange = (key, value) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const handleRefresh = () => {
    refetchAssign();
    refetchContracts();
    refetchExistingAllocations();
    refetchAll();
    toast.success("تم تحديث البيانات");
  };

  const toggleFilter = (columnKey) => {
    setActiveFilter((prev) => (prev === columnKey ? null : columnKey));
  };

  // Render helpers
  const projectOptions = projectsRes?.data?.map((p) => ({ value: p._id, label: p.name })) || [];
  const companyOptions =
    companiesRes?.data?.map((c) => ({ value: c._id, label: c.companyName })) || [];

  if (selectedCompanies.length === 0) {
    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <Controller
            name="project"
            control={control}
            rules={{ required: "المشروع مطلوب" }}
            render={({ field }) => (
              <AppSelect
                {...field}
                label="اسم المشروع"
                options={projectOptions}
                error={errors.project?.message}
                isRequired
              />
            )}
          />
          <Controller
            name="companies"
            control={control}
            render={({ field }) => (
              <AppSelect
                {...field}
                label={`الشركات (المُسكَّن لها ${materialType})`}
                options={companyOptions}
                isMulti
                onChange={(selected) => {
                  field.onChange(selected);
                  setSelectedCompanies(selected ? selected.map((s) => s.value) : []);
                }}
              />
            )}
          />
        </div>
        <div className="bg-white rounded-lg shadow-md p-12 text-center text-gray-500 border border-gray-200">
          يرجى اختيار شركة واحدة على الأقل لعرض العقود والمقايسات
        </div>
      </form>
    );
  }

  if (contractsLoading || allocationsLoading || allAllocationsLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center text-gray-500">
        جاري تحميل البيانات...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Project & Companies */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <Controller
          name="project"
          control={control}
          rules={{ required: "المشروع مطلوب" }}
          render={({ field }) => (
            <AppSelect
              {...field}
              label="اسم المشروع"
              options={projectOptions}
              error={errors.project?.message}
              isRequired
            />
          )}
        />
        <Controller
          name="companies"
          control={control}
          render={({ field }) => (
            <AppSelect
              {...field}
              label={`الشركات (المُسكَّن لها ${materialType})`}
              options={companyOptions}
              isMulti
              onChange={(selected) => {
                field.onChange(selected);
                setSelectedCompanies(selected ? selected.map((s) => s.value) : []);
              }}
            />
          )}
        />
      </div>

      {/* Selection and Refresh Bar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggleAllFiltered}
            className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-800"
          >
            {allFilteredSelected ? (
              <FaCheckSquare className="text-blue-500" />
            ) : (
              <FaSquare className="text-gray-400" />
            )}
            <span>{allFilteredSelected ? "إلغاء تحديد الكل" : "تحديد الكل"}</span>
          </button>
          {selectedRows.size > 0 && (
            <>
              <span className="text-xs text-gray-500">تم تحديد {selectedRows.size} صف</span>
              <button
                type="button"
                onClick={clearSelection}
                className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
              >
                <FaTrash size={12} /> إلغاء التحديد
              </button>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 flex-row-reverse">
          <Button onClick={handleRefresh} variant="secondary">
            <FiRefreshCcw className="ml-2" />
            تحديث
          </Button>
          <Button onClick={clearFilters} variant="secondary">
            مسح الفلاتر
          </Button>
        </div>
      </div>

      {/* Contracts Table */}
      {filteredContracts.length > 0 ? (
        <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm" dir="rtl">
              <thead className="bg-gray-50">
                {/* Header row */}
                <tr>
                  <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 w-10">
                    <button type="button" onClick={toggleAllFiltered}>
                      {allFilteredSelected ? (
                        <FaCheckSquare className="text-blue-500" />
                      ) : (
                        <FaSquare className="text-gray-400" />
                      )}
                    </button>
                  </th>
                  <th className="px-3 py-3 text-right text-xs font-medium text-gray-500">
                    <div className="flex items-center justify-between">
                      <span>اسم الشركة</span>
                      <button
                        type="button"
                        onClick={() => toggleFilter("companyName")}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <FaFilter size={12} />
                      </button>
                    </div>
                    <FilterInput
                      active={activeFilter === "companyName"}
                      columnKey="companyName"
                      value={filters.companyName}
                      onChange={handleFilterChange}
                      onClear={() => handleFilterChange("companyName", "")}
                    />
                  </th>
                  {isQuantityBased ? (
                    <>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>كمية تم تسكينها علي الشركة</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("assignedToCompany")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "assignedToCompany"}
                          columnKey="assignedToCompany"
                          value={filters.assignedToCompany}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("assignedToCompany", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>كمية تم تسكينها علي العقود (الحالية)</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("currentAllocated")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "currentAllocated"}
                          columnKey="currentAllocated"
                          value={filters.currentAllocated}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("currentAllocated", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>الكمية المتبقية</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("remaining")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "remaining"}
                          columnKey="remaining"
                          value={filters.remaining}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("remaining", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>اسم العقد / المقايسة</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("contractName")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "contractName"}
                          columnKey="contractName"
                          value={filters.contractName}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("contractName", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>رقم اللجنة</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("committeeNumber")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "committeeNumber"}
                          columnKey="committeeNumber"
                          value={filters.committeeNumber}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("committeeNumber", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>قيمة العقد / المقايسة</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("contractValue")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "contractValue"}
                          columnKey="contractValue"
                          value={filters.contractValue}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("contractValue", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>فئة {materialType}</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("category")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "category"}
                          columnKey="category"
                          value={filters.category}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("category", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>موقف التعاقد</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("contractStatus")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        {activeFilter === "contractStatus" && (
                          <div className="mt-1 flex items-center gap-1">
                            <select
                              className="w-full px-2 py-1 text-xs border rounded focus:ring-blue-500 focus:border-blue-500"
                              value={filters.contractStatus}
                              onChange={(e) => handleFilterChange("contractStatus", e.target.value)}
                              autoFocus
                            >
                              <option value="">الكل</option>
                              <option value="تم">تم</option>
                              <option value="لم يتم">لم يتم</option>
                            </select>
                            {filters.contractStatus && (
                              <button
                                type="button"
                                onClick={() => handleFilterChange("contractStatus", "")}
                                className="text-red-500 hover:text-red-700"
                              >
                                <FaTimesCircle size={14} />
                              </button>
                            )}
                          </div>
                        )}
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-blue-600">
                        <div className="flex items-center justify-center gap-1">
                          <span>الكمية المسكنة علي العقد / المقايسة</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("currentQuantity")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "currentQuantity"}
                          columnKey="currentQuantity"
                          value={filters.currentQuantity}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("currentQuantity", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>اجمالي تسكين {materialType}</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("totalSettlement")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "totalSettlement"}
                          columnKey="totalSettlement"
                          value={filters.totalSettlement}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("totalSettlement", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>اجمالي الغير مخصوم</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("nonDeducted")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "nonDeducted"}
                          columnKey="nonDeducted"
                          value={filters.nonDeducted}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("nonDeducted", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>اجمالي المبالغ الغير منصرفة بالعقد</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("remainingValue")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "remainingValue"}
                          columnKey="remainingValue"
                          value={filters.remainingValue}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("remainingValue", "")}
                        />
                      </th>
                    </>
                  ) : (
                    // Non‑quantity based columns (same as before)
                    <>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>اجمالي قيمة الخامات تم تسكينها علي الشركة</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("assignedToCompany")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "assignedToCompany"}
                          columnKey="assignedToCompany"
                          value={filters.assignedToCompany}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("assignedToCompany", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>اجمالي قيمة الخامات تم تسكينها علي العقود (الحالية)</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("currentAllocated")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "currentAllocated"}
                          columnKey="currentAllocated"
                          value={filters.currentAllocated}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("currentAllocated", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>اجمالي القيمة المتبقية بدون تسكين علي عقود</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("remaining")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "remaining"}
                          columnKey="remaining"
                          value={filters.remaining}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("remaining", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>اسم العقد / المقايسة</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("contractName")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "contractName"}
                          columnKey="contractName"
                          value={filters.contractName}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("contractName", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>رقم اللجنة</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("committeeNumber")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "committeeNumber"}
                          columnKey="committeeNumber"
                          value={filters.committeeNumber}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("committeeNumber", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>قيمة العقد / المقايسة</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("contractValue")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "contractValue"}
                          columnKey="contractValue"
                          value={filters.contractValue}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("contractValue", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>موقف التعاقد</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("contractStatus")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        {activeFilter === "contractStatus" && (
                          <div className="mt-1 flex items-center gap-1">
                            <select
                              className="w-full px-2 py-1 text-xs border rounded focus:ring-blue-500 focus:border-blue-500"
                              value={filters.contractStatus}
                              onChange={(e) => handleFilterChange("contractStatus", e.target.value)}
                              autoFocus
                            >
                              <option value="">الكل</option>
                              <option value="تم">تم</option>
                              <option value="لم يتم">لم يتم</option>
                            </select>
                            {filters.contractStatus && (
                              <button
                                type="button"
                                onClick={() => handleFilterChange("contractStatus", "")}
                                className="text-red-500 hover:text-red-700"
                              >
                                <FaTimesCircle size={14} />
                              </button>
                            )}
                          </div>
                        )}
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-blue-600">
                        <div className="flex items-center justify-center gap-1">
                          <span>اجمالي قيمة الخامات المسكنة علي العقد / المقايسة</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("currentQuantity")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "currentQuantity"}
                          columnKey="currentQuantity"
                          value={filters.currentQuantity}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("currentQuantity", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>اجمالي الغير مخصوم</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("nonDeducted")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "nonDeducted"}
                          columnKey="nonDeducted"
                          value={filters.nonDeducted}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("nonDeducted", "")}
                        />
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>اجمالي المبالغ الغير منصرفة بالعقد</span>
                          <button
                            type="button"
                            onClick={() => toggleFilter("remainingValue")}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <FaFilter size={12} />
                          </button>
                        </div>
                        <FilterInput
                          active={activeFilter === "remainingValue"}
                          columnKey="remainingValue"
                          value={filters.remainingValue}
                          onChange={handleFilterChange}
                          onClear={() => handleFilterChange("remainingValue", "")}
                        />
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredContracts.map((item) => {
                  const contract = item.data;
                  const index = contractIndexMap.get(String(contract._id));
                  if (index === undefined) return null;
                  return (
                    <TableRow
                      key={contract._id}
                      contract={contract}
                      materialType={materialType}
                      isQuantityBased={isQuantityBased}
                      index={index}
                      companyAssignedTotals={companyAssignedTotals}
                      getCompanyCurrentSum={getCompanyCurrentSum}
                      getCurrentAllocation={getCurrentAllocation}
                      contractNonDeductedTotals={contractNonDeductedTotals}
                      getEffectiveCategory={getEffectiveCategory}
                      categoryOverrides={categoryOverrides}
                      setCategoryOverrides={setCategoryOverrides}
                      watch={watch}
                      setValue={setValue}
                      control={control}
                      toggleRowSelection={toggleRowSelection}
                      isSelected={selectedRows.has(contract._id)}
                      handleNonDeductedClick={handleNonDeductedClick}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        selectedCompanies.length > 0 &&
        projectId && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center text-gray-500 border border-gray-200">
            لا توجد عقود أو مقايسات تطابق الفلاتر المحددة
          </div>
        )
      )}

      {selectedCompanies.length === 0 && (
        <div className="bg-white rounded-lg shadow-md p-12 text-center text-gray-500 border border-gray-200">
          يرجى اختيار شركة لعرض العقود والمقايسات
        </div>
      )}

      {/* Form actions */}
      <div className="flex justify-end gap-4 pt-4 border-t">
        <Button
          type="button"
          variant="secondary"
          icon={<FaTimes />}
          onClick={() => navigate("/materials/assign-to-contracts-page")}
        >
          إلغاء
        </Button>
        {contractsRes?.data?.length > 0 && (
          <>
            <Button
              type="button"
              variant="secondary"
              icon={<FaMagic />}
              onClick={handleAutoAllocateByProportion}
              size="sm"
            >
              تسكين تلقائي حسب نسبة قيمة العقود
            </Button>
            <Button
              type="button"
              variant="secondary"
              icon={<FaMagic />}
              onClick={handleAutoAllocateByRemaining}
              size="sm"
            >
              تسكين تلقائي حسب المبالغ
            </Button>
          </>
        )}
        <Can action="materials:create">
          <Button type="submit" icon={<FaSave />} disabled={allocateMutation.isPending}>
            {allocateMutation.isPending ? "جاري الحفظ..." : "حفظ التسكين"}
          </Button>
        </Can>
      </div>

      <NonDeductedModal
        isOpen={nonDeductedModal.isOpen}
        onClose={() => setNonDeductedModal({ isOpen: false, contractId: null, contractName: "" })}
        contractId={nonDeductedModal.contractId}
        contractName={nonDeductedModal.contractName}
      />
    </form>
  );
}

// ----------------------------------------------------------------------
// Main page
// ----------------------------------------------------------------------
export default function AssignToContractsForm() {
  const [activeTab, setActiveTab] = useState("حديد");
  const { data: projectsRes, isLoading: projectsLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects({ page: 1, limit: 1000 }),
  });
  if (projectsLoading) return <Loading />;
  return (
    <div className="container mx-auto p-12" dir="rtl">
      <div className="mb-6">
        <PageTitle title="تسكين الخامات" />
      </div>
      <div className="flex border-b border-gray-200 mb-6 overflow-x-auto">
        {MATERIAL_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <MaterialTabForm key={activeTab} materialType={activeTab} projectsRes={projectsRes} />
    </div>
  );
}