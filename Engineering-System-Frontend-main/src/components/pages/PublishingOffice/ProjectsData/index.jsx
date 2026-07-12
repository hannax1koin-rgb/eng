import React, { useMemo, useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import * as XLSX from "xlsx";
import Button from "../../../ui/Button/Button";
import Card from "../../../ui/Card/Card";
import Input from "../../../ui/Input/Input";
import AppSelect from "../../../ui/AppSelect/AppSelect";
import { getCompanies } from "../../../../api/companyAPI";
import useEntitySearch, { mapEntityToFields } from "../useEntitySearch";
import { getTemplates, generateDocument } from "../../../../api/documentAPI";
import { useLocation, useSearchParams } from "react-router-dom";
import * as contractsOfficeAPI from "../../../../api/contractsOfficeAPI";
import * as publicationOfficeAPI from "../../../../api/publicationOfficeAPI";
import * as itemsAPI from "../../../../api/publishingItemsAPI";
import { getOwnerEntity, createOwnerEntity } from "../../../../api/ownerEntityApi";
import { getUsers } from "../../../../api/userAPI";


const tabs = [
  { id: "project", label: "المشروع" },
  { id: "conditions", label: "شروط المشروع" },
  { id: "companies", label: "ترشيح الشركات" },
  { id: "workItems", label: "بنود الاعمال" },
];

// (Removed hardcoded requestingEntitiesOptions)

const printMemorandumButtons = [
  "طباعة الشركات المرشحة",
  "طباعة كشف الاصناف",
  "طباعة عرض الاصناف",
  "طباعة العرض بالشروط الجديدة",
  "طباعة العقد",
  "طباعة العقد فارغ",
  "طباعة العقد / بسطر",
  "طباعة الشهادة",
];

const toArray = (res, key) => res?.data?.[key] || res?.[key] || res?.data || [];

export default function ProjectDataPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isContractsOffice = location.pathname.startsWith("/contracts-office");
  const [activeTab, setActiveTab] = useState("project");
  const [selectedEntityOption, setSelectedEntityOption] = useState(null);

  
  // Dynamic Templates Logic
  const [templates, setTemplates] = useState([]);
  const [genLoading, setGenLoading] = useState(false);

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const res = await getTemplates("بيانات المشروع");
        setTemplates(res.templates || []);
      } catch (err) {
        console.error("Error fetching templates:", err);
      }
    };
    fetchTemplates();
  }, []);

  const handleDynamicPrint = async (buttonLabel) => {
    const template = templates.find(t => t.button === buttonLabel);
    if (!template) {
      toast.info(`سيتم تنفيذ: ${buttonLabel} (لا يوجد قالب مخصص حالياً)`);
      return;
    }

    try {
      setGenLoading(true);
      const values = watch();
      const filters = { 
        ...values,
        nominatedCompanies,
        publicationConditions,
        workItems
      };
      if (selectedEntityOption?.value) {
          filters[selectedEntityOption.entityType + 'Id'] = selectedEntityOption.value;
      }
      if (publicationId) filters.publicationId = publicationId;

      const response = await generateDocument(template.id, filters);
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      const contentDisposition = response.headers['content-disposition'];
      let filename = `${buttonLabel}.${template.export_type === 'word' ? 'docx' : 'xlsx'}`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) filename = decodeURIComponent(filenameMatch[1]);
      }
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("تم إصدار المستند بنجاح");
    } catch (err) {
      toast.error("فشل إصدار المستند");
    } finally {
      setGenLoading(false);
    }
  };
  
  // Entity Search Logic
  const { options, handleSelect, mainProjectOptions, isLoading: searchLoading } = useEntitySearch();
  
  // Companies for Nomination
  const { data: companiesRes } = useQuery({ 
    queryKey: ["publishing-details-companies"], 
    queryFn: () => getCompanies({ page: 1, limit: 300 }) 
  });
  const companyOptions = useMemo(
    () => toArray(companiesRes, "companies").map((c) => ({
      value: c._id || c.id,
      label: `${c.companyName || c.name || ""} - السجل: ${c.commercialRegister || c.recordNumber || "-"} - كود الموافقة: ${c.securityApprovalNumber || "-"}`,
      raw: c,
    })), [companiesRes]
  );
  const [selectedCompanyOption, setSelectedCompanyOption] = useState(null);

  // Owner Entities for Requesting Entity dropdown
  const { data: ownerEntitiesRes } = useQuery({
    queryKey: ["owner-entities"],
    queryFn: () => getOwnerEntity({ page: 1, limit: 500 })
  });
  const ownerEntityOptions = useMemo(
    () => (ownerEntitiesRes?.options || []).map(e => ({
      value: e._id || e.id || e.value,
      label: e.name || e.label
    })), [ownerEntitiesRes]
  );

  // Users for Employee dropdown
  const { data: usersRes } = useQuery({
    queryKey: ["users-list"],
    queryFn: () => getUsers({ limit: 1000 })
  });
  const employeeOptions = useMemo(() => {
    const users = usersRes?.users || usersRes?.data || [];
    return users.map(u => ({
      value: u.fullNameArabic || u.name || u.username,
      label: u.fullNameArabic || u.name || u.username
    }));
  }, [usersRes]);

  const projectTypeOptions = [
    { value: "عادي", label: "عادي" },
    { value: "استثماري", label: "استثماري" },
    { value: "ذاتي", label: "ذاتي" },
    { value: "خدمي", label: "خدمي" },
  ];

  // Form Management
  const { register, handleSubmit, setValue, reset, watch } = useForm({
    defaultValues: {
      projectCode: "",
      projectTypeCode: "",
      fiscalYear: "",
      projectName: "",
      cardReceiptDate: "",
      issueDate: "",
      publicationAndContractMethod: "", // Changed from procurementMethod
      actualStartDate: "",
      actualEndDate: "",
      requestingEntity: "",
      requestingEntityName: "",
      estimatedCost: "",
      bonusPercentage: "", // Changed from bonusRate
      memoNumberFinanceBranch: "", // Changed from financialBranchMemo
      publicationDate: "", // Changed from publishDate
      actualOpeningDate: "",
      financialDecisionDate: "",
      responsibleEmployee: "",
      beneficiaryEntity: "",
      beneficiaryEntityName: "",
      mainProject: "",
    },
  });

  // UI States for Tables
  const [publicationConditions, setPublicationConditions] = useState([]); // Changed from conditions
  const [memoConditions, setMemoConditions] = useState([]);
  const [nominatedCompanies, setNominatedCompanies] = useState([]); // Changed from candidateCompanies
  const [workItems, setWorkItems] = useState([]);
  const [projectItems, setProjectItems] = useState([]);
  const [publicationId, setPublicationId] = useState(null); // Changed from projectDataId
  const [isImporting, setIsImporting] = useState(false);
  const workItemsInputRef = React.useRef(null);
  const projectItemsInputRef = React.useRef(null);
  
  // Auto-resolve requestingEntityName if missing
  useEffect(() => {
    const id = watch("requestingEntity");
    const name = watch("requestingEntityName");
    if (id && (!name || name === id) && ownerEntityOptions.length > 0) {
      const found = ownerEntityOptions.find(opt => opt.value === id);
      if (found) {
        setValue("requestingEntityName", found.label);
      }
    }
  }, [watch("requestingEntity"), watch("requestingEntityName"), ownerEntityOptions, setValue]);

  // Auto-resolve beneficiaryEntityName if missing
  useEffect(() => {
    const id = watch("beneficiaryEntity");
    const name = watch("beneficiaryEntityName");
    if (id && (!name || name === id) && ownerEntityOptions.length > 0) {
      const found = ownerEntityOptions.find(opt => opt.value === id);
      if (found) {
        setValue("beneficiaryEntityName", found.label);
      }
    }
  }, [watch("beneficiaryEntity"), watch("beneficiaryEntityName"), ownerEntityOptions, setValue]);

  // Project Conditions Logic
  const handleAddCondition = () => {
    setPublicationConditions((prev) => [
      ...prev,
      {
        _id: `new_${Date.now()}`,
        publicationTypeCode: "",
        conditionTypeMethod: "",
        serial: "",
        conditionDescription: "",
        valueOrOrder: "",
      },
    ]);
    toast.success("تم إضافة سطر جديد");
  };

  const handleUpdateCondition = (index, field, value) => {
    const updated = [...publicationConditions];
    updated[index] = { ...updated[index], [field]: value };
    setPublicationConditions(updated);
  };

  const handleDeleteCondition = (index) => {
    setPublicationConditions((prev) => prev.filter((_, i) => i !== index));
    toast.success("تم حذف الشرط");
  };

  const onExportConditions = (type = "publication") => {
    const list = type === "publication" ? publicationConditions : memoConditions;
    const label = type === "publication" ? "شروط النشر" : "شروط المذكرة";

    if (!list.length) {
      toast.error("لا توجد بيانات لتصديرها");
      return;
    }

    const dataToExport = list.map(c => ({
      "كود نوع الشرط": c.publicationTypeCode || c.conditionTypeCode || "",
      "اسم نوع الشرط": c.conditionTypeMethod || c.conditionTypeName || "",
      "مسلسل \\ كود": c.serial || c.serialCode || "",
      "وصف الشرط": c.conditionDescription || c.conditionDesc || "",
      "القيمة / الترتيب": c.valueOrOrder || c.valueOrder || ""
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, label);
    XLSX.writeFile(workbook, `${label}_${watch("projectCode") || "مشروع"}.xlsx`);
    toast.success("تم تصدير الملف بنجاح");
  };

  const onExportWorkItems = () => {
    if (!workItems.length) {
      toast.error("لا توجد بيانات لتصديرها");
      return;
    }

    const dataToExport = workItems.map(item => ({
      "المسلسل": item.serial || "",
      "وصف الصنف": item.itemDescription || item.description || "",
      "الكود": item.code || item.itemCode || "",
      "الوحدة": item.unit || item.itemUnit || "",
      "الكمية": item.quantity || 0,
      "القيمة": item.value || item.price || 0,
      "الإجمالي": (Number(item.quantity) || 0) * (Number(item.value || item.price) || 0)
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "اصناف المشروع");
    XLSX.writeFile(workbook, `اصناف_${watch("projectCode") || "مشروع"}.xlsx`);
    toast.success("تم تصدير الملف بنجاح");
  };

  // Memo Conditions Logic
  const handleAddMemoCondition = () => {
    setMemoConditions((prev) => [
      ...prev,
      {
        _id: `new_${Date.now()}`,
        publicationTypeCode: "",
        conditionTypeMethod: "",
        serial: "",
        conditionDescription: "",
        valueOrOrder: "",
      },
    ]);
    toast.success("تم إضافة سطر جديد");
  };

  const handleUpdateMemoCondition = (index, field, value) => {
    const updated = [...memoConditions];
    updated[index] = { ...updated[index], [field]: value };
    setMemoConditions(updated);
  };

  const handleDeleteMemoCondition = (index) => {
    setMemoConditions((prev) => prev.filter((_, i) => i !== index));
    toast.success("تم حذف الشرط");
  };

  // Work Items Handlers
  const handleAddNewWorkItem = () => {
    setWorkItems((prev) => [
      ...prev,
      {
        _id: `new_${Date.now()}`,
        serial: prev.length + 1,
        itemDescription: "",
        code: "",
        unit: "",
        quantity: 0,
        value: 0,
        total: 0,
      },
    ]);
    toast.success("تم إضافة سطر جديد");
  };

  const handleUpdateWorkItem = (index, field, value) => {
    const updated = [...workItems];
    const item = { ...updated[index], [field]: value };
    
    // Auto-calculate total if quantity or value changes
    if (field === "quantity" || field === "value") {
      const q = field === "quantity" ? Number(value) : Number(item.quantity);
      const v = field === "value" ? Number(value) : Number(item.value || item.price);
      item.total = q * v;
    }
    
    updated[index] = item;
    setWorkItems(updated);
  };

  const handleDeleteWorkItem = (index) => {
    setWorkItems((prev) => prev.filter((_, i) => i !== index));
    toast.success("تم حذف الصنف");
  };

  // Excel Import Logic
  const fileInputRef = React.useRef(null);

  const onImportWorkItems = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setIsImporting(true);
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const bstr = evt.target.result;
          const wb = XLSX.read(bstr, { type: 'binary' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const data = XLSX.utils.sheet_to_json(ws);
          const mapped = data.map((row, idx) => ({
            _id: `new_${Date.now()}_${idx}`,
            serial: row["المسلسل"] || row["serial"] || idx + 1,
            itemDescription: row["وصف الصنف"] || row["وصف البند"] || row["itemDescription"] || row["description"] || "",
            code: row["الكود"] || row["code"] || row["itemCode"] || "",
            unit: row["الوحدة"] || row["unit"] || row["itemUnit"] || "",
            quantity: Number(row["الكمية"] || row["quantity"] || 0),
            value: Number(row["القيمة"] || row["value"] || row["price"] || 0),
            total: Number(row["الكمية"] || 0) * Number(row["القيمة"] || 0)
          }));
          setWorkItems(prev => [...prev, ...mapped]);
          toast.success("تم تحميل " + mapped.length + " بند من الملف بنجاح");
        } catch (err) {
          toast.error("فشل قراءة ملف Excel");
        } finally {
          setIsImporting(false);
          if (workItemsInputRef.current) workItemsInputRef.current.value = "";
        }
      };
      reader.readAsBinaryString(file);
    } catch (err) {
      toast.error("فشل استيراد البنود");
      setIsImporting(false);
    }
  };

  const onImportProjectItems = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setIsImporting(true);
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const bstr = evt.target.result;
          const wb = XLSX.read(bstr, { type: 'binary' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const data = XLSX.utils.sheet_to_json(ws);
          const mapped = data.map((row, idx) => ({
            _id: `new_${Date.now()}_${idx}`,
            serial: row["المسلسل"] || row["serial"] || idx + 1,
            itemDescription: row["وصف الصنف"] || row["وصف البند"] || row["itemDescription"] || row["description"] || "",
            code: row["الكود"] || row["code"] || row["itemCode"] || "",
            unit: row["الوحدة"] || row["unit"] || row["itemUnit"] || "",
            quantity: Number(row["الكمية"] || row["quantity"] || 0),
            value: Number(row["القيمة"] || row["value"] || row["price"] || 0),
            total: Number(row["الكمية"] || 0) * Number(row["القيمة"] || 0)
          }));
          setProjectItems(prev => [...prev, ...mapped]);
          toast.success("تم تحميل " + mapped.length + " صنف من الملف بنجاح");
        } catch (err) {
          toast.error("فشل قراءة ملف Excel");
        } finally {
          setIsImporting(false);
          if (projectItemsInputRef.current) projectItemsInputRef.current.value = "";
        }
      };
      reader.readAsBinaryString(file);
    } catch (err) {
      toast.error("فشل استيراد الاصناف");
      setIsImporting(false);
    }
  };

  const onExportProjectItems = () => {
    if (!projectItems.length) {
      toast.error("لا توجد بيانات لتصديرها");
      return;
    }

    const dataToExport = projectItems.map(item => ({
      "المسلسل": item.serial || "",
      "وصف الصنف": item.itemDescription || item.description || "",
      "الكود": item.code || item.itemCode || "",
      "الوحدة": item.unit || item.itemUnit || "",
      "الكمية": item.quantity || 0,
      "القيمة": item.value || item.price || 0,
      "الإجمالي": (Number(item.quantity) || 0) * (Number(item.value || item.price) || 0)
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "اصناف المشروع");
    XLSX.writeFile(workbook, `اصناف_${watch("projectCode") || "مشروع"}.xlsx`);
    toast.success("تم تصدير الملف بنجاح");
  };
  
  const handleImportStaticTemplate = async (type) => {
    if (!publicationId) {
      toast.error("لا يوجد سجل مرتبط – يرجى اختيار مصدر أولاً");
      return;
    }
    try {
      setImportLoading(true);
      const response = await fetch('/conditions_template.xlsx');
      if (!response.ok) {
        toast.error("ملف النموذج (conditions_template.xlsx) غير موجود في المجلد العام");
        return;
      }
      const arrayBuffer = await response.arrayBuffer();
      const wb = XLSX.read(arrayBuffer, { type: 'array' });
      
      const sheetName = type === "publication" ? wb.SheetNames[0] : (wb.SheetNames[1] || wb.SheetNames[0]);
      if (!sheetName) {
        toast.error("الملف لا يحتوي على أوراق عمل");
        return;
      }

      const ws = wb.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(ws);
      
      const mapped = data.map((row, idx) => ({
        _id: `new_${Date.now()}_${idx}`,
        publicationTypeCode: row["كود نوع الشرط"] || row["publicationTypeCode"] || row["conditionTypeCode"] || "",
        conditionTypeMethod: row["اسم نوع الشرط"] || row["conditionTypeMethod"] || row["conditionTypeName"] || "",
        serial: row["مسلسل \\ كود"] || row["serial"] || row["serialCode"] || "",
        conditionDescription: row["وصف الشرط"] || row["conditionDescription"] || row["conditionDesc"] || "",
        valueOrOrder: row["القيمة / الترتيب"] || row["valueOrOrder"] || row["valueOrder"] || "",
      }));
      
      if (type === "publication") {
        const updated = [...publicationConditions, ...mapped];
        setPublicationConditions(updated);
        await handleSaveProject(watch(), { publicationConditions: updated });
        toast.success("تم إدراج شروط النشر النموذجية وحفظها");
      } else {
        const updated = [...memoConditions, ...mapped];
        setMemoConditions(updated);
        await handleSaveProject(watch(), { memoConditions: updated });
        toast.success("تم إدراج شروط المذكرة النموذجية وحفظها");
      }
    } catch (error) {
      toast.error("حدث خطأ أثناء قراءة ملف النموذج");
    } finally {
      setImportLoading(false);
    }
  };

  const handleImportStaticWorkItems = async () => {
    if (!publicationId) {
      toast.error("لا يوجد سجل مرتبط – يرجى اختيار مصدر أولاً");
      return;
    }
    try {
      setImportLoading(true);
      const response = await fetch('/workItems_template.xlsx');
      if (!response.ok) {
        toast.error("ملف النموذج (workItems_template.xlsx) غير موجود في المجلد العام");
        return;
      }
      const arrayBuffer = await response.arrayBuffer();
      const wb = XLSX.read(arrayBuffer, { type: 'array' });
      
      const sheetName = wb.SheetNames[0];
      if (!sheetName) {
        toast.error("الملف لا يحتوي على أوراق عمل");
        return;
      }

      const ws = wb.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(ws);
      
      const mapped = data.map((row, idx) => ({
        _id: `new_${Date.now()}_${idx}`,
        serial: row["المسلسل"] || row["serial"] || workItems.length + idx + 1,
        itemDescription: row["وصف الصنف"] || row["itemDescription"] || row["description"] || "",
        code: row["الكود"] || row["code"] || row["itemCode"] || "",
        unit: row["الوحدة"] || row["unit"] || row["itemUnit"] || "",
        quantity: Number(row["الكمية"] || row["quantity"] || 0),
        value: Number(row["القيمة"] || row["value"] || row["price"] || 0),
        total: Number(row["الكمية"] || 0) * Number(row["القيمة"] || 0)
      }));
      
      const updated = [...workItems, ...mapped];
      setWorkItems(updated);
      await handleSaveProject(watch(), { workItems: updated });
      toast.success("تم إدراج الأصناف النموذجية وحفظها");
    } catch (error) {
      toast.error("حدث خطأ أثناء قراءة ملف النموذج");
    } finally {
      setImportLoading(false);
    }
  };

  const pubConditionsInputRef = React.useRef(null);
  const memoConditionsInputRef = React.useRef(null);
  const [importLoading, setImportLoading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setImportLoading(true);
      const res = isContractsOffice 
        ? await contractsOfficeAPI.importWorkItems(publicationId, file)
        : await publicationOfficeAPI.importWorkItems(publicationId, file);
      const updatedDoc = res?.data || res;

      if (updatedDoc?.workItems) {
        setWorkItems(updatedDoc.workItems);
        toast.success(res.message || "تم استيراد البيانات بنجاح");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "فشل استيراد البيانات");
    } finally {
      setImportLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleImportConditions = async (e, type = "publication") => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setImportLoading(true);
      let res;
      if (type === "publication") {
        res = await publicationOfficeAPI.importConditions(publicationId, file);
      } else {
        res = await publicationOfficeAPI.importMemoConditions(publicationId, file);
      }
      
      const updatedDoc = res?.data || res;

      if (type === "publication" && updatedDoc?.publicationConditions) {
        setPublicationConditions(updatedDoc.publicationConditions);
        toast.success(res.message || "تم استيراد شروط النشر بنجاح");
      } else if (type === "memo" && updatedDoc?.memoConditions) {
        setMemoConditions(updatedDoc.memoConditions);
        toast.success(res.message || "تم استيراد شروط المذكرة بنجاح");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "فشل استيراد الشروط");
    } finally {
      setImportLoading(false);
      if (pubConditionsInputRef.current) pubConditionsInputRef.current.value = "";
      if (memoConditionsInputRef.current) memoConditionsInputRef.current.value = "";
    }
  };

  // Handle Source Selection
  const onSourceChange = async (option) => {
    setSelectedEntityOption(option);
    setPublicationId(null);
    if (!option) {
      reset();
      setPublicationConditions([]);
      setMemoConditions([]);
      setNominatedCompanies([]);
      setWorkItems([]);
      return;
    }

    const selected = await handleSelect(option);
    const details = selected?.details || {};
    const fields = mapEntityToFields(details, option.entityType);
    
    // Map initial fields from core entity
    Object.entries(fields).forEach(([key, value]) => {
      // Map core fields that might have different names in the form
      if (key === "procurementMethod") setValue("publicationAndContractMethod", value || "");
      else if (key === "bonusRate") setValue("bonusPercentage", value || "");
      else if (key === "publishDate") setValue("publicationDate", value || "");
      else if (key === "financialBranchMemo") setValue("memoNumberFinanceBranch", value || "");
      else if (key === "requestingEntity") {
        setValue("requestingEntity", value?._id || value?.id || value || "");
        setValue("requestingEntityName", value?.name || value?.label || "");
      }
      else setValue(key, value || "");
    });

    // Arabic task type mapping for backend
    const taskTypeMapAr = { 
      contract: "عقد", 
      boq: "مقايسة", 
      procurement: "امر توريد", 
      extractAdvance: "مستخلص" 
    };
    const taskType = taskTypeMapAr[option.entityType] || "عقد";

    // Find or create PublicationOffice record
    try {
      const mainProjectId = details?.project?._id || details?.project || fields.mainProject;
      if (option.value) {
        const result = isContractsOffice
          ? await contractsOfficeAPI.findOrCreateContractsOffice({
              taskId: option.value,
              taskType: taskType,
              mainProject: mainProjectId,
            })
          : await publicationOfficeAPI.findOrCreatePublicationOffice({
              taskId: option.value,
              taskType: taskType,
              mainProject: mainProjectId,
            });
        const pubDoc = result?.data || result;

        if (pubDoc?._id) {
          setPublicationId(pubDoc._id);
          // Overwrite with saved publication-specific data if it exists
          if (pubDoc.projectCode) setValue("projectCode", pubDoc.projectCode);
          if (pubDoc.projectName) setValue("projectName", pubDoc.projectName);
          if (pubDoc.fiscalYear) setValue("fiscalYear", pubDoc.fiscalYear);
          if (pubDoc.projectTypeCode) setValue("projectTypeCode", pubDoc.projectTypeCode);
          if (pubDoc.estimatedCost) setValue("estimatedCost", pubDoc.estimatedCost);
          if (pubDoc.publicationAndContractMethod) setValue("publicationAndContractMethod", pubDoc.publicationAndContractMethod);
          if (pubDoc.requestingEntity) {
            const entity = pubDoc.requestingEntity;
            setValue("requestingEntity", entity._id || entity.id || entity);
            setValue("requestingEntityName", entity.name || "");
          }
          if (pubDoc.bonusPercentage) setValue("bonusPercentage", pubDoc.bonusPercentage);
          if (pubDoc.responsibleEmployee) setValue("responsibleEmployee", pubDoc.responsibleEmployee);
          if (pubDoc.beneficiaryEntity) {
            const bEntity = pubDoc.beneficiaryEntity;
            setValue("beneficiaryEntity", bEntity._id || bEntity.id || bEntity);
            setValue("beneficiaryEntityName", bEntity.name || "");
          }
          if (pubDoc.memoNumberFinanceBranch) setValue("memoNumberFinanceBranch", pubDoc.memoNumberFinanceBranch);
          if (pubDoc.cardReceiptDate) setValue("cardReceiptDate", pubDoc.cardReceiptDate.slice(0, 10));
          if (pubDoc.issueDate) setValue("issueDate", pubDoc.issueDate.slice(0, 10));
          if (pubDoc.actualStartDate) setValue("actualStartDate", pubDoc.actualStartDate.slice(0, 10));
          if (pubDoc.actualEndDate) setValue("actualEndDate", pubDoc.actualEndDate.slice(0, 10));
          if (pubDoc.publicationDate) setValue("publicationDate", pubDoc.publicationDate.slice(0, 10));
          if (pubDoc.actualOpeningDate) setValue("actualOpeningDate", pubDoc.actualOpeningDate.slice(0, 10));
          if (pubDoc.financialDecisionDate) setValue("financialDecisionDate", pubDoc.financialDecisionDate.slice(0, 10));
          if (pubDoc.mainProject) setValue("mainProject", pubDoc.mainProject._id || pubDoc.mainProject);

          setPublicationConditions(pubDoc.publicationConditions?.length ? pubDoc.publicationConditions : (details?.projectConditions || details?.conditions || []));
          setMemoConditions(pubDoc.memoConditions || []);
          setNominatedCompanies(pubDoc.nominatedCompanies?.length ? pubDoc.nominatedCompanies : (details?.candidateCompanies || []));
          
          // Fetch from separate models
          try {
            const workRes = await itemsAPI.getWorkItems(pubDoc._id);
            if (workRes.success && workRes.data?.length) setWorkItems(workRes.data);
            else setWorkItems(details?.workItems || details?.items || []);
            
            const projRes = await itemsAPI.getProjectItems(pubDoc._id);
            if (projRes.success && projRes.data?.length) setProjectItems(projRes.data);
            else setProjectItems(pubDoc.projectItems || []);
          } catch (err) {
            console.error("Fetch items error:", err);
            setWorkItems(pubDoc.workItems || details?.workItems || details?.items || []);
            setProjectItems(pubDoc.projectItems || []);
          }
        }
      }
    } catch (err) {
      console.error("findOrCreate PublicationOffice failed:", err);
    }
  };

  // Handle Auto-fill from query params
  useEffect(() => {
    if (options.length > 0 && !selectedEntityOption) {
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
            onSourceChange(found);
            break;
          }
        }
      }
    }
  }, [options, searchParams, selectedEntityOption, onSourceChange]);

  const handleSaveProject = async (data, overrides = {}) => {
    if (!publicationId) {
      toast.error("لا يوجد سجل مرتبط – يرجى اختيار مصدر أولاً");
      return;
    }
    try {
      const finalPubConditions = overrides.publicationConditions || publicationConditions;
      const finalMemoConditions = overrides.memoConditions || memoConditions;
      const finalWorkItems = overrides.workItems || workItems;
      const finalProjectItems = overrides.projectItems || projectItems;

      // Map arrays to ensure they match the schema (e.g. only IDs for company)
      const payload = {
        ...data,
        publicationConditions: finalPubConditions.map(c => ({
          publicationTypeCode: c.publicationTypeCode || c.conditionTypeCode || null,
          conditionTypeMethod: c.conditionTypeMethod || c.conditionTypeName || null,
          serial: c.serial || c.serialCode || null,
          conditionDescription: c.conditionDescription || c.conditionDesc || null,
          valueOrOrder: c.valueOrOrder || c.valueOrder || null,
          ...((c._id && !c._id.toString().startsWith("new_")) ? { _id: c._id } : {})
        })),
        memoConditions: finalMemoConditions.map(c => ({
          publicationTypeCode: c.publicationTypeCode || c.conditionTypeCode || null,
          conditionTypeMethod: c.conditionTypeMethod || c.conditionTypeName || null,
          serial: c.serial || c.serialCode || null,
          conditionDescription: c.conditionDescription || c.conditionDesc || null,
          valueOrOrder: c.valueOrOrder || c.valueOrder || null,
          ...((c._id && !c._id.toString().startsWith("new_")) ? { _id: c._id } : {})
        })),
        nominatedCompanies: nominatedCompanies.map(c => ({
          company: c.company?._id || c.company,
          companyName: c.companyName || c.company?.companyName || c.company?.name || null,
          isPurchased: !!c.isPurchased,
          paymentMethod: c.paymentMethod || null
        })),
        workItems: finalWorkItems.map(item => ({
          serial: item.serial,
          itemDescription: item.itemDescription || item.description,
          code: item.code || item.itemCode,
          unit: item.unit || item.itemUnit,
          quantity: Number(item.quantity) || 0,
          value: Number(item.value || item.price) || 0,
          total: (Number(item.quantity) || 0) * (Number(item.value || item.price) || 0)
        })),
        projectItems: finalProjectItems.map(item => ({
          serial: item.serial,
          itemDescription: item.itemDescription || item.description,
          code: item.code || item.itemCode,
          unit: item.unit || item.itemUnit,
          quantity: Number(item.quantity) || 0,
          value: Number(item.value || item.price) || 0,
          total: (Number(item.quantity) || 0) * (Number(item.value || item.price) || 0)
        }))
      };

      
      const res = isContractsOffice
        ? await contractsOfficeAPI.updateContractsOffice(publicationId, payload)
        : await publicationOfficeAPI.updatePublicationOffice(publicationId, payload);
      const updatedDoc = res?.data || res;

      // Save items to standalone models
      await Promise.all([
        itemsAPI.saveWorkItems(publicationId, finalWorkItems),
        itemsAPI.saveProjectItems(publicationId, finalProjectItems)
      ]);
      
      // Update local state with populated data from response
      if (updatedDoc?.nominatedCompanies) setNominatedCompanies(updatedDoc.nominatedCompanies);
      // No longer taking items from updatedDoc as they are in separate models
      if (updatedDoc?.publicationConditions) setPublicationConditions(updatedDoc.publicationConditions);
      if (updatedDoc?.memoConditions) setMemoConditions(updatedDoc.memoConditions);
      
      toast.success("تم حفظ بيانات المشروع بنجاح");
    } catch (err) {
      toast.error(err?.response?.data?.message || "فشل حفظ البيانات");
    }
  };

  const totalWorkValue = workItems.reduce(
    (sum, item) => sum + (Number(item.quantity || 0) * Number(item.value || item.price || 0)),
    0,
  );
  const totalProjectValue = projectItems.reduce(
    (sum, item) => sum + (Number(item.quantity || 0) * Number(item.value || item.price || 0)),
    0,
  );

  const updateProjectItem = (index, field, value) => {
    const updated = [...projectItems];
    const item = { ...updated[index], [field]: value };
    if (field === "quantity" || field === "value") {
      const quantity = field === "quantity" ? Number(value) : Number(item.quantity);
      const amount = field === "value" ? Number(value) : Number(item.value || item.price);
      item.total = quantity * amount;
    }
    updated[index] = item;
    setProjectItems(updated);
  };


  const tableInputClass = "w-full min-w-[7rem] rounded-lg border border-transparent bg-transparent px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-primary-300 focus:bg-white focus:ring-2 focus:ring-primary-100";
  const tableCellClass = "border-b border-slate-100 px-3 py-3 align-middle";
  const tableHeadClass = "px-3 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500";
  const panelClass = "border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
  const softButtonClass = "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-primary-200 hover:text-primary-700 hover:shadow-md disabled:translate-y-0";
  const dangerTextButtonClass = "rounded-lg border border-transparent px-3 py-1.5 text-sm font-semibold text-red-600 transition hover:border-red-100 hover:bg-red-50";
  const tableEmptyClass = "py-12 text-center text-sm font-medium text-slate-400";

  return (
    <div dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 text-slate-900 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-10xl space-y-6">
        <Card className={`${panelClass} overflow-hidden`}>
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-bold tracking-wide text-primary-700">
                  {isContractsOffice ? "إدارة العقود" : "مكتب النشر"}
                </span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">بيانات المشروع</h1>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
                    
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[30rem]">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">شروط النشر</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{publicationConditions.length}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">شروط المذكرة</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{memoConditions.length}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">الشركات</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{nominatedCompanies.length}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">البنود والأصناف</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{workItems.length + projectItems.length}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-5 bg-slate-50/70 px-5 py-5 sm:px-7 lg:grid-cols-[1fr_auto] lg:px-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <AppSelect
                options={options}
                label="اختر المصدر (عقد / مقايسة / مشتريات / مستخلص)"
                placeholder="-- اختر من القائمة --"
                value={selectedEntityOption}
                onChange={onSourceChange}
                isLoading={searchLoading}
                isClearable
              />
            </div>
            <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm lg:min-w-64">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">الحالة الحالية</p>
              <p className="mt-1 text-sm font-bold text-slate-800">
                {selectedEntityOption ? selectedEntityOption.label : "لم يتم اختيار مصدر"}
              </p>
            </div>
          </div>
        </Card>

        {selectedEntityOption ? (
          <>
            <Card className="border-slate-200 bg-white/90 p-2 shadow-sm">
              <div className="flex flex-wrap gap-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`rounded-xl px-4 py-3 text-sm font-bold transition-all duration-200 sm:px-5 ${
                      activeTab === tab.id
                        ? "bg-slate-950 text-white shadow-lg shadow-slate-950/15"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </Card>

            {activeTab === "project" && (
              <form onSubmit={handleSubmit(handleSaveProject)}>
                <Card className={`${panelClass} overflow-hidden`}>
                  <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7">
                    <h2 className="text-xl font-black text-slate-950">بيانات المشروع الأساسية</h2>
                  </div>
                  <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 lg:grid-cols-3 sm:p-7">
                    <Input label="كود المشروع / المصدر" {...register("projectCode")} />
                    <AppSelect label="كود نوع المشروع" placeholder="-- اختر نوع المشروع --" options={projectTypeOptions} value={projectTypeOptions.find(opt => opt.value === watch("projectTypeCode")) || (watch("projectTypeCode") ? { value: watch("projectTypeCode"), label: watch("projectTypeCode") } : null)} onChange={(opt) => setValue("projectTypeCode", opt?.value || "")} isClearable />
                    <Input label="العام المالي" {...register("fiscalYear")} />
                    <Input label="اسم المشروع" {...register("projectName")} />
                    <Input type="date" label="تاريخ ورود الكارت" {...register("cardReceiptDate")} />
                    <Input type="date" label="تاريخ الاصدار" {...register("issueDate")} />
                    <Input label="اسلوب النشر والتعاقد" {...register("publicationAndContractMethod")} />
                    <Input type="date" label="تاريخ البداية الفعلي" {...register("actualStartDate")} />
                    <Input type="date" label="تاريخ النهاية الفعلي" {...register("actualEndDate")} />
                    <AppSelect label="الجهة الطالبة" placeholder="-- اختر الجهة الطالبة --" isCreatable={true} loadOptionsFn={getOwnerEntity} createOptionsFn={createOwnerEntity} value={watch("requestingEntity") ? { value: watch("requestingEntity"), label: watch("requestingEntityName") || (typeof watch("requestingEntity") === "string" ? watch("requestingEntity") : "...") } : null} onChange={(opt) => { setValue("requestingEntity", opt?.value || ""); setValue("requestingEntityName", opt?.label || ""); }} isClearable />
                    <Input label="التكلفة التقديرية" {...register("estimatedCost")} />
                    <Input label="نسبة العلاوة" {...register("bonusPercentage")} />
                    <Input label="رقم المذكرة الفرع المالي" {...register("memoNumberFinanceBranch")} />
                    <Input type="date" label="تاريخ النشر" {...register("publicationDate")} />
                    <Input type="date" label="تاريخ الفتح الفعلي" {...register("actualOpeningDate")} />
                    <Input type="date" label="تاريخ البت المالي" {...register("financialDecisionDate")} />
                    <AppSelect label="الموظف المسؤول" placeholder="-- اختر الموظف --" options={employeeOptions} value={employeeOptions.find(opt => opt.value === watch("responsibleEmployee")) || (watch("responsibleEmployee") ? { value: watch("responsibleEmployee"), label: watch("responsibleEmployee") } : null)} onChange={(opt) => setValue("responsibleEmployee", opt?.value || "")} isClearable />
                    <AppSelect label="الجهة المستفيدة" placeholder="-- اختر الجهة المستفيدة --" isCreatable={true} loadOptionsFn={getOwnerEntity} createOptionsFn={createOwnerEntity} value={watch("beneficiaryEntity") ? { value: watch("beneficiaryEntity"), label: watch("beneficiaryEntityName") || (typeof watch("beneficiaryEntity") === "string" ? watch("beneficiaryEntity") : "...") } : null} onChange={(opt) => { setValue("beneficiaryEntity", opt?.value || ""); setValue("beneficiaryEntityName", opt?.label || ""); }} isClearable />
                    <AppSelect options={mainProjectOptions} label="المشروع الرئيسي" placeholder="-- اختر المشروع الرئيسي --" value={mainProjectOptions.find((p) => p.value === watch("mainProject")) || null} onChange={(opt) => setValue("mainProject", opt?.value || null)} isClearable />
                  </div>
                  <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                    <Button type="button" variant="secondary" onClick={() => handleDynamicPrint("طباعة تقرير اللجان")} disabled={genLoading}>{genLoading ? "جاري الإصدار..." : "طباعة تقرير اللجان"}</Button>
                    <Button type="submit" variant="primary">حفظ بيانات المشروع</Button>
                  </div>
                </Card>
              </form>
            )}

            {activeTab === "conditions" && (
              <div className="space-y-5">
                <Card className={`${panelClass} overflow-hidden`}>
                  <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7"><h2 className="text-xl font-black text-slate-950">شروط المشروع</h2><p className="text-sm text-slate-500"></p></div>
                  <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 sm:p-7">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><h3 className="text-base font-black text-slate-900">إجراءات شروط النشر</h3><div className="mt-4 flex flex-wrap gap-2"><input type="file" ref={pubConditionsInputRef} style={{ display: 'none' }} onChange={(e) => handleImportConditions(e, "publication")} accept=".xlsx, .xls" /><button type="button" className={softButtonClass} onClick={() => pubConditionsInputRef.current?.click()} disabled={importLoading}>استيراد</button><button type="button" className={softButtonClass} onClick={handleAddCondition}>إضافة شرط</button><button type="button" className={softButtonClass} onClick={() => handleImportStaticTemplate("publication")} disabled={importLoading}>إدراج نموذجي</button><button type="button" className={softButtonClass} onClick={() => onExportConditions("publication")}>تصدير</button><button type="button" className={softButtonClass} onClick={() => handleDynamicPrint("طباعة العقد")} disabled={genLoading}>طباعة العقد</button><button type="button" className={softButtonClass} onClick={() => handleDynamicPrint("طباعة العقد المبدائي \\ بدون")} disabled={genLoading}>طباعة العقد المبدائي</button></div></div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><h3 className="text-base font-black text-slate-900">إجراءات شروط المذكرة</h3><div className="mt-4 flex flex-wrap gap-2"><input type="file" ref={memoConditionsInputRef} style={{ display: 'none' }} onChange={(e) => handleImportConditions(e, "memo")} accept=".xlsx, .xls" /><button type="button" className={softButtonClass} onClick={() => memoConditionsInputRef.current?.click()} disabled={importLoading}>استيراد</button><button type="button" className={softButtonClass} onClick={handleAddMemoCondition}>إضافة شرط</button><button type="button" className={softButtonClass} onClick={() => handleImportStaticTemplate("memo")} disabled={importLoading}>إدراج نموذجي</button><button type="button" className={softButtonClass} onClick={() => onExportConditions("memo")}>تصدير</button></div></div>
                  </div>
                  <div className="px-5 pb-5 sm:px-7 sm:pb-7"><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[960px] text-sm"><thead className="bg-slate-50"><tr><th className={`${tableHeadClass} w-24`}>النوع</th><th className={tableHeadClass}>كود نوع الشرط</th><th className={tableHeadClass}>اسم نوع الشرط</th><th className={tableHeadClass}>مسلسل / كود</th><th className={tableHeadClass}>وصف الشرط</th><th className={tableHeadClass}>القيمة / الترتيب</th><th className={`${tableHeadClass} text-center`}>الإجراءات</th></tr></thead><tbody>
                    {publicationConditions.map((row, i) => (<tr key={`pub_${row._id || i}`} className="transition hover:bg-slate-50"><td className={`${tableCellClass} text-center`}><span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary-700">نشر</span></td><td className={tableCellClass}><input className={tableInputClass} value={row.publicationTypeCode || row.conditionTypeCode || ""} onChange={(e) => handleUpdateCondition(i, "publicationTypeCode", e.target.value)} placeholder="كود النوع" /></td><td className={tableCellClass}><input className={tableInputClass} value={row.conditionTypeMethod || row.conditionTypeName || ""} onChange={(e) => handleUpdateCondition(i, "conditionTypeMethod", e.target.value)} placeholder="اسم النوع" /></td><td className={tableCellClass}><input className={tableInputClass} value={row.serial || row.serialCode || ""} onChange={(e) => handleUpdateCondition(i, "serial", e.target.value)} placeholder="المسلسل" /></td><td className={tableCellClass}><textarea className={`${tableInputClass} min-h-10 resize-y`} rows="1" value={row.conditionDescription || row.conditionDesc || ""} onChange={(e) => handleUpdateCondition(i, "conditionDescription", e.target.value)} placeholder="الوصف" /></td><td className={tableCellClass}><input className={tableInputClass} value={row.valueOrOrder || row.valueOrder || ""} onChange={(e) => handleUpdateCondition(i, "valueOrOrder", e.target.value)} placeholder="القيمة" /></td><td className={`${tableCellClass} text-center`}><button type="button" onClick={() => handleDeleteCondition(i)} className={dangerTextButtonClass}>حذف</button></td></tr>))}
                    {memoConditions.map((row, i) => (<tr key={`memo_${row._id || i}`} className="transition hover:bg-slate-50"><td className={`${tableCellClass} text-center`}><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">مذكرة</span></td><td className={tableCellClass}><input className={tableInputClass} value={row.publicationTypeCode || row.conditionTypeCode || ""} onChange={(e) => handleUpdateMemoCondition(i, "publicationTypeCode", e.target.value)} placeholder="كود النوع" /></td><td className={tableCellClass}><input className={tableInputClass} value={row.conditionTypeMethod || row.conditionTypeName || ""} onChange={(e) => handleUpdateMemoCondition(i, "conditionTypeMethod", e.target.value)} placeholder="اسم النوع" /></td><td className={tableCellClass}><input className={tableInputClass} value={row.serial || row.serialCode || ""} onChange={(e) => handleUpdateMemoCondition(i, "serial", e.target.value)} placeholder="المسلسل" /></td><td className={tableCellClass}><textarea className={`${tableInputClass} min-h-10 resize-y`} rows="1" value={row.conditionDescription || row.conditionDesc || ""} onChange={(e) => handleUpdateMemoCondition(i, "conditionDescription", e.target.value)} placeholder="الوصف" /></td><td className={tableCellClass}><input className={tableInputClass} value={row.valueOrOrder || row.valueOrder || ""} onChange={(e) => handleUpdateMemoCondition(i, "valueOrOrder", e.target.value)} placeholder="القيمة" /></td><td className={`${tableCellClass} text-center`}><button type="button" onClick={() => handleDeleteMemoCondition(i)} className={dangerTextButtonClass}>حذف</button></td></tr>))}
                    {publicationConditions.length === 0 && memoConditions.length === 0 && (<tr><td colSpan="7" className={tableEmptyClass}>لا توجد شروط نشر أو مذكرة لهذا السجل</td></tr>)}</tbody></table></div></div></div>
                </Card>
                <div className="flex justify-end"><Button onClick={() => handleSaveProject(watch())} variant="primary">حفظ كافة الشروط</Button></div>
              </div>
            )}

            {activeTab === "companies" && (
              <Card className={`${panelClass} overflow-hidden`}>
                <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7"><h2 className="text-xl font-black text-slate-950">ترشيح الشركات</h2><p className="text-sm text-slate-500"></p></div>
                <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-[1fr_auto] md:items-end sm:p-7"><AppSelect options={companyOptions} label="اسم الشركة / رقم السجل / كود الموافقة الأمنية" placeholder="-- اختر شركة للترشيح --" value={selectedCompanyOption} onChange={setSelectedCompanyOption} isClearable /><Button onClick={() => { if (!selectedCompanyOption) return; const comp = selectedCompanyOption.raw; if (nominatedCompanies.some(c => (c.company?._id || c.company || c._id) === comp._id)) return; setNominatedCompanies(prev => [...prev, { company: comp._id, companyName: comp.companyName || comp.name || "", registerNumber: comp.commercialRegister || comp.recordNumber || comp.registerNumber || "", isPurchased: false, paymentMethod: null }]); setSelectedCompanyOption(null); }}>إضافة شركة مرشحة</Button></div>
                <div className="px-5 pb-5 sm:px-7 sm:pb-7"><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-sm"><thead className="bg-slate-50"><tr><th className={tableHeadClass}>اسم الشركة</th><th className={tableHeadClass}>رقم السجل</th><th className={`${tableHeadClass} text-center`}>الإجراءات</th></tr></thead><tbody>{nominatedCompanies.length ? nominatedCompanies.map((comp, i) => (<tr key={comp._id || i} className="transition hover:bg-slate-50"><td className={`${tableCellClass} font-semibold text-slate-800`}>{comp.companyName || comp.company?.companyName || comp.company?.name || comp.name || "-"}</td><td className={tableCellClass}>{comp.registerNumber || comp.company?.commercialRegister || comp.company?.recordNumber || comp.company?.registerNumber || comp.recordNumber || "-"}</td><td className={`${tableCellClass} text-center`}><button type="button" className={dangerTextButtonClass} onClick={() => setNominatedCompanies(prev => prev.filter((_, idx) => idx !== i))}>حذف</button></td></tr>)) : (<tr><td colSpan="3" className={tableEmptyClass}>لا توجد شركات مرشحة حالياً</td></tr>)}</tbody></table></div></div></div>
                <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-7"><Button onClick={() => handleSaveProject(watch())} variant="primary">حفظ الشركات المرشحة</Button></div>
              </Card>
            )}

            {activeTab === "workItems" && (
              <Card className={`${panelClass} overflow-hidden`}>
                <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between"><div><h2 className="text-xl font-black text-slate-950">بنود الاعمال</h2><p className="mt-1 text-sm text-slate-500"></p></div><div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700">إجمالي القيمة: {totalWorkValue.toLocaleString()}</div></div>
                <div className="flex flex-wrap gap-2 p-5 sm:p-7"><input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".xlsx, .xls" /><input type="file" ref={workItemsInputRef} className="hidden" accept=".xlsx,.xls" onChange={onImportWorkItems} /><button type="button" className={softButtonClass} onClick={() => fileInputRef.current?.click()} disabled={importLoading || genLoading}>{importLoading ? "جاري التحميل..." : "تحميل بيانات الأصناف"}</button><button type="button" className={softButtonClass} onClick={() => workItemsInputRef.current?.click()} disabled={isImporting}>استيراد من Excel</button><button type="button" className={softButtonClass} onClick={() => { if (isContractsOffice) contractsOfficeAPI.downloadWorkItemsTemplate(); else publicationOfficeAPI.downloadWorkItemsTemplate(); }}>تحميل نموذج الملف</button><button type="button" className={softButtonClass} onClick={handleImportStaticWorkItems} disabled={importLoading || genLoading}>إدراج نموذجي</button><button type="button" className={softButtonClass} onClick={handleAddNewWorkItem} disabled={genLoading}>إضافة صنف جديد</button><button type="button" className={softButtonClass} onClick={onExportWorkItems}>تصدير Excel</button></div>
                <div className="px-5 pb-5 sm:px-7 sm:pb-7"><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[1040px] text-sm"><thead className="bg-slate-50"><tr><th className={tableHeadClass}>المسلسل</th><th className={tableHeadClass}>وصف الصنف</th><th className={tableHeadClass}>الكود</th><th className={tableHeadClass}>الوحدة</th><th className={tableHeadClass}>الكمية</th><th className={tableHeadClass}>القيمة</th><th className={tableHeadClass}>الإجمالي</th><th className={`${tableHeadClass} text-center`}>الإجراءات</th></tr></thead><tbody>{workItems.length ? workItems.map((row, i) => (<tr key={row._id || i} className="transition hover:bg-slate-50"><td className={tableCellClass}><input className={tableInputClass} value={row.serial || ""} onChange={(e) => handleUpdateWorkItem(i, "serial", e.target.value)} placeholder="مسلسل" /></td><td className={tableCellClass}><textarea className={`${tableInputClass} min-h-10 resize-y`} rows="1" value={row.itemDescription || row.description || ""} onChange={(e) => handleUpdateWorkItem(i, "itemDescription", e.target.value)} placeholder="الوصف" /></td><td className={tableCellClass}><input className={tableInputClass} value={row.code || row.itemCode || ""} onChange={(e) => handleUpdateWorkItem(i, "code", e.target.value)} placeholder="الكود" /></td><td className={tableCellClass}><input className={tableInputClass} value={row.unit || row.itemUnit || ""} onChange={(e) => handleUpdateWorkItem(i, "unit", e.target.value)} placeholder="الوحدة" /></td><td className={tableCellClass}><input type="number" className={tableInputClass} value={row.quantity || 0} onChange={(e) => handleUpdateWorkItem(i, "quantity", e.target.value)} /></td><td className={tableCellClass}><input type="number" className={tableInputClass} value={row.value || row.price || 0} onChange={(e) => handleUpdateWorkItem(i, "value", e.target.value)} /></td><td className={`${tableCellClass} font-black text-slate-900`}>{(Number(row.quantity || 0) * Number(row.value || row.price || 0)).toLocaleString()}</td><td className={`${tableCellClass} text-center`}><button type="button" onClick={() => handleDeleteWorkItem(i)} className={dangerTextButtonClass}>حذف</button></td></tr>)) : (<tr><td colSpan="8" className={tableEmptyClass}>لا توجد بنود أعمال مسجلة</td></tr>)}</tbody></table></div></div></div>
                <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-7"><Button onClick={() => handleSaveProject(watch())} variant="primary">حفظ بنود الاعمال</Button></div>
              </Card>
            )}

            {activeTab === "projectItems" && (
              <Card className={`${panelClass} overflow-hidden`}>
                <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between"><div><h2 className="text-xl font-black text-slate-950">الأصناف</h2><p className="mt-1 text-sm text-slate-500">تنظيم الأصناف والكميات والقيم بنفس نظام بنود الأعمال وبأقل قدر من التشتيت.</p></div><div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700">إجمالي القيمة: {totalProjectValue.toLocaleString()}</div></div>
                <div className="flex flex-wrap gap-2 p-5 sm:p-7"><input type="file" ref={projectItemsInputRef} className="hidden" accept=".xlsx,.xls" onChange={onImportProjectItems} /><button type="button" className={softButtonClass} onClick={() => projectItemsInputRef.current?.click()} disabled={isImporting}>استيراد من Excel</button><button type="button" className={softButtonClass} onClick={() => setProjectItems(prev => [...prev, { _id: `new_${Date.now()}`, serial: prev.length + 1, itemDescription: "", code: "", unit: "", quantity: 0, value: 0 }])}>إضافة صنف جديد</button><button type="button" className={softButtonClass} onClick={onExportProjectItems}>تصدير Excel</button></div>
                <div className="px-5 pb-5 sm:px-7 sm:pb-7"><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[1040px] text-sm"><thead className="bg-slate-50"><tr><th className={tableHeadClass}>المسلسل</th><th className={tableHeadClass}>وصف الصنف</th><th className={tableHeadClass}>الكود</th><th className={tableHeadClass}>الوحدة</th><th className={tableHeadClass}>الكمية</th><th className={tableHeadClass}>القيمة</th><th className={tableHeadClass}>الإجمالي</th><th className={`${tableHeadClass} text-center`}>الإجراءات</th></tr></thead><tbody>{projectItems.length ? projectItems.map((row, i) => (<tr key={row._id || i} className="transition hover:bg-slate-50"><td className={tableCellClass}><input className={tableInputClass} value={row.serial || ""} onChange={(e) => updateProjectItem(i, "serial", e.target.value)} placeholder="مسلسل" /></td><td className={tableCellClass}><textarea className={`${tableInputClass} min-h-10 resize-y`} rows="1" value={row.itemDescription || row.description || ""} onChange={(e) => updateProjectItem(i, "itemDescription", e.target.value)} placeholder="الوصف" /></td><td className={tableCellClass}><input className={tableInputClass} value={row.code || row.itemCode || ""} onChange={(e) => updateProjectItem(i, "code", e.target.value)} placeholder="الكود" /></td><td className={tableCellClass}><input className={tableInputClass} value={row.unit || row.itemUnit || ""} onChange={(e) => updateProjectItem(i, "unit", e.target.value)} placeholder="الوحدة" /></td><td className={tableCellClass}><input type="number" className={tableInputClass} value={row.quantity || 0} onChange={(e) => updateProjectItem(i, "quantity", e.target.value)} /></td><td className={tableCellClass}><input type="number" className={tableInputClass} value={row.value || row.price || 0} onChange={(e) => updateProjectItem(i, "value", e.target.value)} /></td><td className={`${tableCellClass} font-black text-slate-900`}>{(Number(row.quantity || 0) * Number(row.value || row.price || 0)).toLocaleString()}</td><td className={`${tableCellClass} text-center`}><button type="button" onClick={() => setProjectItems(prev => prev.filter((_, idx) => idx !== i))} className={dangerTextButtonClass}>حذف</button></td></tr>)) : (<tr><td colSpan="8" className={tableEmptyClass}>لا توجد أصناف مسجلة</td></tr>)}</tbody></table></div></div></div>
                <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-7"><Button onClick={() => handleSaveProject(watch())} variant="primary">حفظ الأصناف</Button></div>
              </Card>
            )}


            {activeTab === "printMemorandums" && (<Card className={`${panelClass} overflow-hidden`}><div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7"><h2 className="text-xl font-black text-slate-950">طباعة المذكرات والتقارير</h2><p className="text-sm text-slate-500"></p></div><div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2 lg:grid-cols-3 sm:p-7">{printMemorandumButtons.map((btn) => (<Button key={btn} variant="secondary" onClick={() => handleDynamicPrint(btn)} disabled={genLoading} className="min-h-14 justify-start rounded-2xl border border-slate-200 bg-white text-right text-slate-700 shadow-sm hover:border-primary-200 hover:text-primary-700">{btn}</Button>))}</div></Card>)}
          </>
        ) : (
          <Card className={`${panelClass} p-10 text-center sm:p-16`}><div className="mx-auto max-w-xl"><p className="text-lg font-black text-slate-900">ابدأ باختيار مصدر</p><p className="mt-2 text-sm leading-7 text-slate-500">الرجاء اختيار مصدر من القائمة أعلاه لعرض البيانات والتحكم بها داخل واجهة منظمة.</p></div></Card>
        )}
      </div>
    </div>
  );
}
