// src/components/pages/BudgetOffice/ContractBudgetStatementRegistration.jsx
import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Button from "../../../ui/Button/Button";
import Card from "../../../ui/Card/Card";
import Input from "../../../ui/Input/Input";
import AppSelect from "../../../ui/AppSelect/AppSelect";
import useEntitySearch, { mapEntityToFields } from "../../PublishingOffice/useEntitySearch";
import { findOrCreateBudgetOffice, updateBudgetOffice } from "../../../../api/budgetOfficeAPI";
import { getOwnerEntity, createOwnerEntity } from "../../../../api/ownerEntityApi";
import { getCompaniesOptions } from "../../../../api/companyAPI";
import { TaskOfficeNav, hasTaskOfficeContext, useTaskLinkedEntity } from "../../ManagerDashboard/taskOfficeNavigation";
import toast from "react-hot-toast";

// No static mock project data needed

// Buttons for the right side of "بيانات تعاقدية" tab
const contractButtons = [
  "طباعة بيان التعاقد 1",
  "طباعة بيان التعاقد 2",
  "طباعة بيان التعاقد 3",
  "طباعة بيان التعاقد 4",
  "طباعة بيان الارتباطات السابقة",
  "بيان الارتباطات السابقة برقم المشروع",
  "بيان الارتباطات حسب الصرف",
  "بيان الارتباطات حسب بند الخصم",
  "بيان مشروعات جهة بدون بند الخصم",
  "معرفة حساب الصرف",
  "بيان الصرف / الخصم",
  "طباعة كشف الارتباطات المالية",
];

const tabs = [
  { id: "project", label: "بيانات المشروع" },
  { id: "contract", label: "بيانات تعاقدية" },
  { id: "disbursement", label: "بيانات الصرف" },
  { id: "materials", label: "صرف خامات" },
];

const tableCellClass = "px-3 py-2 border-b border-slate-200 text-slate-700 align-middle";
const tableHeaderClass = "px-3 py-3 border-b border-slate-200 text-slate-600 text-xs font-semibold tracking-wide whitespace-nowrap";

export default function ContractBudgetStatementRegistration() {
  const [searchParams] = useSearchParams();
  // Entity Search Logic
  const { options, handleSelect, mainProjectOptions, isLoading: searchLoading } = useEntitySearch();

  const [activeTab, setActiveTab] = useState("project");
  const [searched, setSearched] = useState(false);
  const [projectData, setProjectData] = useState(null);
  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [budgetDocId, setBudgetDocId] = useState(null);

  const { register, handleSubmit, setValue, reset, watch } = useForm({
    defaultValues: {
      requestingEntity: "",
      requestingEntityName: "",
      beneficiaryEntityId: "",
      beneficiaryEntity: "",
      mainProject: "",
      projectCode: "",
      projectName: "",
      fiscalYear: "",
      categoriesContract: "",
      companyName: "",
      companyCode: "",
    }
  });

  // State for disbursement table (بيانات الصرف)
  const [disbursementRows, setDisbursementRows] = useState([]);
  const [disbursementEditingId, setDisbursementEditingId] = useState(null);
  const [disbursementEditData, setDisbursementEditData] = useState({});

  // State for materials table (صرف خامات)
  const [materialRows, setMaterialRows] = useState([]);
  const [materialEditingId, setMaterialEditingId] = useState(null);
  const [materialEditData, setMaterialEditData] = useState({});

  // Helper: calculate total of materials
  const calculateMaterialTotal = () => {
    return materialRows.reduce((sum, row) => sum + (parseFloat(row.total) || 0), 0);
  };

  // CRUD for disbursement table
  const addDisbursementRow = () => {
    const newId = disbursementRows.length + 1;
    const newRow = {
      id: newId,
      notificationNumber: "",
      disbursementDate: "",
      disbursedAmount: "",
      previousBalance: "",
      currentBalance: "",
      companyCode: "",
      companyName: "",
      paymentNumber: "",
      notes: "",
    };
    setDisbursementRows([...disbursementRows, newRow]);
    setDisbursementEditingId(newId);
    setDisbursementEditData(newRow);
  };

  const startEditDisbursement = (row) => {
    setDisbursementEditingId(row.id);
    setDisbursementEditData({ ...row });
  };

  const cancelEditDisbursement = () => {
    setDisbursementEditingId(null);
    setDisbursementEditData({});
  };

  const saveEditDisbursement = () => {
    const updated = disbursementRows.map(row =>
      row.id === disbursementEditingId ? { ...disbursementEditData, id: disbursementEditingId } : row
    );
    setDisbursementRows(updated);
    setDisbursementEditingId(null);
    setDisbursementEditData({});
  };

  const deleteDisbursementRow = (id) => {
    if (window.confirm("هل تريد حذف هذا السجل؟")) {
      setDisbursementRows(disbursementRows.filter(row => row.id !== id));
    }
  };

  const handleDisbursementEditChange = (e, field) => {
    setDisbursementEditData(prev => ({ ...prev, [field]: e.target.value }));
  };

  // CRUD for materials table
  const addMaterialRow = () => {
    const newId = materialRows.length + 1;
    const newRow = {
      id: newId,
      code: "",
      description: "",
      quantity: "",
      unit: "",
      unitDesc: "",
      unitPrice: "",
      total: "",
    };
    setMaterialRows([...materialRows, newRow]);
    setMaterialEditingId(newId);
    setMaterialEditData(newRow);
  };

  const startEditMaterial = (row) => {
    setMaterialEditingId(row.id);
    setMaterialEditData({ ...row });
  };

  const cancelEditMaterial = () => {
    setMaterialEditingId(null);
    setMaterialEditData({});
  };

  const saveEditMaterial = () => {
    // Auto-calculate total if quantity and unitPrice exist
    const qty = parseFloat(materialEditData.quantity) || 0;
    const price = parseFloat(materialEditData.unitPrice) || 0;
    const total = (qty * price).toFixed(2);
    const updatedRow = { ...materialEditData, total: total };
    const updated = materialRows.map(row =>
      row.id === materialEditingId ? { ...updatedRow, id: materialEditingId } : row
    );
    setMaterialRows(updated);
    setMaterialEditingId(null);
    setMaterialEditData({});
  };

  const deleteMaterialRow = (id) => {
    if (window.confirm("هل تريد حذف هذا السجل؟")) {
      setMaterialRows(materialRows.filter(row => row.id !== id));
    }
  };

  const handleMaterialEditChange = (e, field) => {
    const value = e.target.value;
    setMaterialEditData(prev => ({ ...prev, [field]: value }));
    // Auto-update total when quantity or unitPrice changes
    if (field === "quantity" || field === "unitPrice") {
      const qty = field === "quantity" ? parseFloat(value) : parseFloat(materialEditData.quantity);
      const price = field === "unitPrice" ? parseFloat(value) : parseFloat(materialEditData.unitPrice);
      if (!isNaN(qty) && !isNaN(price)) {
        setMaterialEditData(prev => ({ ...prev, total: (qty * price).toFixed(2) }));
      }
    }
  };

  // Render disbursement table row
  const renderDisbursementRow = (row) => {
    if (disbursementEditingId === row.id) {
      return (
        <tr key={row.id} className="bg-slate-50">
          <td className={tableCellClass}><input type="text" value={disbursementEditData.notificationNumber || ""} onChange={(e) => handleDisbursementEditChange(e, "notificationNumber")} className="w-full p-2 border border-slate-300 rounded-lg" /></td>
          <td className="border px-2 py-1"><input type="date" value={disbursementEditData.disbursementDate || ""} onChange={(e) => handleDisbursementEditChange(e, "disbursementDate")} className="w-full p-1 border rounded" /></td>
          <td className="border px-2 py-1"><input type="text" value={disbursementEditData.disbursedAmount || ""} onChange={(e) => handleDisbursementEditChange(e, "disbursedAmount")} className="w-full p-1 border rounded" /></td>
          <td className="border px-2 py-1"><input type="text" value={disbursementEditData.previousBalance || ""} onChange={(e) => handleDisbursementEditChange(e, "previousBalance")} className="w-full p-1 border rounded" /></td>
          <td className="border px-2 py-1"><input type="text" value={disbursementEditData.currentBalance || ""} onChange={(e) => handleDisbursementEditChange(e, "currentBalance")} className="w-full p-1 border rounded" /></td>
          <td className="border px-2 py-1"><input type="text" value={disbursementEditData.companyCode || ""} readOnly placeholder="كود الشركة" className="w-full p-1 border rounded bg-gray-100" /></td>
          <td className="border px-2 py-1">
            <AppSelect
              placeholder="اختر الشركة"
              loadOptionsFn={getCompaniesOptions}
              value={disbursementEditData.companyId ? { label: disbursementEditData.companyName, value: disbursementEditData.companyId } : null}
              onChange={(opt) => {
                setDisbursementEditData(prev => ({
                  ...prev,
                  companyName: opt?.label?.split(" - ")[0] || "",
                  companyCode: opt?.code || "",
                  companyId: opt?.value || ""
                }));
              }}
              isClearable
            />
          </td>
          <td className="border px-2 py-1"><input type="text" value={disbursementEditData.paymentNumber || ""} onChange={(e) => handleDisbursementEditChange(e, "paymentNumber")} className="w-full p-1 border rounded" /></td>
          <td className="border px-2 py-1"><input type="text" value={disbursementEditData.notes || ""} onChange={(e) => handleDisbursementEditChange(e, "notes")} className="w-full p-1 border rounded" /></td>
          <td className={`${tableCellClass} text-center`}>
            <button onClick={saveEditDisbursement} className="text-emerald-700 font-medium mx-1">حفظ</button>
            <button onClick={cancelEditDisbursement} className="text-rose-700 font-medium mx-1">إلغاء</button>
          </td>
        </tr>
      );
    }
    return (
      <tr key={row.id} className="hover:bg-slate-50 transition-colors">
        <td className={tableCellClass}>{row.notificationNumber || "-"}</td>
        <td className="border px-2 py-1">{row.disbursementDate || "-"}</td>
        <td className="border px-2 py-1">{row.disbursedAmount || "-"}</td>
        <td className="border px-2 py-1">{row.previousBalance || "-"}</td>
        <td className="border px-2 py-1">{row.currentBalance || "-"}</td>
        <td className="border px-2 py-1">{row.companyCode || "-"}</td>
        <td className="border px-2 py-1">{row.companyName || "-"}</td>
        <td className="border px-2 py-1">{row.paymentNumber || "-"}</td>
        <td className="border px-2 py-1">{row.notes || "-"}</td>
        <td className={`${tableCellClass} text-center`}>
          <button onClick={() => startEditDisbursement(row)} className="text-primary-700 font-medium mx-1">تعديل</button>
          <button onClick={() => deleteDisbursementRow(row.id)} className="text-rose-700 font-medium mx-1">حذف</button>
        </td>
      </tr>
    );
  };

  // Render materials table row
  const renderMaterialRow = (row) => {
    if (materialEditingId === row.id) {
      return (
        <tr key={row.id} className="bg-slate-50">
          <td className="border px-2 py-1"><input type="text" value={materialEditData.code || ""} onChange={(e) => handleMaterialEditChange(e, "code")} className="w-full p-1 border rounded" /></td>
          <td className="border px-2 py-1"><input type="text" value={materialEditData.description || ""} onChange={(e) => handleMaterialEditChange(e, "description")} className="w-full p-1 border rounded" /></td>
          <td className="border px-2 py-1"><input type="number" value={materialEditData.quantity || ""} onChange={(e) => handleMaterialEditChange(e, "quantity")} className="w-full p-1 border rounded" /></td>
          <td className="border px-2 py-1"><input type="text" value={materialEditData.unit || ""} onChange={(e) => handleMaterialEditChange(e, "unit")} className="w-full p-1 border rounded" /></td>
          <td className="border px-2 py-1"><input type="text" value={materialEditData.unitDesc || ""} onChange={(e) => handleMaterialEditChange(e, "unitDesc")} className="w-full p-1 border rounded" /></td>
          <td className="border px-2 py-1"><input type="number" value={materialEditData.unitPrice || ""} onChange={(e) => handleMaterialEditChange(e, "unitPrice")} className="w-full p-1 border rounded" /></td>
          <td className="border px-2 py-1"><input type="text" value={materialEditData.total || ""} readOnly className="w-full p-1 border rounded bg-gray-100" /></td>
          <td className="border px-2 py-1 text-center">
            <button onClick={saveEditMaterial} className="text-emerald-700 font-medium mx-1">حفظ</button>
            <button onClick={cancelEditMaterial} className="text-rose-700 font-medium mx-1">إلغاء</button>
          </td>
        </tr>
      );
    }
    return (
      <tr key={row.id} className="hover:bg-slate-50 transition-colors">
        <td className="border px-2 py-1">{row.code || "-"}</td>
        <td className="border px-2 py-1">{row.description || "-"}</td>
        <td className="border px-2 py-1">{row.quantity || "-"}</td>
        <td className="border px-2 py-1">{row.unit || "-"}</td>
        <td className="border px-2 py-1">{row.unitDesc || "-"}</td>
        <td className="border px-2 py-1">{row.unitPrice || "-"}</td>
        <td className="border px-2 py-1">{row.total || "-"}</td>
        <td className="border px-2 py-1 text-center">
          <button onClick={() => startEditMaterial(row)} className="text-primary-700 font-medium mx-1">تعديل</button>
          <button onClick={() => deleteMaterialRow(row.id)} className="text-rose-700 font-medium mx-1">حذف</button>
        </td>
      </tr>
    );
  };

  // Handle Search using unified selector
  const handleProjectSelect = (option) => {
    setSelectedProjectOption(option);
    if (option) {
      handleSelect(option, async (details) => {
        const fields = mapEntityToFields(details, option.entityType);
        
        // Map initial fields from core entity, aligning with ProjectsDetails
        const mappedData = {
          ...fields,
          // Budget specific fields
          serialNumber: details.serialNumber || "-",
          contractProjectCode: fields.projectCode,
          projectDescription: fields.projectName,
          contractFiscalYear: fields.fiscalYear,
          budget: details.budgetCode || details.budget || "-",
          item: details.item || "-",
          disbursement: details.disbursement || "-",
          deductionItem: details.deductionItem || "-",
          contractualValue: details.projectValue || details.totalValue || details.cost || "0",
          estimatedValue: fields.estimatedCost || "0",
          
          // Disbursement Summary
          previousDisbursed: details.previousDisbursed || "0",
          remainingBalance: details.remainingBalance || (Number(details.projectValue || details.totalValue || details.cost || 0) - Number(details.previousDisbursed || 0)).toString(),
          totalDisbursed: details.totalDisbursed || "0",
          
          // Ensure dates are formatted for input
          actualStartDate: fields.actualStartDate ? fields.actualStartDate.split("T")[0] : "",
          actualEndDate: fields.actualEndDate ? fields.actualEndDate.split("T")[0] : "",
          cardReceiptDate: fields.cardReceiptDate ? fields.cardReceiptDate.split("T")[0] : "",
          issueDate: fields.issueDate ? fields.issueDate.split("T")[0] : "",
        };

        // Arabic task type mapping for backend
        const taskTypeMapAr = { 
          contract: "عقد", 
          boq: "مقايسة", 
          procurement: "امر توريد", 
          extractAdvance: "مستخلص" 
        };
        const taskType = taskTypeMapAr[option.entityType] || "عقد";

        try {
          const res = await findOrCreateBudgetOffice({
            taskId: option.value,
            taskType: taskType,
            mainProject: fields.mainProject || null
          });

          if (res.success && res.data) {
            setBudgetDocId(res.data._id);
            const savedData = res.data; // Now fields are at top level
            
            if (savedData) {
              setDisbursementRows(savedData.disbursementRows?.map((r, idx) => ({ ...r, id: idx + 1 })) || []);
              setMaterialRows(savedData.materialRows?.map((r, idx) => ({ ...r, id: idx + 1 })) || []);
              
              const combinedData = {
                ...mappedData,
              };

              // Merge savedData carefully
              Object.keys(savedData).forEach(key => {
                const val = savedData[key];
                if (val !== null && val !== undefined && val !== "" && val !== "-") {
                  combinedData[key] = val;
                }
              });

              // Helper to ensure we don't return raw Object IDs as names
              const getNameLocal = (val) => {
                if (typeof val === "object" && val?.name) return val.name;
                if (typeof val === "string" && /^[0-9a-fA-F]{24}$/.test(val)) return ""; // It's an ID
                return val || "";
              };

              // Special handling for populated objects and specific fields
              combinedData.requestingEntity = savedData.requestingEntity?._id || (typeof savedData.requestingEntity === "string" && /^[0-9a-fA-F]{24}$/.test(savedData.requestingEntity) ? savedData.requestingEntity : "") || combinedData.requestingEntity;
              combinedData.requestingEntityName = getNameLocal(savedData.requestingEntity) || savedData.requestingEntityName || combinedData.requestingEntityName;
              combinedData.beneficiaryEntityId = savedData.beneficiaryEntityId?._id || (typeof savedData.beneficiaryEntityId === "string" && /^[0-9a-fA-F]{24}$/.test(savedData.beneficiaryEntityId) ? savedData.beneficiaryEntityId : "") || combinedData.beneficiaryEntityId;
              combinedData.beneficiaryEntity = getNameLocal(savedData.beneficiaryEntity) || combinedData.beneficiaryEntity || combinedData.beneficiaryEntity;
              combinedData.mainProject = savedData.mainProject?._id || savedData.mainProject || combinedData.mainProject;
              
              // Ensure dates are formatted for input
              ["actualStartDate", "actualEndDate", "cardReceiptDate", "issueDate"].forEach(dateField => {
                if (savedData[dateField]) {
                  combinedData[dateField] = savedData[dateField].split("T")[0];
                } else if (mappedData[dateField]) {
                  combinedData[dateField] = mappedData[dateField].split("T")[0];
                }
              });

              reset(combinedData);
              setProjectData(combinedData);
            }
          }
        } catch (error) {
          console.error("Error finding/creating budget office record:", error);
          setProjectData(mappedData);
          reset(mappedData);
        }
        setSearched(true);
      });
    } else {
      setSearched(false);
      setProjectData(null);
      setBudgetDocId(null);
      setDisbursementRows([]);
      setMaterialRows([]);
      reset();
    }
  };

  // Handle Auto-fill from query params
  useEffect(() => {
    if (!hasTaskOfficeContext(searchParams) && options.length > 0 && !selectedProjectOption) {
      const projectId = searchParams.get("projectId");
      const boqId = searchParams.get("boqId");
      const contractId = searchParams.get("contractId");
      const procurementId = searchParams.get("procurementId");
      const extractId = searchParams.get("extractId");

      const targetId = boqId || contractId || procurementId || extractId || projectId;
      if (targetId) {
        let targetType = "project";
        if (boqId) targetType = "boq";
        else if (contractId) targetType = "contract";
        else if (procurementId) targetType = "procurement";
        else if (extractId) targetType = "extractAdvance";

        // Find in options
        for (const group of options) {
          const found = group.options.find(opt => opt.value === targetId && opt.entityType === targetType);
          if (found) {
            handleProjectSelect(found);
            break;
          }
        }
      }
    }
  }, [options, searchParams, selectedProjectOption, handleProjectSelect]);

  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedProjectOption,
    onSelect: handleProjectSelect,
  });

  const handleClear = () => {
    setSearched(false);
    setProjectData(null);
    reset();
  };

  const onSave = async (data) => {
    if (!budgetDocId) {
      toast.error("يرجى اختيار مشروع أولاً");
      return;
    }

    // If a row is currently being edited, save it first
    let finalDisbursementRows = [...disbursementRows];
    if (disbursementEditingId) {
      finalDisbursementRows = finalDisbursementRows.map(row =>
        row.id === disbursementEditingId ? { ...disbursementEditData, id: disbursementEditingId } : row
      );
      setDisbursementRows(finalDisbursementRows);
      setDisbursementEditingId(null);
    }

    let finalMaterialRows = [...materialRows];
    if (materialEditingId) {
      finalMaterialRows = finalMaterialRows.map(row =>
        row.id === materialEditingId ? { ...materialEditData, id: materialEditingId } : row
      );
      setMaterialRows(finalMaterialRows);
      setMaterialEditingId(null);
    }

    // Clean rows of local UI IDs and parse numbers
    const cleanDisbursementRows = finalDisbursementRows.map(({ id, companyId, ...rest }) => ({
      ...rest,
      disbursedAmount: parseFloat(rest.disbursedAmount) || 0,
      previousBalance: parseFloat(rest.previousBalance) || 0,
      currentBalance: parseFloat(rest.currentBalance) || 0,
    }));
    
    const cleanMaterialRows = finalMaterialRows.map(({ id, ...rest }) => ({
      ...rest,
      quantity: parseFloat(rest.quantity) || 0,
      unitPrice: parseFloat(rest.unitPrice) || 0,
      total: parseFloat(rest.total) || 0,
    }));

    // Filter out metadata fields
    const { _id, __v, createdAt, updatedAt, updateHistory, ...cleanData } = data;

    const payload = {
      ...cleanData,
      disbursementRows: cleanDisbursementRows,
      materialRows: cleanMaterialRows,
      // Parse main numeric fields
      contractualValue: parseFloat(data.contractualValue) || 0,
      previousDisbursed: parseFloat(data.previousDisbursed) || 0,
      remainingBalance: parseFloat(data.remainingBalance) || 0,
      totalDisbursed: parseFloat(data.totalDisbursed) || 0,
      estimatedCost: parseFloat(data.estimatedCost) || 0,
    };

    try {
      const res = await updateBudgetOffice(budgetDocId, payload);
      if (res.success) {
        toast.success("تم حفظ البيان بنجاح");
      }
    } catch (error) {
      toast.error("حدث خطأ أثناء حفظ البيانات");
    }
  };

  const handleContractButtonClick = (buttonLabel) => {
    toast.info(`جاري طباعة: ${buttonLabel}`);
  };

  const handlePrintAll = () => {
    toast.info("طباعة الاخطار اجمالي");
  };

  const handlePrintCurrent = () => {
    toast.info("طباعة الاخطار الحالي");
  };

  return (
    <div dir="rtl" className="space-y-6 max-w-[1400px] mx-auto pb-8">
      {/* Header Section */}
      <Card className="p-6 rounded-2xl border border-slate-200 shadow-sm bg-white">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex flex-col gap-2">

          </div>
          <div className="flex-1 flex justify-center">
            <h1 className="text-xl md:text-2xl font-bold text-slate-900">تسجيل بيان التعاقد / الموازنة / الصرف</h1>
          </div>
          <div className="flex flex-col gap-2">
          </div>
        </div>
      </Card>

      {/* Project Dropdown */}
      <Card className="p-5 rounded-2xl border border-slate-200 shadow-sm bg-white">
        {taskContext.isTaskContext ? (
          <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedProjectOption?.label} />
        ) : (
          <AppSelect
          options={options}
          label="اختر المشروع (عقد / مقايسة / مشتريات / مستخلص)"
          placeholder="-- اختر من القائمة --"
          value={selectedProjectOption}
          onChange={handleProjectSelect}
          isLoading={searchLoading}
          isClearable
          />
        )}
      </Card>

      {searched && projectData && (
        <form onSubmit={handleSubmit(onSave)}>
          {/* Register hidden fields for AppSelect tracking */}
          <input type="hidden" {...register("requestingEntity")} />
          <input type="hidden" {...register("requestingEntityName")} />
          <input type="hidden" {...register("beneficiaryEntityId")} />
          <input type="hidden" {...register("mainProject")} />

          <div className="flex flex-wrap gap-2 border-b border-slate-200 mb-6 pb-3">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`px-4 py-2.5 rounded-lg font-medium text-sm transition-all ${
                  activeTab === tab.id ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                }`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Card className="p-6 rounded-2xl border border-slate-200 shadow-sm bg-white">
            {/* بيانات المشروع Tab */}
            {activeTab === "project" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Input label="رقم المشروع" {...register("projectCode")} readOnly />
                <Input label="اسم المشروع" {...register("projectName")} />
                <Input label="العام المالي" {...register("fiscalYear")} />
                <Input label="كود نوع المشروع" {...register("projectTypeCode")} />
                <Input type="date" label="تاريخ بداية المشروع" {...register("actualStartDate")} />
                <Input type="date" label="تاريخ نهاية المشروع" {...register("actualEndDate")} />
                <Input label="الاصناف / العقد" {...register("categoriesContract")} />
                <Input label="رقم المذكرة الفرع المالي" {...register("memoNumberFinanceBranch")} />
                <div className="lg:col-span-1">
                  <AppSelect
                    label="جهة التمويل"
                    placeholder="-- اختر جهة التمويل --"
                    isCreatable={true}
                    loadOptionsFn={getOwnerEntity}
                    createOptionsFn={createOwnerEntity}
                    value={watch("requestingEntity") ? { value: watch("requestingEntity"), label: watch("requestingEntityName") || "جاري التحميل..." } : null}
                    onChange={(opt) => {
                      setValue("requestingEntity", opt?.value || "");
                      setValue("requestingEntityName", opt?.label || "");
                    }}
                    isClearable
                  />
                </div>
                <Input label="الجهة المستفيدة" {...register("beneficiaryEntity")} readOnly />
                <Input label="الفرع المسئول" {...register("responsibleBranch")} />
                <div className="lg:col-span-1">
                  <AppSelect
                    options={mainProjectOptions}
                    label="المشروع الرئيسي"
                    placeholder="-- اختر المشروع الرئيسي --"
                    value={mainProjectOptions.find((p) => p.value === watch("mainProject")) || null}
                    onChange={(opt) => setValue("mainProject", opt?.value || null)}
                    isClearable
                  />
                </div>
                <Input label="كود الشركة" {...register("companyCode")} readOnly />
                <Input label="اسم الشركة" {...register("companyName")} readOnly />
              </div>
            )}

            {/* بيانات تعاقدية Tab */}
            {activeTab === "contract" && (
              <div className="flex flex-col xl:flex-row gap-6">
                <div className="flex-1">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="رقم المسلسل" {...register("serialNumber")} />
                    <Input label="رقم المشروع" {...register("projectCode")} />
                    <Input label="وصف المشروع" {...register("projectName")} />
                    <Input label="العام المالي" {...register("fiscalYear")} />
                    <Input label="الموازنة" {...register("budget")} />
                    <Input label="البند" {...register("item")} />
                    <Input label="الصرف" {...register("disbursement")} />
                    <Input label="بند الخصم" {...register("deductionItem")} />
                    <Input label="القيمة التعاقدية" {...register("contractualValue")} />
                    <AppSelect
                      label="كود الشركة"
                      placeholder="-- اختر كود الشركة --"
                      loadOptionsFn={getCompaniesOptions}
                      value={watch("companyCode") ? { value: watch("companyCode"), label: watch("companyCode") } : null}
                      onChange={(opt) => {
                        setValue("companyCode", opt?.code || "");
                        setValue("companyName", opt?.label?.split(" - ")[0] || "");
                      }}
                      isClearable
                    />
                    <AppSelect
                      label="اسم الشركة"
                      placeholder="-- اختر اسم الشركة --"
                      loadOptionsFn={getCompaniesOptions}
                      value={watch("companyName") ? { value: watch("companyCode"), label: watch("companyName") } : null}
                      onChange={(opt) => {
                        setValue("companyCode", opt?.code || "");
                        setValue("companyName", opt?.label?.split(" - ")[0] || "");
                      }}
                      isClearable
                    />
                    <Input label="القيمة التقديرية" {...register("estimatedCost")} />
                  </div>
                </div>
                <div className="w-full xl:w-96">
                  <Card className="p-4 h-full rounded-xl border border-slate-200 bg-slate-50">
                    <h3 className="font-bold mb-4 text-center text-slate-800">الإجراءات</h3>
                    <div className="flex flex-col gap-2">
                      {contractButtons.map((btn) => (
                        <Button key={btn} type="button" variant="secondary" className="w-full" onClick={() => handleContractButtonClick(btn)}>
                          {btn}
                        </Button>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {/* بيانات الصرف Tab */}
            {activeTab === "disbursement" && (
              <div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <Input label="القيمة التعاقدية" {...register("contractualValue")} />
                  <Input label="السابق صرفة" {...register("previousDisbursed")} />
                  <Input label="المتبقي من الرصيد" {...register("remainingBalance")} />
                  <Input label="اجمالي المنصرف" {...register("totalDisbursed")} />
                </div>
                <div className="flex gap-2 mb-4">
                  <Button type="button" variant="secondary" onClick={handlePrintAll}>طباعة الاخطار اجمالي</Button>
                  <Button type="button" variant="secondary" onClick={handlePrintCurrent}>طباعة الاخطار الحالي</Button>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className={tableHeaderClass}>رقم الاخطار</th><th className={tableHeaderClass}>تاريخ الصرف</th><th className={tableHeaderClass}>المبلغ المنصرف</th>
                        <th className={tableHeaderClass}>الرصيد السابق</th><th className={tableHeaderClass}>الرصيد الحالي</th><th className={tableHeaderClass}>كود الشركة</th>
                        <th className={tableHeaderClass}>اسم الشركة</th><th className={tableHeaderClass}>رقم الدفعة</th><th className={tableHeaderClass}>الملاحظات</th><th className={tableHeaderClass}>الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {disbursementRows.map(row => renderDisbursementRow(row))}
                      {disbursementRows.length === 0 && <tr><td colSpan="10" className="text-center py-4">لا توجد بيانات</td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="flex justify-end mt-4">
                  <Button type="button" variant="secondary" onClick={addDisbursementRow}>إضافة صف جديد</Button>
                </div>
              </div>
            )}

            {/* صرف خامات Tab – only table and total */}
            {activeTab === "materials" && (
              <div>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="border px-2 py-1">الكود</th>
                        <th className="border px-2 py-1">وصف الخامات</th>
                        <th className="border px-2 py-1">الكمية</th>
                        <th className="border px-2 py-1">الوحدة</th>
                        <th className="border px-2 py-1">وصف الوحدة</th>
                        <th className="border px-2 py-1">سعر الوحدة</th>
                        <th className="border px-2 py-1">الإجمالي</th>
                        <th className="border px-2 py-1">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {materialRows.map(row => renderMaterialRow(row))}
                      {materialRows.length === 0 && <tr><td colSpan="8" className="text-center py-4">لا توجد بيانات</td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="flex justify-between items-center mt-4">
                  <Button type="button" variant="secondary" onClick={addMaterialRow}>إضافة صف جديد</Button>
                  <div className="font-bold text-lg">اجمالي صرف الخامات: {calculateMaterialTotal().toLocaleString()}</div>
                </div>
              </div>
            )}

            {/* Save button at bottom of every tab */}
            <div className="flex justify-end mt-6">
              <Button type="submit" variant="primary">حفظ البيان</Button>
            </div>
          </Card>
        </form>
      )}
    </div>
  );
}
