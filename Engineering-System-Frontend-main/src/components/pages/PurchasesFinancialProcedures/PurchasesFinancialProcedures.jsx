import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import { CompanySelect } from "../../ui/AppSelect";
import Modal from "../../ui/Modal/Modal";
import useEntitySearch, { mapEntityToFields } from "../PublishingOffice/useEntitySearch";
import { getProcurementProcedures, updateProcurementProcedures } from "../../../api/procurementProceduresAPI";
import { getCompaniesOptions } from "../../../api/companyAPI";
import { getTemplates, generateDocument } from "../../../api/documentAPI";
import { findOrCreatePublicationOffice, updatePublicationOffice } from "../../../api/publicationOfficeAPI";
import { getOwnerEntity, createOwnerEntity } from "../../../api/ownerEntityApi";
import { TaskOfficeNav, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";
import { syncAllProcedureCommittees } from "../../../utils/committeeMembers";
import { translateError } from "../../../utils/errorTranslator";

const financialOpeningModels = [
  "طباعة نموذج 12/أ",
  "طباعة نموذج 12/ب",
  "المراجعة المحاسبية",
  "182/12 طباعة",
  "طباعة نموذج 16 ب 182",
];

const financialDecisionModels = [
  "طباعة لطلب الفتح الفني",
  "تسجيل الفوز المالي",
  "طباعة نموذج 19",
  "طباعة نموذج 19 ب",
  "توزيع بن الشركات 1-",
  "المحاضر رقم 1-",
  "طباعة نموذج 16 ب 2-",
  "المحاضر رقم 2-",
  "15/182 طباعة",
  "طباعة نموذج 16 ب 182",
];

const purchaseOrderModels = [
  "طباعة نموذج 13 ب",
  "طباعة نموذج 15 ب",
  "طباعة أمر التوريد",
  "طباعة خطاب الميزانية",
];

const tabs = [
  { id: "offers", label: "عروض الشركات" },
  { id: "financialOpening", label: "اجراءات الفتح المالي" },
  { id: "financialDecision", label: "اجراءات البت المالي" },
  { id: "purchaseOrder", label: "أمر التوريد" },
  { id: "model19", label: "ملاحظات نموذج 19" },
];

export default function PurchasesFinancialProcedures() {
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();
  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeTab, setActiveTab] = useState("offers");
  const [selectedOfferIndex, setSelectedOfferIndex] = useState(-1);
  const [selectedFinDecIndex, setSelectedFinDecIndex] = useState(-1);
  const [nominatedCompanies, setNominatedCompanies] = useState([]);
  const [companyOptions, setCompanyOptions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);


  // Inline Editing State
  const [isAddingOffer, setIsAddingOffer] = useState(false);
  const [editingOfferIndex, setEditingOfferIndex] = useState(-1);
  const [newOffer, setNewOffer] = useState({ company: "", companyCode: "", serialOrder: "", offerDate: "", offerNumber: "", offerType: "عرض اساسي", endDate: "", additionalConditions: "", items: [] });
  
  const [isAddingOfferItem, setIsAddingOfferItem] = useState(false);
  const [editingOfferItemIndex, setEditingOfferItemIndex] = useState(-1);
  const [newOfferItem, setNewOfferItem] = useState({ itemCode: "", itemName: "", unit: "", quantity: 0, estimatedPrice: 0, unitPrice: 0, discount: 0, total: 0 });

  // Financial Opening Inline State
  const [isAddingFinOpenMember, setIsAddingFinOpenMember] = useState(false);
  const [editingFinOpenMemberIndex, setEditingFinOpenMemberIndex] = useState(-1);
  const [newFinOpenMember, setNewFinOpenMember] = useState({ rank: "", name: "", position: "", isActive: true });

  const [isAddingFinOpenExtra, setIsAddingFinOpenExtra] = useState(false);
  const [editingFinOpenExtraIndex, setEditingFinOpenExtraIndex] = useState(-1);
  const [newFinOpenExtra, setNewFinOpenExtra] = useState({ companyCode: "", serial: "", company: "", offerType: "عرض اساسي", financialPapers: "", initialInsurance: "", financialOfferValue: "" });

  // Financial Decision Inline State
  const [isAddingFinDecMember, setIsAddingFinDecMember] = useState(false);
  const [editingFinDecMemberIndex, setEditingFinDecMemberIndex] = useState(-1);
  const [newFinDecMember, setNewFinDecMember] = useState({ rank: "", name: "", position: "", isSigned: false });

  const [isAddingFinDecMain, setIsAddingFinDecMain] = useState(false);
  const [editingFinDecMainIndex, setEditingFinDecMainIndex] = useState(-1);
  const [newFinDecMain, setNewFinDecMain] = useState({ companyCode: "", serial: "", companyName: "", offerType: "عرض اساسي", itemNumbers: "", financialValue: "", financialReview: "", discount: "", valueAfterDiscount: "", excluded: "لا", decisionItems: [] });

  const [isAddingFinDecItem, setIsAddingFinDecItem] = useState(false);
  const [editingFinDecItemIndex, setEditingFinDecItemIndex] = useState(-1);
  const [newFinDecItem, setNewFinDecItem] = useState({ itemCode: "", itemNumber: "", itemName: "", unit: "", quantity: 0, estimatedPrice: 0, companyPrice: 0, discount: 0, priceAfterDiscount: 0, total: 0, decision: "" });


  // Dynamic Templates Logic
  const [templates, setTemplates] = useState([]);
  const [genLoading, setGenLoading] = useState(false);

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const res = await getTemplates("اجراءات مشروع مشتريات");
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
      const projectCode = selectedProject.projectCode || selectedProject.code || selectedProject.contractNumber;

      const filters = {
        projectCode,
        ...procedures
      };

      if (selectedProject?._id || selectedProject?.id) filters.id = selectedProject._id || selectedProject.id;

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

  // Main data payload matching backend schema
  const [procedures, setProcedures] = useState({
    offers: [],
    technicalOpening: { committeeMembers: [], offersDetails: [] },
    technicalDecision: { committeeMembers: [], companiesDecisions: [] },
    financialOpening: { committeeMembers: [], extraDetails: [] },
    financialDecision: { committeeMembers: [], mainDecisions: [] },
    purchaseOrder: { fields: { orderNumberPart1: "", orderNumberPart2: "", orderNumberPart3: "" }, items: [], allocations: [] },
    model19Notes: "",
    committeeType: "",
    date: "",
    day: "",
    committeeData: ""
  });

  const fetchCompanies = async () => {
    try {
      const res = await getCompaniesOptions();
      if (res.data?.data) {
        setCompanyOptions(res.data.data.map(c => ({
          label: c.companyName || c.name,
          value: c.commercialRegister || c.recordNumber || c._id,
          securityApprovalNumber: c.securityApprovalNumber,
          securityApprovalDate: c.securityApprovalDate
        })));
      }
    } catch (err) {
      console.error("Error fetching companies:", err);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);


  const fetchProcedures = async (projectCode, taskId, mainProjectId, projectName, entityType) => {
    setIsLoading(true);
    try {
      // 1. Fetch procurement procedures
      const res = await getProcurementProcedures(projectCode, taskId, mainProjectId, projectName);
      let d = res.data?.data || {};

      // 2. Fetch PublicationOffice record (same source as ProjectsDetails page)
      let pubDoc = null;
      let nominatedCompanies = [];
      try {
        const taskTypeMapAr = {
          contract: "عقد",
          boq: "مقايسة",
          procurement: "امر توريد",
          extractAdvance: "مستخلص",
          project: "مشروع"
        };
        const taskType = taskTypeMapAr[entityType] || "عقد";
        const pubRes = await findOrCreatePublicationOffice({
          taskId,
          taskType,
          mainProject: mainProjectId
        });
        
        // Robust extraction: handle { success, data: doc } or the doc itself
        pubDoc = pubRes?.data || pubRes;
        if (pubDoc && pubDoc.success === true && pubDoc.data) {
          pubDoc = pubDoc.data;
        }
        
        nominatedCompanies = pubDoc?.nominatedCompanies || [];
      } catch (pubErr) {
        console.error("Failed to fetch PublicationOffice:", pubErr);
      }
      setNominatedCompanies(nominatedCompanies);

      // 3. Sync logic: if financial tables are empty, pre-fill from nominated companies
      const currentOffers = d.offers || [];
      const currentFinOpen = d.financialOpening?.extraDetails || [];
      const currentFinDec = d.financialDecision?.mainDecisions || [];

      if (currentOffers.length === 0 && nominatedCompanies.length > 0) {
        d.offers = nominatedCompanies.map((c, idx) => ({
          company: c.companyName || c.company?.companyName || c.company?.name || "",
          companyCode: c.company?.companyCode || c.company?.commercialRegister || c.company?.recordNumber || "",
          serialOrder: (idx + 1).toString(),
          offerDate: null,
          offerNumber: "",
          offerType: "عرض اساسي",
          endDate: null,
          additionalConditions: "",
          securityApprovalNumber: c.company?.securityApprovalNumber || "",
          items: []
        }));
      }

      if (currentFinOpen.length === 0 && nominatedCompanies.length > 0) {
        d.financialOpening = {
          ... (d.financialOpening || { committeeMembers: [] }),
          extraDetails: nominatedCompanies.map((c, idx) => ({
            companyCode: c.company?.companyCode || c.company?.commercialRegister || c.company?.recordNumber || "",
            serial: (idx + 1).toString(),
            company: c.companyName || c.company?.companyName || c.company?.name || "",
            offerType: "عرض اساسي",
            financialPapers: "",
            initialInsurance: "",
            financialOfferValue: ""
          }))
        };
      }

      if (currentFinDec.length === 0 && nominatedCompanies.length > 0) {
        d.financialDecision = {
          ... (d.financialDecision || { committeeMembers: [] }),
          mainDecisions: nominatedCompanies.map((c, idx) => ({
            companyCode: c.company?.companyCode || c.company?.commercialRegister || c.company?.recordNumber || "",
            serial: (idx + 1).toString(),
            companyName: c.companyName || c.company?.companyName || c.company?.name || "",
            offerType: "عرض اساسي",
            itemNumbers: "",
            financialValue: "",
            financialReview: "",
            discount: "",
            valueAfterDiscount: "",
            excluded: "لا"
          }))
        };
      }

      const loadedProcedures = {
        offers: d.offers || [],
        technicalOpening: d.technicalOpening || { committeeMembers: [], offersDetails: [] },
        technicalDecision: d.technicalDecision || { committeeMembers: [], companiesDecisions: [] },
        financialOpening: d.financialOpening || { committeeMembers: [], extraDetails: [] },
        financialDecision: d.financialDecision || { committeeMembers: [], mainDecisions: [] },
        purchaseOrder: d.purchaseOrder || { fields: { orderNumberPart1: "", orderNumberPart2: "", orderNumberPart3: "" }, items: [], allocations: [] },
        model19Notes: d.model19Notes || "",
        committeeType: d.committeeType || d.technicalOpening?.committeeType || "",
        date: d.date || d.technicalOpening?.date || "",
        day: d.day || d.technicalOpening?.day || "",
        committeeData: d.committeeData || d.technicalOpening?.committeeData || ""
      };

      setProcedures(syncAllProcedureCommittees(loadedProcedures));

      // pubDoc is primary source for display fields (mirrors ProjectsDetails)
      setSelectedProject(prev => {
        const doc = pubDoc || {};
        const procurement = d || {};
        const p = prev || {};
        
        const reqId = doc.requestingEntity?._id || doc.requestingEntity || procurement.requestingEntity || p.requestingEntity || p.ownerEntity?._id;
        const reqName = doc.requestingEntity?.name || 
                        (typeof procurement.requestingEntity === "object" ? procurement.requestingEntity?.name : "") || 
                        doc.requestingEntityName || 
                        procurement.requestingEntityName || 
                        p.requestingEntityName || 
                        p.ownerEntity?.name || "-";
        
        return {
          ...p,
          publicationId: doc._id || p.publicationId,
          projectName: doc.projectName || procurement.projectName || p.projectName || p.name || "-",
          requestingEntity: reqId,
          requestingEntityName: reqName,
          publicationAndContractMethod: doc.publicationAndContractMethod || doc.procurementMethod || procurement.publicationAndContractMethod || procurement.procurementMethod || p.publicationAndContractMethod || p.procurementMethod || p.publicationMethod || "-",
          estimatedCost: doc.estimatedCost || procurement.estimatedCost || p.estimatedCost || p.value || "-",
          publicationDate: doc.publicationDate || procurement.publicationDate || p.publicationDate || p.publishDate,
          actualOpeningDate: doc.actualOpeningDate || procurement.actualOpeningDate || p.actualOpeningDate,
          fiscalYear: doc.fiscalYear || procurement.fiscalYear || p.fiscalYear || p.financialYear || "-",
          memoNumberFinanceBranch: doc.memoNumberFinanceBranch || doc.financialMemorandumNumber || procurement.memoNumberFinanceBranch || p.memoNumberFinanceBranch || p.financialMemorandumNumber || "-",
          executingBranchCode: doc.executingBranchCode || procurement.executingBranchCode || p.executingBranchCode || "-",
          executingBranchName: doc.executingBranchName || procurement.executingBranchName || p.executingBranchName || "-",
        };
      });
    } catch (error) {
      toast.error("فشل تحميل البيانات");
    } finally {
      setIsLoading(false);
    }
  };

  const saveAllProcedures = async () => {
    const projectCode = selectedProject?.projectCode || selectedProject?.code || selectedProject?.contractNumber;
    const taskId = selectedProject?._id || selectedProject?.id || selectedProjectOption?.value;

    if (!projectCode && !taskId) {
      toast.error("لم يتم العثور على معرف المشروع");
      return;
    }

    setIsLoading(true);
    try {
      const mainProjectId = selectedProject?.mainProject || selectedProject?.mainProjectId || selectedProject?.project?._id || selectedProject?.project;
      const projectName = selectedProject?.projectName || selectedProject?.name;
      const syncedProcedures = syncAllProcedureCommittees(procedures);

      const payload = {
        projectCode,
        taskId,
        mainProjectId,
        projectName,
        requestingEntity: selectedProject?.requestingEntity,
        requestingEntityName: selectedProject?.requestingEntityName,
        publicationAndContractMethod: selectedProject?.publicationAndContractMethod,
        fiscalYear: selectedProject?.fiscalYear,
        publicationDate: selectedProject?.publicationDate,
        actualOpeningDate: selectedProject?.actualOpeningDate,
        estimatedCost: selectedProject?.estimatedCost,
        memoNumberFinanceBranch: selectedProject?.memoNumberFinanceBranch,
        executingBranchCode: selectedProject?.executingBranchCode,
        executingBranchName: selectedProject?.executingBranchName,
        ...syncedProcedures
      };

      // 1. Update Procurement Procedures
      setProcedures(syncedProcedures);
      const res = await updateProcurementProcedures(payload);
      
      // 2. Sync back to PublicationOffice if exists
      if (selectedProject?.publicationId) {
        try {
          await updatePublicationOffice(selectedProject.publicationId, {
            projectName,
            requestingEntity: selectedProject?.requestingEntity,
            requestingEntityName: selectedProject?.requestingEntityName,
            publicationAndContractMethod: selectedProject?.publicationAndContractMethod,
            fiscalYear: selectedProject?.fiscalYear,
            publicationDate: selectedProject?.publicationDate,
            actualOpeningDate: selectedProject?.actualOpeningDate,
            estimatedCost: selectedProject?.estimatedCost,
            memoNumberFinanceBranch: selectedProject?.memoNumberFinanceBranch,
            executingBranchCode: selectedProject?.executingBranchCode,
            executingBranchName: selectedProject?.executingBranchName,
          });
        } catch (pubErr) {
          console.error("Failed to sync back to PublicationOffice:", pubErr);
        }
      }

      toast.success("تم الحفظ بنجاح");
      
      if (res.data?.data) {
        const d = res.data.data;
        setProcedures(syncAllProcedureCommittees({
          offers: d.offers || [],
          technicalOpening: d.technicalOpening || { committeeMembers: [], offersDetails: [] },
          technicalDecision: d.technicalDecision || { committeeMembers: [], companiesDecisions: [] },
          financialOpening: d.financialOpening || { committeeMembers: [], extraDetails: [] },
          financialDecision: d.financialDecision || { committeeMembers: [], mainDecisions: [] },
          purchaseOrder: d.purchaseOrder || { fields: {}, items: [], allocations: [] },
          model19Notes: d.model19Notes || "",
          committeeType: d.committeeType || "",
          date: d.date || "",
          day: d.day || "",
          committeeData: d.committeeData || ""
        }));
      }
    } catch (err) {
      toast.error("فشل الحفظ: " + (translateError(err) || err.message));
    } finally {
      setIsLoading(false);
    }
  };

  const handleProjectSelect = async (option) => {
    setSelectedProjectOption(option);
    if (option) {
      const selected = await handleSelect(option);
      const details = selected?.details || {};
      const mapped = mapEntityToFields(details, option.entityType);
      setSelectedProject({ ...details, ...mapped });
      const projectCode = mapped.projectCode || details.projectCode || details.code || details.contractNumber;
      const mainProjectId = details.project?._id || details.project || details.mainProject;
      if (projectCode || option.value) await fetchProcedures(projectCode, option.value, mainProjectId, details.projectName || details.name, option.entityType);
      setSelectedOfferIndex(-1);
      setSelectedFinDecIndex(-1);
    } else {
      setSelectedProject(null);
      setSelectedOfferIndex(-1);
      setSelectedFinDecIndex(-1);
      setProcedures({
        offers: [],
        technicalOpening: { committeeMembers: [], offersDetails: [] },
        technicalDecision: { committeeMembers: [], companiesDecisions: [] },
        financialOpening: { committeeMembers: [], extraDetails: [] },
        financialDecision: { committeeMembers: [], mainDecisions: [] },
        purchaseOrder: { fields: {}, items: [], allocations: [] },
        model19Notes: ""
      });
    }
  };

  const syncNominatedCompanies = async () => {
    const taskId = selectedProject?._id || selectedProject?.id || selectedProjectOption?.value;
    const mainProjectId = selectedProject?.mainProject || selectedProject?.mainProjectId || selectedProject?.project?._id || selectedProject?.project;
    const entityType = selectedProjectOption?.entityType;

    if (!taskId) {
      toast.error("يرجى اختيار مشروع أولاً");
      return;
    }

    setIsLoading(true);
    try {
      const taskTypeMapAr = {
        contract: "عقد",
        boq: "مقايسة",
        procurement: "امر توريد",
        extractAdvance: "مستخلص",
        project: "مشروع"
      };
      const taskType = taskTypeMapAr[entityType] || "عقد";
      const pubRes = await findOrCreatePublicationOffice({
        taskId,
        taskType,
        mainProject: mainProjectId
      });
      const nominatedCompanies = pubRes?.data?.nominatedCompanies || pubRes?.nominatedCompanies || [];

      if (nominatedCompanies.length === 0) {
        toast.error("لا توجد شركات مرشحة لهذا المشروع");
        return;
      }

      const newProcedures = { ...procedures };

      // Sync Offers
      const existingOfferCodes = new Set(newProcedures.offers.map(o => o.companyCode));
      const offersToAdd = nominatedCompanies
        .filter(c => !existingOfferCodes.has(c.company?.commercialRegister || c.company?.recordNumber || ""))
        .map((c, idx) => ({
          company: c.companyName || c.company?.companyName || c.company?.name || "",
          companyCode: c.company?.commercialRegister || c.company?.recordNumber || "",
          serialOrder: (newProcedures.offers.length + idx + 1).toString(),
          offerDate: null,
          offerNumber: "",
          offerType: "عرض اساسي",
          endDate: null,
          additionalConditions: "",
          items: []
        }));
      newProcedures.offers = [...newProcedures.offers, ...offersToAdd];

      // Sync Financial Opening
      const existingFinOpenCodes = new Set(newProcedures.financialOpening.extraDetails.map(d => d.companyCode));
      const finOpenToAdd = nominatedCompanies
        .filter(c => !existingFinOpenCodes.has(c.company?.commercialRegister || c.company?.recordNumber || ""))
        .map((c, idx) => ({
          companyCode: c.company?.commercialRegister || c.company?.recordNumber || "",
          serial: (newProcedures.financialOpening.extraDetails.length + idx + 1).toString(),
          company: c.companyName || c.company?.companyName || c.company?.name || "",
          offerType: "عرض اساسي",
          financialPapers: "",
          initialInsurance: "",
          financialOfferValue: ""
        }));
      newProcedures.financialOpening.extraDetails = [...newProcedures.financialOpening.extraDetails, ...finOpenToAdd];

      // Sync Financial Decision
      const existingFinDecCodes = new Set(newProcedures.financialDecision.mainDecisions.map(d => d.companyCode));
      const finDecToAdd = nominatedCompanies
        .filter(c => !existingFinDecCodes.has(c.company?.commercialRegister || c.company?.recordNumber || ""))
        .map((c, idx) => ({
          companyCode: c.company?.commercialRegister || c.company?.recordNumber || "",
          serial: (newProcedures.financialDecision.mainDecisions.length + idx + 1).toString(),
          companyName: c.companyName || c.company?.companyName || c.company?.name || "",
          offerType: "عرض اساسي",
          itemNumbers: "",
          financialValue: "",
          financialReview: "",
          discount: "",
          valueAfterDiscount: "",
          excluded: "لا"
        }));
      newProcedures.financialDecision.mainDecisions = [...newProcedures.financialDecision.mainDecisions, ...finDecToAdd];

      setProcedures(newProcedures);
      toast.success("تمت مزامنة البيانات من الشركات المرشحة");
    } catch (err) {
      toast.error("فشل المزامنة");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePOFieldChange = (e) => {
    setProcedures({
      ...procedures,
      purchaseOrder: {
        ...procedures.purchaseOrder,
        fields: {
          ...procedures.purchaseOrder.fields,
          [e.target.name]: e.target.value
        }
      }
    });
  };

  const formatMyDate = (d) => {
    if (!d) return "";
    try {
      const date = new Date(d);
      if (isNaN(date.getTime())) return "";
      return date.toISOString().slice(0, 10);
    } catch {
      return "";
    }
  };

  const panelClass = "border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
  const offersCount = procedures.offers?.length || 0;
  const nominatedCompaniesCount = nominatedCompanies.length;
  const openingCount = (procedures.financialOpening?.committeeMembers?.length || 0) + (procedures.financialOpening?.extraDetails?.length || 0);
  const decisionCount = (procedures.financialDecision?.committeeMembers?.length || 0) + (procedures.financialDecision?.mainDecisions?.length || 0);
  const purchaseOrderCount = (procedures.purchaseOrder?.items?.length || 0) + (procedures.purchaseOrder?.allocations?.length || 0);
  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedProjectOption,
    onSelect: handleProjectSelect,
  });

  return (
    <div dir="rtl" className="procurement-financial-page min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 text-slate-900 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-10xl space-y-6">
        <Card className={`${panelClass} overflow-hidden`}>
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-bold tracking-wide text-primary-700">
                  مكتب المشتريات
                </span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">محضر اجراءات الفتح والبت المالي</h1>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
                    
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[30rem]">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">الشركات / العروض</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{nominatedCompaniesCount}/{offersCount}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">الفتح المالي</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{openingCount}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">البت المالي</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{decisionCount}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">أمر التوريد</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{purchaseOrderCount}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-5 bg-slate-50/70 px-5 py-5 sm:px-7 lg:grid-cols-[1fr_auto] lg:px-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              {taskContext.isTaskContext ? (
                <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedProjectOption?.label} />
              ) : (
                <AppSelect
                  options={options}
                  label="اختر مصدر البيانات (مشروع مشتريات)"
                  placeholder="ابحث عن مشروع أو عقد أو مقايسة"
                  value={selectedProjectOption}
                  onChange={handleProjectSelect}
                  isLoading={searchLoading}
                  isClearable
                />
              )}
            </div>
            <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm lg:min-w-64">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">الحالة الحالية</p>
              <p className="mt-1 text-sm font-bold text-slate-800">
                {selectedProjectOption ? selectedProjectOption.label : "لم يتم اختيار مصدر"}
              </p>
            </div>
          </div>
        </Card>

        {selectedProject ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-500">
            <Card className={`${panelClass} overflow-hidden`}>
              <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <h2 className="text-xl font-black text-slate-950">{selectedProject.projectName || selectedProject.name || "بيانات المشروع"}</h2>
                    <p className="mt-1 text-sm font-medium text-slate-500">كود المشروع: {selectedProject.projectCode || selectedProject.code || "-"}</p>
                  </div>
                  {selectedProject.publicationId && (
                    <span className="inline-flex w-fit rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      متصل بمكتب النشر
                    </span>
                  )}
                </div>
                <p className="text-sm leading-7 text-slate-500"></p>
              </div>

              <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 lg:grid-cols-3 sm:p-7">
                <AppSelect
                  label="الجهة الطالبة"
                  placeholder="-- اختر الجهة الطالبة --"
                  isCreatable={true}
                  loadOptionsFn={getOwnerEntity}
                  createOptionsFn={createOwnerEntity}
                  value={selectedProject.requestingEntity ? { value: selectedProject.requestingEntity, label: selectedProject.requestingEntityName || (typeof selectedProject.requestingEntity === "string" ? selectedProject.requestingEntity : "...") } : null}
                  onChange={(opt) => {
                    setSelectedProject({
                      ...selectedProject,
                      requestingEntity: opt?.value || "",
                      requestingEntityName: opt?.label || ""
                    });
                  }}
                  isClearable
                />
                <Input label="العام المالي" value={selectedProject.fiscalYear || ""} onChange={(e) => setSelectedProject({ ...selectedProject, fiscalYear: e.target.value })} />
                <Input label="أسلوب النشر والتعاقد" value={selectedProject.publicationAndContractMethod || ""} onChange={(e) => setSelectedProject({ ...selectedProject, publicationAndContractMethod: e.target.value })} />
                <Input type="date" label="تاريخ النشر" value={formatMyDate(selectedProject.publicationDate) || ""} onChange={(e) => setSelectedProject({ ...selectedProject, publicationDate: e.target.value })} />
                <Input type="date" label="تاريخ الفتح الفعلي" value={formatMyDate(selectedProject.actualOpeningDate) || ""} onChange={(e) => setSelectedProject({ ...selectedProject, actualOpeningDate: e.target.value })} />
                <Input label="التكلفة التقديرية" value={selectedProject.estimatedCost?.value || selectedProject.estimatedCost || selectedProject.value || ""} onChange={(e) => setSelectedProject({ ...selectedProject, estimatedCost: e.target.value })} />
                <Input label="رقم المذكرة الفرع المالي" value={selectedProject.memoNumberFinanceBranch || ""} onChange={(e) => setSelectedProject({ ...selectedProject, memoNumberFinanceBranch: e.target.value })} />
                <Input label="كود الفرع المنفذ" value={selectedProject.executingBranchCode || ""} onChange={(e) => setSelectedProject({ ...selectedProject, executingBranchCode: e.target.value })} />
                <Input label="اسم الفرع المنفذ" value={selectedProject.executingBranchName || ""} onChange={(e) => setSelectedProject({ ...selectedProject, executingBranchName: e.target.value })} />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <p className="text-xs font-medium leading-6 text-slate-500"></p>
                <Button onClick={saveAllProcedures} disabled={isLoading} loading={isLoading} className="min-w-44">
                  حفظ جميع الإجراءات
                </Button>
              </div>
            </Card>

            <Card className="border-slate-200 bg-white/90 p-2 shadow-sm">
              <div className="flex flex-wrap gap-2">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`rounded-xl px-4 py-3 text-sm font-bold transition-all duration-200 sm:px-5 ${activeTab === t.id
                        ? "bg-slate-950 text-white shadow-lg shadow-slate-950/15"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </Card>

            <div className="procurement-financial-workspace space-y-6">

            {/* TAB 1: Offers */}
            {activeTab === "offers" && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-lg">عروض الشركات (تحديث مالي)</h3>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={syncNominatedCompanies}>
                      مزامنة من الشركات المرشحة
                    </Button>
                    <Button variant="secondary" onClick={() => {
                      setIsAddingOffer(true);
                      setNewOffer({ company: "", companyCode: "", serialOrder: "", offerDate: "", offerNumber: "", securityApprovalNumber: "", offerType: "عرض اساسي", endDate: "", additionalConditions: "", items: [] });
                    }}>
                      + إضافة عرض مالي
                    </Button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border border-gray-300 text-sm text-center">
                    <thead className="bg-gray-100 font-bold">
                      <tr>
                        <th className="border px-2 py-1">الشركة</th>
                        <th className="border px-2 py-1">مسلسل</th>
                        <th className="border px-2 py-1">تاريخ العرض</th>
                        <th className="border px-2 py-1">رقم العرض</th>
                        <th className="border px-2 py-1">رقم الموافقة الأمنية</th>
                        <th className="border px-2 py-1">نوع العرض</th>
                        <th className="border px-2 py-1">تاريخ نهاية العرض</th>
                        <th className="border px-2 py-1">ملاحظات</th>
                        <th className="border px-2 py-1 text-center">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {isAddingOffer && (
                        <tr className="bg-blue-50/50">
                          <td className="border px-2 py-1">
                            <CompanySelect 
                              value={newOffer.company ? { label: newOffer.company, value: newOffer.companyCode || newOffer.company } : null} 
                              onChange={(val) => {
                                const selectedComp = (companyOptions || []).find(c => c.value === val?.value || c.companyName === val?.label);
                                setNewOffer({ 
                                  ...newOffer, 
                                  company: val?.label || "", 
                                  companyCode: selectedComp?.companyCode || val?.value || "",
                                  securityApprovalNumber: selectedComp?.securityApprovalNumber || ""
                                });
                              }} 
                            />
                          </td>
                          <td className="border px-2 py-1"><Input size="sm" value={newOffer.serialOrder} onChange={(e) => setNewOffer({ ...newOffer, serialOrder: e.target.value })} /></td>
                          <td className="border px-2 py-1"><Input size="sm" type="date" value={newOffer.offerDate} onChange={(e) => setNewOffer({ ...newOffer, offerDate: e.target.value })} /></td>
                          <td className="border px-2 py-1"><Input size="sm" value={newOffer.offerNumber} onChange={(e) => setNewOffer({ ...newOffer, offerNumber: e.target.value })} /></td>
                          <td className="border px-2 py-1"><Input size="sm" value={newOffer.securityApprovalNumber} onChange={(e) => setNewOffer({ ...newOffer, securityApprovalNumber: e.target.value })} /></td>
                          <td className="border px-2 py-1"><Input size="sm" value={newOffer.offerType} onChange={(e) => setNewOffer({ ...newOffer, offerType: e.target.value })} /></td>
                          <td className="border px-2 py-1"><Input size="sm" type="date" value={newOffer.endDate} onChange={(e) => setNewOffer({ ...newOffer, endDate: e.target.value })} /></td>
                          <td className="border px-2 py-1"><Input size="sm" value={newOffer.additionalConditions} onChange={(e) => setNewOffer({ ...newOffer, additionalConditions: e.target.value })} /></td>
                          <td className="border px-2 py-1">
                            <div className="flex justify-center gap-2">
                              <button onClick={() => {
                                setProcedures(prev => ({ ...prev, offers: [...prev.offers, newOffer] }));
                                setIsAddingOffer(false);
                              }} className="text-green-600">حفظ</button>
                              <button onClick={() => setIsAddingOffer(false)} className="text-red-600">إلغاء</button>
                            </div>
                          </td>
                        </tr>
                      )}
                      {procedures.offers.map((offer, idx) => (
                        <tr
                          key={idx}
                          className={`hover:bg-gray-50 cursor-pointer ${selectedOfferIndex === idx ? "bg-blue-50 border-2 border-blue-200" : ""}`}
                          onClick={() => setSelectedOfferIndex(idx)}
                        >
                          {editingOfferIndex === idx ? (
                            <>
                              <td className="border px-2 py-1" onClick={(e) => e.stopPropagation()}>
                                <CompanySelect 
                                  value={offer.company ? { label: offer.company, value: offer.companyCode || offer.company } : null} 
                                  onChange={(val) => {
                                    const selectedComp = (companyOptions || []).find(c => c.value === val?.value || c.companyName === val?.label);
                                    const newList = [...procedures.offers];
                                    newList[idx] = { 
                                      ...newList[idx], 
                                      company: val?.label || "", 
                                      companyCode: selectedComp?.companyCode || val?.value || "",
                                      securityApprovalNumber: selectedComp?.securityApprovalNumber || newList[idx].securityApprovalNumber
                                    };
                                    setProcedures({ ...procedures, offers: newList });
                                  }} 
                                />
                              </td>
                              <td className="border px-2 py-1" onClick={(e) => e.stopPropagation()}><Input size="sm" value={offer.serialOrder} onChange={(e) => {
                                const newList = [...procedures.offers];
                                newList[idx] = { ...newList[idx], serialOrder: e.target.value };
                                setProcedures({ ...procedures, offers: newList });
                              }} /></td>
                              <td className="border px-2 py-1" onClick={(e) => e.stopPropagation()}><Input size="sm" type="date" value={formatMyDate(offer.offerDate)} onChange={(e) => {
                                const newList = [...procedures.offers];
                                newList[idx] = { ...newList[idx], offerDate: e.target.value };
                                setProcedures({ ...procedures, offers: newList });
                              }} /></td>
                              <td className="border px-2 py-1" onClick={(e) => e.stopPropagation()}><Input size="sm" value={offer.offerNumber} onChange={(e) => {
                                const newList = [...procedures.offers];
                                newList[idx] = { ...newList[idx], offerNumber: e.target.value };
                                setProcedures({ ...procedures, offers: newList });
                              }} /></td>
                              <td className="border px-2 py-1" onClick={(e) => e.stopPropagation()}><Input size="sm" value={offer.securityApprovalNumber} onChange={(e) => {
                                const newList = [...procedures.offers];
                                newList[idx] = { ...newList[idx], securityApprovalNumber: e.target.value };
                                setProcedures({ ...procedures, offers: newList });
                              }} /></td>
                              <td className="border px-2 py-1" onClick={(e) => e.stopPropagation()}><Input size="sm" value={offer.offerType} onChange={(e) => {
                                const newList = [...procedures.offers];
                                newList[idx] = { ...newList[idx], offerType: e.target.value };
                                setProcedures({ ...procedures, offers: newList });
                              }} /></td>
                              <td className="border px-2 py-1" onClick={(e) => e.stopPropagation()}><Input size="sm" type="date" value={formatMyDate(offer.endDate)} onChange={(e) => {
                                const newList = [...procedures.offers];
                                newList[idx] = { ...newList[idx], endDate: e.target.value };
                                setProcedures({ ...procedures, offers: newList });
                              }} /></td>
                              <td className="border px-2 py-1" onClick={(e) => e.stopPropagation()}><Input size="sm" value={offer.additionalConditions} onChange={(e) => {
                                const newList = [...procedures.offers];
                                newList[idx] = { ...newList[idx], additionalConditions: e.target.value };
                                setProcedures({ ...procedures, offers: newList });
                              }} /></td>
                              <td className="border px-2 py-1 text-center" onClick={(e) => e.stopPropagation()}>
                                <div className="flex justify-center gap-2">
                                  <button onClick={() => setEditingOfferIndex(-1)} className="text-green-600">حفظ</button>
                                </div>
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="border px-2 py-1">{offer.company || "-"}</td>
                              <td className="border px-2 py-1">{offer.serialOrder || "-"}</td>
                              <td className="border px-2 py-1">{formatMyDate(offer.offerDate) || "-"}</td>
                              <td className="border px-2 py-1">{offer.offerNumber || "-"}</td>
                              <td className="border px-2 py-1">{offer.securityApprovalNumber || "-"}</td>
                              <td className="border px-2 py-1">{offer.offerType || "-"}</td>
                              <td className="border px-2 py-1">{formatMyDate(offer.endDate) || "-"}</td>
                              <td className="border px-2 py-1">{offer.additionalConditions || "-"}</td>
                              <td className="border px-2 py-1 text-center" onClick={(e) => e.stopPropagation()}>
                                <div className="flex justify-center gap-2">
                                  <button onClick={() => setEditingOfferIndex(idx)} className="text-blue-600">تعديل</button>
                                  <button onClick={() => {
                                    if(window.confirm("هل تريد الحذف؟")) {
                                      const newList = [...procedures.offers];
                                      newList.splice(idx, 1);
                                      setProcedures({ ...procedures, offers: newList });
                                      if(selectedOfferIndex === idx) setSelectedOfferIndex(-1);
                                    }
                                  }} className="text-red-600">حذف</button>
                                </div>
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                      {procedures.offers.length === 0 && !isAddingOffer && (
                        <tr><td colSpan="9" className="text-center py-4 text-gray-500 italic">لا توجد عروض مضافة.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {selectedOfferIndex >= 0 && (
                  <div className="mt-8 space-y-4 border-t-2 border-primary-100 pt-6 bg-gray-50/50 p-4 rounded-xl shadow-inner">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-primary-800">بنود العرض المالية للشركة: <span className="text-gray-900">{procedures.offers[selectedOfferIndex].company}</span></h3>
                      <Button variant="secondary" size="sm" onClick={() => {
                        setIsAddingOfferItem(true);
                        setNewOfferItem({ itemCode: "", itemName: "", unit: "", quantity: 0, estimatedPrice: 0, unitPrice: 0, discount: 0, total: 0 });
                      }}>
                        + إضافة صنف مالي
                      </Button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border border-gray-300 text-sm text-center bg-white">
                        <thead className="bg-gray-100 font-bold">
                          <tr>
                            <th className="border px-2 py-1">كود الصنف</th>
                            <th className="border px-2 py-1">اسم الصنف</th>
                            <th className="border px-2 py-1">الوحدة</th>
                            <th className="border px-2 py-1">الكمية</th>
                            <th className="border px-2 py-1">السعر التقديري</th>
                            <th className="border px-2 py-1">سعر الوحدة</th>
                            <th className="border px-2 py-1">الخصم</th>
                            <th className="border px-2 py-1">الإجمالي</th>
                            <th className="border px-2 py-1">الإجراءات</th>
                          </tr>
                        </thead>
                        <tbody>
                          {isAddingOfferItem && (
                            <tr className="bg-blue-50/50">
                              <td className="border px-2 py-1"><Input size="sm" value={newOfferItem.itemCode} onChange={(e) => setNewOfferItem({ ...newOfferItem, itemCode: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newOfferItem.itemName} onChange={(e) => setNewOfferItem({ ...newOfferItem, itemName: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newOfferItem.unit} onChange={(e) => setNewOfferItem({ ...newOfferItem, unit: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" type="number" value={newOfferItem.quantity} onChange={(e) => {
                                const q = parseFloat(e.target.value) || 0;
                                setNewOfferItem({ ...newOfferItem, quantity: q, total: q * (newOfferItem.unitPrice || 0) });
                              }} /></td>
                              <td className="border px-2 py-1"><Input size="sm" type="number" value={newOfferItem.estimatedPrice} onChange={(e) => setNewOfferItem({ ...newOfferItem, estimatedPrice: parseFloat(e.target.value) || 0 })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" type="number" value={newOfferItem.unitPrice} onChange={(e) => {
                                const p = parseFloat(e.target.value) || 0;
                                setNewOfferItem({ ...newOfferItem, unitPrice: p, total: p * (newOfferItem.quantity || 0) });
                              }} /></td>
                              <td className="border px-2 py-1"><Input size="sm" type="number" value={newOfferItem.discount} onChange={(e) => setNewOfferItem({ ...newOfferItem, discount: parseFloat(e.target.value) || 0 })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" type="number" value={newOfferItem.total} onChange={(e) => setNewOfferItem({ ...newOfferItem, total: parseFloat(e.target.value) || 0 })} /></td>
                              <td className="border px-2 py-1">
                                <div className="flex justify-center gap-2">
                                  <button onClick={() => {
                                    const newList = [...procedures.offers];
                                    const items = [...(newList[selectedOfferIndex].items || []), newOfferItem];
                                    newList[selectedOfferIndex] = { ...newList[selectedOfferIndex], items };
                                    setProcedures({ ...procedures, offers: newList });
                                    setIsAddingOfferItem(false);
                                  }} className="text-green-600">حفظ</button>
                                  <button onClick={() => setIsAddingOfferItem(false)} className="text-red-600">إلغاء</button>
                                </div>
                              </td>
                            </tr>
                          )}
                          {(procedures.offers[selectedOfferIndex].items || []).map((item, iidx) => (
                            <tr key={iidx} className="hover:bg-gray-50">
                              {editingOfferItemIndex === iidx ? (
                                <>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.itemCode} onChange={(e) => {
                                    const newList = [...procedures.offers];
                                    newList[selectedOfferIndex].items[iidx].itemCode = e.target.value;
                                    setProcedures({ ...procedures, offers: newList });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.itemName} onChange={(e) => {
                                    const newList = [...procedures.offers];
                                    newList[selectedOfferIndex].items[iidx].itemName = e.target.value;
                                    setProcedures({ ...procedures, offers: newList });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.unit} onChange={(e) => {
                                    const newList = [...procedures.offers];
                                    newList[selectedOfferIndex].items[iidx].unit = e.target.value;
                                    setProcedures({ ...procedures, offers: newList });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" type="number" value={item.quantity} onChange={(e) => {
                                    const q = parseFloat(e.target.value) || 0;
                                    const newList = [...procedures.offers];
                                    const it = newList[selectedOfferIndex].items[iidx];
                                    it.quantity = q;
                                    it.total = q * (it.unitPrice || 0);
                                    setProcedures({ ...procedures, offers: newList });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" type="number" value={item.estimatedPrice} onChange={(e) => {
                                    const newList = [...procedures.offers];
                                    newList[selectedOfferIndex].items[iidx].estimatedPrice = parseFloat(e.target.value) || 0;
                                    setProcedures({ ...procedures, offers: newList });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" type="number" value={item.unitPrice} onChange={(e) => {
                                    const p = parseFloat(e.target.value) || 0;
                                    const newList = [...procedures.offers];
                                    const it = newList[selectedOfferIndex].items[iidx];
                                    it.unitPrice = p;
                                    it.total = p * (it.quantity || 0);
                                    setProcedures({ ...procedures, offers: newList });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" type="number" value={item.discount} onChange={(e) => {
                                    const newList = [...procedures.offers];
                                    newList[selectedOfferIndex].items[iidx].discount = parseFloat(e.target.value) || 0;
                                    setProcedures({ ...procedures, offers: newList });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" type="number" value={item.total} onChange={(e) => {
                                    const newList = [...procedures.offers];
                                    newList[selectedOfferIndex].items[iidx].total = parseFloat(e.target.value) || 0;
                                    setProcedures({ ...procedures, offers: newList });
                                  }} /></td>
                                  <td className="border px-2 py-1">
                                    <div className="flex justify-center gap-2">
                                      <button onClick={() => setEditingOfferItemIndex(-1)} className="text-green-600">حفظ</button>
                                      <button onClick={() => setEditingOfferItemIndex(-1)} className="text-red-600">إلغاء</button>
                                    </div>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td className="border px-2 py-1">{item.itemCode || "-"}</td>
                                  <td className="border px-2 py-1">{item.itemName || "-"}</td>
                                  <td className="border px-2 py-1">{item.unit || "-"}</td>
                                  <td className="border px-2 py-1">{item.quantity || "0"}</td>
                                  <td className="border px-2 py-1">{item.estimatedPrice || "0"}</td>
                                  <td className="border px-2 py-1">{item.unitPrice || "0"}</td>
                                  <td className="border px-2 py-1">{item.discount || "0"}</td>
                                  <td className="border px-2 py-1 font-bold text-primary-700">{item.total || "0"}</td>
                                  <td className="border px-2 py-1">
                                    <div className="flex justify-center gap-2">
                                      <button onClick={() => setEditingOfferItemIndex(iidx)} className="text-blue-600">تعديل</button>
                                      <button onClick={() => {
                                        if(window.confirm("حذف البند؟")) {
                                          const newList = [...procedures.offers];
                                          newList[selectedOfferIndex].items.splice(iidx, 1);
                                          setProcedures({ ...procedures, offers: newList });
                                        }
                                      }} className="text-red-600">حذف</button>
                                    </div>
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                <div className="flex justify-end mt-4">
                  <Button onClick={saveAllProcedures} disabled={isLoading} className="bg-blue-700 hover:bg-blue-800 shadow-md">
                    {isLoading ? "جاري الحفظ..." : "حفظ بيانات العروض"}
                  </Button>
                </div>
              </div>
            )}


            {/* TAB 2: Financial Opening */}
            {activeTab === "financialOpening" && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Sidebar Actions */}
                  <div className="lg:w-64 flex flex-col gap-2">
                    {financialOpeningModels.map((label) => (
                      <Button
                        key={label}
                        variant="primary"
                        onClick={() => handleDynamicPrint(label)}
                        disabled={genLoading}
                        className="bg-[#005bb7] hover:bg-[#004a96] text-white text-xs py-3 justify-center shadow-md leading-tight"
                      >
                        {label}
                      </Button>
                    ))}
                  </div>

                  <div className="flex-1 space-y-8">
                    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-gray-800 flex items-center gap-2 text-lg">
                          <span className="w-2 h-6 bg-indigo-500 rounded-full"></span>
                          أعضاء لجنة الفتح المالي
                        </h3>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => {
                            const regMembers = selectedProject?.financialRegistrationMembers || [];
                            if (regMembers.length === 0) {
                              toast.error("لا يوجد أعضاء في بيانات المشروع");
                              return;
                            }
                            const newList = regMembers.map(m => ({
                              rank: m.jobTitle || m.position || "",
                              name: m.memberName || "",
                              position: m.position || "",
                              isActive: true
                            }));
                            setProcedures(prev => ({
                              ...prev,
                              financialOpening: { ...prev.financialOpening, committeeMembers: newList }
                            }));
                            toast.success("تم نسخ الأعضاء من المشروع");
                          }}>
                            نسخ من تسجيل بيان المشروع
                          </Button>
                          <Button variant="secondary" onClick={() => {
                            setIsAddingFinOpenMember(true);
                            setNewFinOpenMember({ rank: "", name: "", position: "", isActive: true });
                          }}>+ إضافة عضو</Button>
                        </div>
                      </div>
                      <table className="w-full border border-gray-300 text-sm text-center">
                        <thead className="bg-gray-100 font-bold">
                          <tr><th className="border px-2 py-1">الصفة</th><th className="border px-2 py-1">الاسم</th><th className="border px-2 py-1">الوظيفة</th><th className="border px-2 py-1">مفعل</th><th className="border px-2 py-1 text-center">الإجراءات</th></tr>
                        </thead>
                        <tbody>
                          {isAddingFinOpenMember && (
                            <tr className="bg-indigo-50/50">
                              <td className="border px-2 py-1"><Input size="sm" value={newFinOpenMember.rank} onChange={(e) => setNewFinOpenMember({ ...newFinOpenMember, rank: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinOpenMember.name} onChange={(e) => setNewFinOpenMember({ ...newFinOpenMember, name: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinOpenMember.position} onChange={(e) => setNewFinOpenMember({ ...newFinOpenMember, position: e.target.value })} /></td>
                              <td className="border px-2 py-1 text-center"><input type="checkbox" checked={newFinOpenMember.isActive} onChange={(e) => setNewFinOpenMember({ ...newFinOpenMember, isActive: e.target.checked })} /></td>
                              <td className="border px-2 py-1">
                                <div className="flex justify-center gap-2">
                                  <button onClick={() => {
                                    setProcedures(prev => ({ ...prev, financialOpening: { ...prev.financialOpening, committeeMembers: [...prev.financialOpening.committeeMembers, newFinOpenMember] } }));
                                    setIsAddingFinOpenMember(false);
                                  }} className="text-green-600">حفظ</button>
                                  <button onClick={() => setIsAddingFinOpenMember(false)} className="text-red-600">إلغاء</button>
                                </div>
                              </td>
                            </tr>
                          )}
                          {procedures.financialOpening.committeeMembers.map((m, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              {editingFinOpenMemberIndex === idx ? (
                                <>
                                  <td className="border px-2 py-1"><Input size="sm" value={m.rank} onChange={(e) => {
                                    const newList = [...procedures.financialOpening.committeeMembers];
                                    newList[idx].rank = e.target.value;
                                    setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, committeeMembers: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={m.name} onChange={(e) => {
                                    const newList = [...procedures.financialOpening.committeeMembers];
                                    newList[idx].name = e.target.value;
                                    setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, committeeMembers: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={m.position} onChange={(e) => {
                                    const newList = [...procedures.financialOpening.committeeMembers];
                                    newList[idx].position = e.target.value;
                                    setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, committeeMembers: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1 text-center"><input type="checkbox" checked={m.isActive} onChange={(e) => {
                                    const newList = [...procedures.financialOpening.committeeMembers];
                                    newList[idx].isActive = e.target.checked;
                                    setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, committeeMembers: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1">
                                    <div className="flex justify-center gap-2">
                                      <button onClick={() => setEditingFinOpenMemberIndex(-1)} className="text-green-600">حفظ</button>
                                    </div>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td className="border px-2 py-1">{m.rank || "-"}</td>
                                  <td className="border px-2 py-1">{m.name || "-"}</td>
                                  <td className="border px-2 py-1">{m.position || "-"}</td>
                                  <td className="border px-2 py-1 text-center">{m.isActive ? "نعم" : "لا"}</td>
                                  <td className="border px-2 py-1 text-center">
                                    <div className="flex justify-center gap-2">
                                      <button onClick={() => setEditingFinOpenMemberIndex(idx)} className="text-blue-600">تعديل</button>
                                      <button onClick={() => {
                                        if(window.confirm("حذف؟")) {
                                          const newList = [...procedures.financialOpening.committeeMembers];
                                          newList.splice(idx, 1);
                                          setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, committeeMembers: newList } });
                                        }
                                      }} className="text-red-600">حذف</button>
                                    </div>
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div className="mt-4 flex justify-end">
                        <Button onClick={saveAllProcedures} disabled={isLoading} className="bg-indigo-600 hover:bg-indigo-700 shadow-lg">
                          {isLoading ? "جاري الحفظ..." : "حفظ بيانات اللجنة"}
                        </Button>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-gray-800 flex items-center gap-2 text-lg">
                          <span className="w-2 h-6 bg-primary-500 rounded-full"></span>
                          تفاصيل العروض المالية - الفتح
                        </h3>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={syncNominatedCompanies}>مزامنة الشركات المرشحة</Button>
                          <Button variant="secondary" onClick={() => {
                            setIsAddingFinOpenExtra(true);
                            setNewFinOpenExtra({ companyCode: "", serial: "", company: "", offerType: "عرض اساسي", financialPapers: "", initialInsurance: "", financialOfferValue: "" });
                          }}>+ إضافة تفاصيل المالي</Button>
                        </div>
                      </div>
                      <table className="w-full border border-gray-300 text-sm text-center">
                        <thead className="bg-gray-100 font-bold">
                          <tr>
                            <th className="border px-2 py-1">كود الشركة</th>
                            <th className="border px-2 py-1">مسلسل</th>
                            <th className="border px-2 py-1">الشركة</th>
                            <th className="border px-2 py-1">نوع العرض</th>
                            <th className="border px-2 py-1">الأوراق المالية</th>
                            <th className="border px-2 py-1">التأمين الابتدائي</th>
                            <th className="border px-2 py-1">قيمة العرض المالي</th>
                            <th className="border px-2 py-1 text-center">الإجراءات</th>
                          </tr>
                        </thead>
                        <tbody>
                          {isAddingFinOpenExtra && (
                            <tr className="bg-primary-50/50">
                              <td className="border px-2 py-1"><Input size="sm" value={newFinOpenExtra.companyCode} onChange={(e) => setNewFinOpenExtra({ ...newFinOpenExtra, companyCode: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinOpenExtra.serial} onChange={(e) => setNewFinOpenExtra({ ...newFinOpenExtra, serial: e.target.value })} /></td>
                              <td className="border px-2 py-1">
                                <CompanySelect 
                                  value={newFinOpenExtra.company ? { label: newFinOpenExtra.company, value: newFinOpenExtra.companyCode || newFinOpenExtra.company } : null} 
                                  onChange={(val) => {
                                    const selectedComp = (companyOptions || []).find(c => c.value === val?.value || c.companyName === val?.label);
                                    setNewFinOpenExtra({ 
                                      ...newFinOpenExtra, 
                                      company: val?.label || "", 
                                      companyCode: selectedComp?.companyCode || val?.value || "" 
                                    });
                                  }} 
                                />
                              </td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinOpenExtra.offerType} onChange={(e) => setNewFinOpenExtra({ ...newFinOpenExtra, offerType: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinOpenExtra.financialPapers} onChange={(e) => setNewFinOpenExtra({ ...newFinOpenExtra, financialPapers: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinOpenExtra.initialInsurance} onChange={(e) => setNewFinOpenExtra({ ...newFinOpenExtra, initialInsurance: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinOpenExtra.financialOfferValue} onChange={(e) => setNewFinOpenExtra({ ...newFinOpenExtra, financialOfferValue: e.target.value })} /></td>
                              <td className="border px-2 py-1">
                                <div className="flex justify-center gap-2">
                                  <button onClick={() => {
                                    setProcedures(prev => ({ ...prev, financialOpening: { ...prev.financialOpening, extraDetails: [...prev.financialOpening.extraDetails, newFinOpenExtra] } }));
                                    setIsAddingFinOpenExtra(false);
                                  }} className="text-green-600">حفظ</button>
                                  <button onClick={() => setIsAddingFinOpenExtra(false)} className="text-red-600">إلغاء</button>
                                </div>
                              </td>
                            </tr>
                          )}
                          {procedures.financialOpening.extraDetails.map((ext, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              {editingFinOpenExtraIndex === idx ? (
                                <>
                                  <td className="border px-2 py-1"><Input size="sm" value={ext.companyCode} onChange={(e) => {
                                    const newList = [...procedures.financialOpening.extraDetails];
                                    newList[idx].companyCode = e.target.value;
                                    setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, extraDetails: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={ext.serial} onChange={(e) => {
                                    const newList = [...procedures.financialOpening.extraDetails];
                                    newList[idx].serial = e.target.value;
                                    setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, extraDetails: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1">
                                    <CompanySelect 
                                      value={ext.company ? { label: ext.company, value: ext.companyCode || ext.company } : null} 
                                      onChange={(val) => {
                                        const selectedComp = (companyOptions || []).find(c => c.value === val?.value || c.companyName === val?.label);
                                        const newList = [...procedures.financialOpening.extraDetails];
                                        newList[idx].company = val?.label || "";
                                        newList[idx].companyCode = selectedComp?.companyCode || val?.value || "";
                                        setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, extraDetails: newList } });
                                      }} 
                                    />
                                  </td>
                                  <td className="border px-2 py-1"><Input size="sm" value={ext.offerType} onChange={(e) => {
                                    const newList = [...procedures.financialOpening.extraDetails];
                                    newList[idx].offerType = e.target.value;
                                    setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, extraDetails: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={ext.financialPapers} onChange={(e) => {
                                    const newList = [...procedures.financialOpening.extraDetails];
                                    newList[idx].financialPapers = e.target.value;
                                    setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, extraDetails: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={ext.initialInsurance} onChange={(e) => {
                                    const newList = [...procedures.financialOpening.extraDetails];
                                    newList[idx].initialInsurance = e.target.value;
                                    setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, extraDetails: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={ext.financialOfferValue} onChange={(e) => {
                                    const newList = [...procedures.financialOpening.extraDetails];
                                    newList[idx].financialOfferValue = e.target.value;
                                    setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, extraDetails: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1 text-center">
                                    <div className="flex justify-center gap-2">
                                      <button onClick={() => setEditingFinOpenExtraIndex(-1)} className="text-green-600">حفظ</button>
                                    </div>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td className="border px-2 py-1">{ext.companyCode || "-"}</td>
                                  <td className="border px-2 py-1">{ext.serial || "-"}</td>
                                  <td className="border px-2 py-1">{ext.company || "-"}</td>
                                  <td className="border px-2 py-1">{ext.offerType || "-"}</td>
                                  <td className="border px-2 py-1">{ext.financialPapers || "-"}</td>
                                  <td className="border px-2 py-1">{ext.initialInsurance || "-"}</td>
                                  <td className="border px-2 py-1 font-bold">{ext.financialOfferValue || "-"}</td>
                                  <td className="border px-2 py-1 text-center">
                                    <div className="flex justify-center gap-2">
                                      <button onClick={() => setEditingFinOpenExtraIndex(idx)} className="text-blue-600">تعديل</button>
                                      <button onClick={() => {
                                        if(window.confirm("حذف؟")) {
                                          const newList = [...procedures.financialOpening.extraDetails];
                                          newList.splice(idx, 1);
                                          setProcedures({ ...procedures, financialOpening: { ...procedures.financialOpening, extraDetails: newList } });
                                        }
                                      }} className="text-red-600">حذف</button>
                                    </div>
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div className="mt-4 flex justify-end">
                        <Button onClick={saveAllProcedures} disabled={isLoading} className="bg-primary-600 hover:bg-primary-700 shadow-lg">
                          {isLoading ? "جاري الحفظ..." : "حفظ بيانات العروض"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}


            {/* TAB 3: Financial Decision */}
            {activeTab === "financialDecision" && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Sidebar Actions */}
                  <div className="lg:w-64 flex flex-col gap-2">
                    {financialDecisionModels.map((label) => (
                      <Button
                        key={label}
                        variant="primary"
                        onClick={() => handleDynamicPrint(label)}
                        disabled={genLoading}
                        className="bg-[#005bb7] hover:bg-[#004a96] text-white text-xs py-3 justify-center shadow-md leading-tight"
                      >
                        {label}
                      </Button>
                    ))}
                  </div>

                  <div className="flex-1 space-y-8">
                    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-gray-800 flex items-center gap-2 text-lg">
                          <span className="w-2 h-6 bg-teal-500 rounded-full"></span>
                          أعضاء لجنة البت المالي
                        </h3>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => {
                            const regMembers = selectedProject?.financialRegistrationMembers || [];
                            if (regMembers.length === 0) {
                              toast.error("لا يوجد أعضاء في بيانات المشروع");
                              return;
                            }
                            const newList = regMembers.map(m => ({
                              rank: m.jobTitle || m.position || "",
                              name: m.memberName || "",
                              position: m.position || "",
                              isSigned: false
                            }));
                            setProcedures(prev => ({
                              ...prev,
                              financialDecision: { ...prev.financialDecision, committeeMembers: newList }
                            }));
                            toast.success("تم نسخ الأعضاء من المشروع");
                          }}>
                            نسخ من تسجيل بيان المشروع
                          </Button>
                          <Button variant="secondary" onClick={() => {
                            setIsAddingFinDecMember(true);
                            setNewFinDecMember({ rank: "", name: "", position: "", isSigned: false });
                          }}>+ إضافة عضو</Button>
                        </div>
                      </div>
                      <table className="w-full border border-gray-300 text-sm text-center">
                        <thead className="bg-gray-100 font-bold">
                          <tr><th className="border px-2 py-1">الصفة</th><th className="border px-2 py-1">الاسم</th><th className="border px-2 py-1">تم التوقيع</th><th className="border px-2 py-1 text-center">الإجراءات</th></tr>
                        </thead>
                        <tbody>
                          {isAddingFinDecMember && (
                            <tr className="bg-teal-50/50">
                              <td className="border px-2 py-1"><Input size="sm" value={newFinDecMember.rank} onChange={(e) => setNewFinDecMember({ ...newFinDecMember, rank: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinDecMember.name} onChange={(e) => setNewFinDecMember({ ...newFinDecMember, name: e.target.value })} /></td>
                              <td className="border px-2 py-1 text-center"><input type="checkbox" checked={newFinDecMember.isSigned} onChange={(e) => setNewFinDecMember({ ...newFinDecMember, isSigned: e.target.checked })} /></td>
                              <td className="border px-2 py-1">
                                <div className="flex justify-center gap-2">
                                  <button onClick={() => {
                                    setProcedures(prev => ({ ...prev, financialDecision: { ...prev.financialDecision, committeeMembers: [...prev.financialDecision.committeeMembers, newFinDecMember] } }));
                                    setIsAddingFinDecMember(false);
                                  }} className="text-green-600">حفظ</button>
                                  <button onClick={() => setIsAddingFinDecMember(false)} className="text-red-600">إلغاء</button>
                                </div>
                              </td>
                            </tr>
                          )}
                          {procedures.financialDecision.committeeMembers.map((m, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              {editingFinDecMemberIndex === idx ? (
                                <>
                                  <td className="border px-2 py-1"><Input size="sm" value={m.rank} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.committeeMembers];
                                    newList[idx].rank = e.target.value;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, committeeMembers: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={m.name} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.committeeMembers];
                                    newList[idx].name = e.target.value;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, committeeMembers: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1 text-center"><input type="checkbox" checked={m.isSigned} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.committeeMembers];
                                    newList[idx].isSigned = e.target.checked;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, committeeMembers: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1">
                                    <div className="flex justify-center gap-2">
                                      <button onClick={() => setEditingFinDecMemberIndex(-1)} className="text-green-600">حفظ</button>
                                    </div>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td className="border px-2 py-1">{m.rank || "-"}</td>
                                  <td className="border px-2 py-1">{m.name || "-"}</td>
                                  <td className="border px-2 py-1 text-center">{m.isSigned ? "نعم" : "لا"}</td>
                                  <td className="border px-2 py-1 text-center">
                                    <div className="flex justify-center gap-2">
                                      <button onClick={() => setEditingFinDecMemberIndex(idx)} className="text-blue-600">تعديل</button>
                                      <button onClick={() => {
                                        if(window.confirm("حذف؟")) {
                                          const newList = [...procedures.financialDecision.committeeMembers];
                                          newList.splice(idx, 1);
                                          setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, committeeMembers: newList } });
                                        }
                                      }} className="text-red-600">حذف</button>
                                    </div>
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-gray-800 flex items-center gap-2 text-lg">
                          <span className="w-2 h-6 bg-yellow-500 rounded-full"></span>
                          قرارات البت المالي - للشركات
                        </h3>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={syncNominatedCompanies}>مزامنة الشركات المرشحة</Button>
                          <Button variant="secondary" onClick={() => {
                            setIsAddingFinDecMain(true);
                            setNewFinDecMain({ companyCode: "", serial: "", companyName: "", offerType: "عرض اساسي", itemNumbers: "", financialValue: "", financialReview: "", discount: "", valueAfterDiscount: "", excluded: "لا", decisionItems: [] });
                          }}>+ إضافة قرار لشركة</Button>
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full border border-gray-300 text-sm min-w-[1000px] text-center">
                          <thead className="bg-gray-100 font-bold">
                            <tr>
                              <th className="border px-2 py-1">كود الشركة</th>
                              <th className="border px-2 py-1">مسلسل</th>
                              <th className="border px-2 py-1">الشركة</th>
                              <th className="border px-2 py-1">نوع العرض</th>
                              <th className="border px-2 py-1">أرقام البنود</th>
                              <th className="border px-2 py-1">القيمة المالية</th>
                              <th className="border px-2 py-1">المراجعة المالية</th>
                              <th className="border px-2 py-1">الخصم؟</th>
                              <th className="border px-2 py-1">القيمة بعد الخصم</th>
                              <th className="border px-2 py-1">مستبعد</th>
                              <th className="border px-2 py-1 text-center">الإجراءات</th>
                            </tr>
                          </thead>
                          <tbody>
                            {isAddingFinDecMain && (
                              <tr className="bg-yellow-50/50">
                                <td className="border px-2 py-1"><Input size="sm" value={newFinDecMain.companyCode} onChange={(e) => setNewFinDecMain({ ...newFinDecMain, companyCode: e.target.value })} /></td>
                                <td className="border px-2 py-1"><Input size="sm" value={newFinDecMain.serial} onChange={(e) => setNewFinDecMain({ ...newFinDecMain, serial: e.target.value })} /></td>
                                <td className="border px-2 py-1">
                                  <CompanySelect 
                                    value={newFinDecMain.companyName ? { label: newFinDecMain.companyName, value: newFinDecMain.companyCode || newFinDecMain.companyName } : null} 
                                    onChange={(val) => {
                                      const selectedComp = (companyOptions || []).find(c => c.value === val?.value || c.companyName === val?.label);
                                      setNewFinDecMain({ 
                                        ...newFinDecMain, 
                                        companyName: val?.label || "", 
                                        companyCode: selectedComp?.companyCode || val?.value || "" 
                                      });
                                    }} 
                                  />
                                </td>
                                <td className="border px-2 py-1"><Input size="sm" value={newFinDecMain.offerType} onChange={(e) => setNewFinDecMain({ ...newFinDecMain, offerType: e.target.value })} /></td>
                                <td className="border px-2 py-1"><Input size="sm" value={newFinDecMain.itemNumbers} onChange={(e) => setNewFinDecMain({ ...newFinDecMain, itemNumbers: e.target.value })} /></td>
                                <td className="border px-2 py-1"><Input size="sm" value={newFinDecMain.financialValue} onChange={(e) => setNewFinDecMain({ ...newFinDecMain, financialValue: e.target.value })} /></td>
                                <td className="border px-2 py-1"><Input size="sm" value={newFinDecMain.financialReview} onChange={(e) => setNewFinDecMain({ ...newFinDecMain, financialReview: e.target.value })} /></td>
                                <td className="border px-2 py-1"><Input size="sm" value={newFinDecMain.discount} onChange={(e) => setNewFinDecMain({ ...newFinDecMain, discount: e.target.value })} /></td>
                                <td className="border px-2 py-1"><Input size="sm" value={newFinDecMain.valueAfterDiscount} onChange={(e) => setNewFinDecMain({ ...newFinDecMain, valueAfterDiscount: e.target.value })} /></td>
                                <td className="border px-2 py-1 text-center">
                                  <select className="border rounded p-1 text-xs" value={newFinDecMain.excluded} onChange={(e) => setNewFinDecMain({ ...newFinDecMain, excluded: e.target.value })}>
                                    <option value="لا">لا</option>
                                    <option value="نعم">نعم</option>
                                  </select>
                                </td>
                                <td className="border px-2 py-1">
                                  <div className="flex justify-center gap-2">
                                    <button onClick={() => {
                                      setProcedures(prev => ({ ...prev, financialDecision: { ...prev.financialDecision, mainDecisions: [...prev.financialDecision.mainDecisions, newFinDecMain] } }));
                                      setIsAddingFinDecMain(false);
                                    }} className="text-green-600">حفظ</button>
                                    <button onClick={() => setIsAddingFinDecMain(false)} className="text-red-600">إلغاء</button>
                                  </div>
                                </td>
                              </tr>
                            )}
                            {procedures.financialDecision.mainDecisions.map((md, idx) => (
                              <tr
                                key={idx}
                                className={`hover:bg-gray-50 cursor-pointer ${selectedFinDecIndex === idx ? "bg-blue-50 ring-2 ring-blue-300" : ""}`}
                                onClick={() => setSelectedFinDecIndex(idx)}
                              >
                                {editingFinDecMainIndex === idx ? (
                                  <>
                                    <td className="border px-2 py-1" onClick={e => e.stopPropagation()}><Input size="sm" value={md.companyCode} onChange={(e) => {
                                      const newList = [...procedures.financialDecision.mainDecisions];
                                      newList[idx].companyCode = e.target.value;
                                      setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                    }} /></td>
                                    <td className="border px-2 py-1" onClick={e => e.stopPropagation()}><Input size="sm" value={md.serial} onChange={(e) => {
                                      const newList = [...procedures.financialDecision.mainDecisions];
                                      newList[idx].serial = e.target.value;
                                      setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                    }} /></td>
                                    <td className="border px-2 py-1" onClick={e => e.stopPropagation()}>
                                      <CompanySelect 
                                        value={md.companyName ? { label: md.companyName, value: md.companyCode || md.companyName } : null} 
                                        onChange={(val) => {
                                          const selectedComp = (companyOptions || []).find(c => c.value === val?.value || c.companyName === val?.label);
                                          const newList = [...procedures.financialDecision.mainDecisions];
                                          newList[idx].companyName = val?.label || "";
                                          newList[idx].companyCode = selectedComp?.companyCode || val?.value || "";
                                          setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                        }} 
                                      />
                                    </td>
                                    <td className="border px-2 py-1" onClick={e => e.stopPropagation()}><Input size="sm" value={md.offerType} onChange={(e) => {
                                      const newList = [...procedures.financialDecision.mainDecisions];
                                      newList[idx].offerType = e.target.value;
                                      setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                    }} /></td>
                                    <td className="border px-2 py-1" onClick={e => e.stopPropagation()}><Input size="sm" value={md.itemNumbers} onChange={(e) => {
                                      const newList = [...procedures.financialDecision.mainDecisions];
                                      newList[idx].itemNumbers = e.target.value;
                                      setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                    }} /></td>
                                    <td className="border px-2 py-1" onClick={e => e.stopPropagation()}><Input size="sm" value={md.financialValue} onChange={(e) => {
                                      const newList = [...procedures.financialDecision.mainDecisions];
                                      newList[idx].financialValue = e.target.value;
                                      setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                    }} /></td>
                                    <td className="border px-2 py-1" onClick={e => e.stopPropagation()}><Input size="sm" value={md.financialReview} onChange={(e) => {
                                      const newList = [...procedures.financialDecision.mainDecisions];
                                      newList[idx].financialReview = e.target.value;
                                      setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                    }} /></td>
                                    <td className="border px-2 py-1" onClick={e => e.stopPropagation()}><Input size="sm" value={md.discount} onChange={(e) => {
                                      const newList = [...procedures.financialDecision.mainDecisions];
                                      newList[idx].discount = e.target.value;
                                      setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                    }} /></td>
                                    <td className="border px-2 py-1" onClick={e => e.stopPropagation()}><Input size="sm" value={md.valueAfterDiscount} onChange={(e) => {
                                      const newList = [...procedures.financialDecision.mainDecisions];
                                      newList[idx].valueAfterDiscount = e.target.value;
                                      setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                    }} /></td>
                                    <td className="border px-2 py-1" onClick={e => e.stopPropagation()}>
                                      <select className="border rounded p-1 text-xs" value={md.excluded} onChange={(e) => {
                                        const newList = [...procedures.financialDecision.mainDecisions];
                                        newList[idx].excluded = e.target.value;
                                        setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                      }}>
                                        <option value="لا">لا</option>
                                        <option value="نعم">نعم</option>
                                      </select>
                                    </td>
                                    <td className="border px-2 py-1">
                                      <div className="flex justify-center gap-2">
                                        <button onClick={() => setEditingFinDecMainIndex(-1)} className="text-green-600">حفظ</button>
                                      </div>
                                    </td>
                                  </>
                                ) : (
                                  <>
                                    <td className="border px-2 py-1">{md.companyCode || "-"}</td>
                                    <td className="border px-2 py-1">{md.serial || "-"}</td>
                                    <td className="border px-2 py-1">{md.companyName || "-"}</td>
                                    <td className="border px-2 py-1">{md.offerType || "-"}</td>
                                    <td className="border px-2 py-1">{md.itemNumbers || "-"}</td>
                                    <td className="border px-2 py-1">{md.financialValue || "-"}</td>
                                    <td className="border px-2 py-1">{md.financialReview || "-"}</td>
                                    <td className="border px-2 py-1">{md.discount || "-"}</td>
                                    <td className="border px-2 py-1">{md.valueAfterDiscount || "-"}</td>
                                    <td className="border px-2 py-1">{md.excluded || "لا"}</td>
                                    <td className="border px-2 py-1 text-center" onClick={e => e.stopPropagation()}>
                                      <div className="flex justify-center gap-2">
                                        <button onClick={() => setEditingFinDecMainIndex(idx)} className="text-blue-600">تعديل</button>
                                        <button onClick={() => {
                                          if(window.confirm("حذف؟")) {
                                            const newList = [...procedures.financialDecision.mainDecisions];
                                            newList.splice(idx, 1);
                                            setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                          }
                                        }} className="text-red-600">حذف</button>
                                      </div>
                                    </td>
                                  </>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>

                {selectedFinDecIndex >= 0 && (
                  <div className="mt-8 space-y-4 border-t-2 border-yellow-200 pt-6 bg-yellow-50/30 p-6 rounded-2xl shadow-inner">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-yellow-900 text-lg">تفاصيل بنود البت المالي للشركة: <span className="text-gray-900">{procedures.financialDecision.mainDecisions[selectedFinDecIndex].companyName}</span></h3>
                      <Button variant="secondary" size="sm" onClick={() => {
                        setIsAddingFinDecItem(true);
                        setNewFinDecItem({ itemCode: "", itemNumber: "", itemName: "", unit: "", quantity: 0, estimatedPrice: 0, companyPrice: 0, discount: 0, priceAfterDiscount: 0, total: 0, decision: "" });
                      }}>
                        + إضافة بند مالي للقرار
                      </Button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border border-gray-300 text-sm min-w-[1000px] text-center bg-white shadow-sm rounded-lg overflow-hidden">
                        <thead className="bg-yellow-100/50 font-bold text-yellow-900">
                          <tr>
                            <th className="border px-2 py-1">كود الصنف</th>
                            <th className="border px-2 py-1">البند</th>
                            <th className="border px-2 py-1">اسم الصنف</th>
                            <th className="border px-2 py-1">وحدة الصنف</th>
                            <th className="border px-2 py-1">الكمية</th>
                            <th className="border px-2 py-1">سعر الصنف</th>
                            <th className="border px-2 py-1">سعر الشركة</th>
                            <th className="border px-2 py-1">الخصم</th>
                            <th className="border px-2 py-1">بعد الخصم</th>
                            <th className="border px-2 py-1">الإجمالي</th>
                            <th className="border px-2 py-1">القرار</th>
                            <th className="border px-2 py-1">الإجراءات</th>
                          </tr>
                        </thead>
                        <tbody>
                          {isAddingFinDecItem && (
                            <tr className="bg-yellow-50">
                              <td className="border px-2 py-1"><Input size="sm" value={newFinDecItem.itemCode} onChange={(e) => setNewFinDecItem({ ...newFinDecItem, itemCode: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinDecItem.itemNumber} onChange={(e) => setNewFinDecItem({ ...newFinDecItem, itemNumber: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinDecItem.itemName} onChange={(e) => setNewFinDecItem({ ...newFinDecItem, itemName: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinDecItem.unit} onChange={(e) => setNewFinDecItem({ ...newFinDecItem, unit: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" type="number" value={newFinDecItem.quantity} onChange={(e) => {
                                const q = parseFloat(e.target.value) || 0;
                                setNewFinDecItem({ ...newFinDecItem, quantity: q, total: q * (newFinDecItem.companyPrice || 0) });
                              }} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinDecItem.estimatedPrice} onChange={(e) => setNewFinDecItem({ ...newFinDecItem, estimatedPrice: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" type="number" value={newFinDecItem.companyPrice} onChange={(e) => {
                                const p = parseFloat(e.target.value) || 0;
                                setNewFinDecItem({ ...newFinDecItem, companyPrice: p, total: p * (newFinDecItem.quantity || 0) });
                              }} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinDecItem.discount} onChange={(e) => setNewFinDecItem({ ...newFinDecItem, discount: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinDecItem.priceAfterDiscount} onChange={(e) => setNewFinDecItem({ ...newFinDecItem, priceAfterDiscount: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" type="number" value={newFinDecItem.total} onChange={(e) => setNewFinDecItem({ ...newFinDecItem, total: e.target.value })} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={newFinDecItem.decision} onChange={(e) => setNewFinDecItem({ ...newFinDecItem, decision: e.target.value })} /></td>
                              <td className="border px-2 py-1">
                                <div className="flex justify-center gap-2">
                                  <button onClick={() => {
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    newList[selectedFinDecIndex].decisionItems = [...(newList[selectedFinDecIndex].decisionItems || []), newFinDecItem];
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                    setIsAddingFinDecItem(false);
                                  }} className="text-green-600">حفظ</button>
                                  <button onClick={() => setIsAddingFinDecItem(false)} className="text-red-600">إلغاء</button>
                                </div>
                              </td>
                            </tr>
                          )}
                          {(procedures.financialDecision.mainDecisions[selectedFinDecIndex].decisionItems || []).map((item, iidx) => (
                            <tr key={iidx} className="hover:bg-gray-50">
                              {editingFinDecItemIndex === iidx ? (
                                <>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.itemCode} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    newList[selectedFinDecIndex].decisionItems[iidx].itemCode = e.target.value;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.itemNumber} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    newList[selectedFinDecIndex].decisionItems[iidx].itemNumber = e.target.value;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.itemName} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    newList[selectedFinDecIndex].decisionItems[iidx].itemName = e.target.value;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.unit} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    newList[selectedFinDecIndex].decisionItems[iidx].unit = e.target.value;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" type="number" value={item.quantity} onChange={(e) => {
                                    const q = parseFloat(e.target.value) || 0;
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    const it = newList[selectedFinDecIndex].decisionItems[iidx];
                                    it.quantity = q;
                                    it.total = q * (it.companyPrice || 0);
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.estimatedPrice} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    newList[selectedFinDecIndex].decisionItems[iidx].estimatedPrice = e.target.value;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" type="number" value={item.companyPrice} onChange={(e) => {
                                    const p = parseFloat(e.target.value) || 0;
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    const it = newList[selectedFinDecIndex].decisionItems[iidx];
                                    it.companyPrice = p;
                                    it.total = p * (it.quantity || 0);
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.discount} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    newList[selectedFinDecIndex].decisionItems[iidx].discount = e.target.value;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.priceAfterDiscount} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    newList[selectedFinDecIndex].decisionItems[iidx].priceAfterDiscount = e.target.value;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.total} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    newList[selectedFinDecIndex].decisionItems[iidx].total = e.target.value;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1"><Input size="sm" value={item.decision} onChange={(e) => {
                                    const newList = [...procedures.financialDecision.mainDecisions];
                                    newList[selectedFinDecIndex].decisionItems[iidx].decision = e.target.value;
                                    setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                  }} /></td>
                                  <td className="border px-2 py-1 text-center">
                                    <div className="flex justify-center gap-2">
                                      <button onClick={() => setEditingFinDecItemIndex(-1)} className="text-green-600">حفظ</button>
                                    </div>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td className="border px-2 py-1">{item.itemCode || "-"}</td>
                                  <td className="border px-2 py-1">{item.itemNumber || "-"}</td>
                                  <td className="border px-2 py-1">{item.itemName || "-"}</td>
                                  <td className="border px-2 py-1">{item.unit || "-"}</td>
                                  <td className="border px-2 py-1">{item.quantity || "0"}</td>
                                  <td className="border px-2 py-1">{item.estimatedPrice || "0"}</td>
                                  <td className="border px-2 py-1">{item.companyPrice || "0"}</td>
                                  <td className="border px-2 py-1">{item.discount || "0"}</td>
                                  <td className="border px-2 py-1">{item.priceAfterDiscount || "0"}</td>
                                  <td className="border px-2 py-1 font-bold text-yellow-700">{item.total || "0"}</td>
                                  <td className="border px-2 py-1">{item.decision || "-"}</td>
                                  <td className="border px-2 py-1 text-center">
                                    <div className="flex justify-center gap-2">
                                      <button onClick={() => setEditingFinDecItemIndex(iidx)} className="text-blue-600">تعديل</button>
                                      <button onClick={() => {
                                        if(window.confirm("حذف البند؟")) {
                                          const newList = [...procedures.financialDecision.mainDecisions];
                                          newList[selectedFinDecIndex].decisionItems.splice(iidx, 1);
                                          setProcedures({ ...procedures, financialDecision: { ...procedures.financialDecision, mainDecisions: newList } });
                                        }
                                      }} className="text-red-600">حذف</button>
                                    </div>
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-4 flex justify-end">
                      <Button onClick={saveAllProcedures} disabled={isLoading} className="bg-yellow-600 hover:bg-yellow-700 shadow-md">
                        {isLoading ? "جاري الحفظ..." : "حفظ قرارات البنود"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}


            {/* TAB 4: Purchase Order */}
            {activeTab === "purchaseOrder" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Sidebar Actions */}
                  <div className="lg:w-64 flex flex-col gap-2">
                    {purchaseOrderModels.map((label) => (
                      <Button
                        key={label}
                        variant="primary"
                        onClick={() => handleDynamicPrint(label)}
                        disabled={genLoading}
                        className="bg-[#005bb7] hover:bg-[#004a96] text-white text-xs py-3 justify-center shadow-md leading-tight"
                      >
                        {label}
                      </Button>
                    ))}
                  </div>

                  <div className="flex-1 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                      <div className="col-span-1 md:col-span-2 lg:col-span-1">
                        <label className="block text-sm font-bold text-gray-700 mb-1">رقم الأمر (٣ أجزاء)</label>
                        <div className="flex gap-1 items-center">
                          <Input size="sm" placeholder="١" value={procedures.purchaseOrder?.fields?.orderNumberPart1 || ""} onChange={(e) => handlePOFieldChange({ target: { name: 'orderNumberPart1', value: e.target.value } })} />
                          <span>/</span>
                          <Input size="sm" placeholder="٢" value={procedures.purchaseOrder?.fields?.orderNumberPart2 || ""} onChange={(e) => handlePOFieldChange({ target: { name: 'orderNumberPart2', value: e.target.value } })} />
                          <span>/</span>
                          <Input size="sm" placeholder="٣" value={procedures.purchaseOrder?.fields?.orderNumberPart3 || ""} onChange={(e) => handlePOFieldChange({ target: { name: 'orderNumberPart3', value: e.target.value } })} />
                        </div>
                      </div>
                      <Input type="date" label="تاريخ الأمر" name="orderDate" value={formatMyDate(procedures.purchaseOrder?.fields?.orderDate)} onChange={handlePOFieldChange} />
                      <div className="space-y-1">
                        <label className="block text-sm font-bold text-gray-700">الشركة</label>
                        <CompanySelect 
                          value={procedures.purchaseOrder?.fields?.company ? { label: procedures.purchaseOrder.fields.company, value: procedures.purchaseOrder.fields.companyCode || procedures.purchaseOrder.fields.company } : null} 
                          onChange={(selected) => {
                            handlePOFieldChange({ target: { name: 'company', value: selected?.label || "" } });
                            handlePOFieldChange({ target: { name: 'companyCode', value: selected?.value || "" } });
                          }} 
                        />
                      </div>
                      <Input label="الموضوع" name="subject" value={procedures.purchaseOrder?.fields?.subject || ""} onChange={handlePOFieldChange} />
                      <Input label="قيمة الأمر" name="orderValue" value={procedures.purchaseOrder?.fields?.orderValue || ""} onChange={handlePOFieldChange} />
                      <Input label="نسبة الخصم" name="discountPercentage" value={procedures.purchaseOrder?.fields?.discountPercentage || ""} onChange={handlePOFieldChange} />
                      <Input label="قيمة الخصم" name="discountValue" value={procedures.purchaseOrder?.fields?.discountValue || ""} onChange={handlePOFieldChange} />
                      <Input label="القيمة بعد الخصم" name="valueAfterDiscount" value={procedures.purchaseOrder?.fields?.valueAfterDiscount || ""} onChange={handlePOFieldChange} />
                      <Input label="نسبة التأمين" name="guaranteePercentage" value={procedures.purchaseOrder?.fields?.guaranteePercentage || ""} onChange={handlePOFieldChange} />
                      <Input label="قيمة التأمين" name="guaranteeValue" value={procedures.purchaseOrder?.fields?.guaranteeValue || ""} onChange={handlePOFieldChange} />
                      <Input label="الدفعة المقدمة" name="advancePaymentValue" value={procedures.purchaseOrder?.fields?.advancePaymentValue || ""} onChange={handlePOFieldChange} />
                      <Input label="المجموعة السلعية" name="itemGroup" value={procedures.purchaseOrder?.fields?.itemGroup || ""} onChange={handlePOFieldChange} />
                      <div className="col-span-full">
                        <Input label="ملاحظات" name="notes" value={procedures.purchaseOrder?.fields?.notes || ""} onChange={handlePOFieldChange} />
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-gray-800">بنود أمر التوريد</h3>
                        <Button variant="secondary" size="sm" onClick={() => {
                          const newList = [...(procedures.purchaseOrder?.items || []), { itemCode: "", itemName: "", unit: "", quantity: 0, unitPrice: 0, total: 0, itemNumber: "" }];
                          setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, items: newList } });
                        }}>
                          + إضافة بند للأمر
                        </Button>
                      </div>
                      <table className="w-full border border-gray-300 text-sm text-center">
                        <thead className="bg-gray-100 font-bold">
                          <tr>
                            <th className="border px-2 py-1">مسلسل</th>
                            <th className="border px-2 py-1">كود الصنف</th>
                            <th className="border px-2 py-1">اسم الصنف</th>
                            <th className="border px-2 py-1">الوحدة</th>
                            <th className="border px-2 py-1">الكمية</th>
                            <th className="border px-2 py-1">سعر الوحدة</th>
                            <th className="border px-2 py-1">الإجمالي</th>
                            <th className="border px-2 py-1">الإجراءات</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(procedures.purchaseOrder?.items || []).map((item, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="border px-2 py-1"><Input size="sm" value={item.itemNumber} onChange={(e) => {
                                const newList = [...procedures.purchaseOrder.items];
                                newList[idx].itemNumber = e.target.value;
                                setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, items: newList } });
                              }} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={item.itemCode} onChange={(e) => {
                                const newList = [...procedures.purchaseOrder.items];
                                newList[idx].itemCode = e.target.value;
                                setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, items: newList } });
                              }} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={item.itemName} onChange={(e) => {
                                const newList = [...procedures.purchaseOrder.items];
                                newList[idx].itemName = e.target.value;
                                setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, items: newList } });
                              }} /></td>
                              <td className="border px-2 py-1"><Input size="sm" value={item.unit} onChange={(e) => {
                                const newList = [...procedures.purchaseOrder.items];
                                newList[idx].unit = e.target.value;
                                setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, items: newList } });
                              }} /></td>
                              <td className="border px-2 py-1"><Input size="sm" type="number" value={item.quantity} onChange={(e) => {
                                const q = parseFloat(e.target.value) || 0;
                                const newList = [...procedures.purchaseOrder.items];
                                newList[idx].quantity = q;
                                newList[idx].total = q * (newList[idx].unitPrice || 0);
                                setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, items: newList } });
                              }} /></td>
                              <td className="border px-2 py-1"><Input size="sm" type="number" value={item.unitPrice} onChange={(e) => {
                                const p = parseFloat(e.target.value) || 0;
                                const newList = [...procedures.purchaseOrder.items];
                                newList[idx].unitPrice = p;
                                newList[idx].total = p * (newList[idx].quantity || 0);
                                setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, items: newList } });
                              }} /></td>
                              <td className="border px-2 py-1 font-bold">{item.total || "0"}</td>
                              <td className="border px-2 py-1 text-center">
                                <button onClick={() => {
                                  const newList = [...procedures.purchaseOrder.items];
                                  newList.splice(idx, 1);
                                  setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, items: newList } });
                                }} className="text-red-600">حذف</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-gray-800">تخصيص المبالغ (الارتباطات)</h3>
                        <Button variant="secondary" size="sm" onClick={() => {
                          const newList = [...(procedures.purchaseOrder?.allocations || []), { code: "", allocation: "", amount: "", projectDescription: "", isActive: true }];
                          setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, allocations: newList } });
                        }}>
                          + إضافة ارتباط مالي
                        </Button>
                      </div>
                      <table className="w-full border border-gray-300 text-sm text-center">
                        <thead className="bg-gray-100 font-bold">
                          <tr>
                            <th className="border px-2 py-1">كود الارتباط</th>
                            <th className="border px-2 py-1">الارتباط</th>
                            <th className="border px-2 py-1">المبلغ</th>
                            <th className="border px-2 py-1">وصف المشروع</th>
                            <th className="border px-2 py-1">مفعل</th>
                            <th className="border px-2 py-1">الإجراءات</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(procedures.purchaseOrder?.allocations || []).map((al, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="border px-2 py-1">
                                <Input size="sm" value={al.code} onChange={(e) => {
                                  const newList = [...procedures.purchaseOrder.allocations];
                                  newList[idx].code = e.target.value;
                                  setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, allocations: newList } });
                                }} />
                              </td>
                              <td className="border px-2 py-1">
                                <Input size="sm" value={al.allocation} onChange={(e) => {
                                  const newList = [...procedures.purchaseOrder.allocations];
                                  newList[idx].allocation = e.target.value;
                                  setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, allocations: newList } });
                                }} />
                              </td>
                              <td className="border px-2 py-1">
                                <Input size="sm" value={al.amount} onChange={(e) => {
                                  const newList = [...procedures.purchaseOrder.allocations];
                                  newList[idx].amount = e.target.value;
                                  setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, allocations: newList } });
                                }} />
                              </td>
                              <td className="border px-2 py-1">
                                <Input size="sm" value={al.projectDescription} onChange={(e) => {
                                  const newList = [...procedures.purchaseOrder.allocations];
                                  newList[idx].projectDescription = e.target.value;
                                  setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, allocations: newList } });
                                }} />
                              </td>
                              <td className="border px-2 py-1 text-center">
                                <input type="checkbox" checked={al.isActive} onChange={(e) => {
                                  const newList = [...procedures.purchaseOrder.allocations];
                                  newList[idx].isActive = e.target.checked;
                                  setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, allocations: newList } });
                                }} />
                              </td>
                              <td className="border px-2 py-1 text-center">
                                <button onClick={() => {
                                  const newList = [...procedures.purchaseOrder.allocations];
                                  newList.splice(idx, 1);
                                  setProcedures({ ...procedures, purchaseOrder: { ...procedures.purchaseOrder, allocations: newList } });
                                }} className="text-red-600">حذف</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: Model 19 Notes */}
            {activeTab === "model19" && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                <h3 className="font-bold border-b pb-2">ملاحظات نموذج 19</h3>
                <textarea
                  className="w-full border border-gray-300 rounded p-4 min-h-[300px]"
                  placeholder="اكتب ملاحظات نموذج 19 هنا..."
                  value={procedures.model19Notes || ""}
                  onChange={(e) => setProcedures({ ...procedures, model19Notes: e.target.value })}
                />
              </div>
            )}
            </div>
          </div>
        ) : (
          <Card className={`${panelClass} p-10 text-center sm:p-16`}>
            <div className="mx-auto max-w-xl">
              <p className="text-lg font-black text-slate-900">ابدأ باختيار مصدر</p>
              <p className="mt-2 text-sm leading-7 text-slate-500">الرجاء اختيار مصدر من القائمة أعلاه لعرض الإجراءات المالية داخل واجهة منظمة.</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
function FinDecItemModal({ data, onSave, onClose }) {
  const [formData, setFormData] = useState({ ...data });
  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <Modal isOpen={true} onClose={onClose} title="تفاصيل البند المالي بالقرار" size="md">
      <div className="grid grid-cols-2 gap-4">
        <Input label="كود الصنف" name="itemCode" value={formData.itemCode || ""} onChange={handleChange} />
        <Input label="البند" name="itemNumber" value={formData.itemNumber || ""} onChange={handleChange} />
        <Input label="اسم الصنف" name="itemName" value={formData.itemName || ""} onChange={handleChange} />
        <Input label="وحدة الصنف" name="unit" value={formData.unit || ""} onChange={handleChange} />
        <Input label="الكمية" name="quantity" type="number" value={formData.quantity || ""} onChange={handleChange} />
        <Input label="سعر الصنف (تقديري)" name="estimatedPrice" type="number" value={formData.estimatedPrice || ""} onChange={handleChange} />
        <Input label="سعر الشركة" name="companyPrice" type="number" value={formData.companyPrice || ""} onChange={handleChange} />
        <Input label="الخصم" name="discount" type="number" value={formData.discount || ""} onChange={handleChange} />
        <Input label="بعد الخصم" name="priceAfterDiscount" type="number" value={formData.priceAfterDiscount || ""} onChange={handleChange} />
        <Input label="الإجمالي" name="total" type="number" value={formData.total || ""} onChange={handleChange} />
        <Input label="القرار" name="decision" value={formData.decision || ""} onChange={handleChange} />
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t pt-4">
        <Button variant="secondary" onClick={onClose}>إلغاء</Button>
        <Button variant="primary" onClick={() => onSave(formData)}>حفظ</Button>
      </div>
    </Modal>
  );
}

function AllocationModal({ data, onSave, onClose }) {
  const [formData, setFormData] = useState({ ...data });
  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <Modal isOpen={true} onClose={onClose} title="بيانات المخصص المالي" size="md">
      <div className="grid grid-cols-2 gap-4">
        <Input label="الكود" name="code" value={formData.code || ""} onChange={handleChange} />
        <Input label="المخصص" name="allocation" value={formData.allocation || ""} onChange={handleChange} />
        <Input label="المبلغ" name="amount" type="number" value={formData.amount || ""} onChange={handleChange} />
        <div className="col-span-2">
          <Input label="وصف المشروع" name="description" value={formData.description || ""} onChange={handleChange} />
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t pt-4">
        <Button variant="secondary" onClick={onClose}>إلغاء</Button>
        <Button variant="primary" onClick={() => onSave(formData)}>حفظ</Button>
      </div>
    </Modal>
  );

}
