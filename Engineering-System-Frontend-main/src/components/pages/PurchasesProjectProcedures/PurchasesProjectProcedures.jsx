import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import { CompanySelect } from "../../ui/AppSelect";
import useEntitySearch, {
  mapEntityToFields,
} from "../PublishingOffice/useEntitySearch";
import {
  getProcurementProcedures,
  updateProcurementProcedures,
} from "../../../api/procurementProceduresAPI";
import { getTemplates, generateDocument } from "../../../api/documentAPI";
import { getCompaniesOptions } from "../../../api/companyAPI";
import { TaskOfficeNav, hasTaskOfficeContext, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";
import { syncTechnicalProcedureCommittee } from "../../../utils/committeeMembers";

const tabs = [
  { id: "offers", label: "عروض الشركات" },
  { id: "technicalOpening", label: "اجراءات الفتح الفني" },
  { id: "technicalDecision", label: "اجراءات البت الفني" },
];

const systemModels1 = [
  "طباعة نموذج 8",
  "طباعة نموذج 10",
  "طباعة نموذج 10 / أ",
  "طباعة نموذج 10/ب",
  "طباعة نموذج 11/أ",
  "خطاب الشركات",
  "خطاب اللجنة",
];

const systemModels2 = [
  "طباعة نموذج 6/أ",
  "طباعة نموذج 6/ب",
  "طباعة نموذج 6/ج",
  "طباعة نموذج 7",
];

const getCandidateCompanies = (project = {}) => {
  const sources = [
    project?.candidateCompanies,
    project?.nominatedCompanies,
    project?.candidateCompanyNames,
    project?.bookletBuyerCompanies,
  ];
  return sources.find((list) => Array.isArray(list) && list.length > 0) || [];
};

export default function PurchasesProjectProcedures() {
  const [searchParams] = useSearchParams();
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();
  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeTab, setActiveTab] = useState("offers");
  const [selectedOfferIndex, setSelectedOfferIndex] = useState(-1);
  const [selectedCompanyDecisionIndex, setSelectedCompanyDecisionIndex] =
    useState(-1);
  const [isLoading, setIsLoading] = useState(false);

  // Inline Editing State
  const [companyOptions, setCompanyOptions] = useState([]);
  const [isAddingOffer, setIsAddingOffer] = useState(false);
  const [editingOfferIndex, setEditingOfferIndex] = useState(-1);
  const [newOffer, setNewOffer] = useState({
    company: "",
    serialOrder: "",
    offerDate: "",
    offerNumber: "",
    offerType: "",
    endDate: "",
    additionalConditions: "",
    items: [],
  });

  const [isAddingOfferItem, setIsAddingOfferItem] = useState(false);
  const [editingOfferItemIndex, setEditingOfferItemIndex] = useState(-1);
  const [newOfferItem, setNewOfferItem] = useState({
    itemCode: "",
    itemName: "",
    unit: "",
    quantity: 0,
    specifications: "",
  });

  // Tech Opening Committee Members Inline State
  const [isAddingTechOpenMember, setIsAddingTechOpenMember] = useState(false);
  const [editingTechOpenMemberIndex, setEditingTechOpenMemberIndex] =
    useState(-1);
  const [newTechOpenMember, setNewTechOpenMember] = useState({
    rank: "",
    name: "",
    position: "",
    works: true,
  });

  // Tech Opening Offers Details Inline State
  const [isAddingTechOpenOffer, setIsAddingTechOpenOffer] = useState(false);
  const [editingTechOpenOfferIndex, setEditingTechOpenOfferIndex] =
    useState(-1);
  const [newTechOpenOffer, setNewTechOpenOffer] = useState({
    serial: "",
    code: "",
    company: "",
    offerType: "عرض اساسي",
    initialInsurance: "",
    securityApproval: "",
    approvalDate: "",
    documentCount: "",
    documentType: "",
    isSatisfied: false,
  });

  // Tech Decision Committee Members Inline State
  const [isAddingTechDecMember, setIsAddingTechDecMember] = useState(false);
  const [editingTechDecMemberIndex, setEditingTechDecMemberIndex] =
    useState(-1);
  const [newTechDecMember, setNewTechDecMember] = useState({
    rank: "",
    name: "",
    position: "",
    isSigned: false,
  });

  // Tech Decision Company Decisions Inline State
  const [isAddingTechDecCompany, setIsAddingTechDecCompany] = useState(false);
  const [editingTechDecCompanyIndex, setEditingTechDecCompanyIndex] =
    useState(-1);
  const [newTechDecCompany, setNewTechDecCompany] = useState({
    companyCode: "",
    serial: "",
    companyName: "",
    offerType: "عرض اساسي",
    committeeDecision: "",
    decisionDate: "",
    decisionReason: "",
    decisionItems: [],
  });

  const [isAddingTechDecItem, setIsAddingTechDecItem] = useState(false);
  const [editingTechDecItemIndex, setEditingTechDecItemIndex] = useState(-1);
  const [newTechDecItem, setNewTechDecItem] = useState({
    itemName: "",
    companyItemName: "",
    committeeDecision: "",
    reason: "",
  });

  // Dynamic Templates Logic
  const [templates, setTemplates] = useState([]);
  const [_genLoading, setGenLoading] = useState(false);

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

    const fetchCompanies = async () => {
      try {
        const res = await getCompaniesOptions();
        setCompanyOptions(
          res.map((c) => {
            const name = c.companyName || c.name || c.label;
            const code = c.companyCode || c.commercialRegister || "";
            const id = c.value || c._id;
            return {
              value: id, // Use _id as primary value
              label: name, // Just the name for the label to keep it clean
              displayLabel: code ? `${name} - ${code}` : name,
              companyCode: code,
              companyName: name,
              securityApprovalNumber: c.securityApprovalNumber || "",
              securityApprovalDate: c.securityApprovalDate || "",
            };
          }),
        );
      } catch (err) {
        console.error("Error fetching companies:", err);
      }
    };
    fetchCompanies();
  }, []);

  const handleDynamicPrint = async (buttonLabel) => {
    const template = templates.find((t) => t.button === buttonLabel);
    if (!template) {
      toast.info(`سيتم تنفيذ: ${buttonLabel} (لا يوجد قالب مخصص حالياً)`);
      return;
    }

    try {
      setGenLoading(true);
      const projectCode =
        selectedProject.projectCode ||
        selectedProject.code ||
        selectedProject.contractNumber;

      const filters = {
        projectCode,
        ...procedures,
      };

      if (selectedProject?._id) filters.id = selectedProject._id;

      const response = await generateDocument(template.id, filters);

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;

      const contentDisposition = response.headers["content-disposition"];
      let filename = `${buttonLabel}.${template.export_type === "word" ? "docx" : "xlsx"}`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) filename = decodeURIComponent(filenameMatch[1]);
      }

      link.setAttribute("download", filename);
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
    technicalOpening: {
      committeeMembers: [],
      offersDetails: [],
    },
    technicalDecision: {
      committeeMembers: [],
      companiesDecisions: [],
    },
    committeeType: "",
    date: "",
    day: "",
    committeeData: "",
  });

  const fetchProceduresImpl = async (
    projectCode,
    taskId,
    mainProjectId,
    projectName,
    prevSelectedProject,
  ) => {
    setIsLoading(true);
    try {
      const res = await getProcurementProcedures(
        projectCode,
        taskId,
        mainProjectId,
        projectName,
      );
      if (res.data?.data) {
        const doc = res.data.data;
        const newProcedures = {
          offers: doc.offers || [],
          technicalOpening: {
            committeeMembers: doc.technicalOpening?.committeeMembers || [],
            offersDetails: doc.technicalOpening?.offersDetails || [],
          },
          technicalDecision: {
            committeeMembers: doc.technicalDecision?.committeeMembers || [],
            companiesDecisions: doc.technicalDecision?.companiesDecisions || [],
          },
          committeeType:
            doc.committeeType || doc.technicalOpening?.committeeType || "",
          date: doc.date || doc.technicalOpening?.date || "",
          day: doc.day || doc.technicalOpening?.day || "",
          committeeData:
            doc.committeeData || doc.technicalOpening?.committeeData || "",
        };

        // Auto-fill from nominated/candidate companies if offers is empty
        const candidates =
          doc.nominatedCompanies ||
          getCandidateCompanies(prevSelectedProject || {});

        if (
          newProcedures.offers.length === 0 &&
          candidates &&
          candidates.length > 0
        ) {
          newProcedures.offers = candidates.map((c) => ({
            company:
              c.companyName ||
              c.name ||
              (typeof c.company === "object"
                ? c.company.companyName || c.company.name
                : typeof c === "string"
                  ? c
                  : ""),
            companyCode:
              typeof c.company === "object"
                ? c.company.companyCode || c.company.commercialRegister
                : "",
            serialOrder: "",
            offerDate: "",
            offerNumber: "",
            offerType: "عرض اساسي",
            endDate: "",
            additionalConditions: "",
            items: [],
          }));
        }

        // Auto-fill Technical Opening Offers if empty
        if (
          newProcedures.technicalOpening.offersDetails.length === 0 &&
          candidates &&
          candidates.length > 0
        ) {
          newProcedures.technicalOpening.offersDetails = candidates.map(
            (c, idx) => ({
              serial: (idx + 1).toString(),
              code:
                typeof c.company === "object"
                  ? c.company.companyCode || c.company.commercialRegister
                  : "",
              company:
                c.companyName ||
                c.name ||
                (typeof c.company === "object"
                  ? c.company.companyName || c.company.name
                  : typeof c === "string"
                    ? c
                    : ""),
              offerType: "عرض اساسي",
              initialInsurance: "",
              securityApproval:
                (typeof c.company === "object"
                  ? c.company.securityApprovalNumber
                  : "") || "",
              approvalDate:
                (typeof c.company === "object"
                  ? c.company.securityApprovalDate
                  : "") || null,
              documentCount: "",
              documentType: "",
              isSatisfied: false,
            }),
          );
        }

        // Auto-fill Technical Decision Companies if empty
        if (
          newProcedures.technicalDecision.companiesDecisions.length === 0 &&
          candidates &&
          candidates.length > 0
        ) {
          newProcedures.technicalDecision.companiesDecisions = candidates.map(
            (c, idx) => ({
              serial: (idx + 1).toString(),
              companyCode:
                typeof c.company === "object"
                  ? c.company.companyCode || c.company.commercialRegister
                  : "",
              companyName:
                c.companyName ||
                c.name ||
                (typeof c.company === "object"
                  ? c.company.companyName || c.company.name
                  : typeof c === "string"
                    ? c
                    : ""),
              offerType: "عرض اساسي",
              committeeDecision: "",
              decisionDate: null,
              decisionReason: "",
              decisionItems: [],
            }),
          );
        }

        // Auto-fill Committee Members from Financial Registration if empty
        const regMembers = doc.financialRegistrationMembers || [];
        if (
          newProcedures.technicalOpening.committeeMembers.length === 0 &&
          regMembers.length > 0
        ) {
          newProcedures.technicalOpening.committeeMembers = regMembers.map(
            (m) => ({
              rank: m.jobTitle || m.position || "",
              name: m.memberName || "",
              position: m.position || "",
              works: true,
              isActive: true,
            }),
          );
        }
        if (
          newProcedures.technicalDecision.committeeMembers.length === 0 &&
          regMembers.length > 0
        ) {
          newProcedures.technicalDecision.committeeMembers = regMembers.map(
            (m) => ({
              rank: m.jobTitle || m.position || "",
              name: m.memberName || "",
              position: m.position || "",
              isSigned: false,
            }),
          );
        }

        setProcedures(syncTechnicalProcedureCommittee(newProcedures, regMembers));
        // Merge saved project details into selectedProject
        setSelectedProject((prev) => ({
          ...prev,
          projectName: doc.projectName || prev?.projectName,
          requestingEntity: doc.requestingEntity || prev?.requestingEntity,
          requestingEntityName:
            (typeof doc.requestingEntity === "object"
              ? doc.requestingEntity?.name
              : "") ||
            prev?.requestingEntityName ||
            prevSelectedProject?.requestingEntityName ||
            "-",
          procurementMethod:
            doc.publicationAndContractMethod ||
            doc.procurementMethod ||
            prev?.procurementMethod ||
            prevSelectedProject?.procurementMethod,
          estimatedCost: doc.estimatedCost || prev?.estimatedCost,
          publicationDate:
            doc.publicationDate ||
            prev?.publicationDate ||
            prevSelectedProject?.publicationDate ||
            prevSelectedProject?.publishDate,
          publishDate:
            doc.publicationDate ||
            prev?.publicationDate ||
            prevSelectedProject?.publicationDate ||
            prevSelectedProject?.publishDate, // Sync publishDate
          memoNumberFinanceBranch:
            doc.memoNumberFinanceBranch || prev?.memoNumberFinanceBranch,
          financialMemorandumNumber:
            doc.memoNumberFinanceBranch || prev?.memoNumberFinanceBranch, // Sync both fields
          actualOpeningDate:
            doc.actualOpeningDate ||
            prev?.actualOpeningDate ||
            prevSelectedProject?.actualOpeningDate,
          fiscalYear:
            doc.fiscalYear ||
            prev?.fiscalYear ||
            prevSelectedProject?.fiscalYear ||
            "",
          candidateCompanies:
            doc.candidateCompanies ||
            prev?.candidateCompanies ||
            prevSelectedProject?.candidateCompanies ||
            [],
          nominatedCompanies:
            doc.nominatedCompanies ||
            prev?.nominatedCompanies ||
            prevSelectedProject?.nominatedCompanies ||
            [],
          candidateCompanyNames:
            doc.candidateCompanyNames ||
            prev?.candidateCompanyNames ||
            prevSelectedProject?.candidateCompanyNames ||
            [],
          financialRegistrationMembers: doc.financialRegistrationMembers || [],
        }));
      }
    } catch (error) {
      toast.error("فشل تحميل البيانات");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProcedures = (
    projectCode,
    taskId,
    mainProjectId,
    projectName,
    prevSelectedProject,
  ) => {
    fetchProceduresImpl(
      projectCode,
      taskId,
      mainProjectId,
      projectName,
      prevSelectedProject,
    );
  };

  const saveAllProcedures = async () => {
    if (
      !selectedProject?.projectCode &&
      !selectedProject?.code &&
      !selectedProject?._id
    )
      return;
    try {
      const projectCode =
        selectedProject.projectCode ||
        selectedProject.code ||
        selectedProject.contractNumber;
      const taskId = selectedProject._id || selectedProject.id;
      const mainProjectId =
        selectedProject.project?._id ||
        selectedProject.project ||
        selectedProject.mainProject;
      const syncedProcedures = syncTechnicalProcedureCommittee(procedures);
      const payload = {
        projectCode,
        taskId,
        mainProjectId,
        ...syncedProcedures,
        committeeType: syncedProcedures.committeeType,
        date: syncedProcedures.date,
        day: syncedProcedures.day,
        committeeData: syncedProcedures.committeeData,
        projectName: selectedProject.projectName,
        publicationAndContractMethod: selectedProject.procurementMethod,
        requestingEntity:
          selectedProject.requestingEntity?._id ||
          selectedProject.requestingEntity ||
          null,
        estimatedCost: selectedProject.estimatedCost,
        publicationDate:
          selectedProject.publicationDate ||
          selectedProject.publishDate ||
          null,
        actualOpeningDate: selectedProject.actualOpeningDate || null,
        fiscalYear: selectedProject.fiscalYear || "",
        nominatedCompanies: selectedProject.nominatedCompanies || [],
      };
      setProcedures(syncedProcedures);
      await updateProcurementProcedures(payload);
      toast.success("تم الحفظ بنجاح");
      await fetchProcedures(
        projectCode,
        taskId,
        mainProjectId,
        selectedProject.projectName,
      );
    } catch (err) {
      toast.error("فشل الحفظ");
    }
  };

  const fetchNominatedCompanies = () => {
    if (!selectedProject) return;
    const candidates = getCandidateCompanies(selectedProject);
    if (candidates.length === 0) {
      toast.error("لا توجد شركات مرشحة لهذا المشروع");
      return;
    }

    setProcedures((prev) => ({
      ...prev,
      offers: candidates.map((c) => ({
        company:
          c.companyName ||
          c.name ||
          (typeof c.company === "object" ? c.company.companyName : ""),
        serialOrder: "",
        offerDate: "",
        offerNumber: "",
        offerType: "عرض اساسي",
        endDate: "",
        additionalConditions: "",
        items: [],
      })),
    }));
    toast.success("تم جلب الشركات المرشحة");
  };

  const handleProjectSelect = async (option) => {
    setSelectedProjectOption(option);
    if (option) {
      const selected = await handleSelect(option);
      const details = selected?.details || {};
      const mapped = mapEntityToFields(details, option.entityType);
      setSelectedProject({ ...details, ...mapped });
      const projectCode =
        mapped.projectCode ||
        details.projectCode ||
        details.code ||
        details.contractNumber;
      const mainProjectId =
        details.project?._id || details.project || details.mainProject;
      if (projectCode || option.value || mainProjectId) {
        await fetchProcedures(
          projectCode,
          option.value,
          mainProjectId,
          details.projectName || details.name,
          { ...details, ...mapped },
        );
      }
      setSelectedOfferIndex(-1);
      setSelectedCompanyDecisionIndex(-1);
    } else {
      setSelectedProject(null);
      setSelectedOfferIndex(-1);
      setSelectedCompanyDecisionIndex(-1);
      setProcedures({
        offers: [],
        technicalOpening: { committeeMembers: [], offersDetails: [] },
        technicalDecision: { committeeMembers: [], companiesDecisions: [] },
      });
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

      const targetId =
        boqId || contractId || procurementId || extractId || projectId;
      if (targetId) {
        let targetType = "project";
        if (boqId) targetType = "boq";
        else if (contractId) targetType = "contract";
        else if (procurementId) targetType = "procurement";
        else if (extractId) targetType = "extractAdvance";

        // Find in options
        for (const group of options) {
          const found = group.options.find(
            (opt) => opt.value === targetId && opt.entityType === targetType,
          );
          if (found) {
            handleProjectSelect(found);
            break;
          }
        }
      }
    }
  }, [options, searchParams, selectedProjectOption, handleProjectSelect]);

  // Inline delete handlers preserve existing table functionality.
  const handleModalDelete = (type, index) => {
    if (!window.confirm("هل تريد الحذف بالتأكيد؟")) return;
    const newProcedures = { ...procedures };
    if (type === "offer") newProcedures.offers.splice(index, 1);
    else if (type === "techOpenMember")
      newProcedures.technicalOpening.committeeMembers.splice(index, 1);
    else if (type === "techOpenOffer")
      newProcedures.technicalOpening.offersDetails.splice(index, 1);
    else if (type === "techDecMember")
      newProcedures.technicalDecision.committeeMembers.splice(index, 1);
    else if (type === "techDecCompany")
      newProcedures.technicalDecision.companiesDecisions.splice(index, 1);

    setProcedures(newProcedures);
  };

  const handleOfferItemDelete = (itemIndex) => {
    if (!window.confirm("هل تريد الحذف بالتأكيد؟")) return;
    const newProcedures = { ...procedures };
    newProcedures.offers[selectedOfferIndex].items.splice(itemIndex, 1);
    setProcedures(newProcedures);
  };

  const handleTechDecItemDelete = (itemIndex) => {
    if (!window.confirm("هل تريد الحذف بالتأكيد؟")) return;
    const newProcedures = { ...procedures };
    newProcedures.technicalDecision.companiesDecisions[
      selectedCompanyDecisionIndex
    ].decisionItems.splice(itemIndex, 1);
    setProcedures(newProcedures);
  };

  const formatMyDate = (d) => {
    if (!d) return "";
    return new Date(d).toISOString().slice(0, 10);
  };

  const panelClass =
    "border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(255, 255, 255, 0.82]";
  const tableClass =
    "w-full min-w-[1040px] border-separate border-spacing-0 text-sm";
  const headClass = "bg-slate-50 text-slate-500";
  const sectionHeaderClass =
    "flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 lg:flex-row lg:items-center lg:justify-between";
  const actionTextButtonClass =
    "rounded-lg border border-transparent px-3 py-1.5 text-sm font-semibold text-primary-700 transition hover:border-primary-100 hover:bg-primary-50";
  const dangerTextButtonClass =
    "rounded-lg border border-transparent px-3 py-1.5 text-sm font-semibold text-red-600 transition hover:border-red-100 hover:bg-red-50";
  const successTextButtonClass =
    "rounded-lg border border-transparent px-3 py-1.5 text-sm font-semibold text-emerald-700 transition hover:border-emerald-100 hover:bg-emerald-50";

  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedProjectOption,
    onSelect: handleProjectSelect,
  });

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(255, 255, 255, 0.82),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-6 sm:px-5 lg:px-8"
    >
      <div className="mx-auto max-w-[1500px] space-y-6">
        <Card className={`${panelClass} overflow-hidden`}>

          <div className="border-t border-slate-100 bg-white px-5 py-5 sm:px-7">

          <h1 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl">
             محضر اجراءات الفتح و البت الفني
          </h1>
          <div className="border-t border-slate-100 bg-white px-5 py-5 sm:px-7"></div>
            {taskContext.isTaskContext ? (
              <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedProjectOption?.label} />
            ) : (
              <AppSelect
                options={options}
                label="اختر مصدر البيانات (مشروع مشتريات)"
                placeholder="ابحث أو اختر من القائمة"
                value={selectedProjectOption}
                onChange={handleProjectSelect}
                isLoading={searchLoading}
                isClearable
              />
            )}
          </div>
        </Card>

        {selectedProject ? (
          <>
            <Card className={`${panelClass} overflow-hidden`}>
              <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7">
                <h2 className="text-xl font-black text-slate-950">
                  بيانات المشروع
                </h2>
                <p className="text-sm text-slate-500">
                  
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 lg:grid-cols-4 sm:p-7">
                <Input
                  label="كود المشروع"
                  value={selectedProject.projectCode || "-"}
                  readOnly
                />
                <Input
                  label="اسم المشروع"
                  value={selectedProject.projectName || "-"}
                  readOnly
                />
                <Input
                  label="الجهة الطالبة"
                  value={selectedProject.requestingEntityName || "-"}
                  readOnly
                />
                <Input
                  label="أسلوب النشر والتعاقد"
                  value={selectedProject.procurementMethod || "-"}
                  readOnly
                />
                <Input
                  label="التكلفة التقديرية"
                  value={selectedProject.estimatedCost || "-"}
                  readOnly
                />
                <Input
                  label="العام المالي"
                  value={selectedProject.fiscalYear || "-"}
                  readOnly
                />
                <Input
                  label="رقم المذكرة الفرع المالي"
                  value={
                    selectedProject.financialMemorandumNumber ||
                    selectedProject.memoNumberFinanceBranch ||
                    "-"
                  }
                  readOnly
                />
                <Input
                  label="تاريخ النشر"
                  value={
                    formatMyDate(
                      selectedProject.publicationDate ||
                        selectedProject.publishDate,
                    ) || "-"
                  }
                  readOnly
                />
                <Input
                  label="تاريخ الفتح الفعلي"
                  value={formatMyDate(selectedProject.actualOpeningDate) || "-"}
                  readOnly
                />
              </div>
              <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-7">
                <Button
                  onClick={saveAllProcedures}
                  disabled={isLoading}
                  variant="primary"
                >
                  {isLoading ? "جاري الحفظ..." : "حفظ جميع الإجراءات"}
                </Button>
              </div>
            </Card>

            <Card className={`${panelClass} overflow-hidden`}>
              <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7">
                <h2 className="text-xl font-black text-slate-950">
                  بيانات اللجنة
                </h2>
                <p className="text-sm text-slate-500">
                  
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 lg:grid-cols-4 sm:p-7">
                <Input
                  label="نوع اللجنة"
                  value={procedures.committeeType || ""}
                  onChange={(e) =>
                    setProcedures((prev) => ({
                      ...prev,
                      committeeType: e.target.value,
                    }))
                  }
                />
                <Input
                  label="بيان اللجنة"
                  value={procedures.committeeData || ""}
                  onChange={(e) =>
                    setProcedures((prev) => ({
                      ...prev,
                      committeeData: e.target.value,
                    }))
                  }
                />
                <Input
                  label="اليوم"
                  value={procedures.day || ""}
                  onChange={(e) =>
                    setProcedures((prev) => ({ ...prev, day: e.target.value }))
                  }
                />
                <Input
                  label="التاريخ"
                  type="date"
                  value={procedures.date ? formatMyDate(procedures.date) : ""}
                  onChange={(e) =>
                    setProcedures((prev) => ({ ...prev, date: e.target.value }))
                  }
                />
              </div>
            </Card>

            <Card className={`${panelClass} overflow-hidden`}>
              <div className="flex gap-2 overflow-x-auto border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                      activeTab === t.id
                        ? "bg-slate-950 text-white shadow-lg shadow-slate-200"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="p-5 sm:p-7">
                {/* TAB 1: Offers */}
                {activeTab === "offers" && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                    <div className={sectionHeaderClass}>
                      <h3 className="font-black text-slate-900">
                        عروض الشركات الواردة
                      </h3>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={fetchNominatedCompanies}
                        >
                          جلب الشركات المرشحة
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setIsAddingOffer(true);
                            setNewOffer({
                              company: "",
                              serialOrder: "",
                              offerDate: "",
                              offerNumber: "",
                              offerType: "عرض اساسي",
                              endDate: "",
                              additionalConditions: "",
                              items: [],
                            });
                          }}
                        >
                          + إضافة عرض يدوي
                        </Button>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className={tableClass}>
                        <thead className={headClass}>
                          <tr>
                            <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                              الشركة
                            </th>
                            <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                              مسلسل
                            </th>
                            <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                              تاريخ العرض
                            </th>
                            <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                              رقم العرض
                            </th>
                            <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                              نوع العرض
                            </th>
                            <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                              تاريخ نهاية العرض
                            </th>
                            <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                              ملاحظات
                            </th>
                            <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                              الإجراءات
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {isAddingOffer && (
                            <tr className="bg-emerald-50/60">
                              <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                <CompanySelect
                                  value={
                                    newOffer.company
                                      ? {
                                          label: newOffer.company,
                                          value:
                                            newOffer.companyCode ||
                                            newOffer.company,
                                        }
                                      : null
                                  }
                                  onChange={(val) => {
                                    const selectedComp = (
                                      companyOptions || []
                                    ).find(
                                      (c) =>
                                        c.value === val?.value ||
                                        c.companyName === val?.label,
                                    );
                                    setNewOffer({
                                      ...newOffer,
                                      company: val?.label || "",
                                      companyCode:
                                        selectedComp?.companyCode ||
                                        val?.value ||
                                        "",
                                    });
                                  }}
                                />
                              </td>
                              <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                <Input
                                  size="sm"
                                  value={newOffer.serialOrder}
                                  onChange={(e) =>
                                    setNewOffer({
                                      ...newOffer,
                                      serialOrder: e.target.value,
                                    })
                                  }
                                />
                              </td>
                              <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                <Input
                                  size="sm"
                                  type="date"
                                  value={
                                    newOffer.offerDate
                                      ? new Date(newOffer.offerDate)
                                          .toISOString()
                                          .slice(0, 10)
                                      : ""
                                  }
                                  onChange={(e) =>
                                    setNewOffer({
                                      ...newOffer,
                                      offerDate: e.target.value,
                                    })
                                  }
                                />
                              </td>
                              <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                <Input
                                  size="sm"
                                  value={newOffer.offerNumber}
                                  onChange={(e) =>
                                    setNewOffer({
                                      ...newOffer,
                                      offerNumber: e.target.value,
                                    })
                                  }
                                />
                              </td>
                              <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                <Input
                                  size="sm"
                                  value={newOffer.offerType}
                                  onChange={(e) =>
                                    setNewOffer({
                                      ...newOffer,
                                      offerType: e.target.value,
                                    })
                                  }
                                />
                              </td>
                              <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                <Input
                                  size="sm"
                                  type="date"
                                  value={
                                    newOffer.endDate
                                      ? new Date(newOffer.endDate)
                                          .toISOString()
                                          .slice(0, 10)
                                      : ""
                                  }
                                  onChange={(e) =>
                                    setNewOffer({
                                      ...newOffer,
                                      endDate: e.target.value,
                                    })
                                  }
                                />
                              </td>
                              <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                <Input
                                  size="sm"
                                  value={newOffer.additionalConditions}
                                  onChange={(e) =>
                                    setNewOffer({
                                      ...newOffer,
                                      additionalConditions: e.target.value,
                                    })
                                  }
                                />
                              </td>
                              <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                <button
                                  onClick={() => {
                                    setProcedures((prev) => ({
                                      ...prev,
                                      offers: [...prev.offers, newOffer],
                                    }));
                                    setIsAddingOffer(false);
                                  }}
                                  className={successTextButtonClass}
                                >
                                  حفظ
                                </button>
                                <button
                                  onClick={() => setIsAddingOffer(false)}
                                  className={dangerTextButtonClass}
                                >
                                  إلغاء
                                </button>
                              </td>
                            </tr>
                          )}
                          {procedures.offers.map((offer, idx) => (
                            <tr
                              key={idx}
                              className={`hover:bg-gray-50 cursor-pointer ${selectedOfferIndex === idx ? "bg-blue-50" : ""}`}
                              onClick={() => setSelectedOfferIndex(idx)}
                            >
                              {editingOfferIndex === idx ? (
                                <>
                                  <td
                                    className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <CompanySelect
                                      value={
                                        offer.company
                                          ? {
                                              label: offer.company,
                                              value:
                                                offer.companyCode ||
                                                offer.company,
                                            }
                                          : null
                                      }
                                      onChange={(val) => {
                                        const selectedComp = (
                                          companyOptions || []
                                        ).find(
                                          (c) =>
                                            c.value === val?.value ||
                                            c.companyName === val?.label,
                                        );
                                        setProcedures((prev) => {
                                          const updated = [...prev.offers];
                                          updated[idx] = {
                                            ...updated[idx],
                                            company: val?.label || "",
                                            companyCode:
                                              selectedComp?.companyCode ||
                                              val?.value ||
                                              "",
                                          };
                                          return { ...prev, offers: updated };
                                        });
                                      }}
                                    />
                                  </td>
                                  <td
                                    className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Input
                                      size="sm"
                                      value={offer.serialOrder}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setProcedures((prev) => {
                                          const updated = [...prev.offers];
                                          updated[idx] = {
                                            ...updated[idx],
                                            serialOrder: val,
                                          };
                                          return { ...prev, offers: updated };
                                        });
                                      }}
                                    />
                                  </td>
                                  <td
                                    className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Input
                                      size="sm"
                                      type="date"
                                      value={
                                        offer.offerDate
                                          ? new Date(offer.offerDate)
                                              .toISOString()
                                              .slice(0, 10)
                                          : ""
                                      }
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setProcedures((prev) => {
                                          const updated = [...prev.offers];
                                          updated[idx] = {
                                            ...updated[idx],
                                            offerDate: val,
                                          };
                                          return { ...prev, offers: updated };
                                        });
                                      }}
                                    />
                                  </td>
                                  <td
                                    className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Input
                                      size="sm"
                                      value={offer.offerNumber}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setProcedures((prev) => {
                                          const updated = [...prev.offers];
                                          updated[idx] = {
                                            ...updated[idx],
                                            offerNumber: val,
                                          };
                                          return { ...prev, offers: updated };
                                        });
                                      }}
                                    />
                                  </td>
                                  <td
                                    className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Input
                                      size="sm"
                                      value={offer.offerType}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setProcedures((prev) => {
                                          const updated = [...prev.offers];
                                          updated[idx] = {
                                            ...updated[idx],
                                            offerType: val,
                                          };
                                          return { ...prev, offers: updated };
                                        });
                                      }}
                                    />
                                  </td>
                                  <td
                                    className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Input
                                      size="sm"
                                      type="date"
                                      value={
                                        offer.endDate
                                          ? new Date(offer.endDate)
                                              .toISOString()
                                              .slice(0, 10)
                                          : ""
                                      }
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setProcedures((prev) => {
                                          const updated = [...prev.offers];
                                          updated[idx] = {
                                            ...updated[idx],
                                            endDate: val,
                                          };
                                          return { ...prev, offers: updated };
                                        });
                                      }}
                                    />
                                  </td>
                                  <td
                                    className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Input
                                      size="sm"
                                      value={offer.additionalConditions}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setProcedures((prev) => {
                                          const updated = [...prev.offers];
                                          updated[idx] = {
                                            ...updated[idx],
                                            additionalConditions: val,
                                          };
                                          return { ...prev, offers: updated };
                                        });
                                      }}
                                    />
                                  </td>
                                  <td
                                    className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      onClick={() => setEditingOfferIndex(-1)}
                                      className={successTextButtonClass}
                                    >
                                      حفظ
                                    </button>
                                    <button
                                      onClick={() => setEditingOfferIndex(-1)}
                                      className={dangerTextButtonClass}
                                    >
                                      إلغاء
                                    </button>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    {offer.company || "-"}
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    {offer.serialOrder || "-"}
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    {formatMyDate(offer.offerDate) || "-"}
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    {offer.offerNumber || "-"}
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    {offer.offerType || "-"}
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    {formatMyDate(offer.endDate) || "-"}
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    {offer.additionalConditions || "-"}
                                  </td>
                                  <td
                                    className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      onClick={() => setEditingOfferIndex(idx)}
                                      className={actionTextButtonClass}
                                    >
                                      تعديل
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleModalDelete("offer", idx)
                                      }
                                      className={dangerTextButtonClass}
                                    >
                                      حذف
                                    </button>
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                          {procedures.offers.length === 0 && !isAddingOffer && (
                            <tr>
                              <td
                                colSpan="8"
                                className="text-center py-4 text-gray-500"
                              >
                                لا توجد عروض
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex justify-end">
                      <Button onClick={saveAllProcedures} disabled={isLoading}>
                        {isLoading ? "جاري الحفظ..." : "حفظ عروض الشركات"}
                      </Button>
                    </div>

                    {selectedOfferIndex >= 0 &&
                      procedures.offers[selectedOfferIndex] && (
                        <div className="mt-8 space-y-6 border-t pt-6">
                          <div className="flex flex-wrap items-center justify-between gap-4 bg-blue-50 p-4 rounded-lg border border-blue-200 shadow-sm">
                            <div className="flex flex-col gap-1">
                              <h3 className="font-bold text-lg text-primary-800">
                                بنود العرض:{" "}
                                {procedures.offers[selectedOfferIndex].company}
                              </h3>
                              <p className="text-sm text-gray-600">
                                رقم العرض:{" "}
                                {procedures.offers[selectedOfferIndex]
                                  .offerNumber || "-"}{" "}
                                | النوع:{" "}
                                {procedures.offers[selectedOfferIndex]
                                  .offerType || "-"}
                              </p>
                            </div>
                            <div className="flex gap-3">
                              <Button
                                variant="primary"
                                className="shadow-md"
                                onClick={() =>
                                  toast.info(
                                    "بيان عرض الشركة من الاصناف - جارِ التنفيذ",
                                  )
                                }
                              >
                                بيان عرض الشركة من الاصناف
                              </Button>
                              <Button
                                variant="secondary"
                                onClick={() => {
                                  setIsAddingOfferItem(true);
                                  setNewOfferItem({
                                    itemNumber: "",
                                    itemCode: "",
                                    itemName: "",
                                    unit: "",
                                    quantity: 0,
                                    specifications: "",
                                  });
                                }}
                              >
                                + إضافة صنف للعرض
                              </Button>
                            </div>
                          </div>
                          <table className={tableClass}>
                            <thead className={headClass}>
                              <tr>
                                <th className="border px-2 py-1 w-16">
                                  رقم البند
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  كود الصنف
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  اسم الصنف
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  وحدة الصنف
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  الكمية
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  المواصفات
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  الإجراءات
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {isAddingOfferItem && (
                                <tr className="bg-emerald-50/60">
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      value={newOfferItem.itemNumber}
                                      onChange={(e) =>
                                        setNewOfferItem({
                                          ...newOfferItem,
                                          itemNumber: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      value={newOfferItem.itemCode}
                                      onChange={(e) =>
                                        setNewOfferItem({
                                          ...newOfferItem,
                                          itemCode: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      value={newOfferItem.itemName}
                                      onChange={(e) =>
                                        setNewOfferItem({
                                          ...newOfferItem,
                                          itemName: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      value={newOfferItem.unit}
                                      onChange={(e) =>
                                        setNewOfferItem({
                                          ...newOfferItem,
                                          unit: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      type="number"
                                      value={newOfferItem.quantity}
                                      onChange={(e) =>
                                        setNewOfferItem({
                                          ...newOfferItem,
                                          quantity: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      value={newOfferItem.specifications}
                                      onChange={(e) =>
                                        setNewOfferItem({
                                          ...newOfferItem,
                                          specifications: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                    <button
                                      onClick={() => {
                                        setProcedures((prev) => {
                                          const updatedOffers = [
                                            ...prev.offers,
                                          ];
                                          const items = [
                                            ...(updatedOffers[
                                              selectedOfferIndex
                                            ].items || []),
                                            newOfferItem,
                                          ];
                                          updatedOffers[selectedOfferIndex] = {
                                            ...updatedOffers[
                                              selectedOfferIndex
                                            ],
                                            items,
                                          };
                                          return {
                                            ...prev,
                                            offers: updatedOffers,
                                          };
                                        });
                                        setIsAddingOfferItem(false);
                                      }}
                                      className={successTextButtonClass}
                                    >
                                      حفظ
                                    </button>
                                    <button
                                      onClick={() =>
                                        setIsAddingOfferItem(false)
                                      }
                                      className={dangerTextButtonClass}
                                    >
                                      إلغاء
                                    </button>
                                  </td>
                                </tr>
                              )}
                              {(
                                procedures.offers[selectedOfferIndex].items ||
                                []
                              ).map((item, iidx) => (
                                <tr key={iidx}>
                                  {editingOfferItemIndex === iidx ? (
                                    <>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={item.itemNumber}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const updatedOffers = [
                                                ...prev.offers,
                                              ];
                                              const items = [
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ].items,
                                              ];
                                              items[iidx] = {
                                                ...items[iidx],
                                                itemNumber: val,
                                              };
                                              updatedOffers[
                                                selectedOfferIndex
                                              ] = {
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ],
                                                items,
                                              };
                                              return {
                                                ...prev,
                                                offers: updatedOffers,
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={item.itemCode}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const updatedOffers = [
                                                ...prev.offers,
                                              ];
                                              const items = [
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ].items,
                                              ];
                                              items[iidx] = {
                                                ...items[iidx],
                                                itemCode: val,
                                              };
                                              updatedOffers[
                                                selectedOfferIndex
                                              ] = {
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ],
                                                items,
                                              };
                                              return {
                                                ...prev,
                                                offers: updatedOffers,
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={item.itemName}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const updatedOffers = [
                                                ...prev.offers,
                                              ];
                                              const items = [
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ].items,
                                              ];
                                              items[iidx] = {
                                                ...items[iidx],
                                                itemName: val,
                                              };
                                              updatedOffers[
                                                selectedOfferIndex
                                              ] = {
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ],
                                                items,
                                              };
                                              return {
                                                ...prev,
                                                offers: updatedOffers,
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={item.unit}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const updatedOffers = [
                                                ...prev.offers,
                                              ];
                                              const items = [
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ].items,
                                              ];
                                              items[iidx] = {
                                                ...items[iidx],
                                                unit: val,
                                              };
                                              updatedOffers[
                                                selectedOfferIndex
                                              ] = {
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ],
                                                items,
                                              };
                                              return {
                                                ...prev,
                                                offers: updatedOffers,
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          type="number"
                                          value={item.quantity}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const updatedOffers = [
                                                ...prev.offers,
                                              ];
                                              const items = [
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ].items,
                                              ];
                                              items[iidx] = {
                                                ...items[iidx],
                                                quantity: val,
                                              };
                                              updatedOffers[
                                                selectedOfferIndex
                                              ] = {
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ],
                                                items,
                                              };
                                              return {
                                                ...prev,
                                                offers: updatedOffers,
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={item.specifications}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const updatedOffers = [
                                                ...prev.offers,
                                              ];
                                              const items = [
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ].items,
                                              ];
                                              items[iidx] = {
                                                ...items[iidx],
                                                specifications: val,
                                              };
                                              updatedOffers[
                                                selectedOfferIndex
                                              ] = {
                                                ...updatedOffers[
                                                  selectedOfferIndex
                                                ],
                                                items,
                                              };
                                              return {
                                                ...prev,
                                                offers: updatedOffers,
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                        <button
                                          onClick={() =>
                                            setEditingOfferItemIndex(-1)
                                          }
                                          className={successTextButtonClass}
                                        >
                                          حفظ
                                        </button>
                                        <button
                                          onClick={() =>
                                            setEditingOfferItemIndex(-1)
                                          }
                                          className={dangerTextButtonClass}
                                        >
                                          إلغاء
                                        </button>
                                      </td>
                                    </>
                                  ) : (
                                    <>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle font-black text-primary-700">
                                        {item.itemNumber || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {item.itemCode || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {item.itemName || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {item.unit || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {item.quantity || "0"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {item.specifications || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                        <button
                                          onClick={() =>
                                            toast.info(
                                              "بيان عرض الشركات من الصنف لهذا البند",
                                            )
                                          }
                                          className={actionTextButtonClass}
                                          title="بيان عرض الشركات من الصنف"
                                        >
                                          عرض
                                        </button>
                                        <button
                                          onClick={() =>
                                            setEditingOfferItemIndex(iidx)
                                          }
                                          className={actionTextButtonClass}
                                        >
                                          تعديل
                                        </button>
                                        <button
                                          onClick={() =>
                                            handleOfferItemDelete(iidx)
                                          }
                                          className={dangerTextButtonClass}
                                        >
                                          حذف
                                        </button>
                                      </td>
                                    </>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          <div className="flex justify-end">
                            <Button
                              onClick={saveAllProcedures}
                              disabled={isLoading}
                              className="bg-blue-700 hover:bg-blue-800 shadow-md"
                            >
                              {isLoading ? "جاري الحفظ..." : "حفظ بنود العرض"}
                            </Button>
                          </div>
                        </div>
                      )}
                  </div>
                )}

                {/* TAB 2: Tech Opening */}
                {activeTab === "technicalOpening" && (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
                    <div className="space-y-4">
                      <div className="flex flex-col lg:flex-row gap-6">
                        {/* Print Buttons Sidebar */}
                        <div className="lg:w-56 shrink-0">
                          <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                            <h4 className="mb-2 border-b border-slate-200 pb-3 text-center text-sm font-black text-slate-900">
                              نماذج الطباعة
                            </h4>
                            {systemModels2.map((model) => (
                              <Button
                                key={model}
                                variant="outline"
                                className="w-full text-sm font-semibold justify-start text-right"
                                onClick={() => handleDynamicPrint(model)}
                              >
                                {model}
                              </Button>
                            ))}
                          </div>
                        </div>

                        <div className="flex-1 overflow-hidden">
                          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <h3 className="text-xl font-black text-slate-950">
                              أعضاء لجنة الفتح الفني
                            </h3>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="bg-primary-50/40"
                                onClick={() => {
                                  const regMembers =
                                    selectedProject.financialRegistrationMembers ||
                                    [];
                                  if (regMembers.length > 0) {
                                    setProcedures((prev) => ({
                                      ...prev,
                                      technicalOpening: {
                                        ...prev.technicalOpening,
                                        committeeMembers: regMembers.map(
                                          (m) => ({
                                            rank:
                                              m.jobTitle || m.position || "",
                                            name: m.memberName || m.name || "",
                                            position:
                                              m.position || m.jobTitle || "",
                                            works: true,
                                            isActive: true,
                                          }),
                                        ),
                                      },
                                    }));
                                    toast.success(
                                      "تم نسخ أعضاء اللجنة من تسجيل بيان المشروع",
                                    );
                                  } else {
                                    toast.error(
                                      "لا يوجد أعضاء مسجلين في بيانات المشروع",
                                    );
                                  }
                                }}
                              >
                                نسخ من تسجيل بيان المشروع
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  setIsAddingTechOpenMember(true);
                                  setNewTechOpenMember({
                                    rank: "",
                                    name: "",
                                    position: "",
                                    works: true,
                                  });
                                }}
                              >
                                + إضافة عضو للجنة
                              </Button>
                            </div>
                          </div>

                          <div className="overflow-x-auto">
                            <table className={`${tableClass} text-center`}>
                              <thead className={headClass}>
                                <tr>
                                  <th className="w-24 border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    الرتبة
                                  </th>
                                  <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    الاسم
                                  </th>
                                  <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    الوظيفة
                                  </th>
                                  <th className="w-20 border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    يعمل
                                  </th>
                                  <th className="w-24 border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    الإجراءات
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {isAddingTechOpenMember && (
                                  <tr className="bg-primary-50/40">
                                    <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                      <Input
                                        size="sm"
                                        value={newTechOpenMember.rank}
                                        onChange={(e) =>
                                          setNewTechOpenMember({
                                            ...newTechOpenMember,
                                            rank: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                      <Input
                                        size="sm"
                                        value={newTechOpenMember.name}
                                        onChange={(e) =>
                                          setNewTechOpenMember({
                                            ...newTechOpenMember,
                                            name: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                      <Input
                                        size="sm"
                                        value={newTechOpenMember.position}
                                        onChange={(e) =>
                                          setNewTechOpenMember({
                                            ...newTechOpenMember,
                                            position: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                      <input
                                        type="checkbox"
                                        checked={newTechOpenMember.works}
                                        onChange={(e) =>
                                          setNewTechOpenMember({
                                            ...newTechOpenMember,
                                            works: e.target.checked,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                      <div className="flex justify-center gap-2">
                                        <button
                                          onClick={() => {
                                            setProcedures((prev) => ({
                                              ...prev,
                                              technicalOpening: {
                                                ...prev.technicalOpening,
                                                committeeMembers: [
                                                  ...prev.technicalOpening
                                                    .committeeMembers,
                                                  newTechOpenMember,
                                                ],
                                              },
                                            }));
                                            setIsAddingTechOpenMember(false);
                                          }}
                                          className={successTextButtonClass}
                                        >
                                          حفظ
                                        </button>
                                        <button
                                          onClick={() =>
                                            setIsAddingTechOpenMember(false)
                                          }
                                          className={dangerTextButtonClass}
                                        >
                                          إلغاء
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                                {procedures.technicalOpening.committeeMembers.map(
                                  (m, idx) => (
                                    <tr key={idx}>
                                      {editingTechOpenMemberIndex === idx ? (
                                        <>
                                          <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                            <Input
                                              size="sm"
                                              value={m.rank}
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                setProcedures((prev) => {
                                                  const members = [
                                                    ...prev.technicalOpening
                                                      .committeeMembers,
                                                  ];
                                                  members[idx] = {
                                                    ...members[idx],
                                                    rank: val,
                                                  };
                                                  return {
                                                    ...prev,
                                                    technicalOpening: {
                                                      ...prev.technicalOpening,
                                                      committeeMembers: members,
                                                    },
                                                  };
                                                });
                                              }}
                                            />
                                          </td>
                                          <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                            <Input
                                              size="sm"
                                              value={m.name}
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                setProcedures((prev) => {
                                                  const members = [
                                                    ...prev.technicalOpening
                                                      .committeeMembers,
                                                  ];
                                                  members[idx] = {
                                                    ...members[idx],
                                                    name: val,
                                                  };
                                                  return {
                                                    ...prev,
                                                    technicalOpening: {
                                                      ...prev.technicalOpening,
                                                      committeeMembers: members,
                                                    },
                                                  };
                                                });
                                              }}
                                            />
                                          </td>
                                          <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                            <Input
                                              size="sm"
                                              value={m.position}
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                setProcedures((prev) => {
                                                  const members = [
                                                    ...prev.technicalOpening
                                                      .committeeMembers,
                                                  ];
                                                  members[idx] = {
                                                    ...members[idx],
                                                    position: val,
                                                  };
                                                  return {
                                                    ...prev,
                                                    technicalOpening: {
                                                      ...prev.technicalOpening,
                                                      committeeMembers: members,
                                                    },
                                                  };
                                                });
                                              }}
                                            />
                                          </td>
                                          <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                            <input
                                              type="checkbox"
                                              checked={m.works || m.isActive}
                                              onChange={(e) => {
                                                const val = e.target.checked;
                                                setProcedures((prev) => {
                                                  const members = [
                                                    ...prev.technicalOpening
                                                      .committeeMembers,
                                                  ];
                                                  members[idx] = {
                                                    ...members[idx],
                                                    works: val,
                                                    isActive: val,
                                                  };
                                                  return {
                                                    ...prev,
                                                    technicalOpening: {
                                                      ...prev.technicalOpening,
                                                      committeeMembers: members,
                                                    },
                                                  };
                                                });
                                              }}
                                            />
                                          </td>
                                          <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                            <div className="flex justify-center gap-2">
                                              <button
                                                onClick={() =>
                                                  setEditingTechOpenMemberIndex(
                                                    -1,
                                                  )
                                                }
                                                className={
                                                  successTextButtonClass
                                                }
                                              >
                                                حفظ
                                              </button>
                                              <button
                                                onClick={() =>
                                                  setEditingTechOpenMemberIndex(
                                                    -1,
                                                  )
                                                }
                                                className={
                                                  dangerTextButtonClass
                                                }
                                              >
                                                إلغاء
                                              </button>
                                            </div>
                                          </td>
                                        </>
                                      ) : (
                                        <>
                                          <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                            {m.rank || "-"}
                                          </td>
                                          <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                            {m.name || "-"}
                                          </td>
                                          <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                            {m.position || "-"}
                                          </td>
                                          <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                            <input
                                              type="checkbox"
                                              checked={m.works || m.isActive}
                                              readOnly
                                            />
                                          </td>
                                          <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                            <div className="flex justify-center gap-2">
                                              <button
                                                onClick={() =>
                                                  setEditingTechOpenMemberIndex(
                                                    idx,
                                                  )
                                                }
                                                className={
                                                  actionTextButtonClass
                                                }
                                              >
                                                تعديل
                                              </button>
                                              <button
                                                onClick={() =>
                                                  handleModalDelete(
                                                    "techOpenMember",
                                                    idx,
                                                  )
                                                }
                                                className={
                                                  dangerTextButtonClass
                                                }
                                              >
                                                حذف
                                              </button>
                                            </div>
                                          </td>
                                        </>
                                      )}
                                    </tr>
                                  ),
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <h3 className="font-black text-slate-900">
                          تفاصيل العروض - الفتح الفني
                        </h3>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setIsAddingTechOpenOffer(true);
                            setNewTechOpenOffer({
                              serial: "",
                              code: "",
                              company: "",
                              offerType: "عرض اساسي",
                              initialInsurance: "",
                              securityApproval: "",
                              approvalDate: "",
                              documentCount: "",
                              documentType: "",
                              isSatisfied: false,
                            });
                          }}
                        >
                          + إضافة تفاصيل عرض
                        </Button>
                      </div>
                      <div className="overflow-x-auto border rounded">
                        <table className="w-full border text-sm text-center">
                          <thead className={headClass}>
                            <tr>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                المسلسل
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                الكود
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                اسم الشركة
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                نوع العرض
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                التأمين الابتدائي
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                رقم الموافقة الامنية
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                تاريخها
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                عدد الاوراق
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                نوع الورقة
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                تم
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                الإجراءات
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {isAddingTechOpenOffer && (
                              <tr className="bg-blue-50/50">
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    value={newTechOpenOffer.serial}
                                    onChange={(e) =>
                                      setNewTechOpenOffer({
                                        ...newTechOpenOffer,
                                        serial: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    value={newTechOpenOffer.code}
                                    readOnly
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <CompanySelect
                                    value={
                                      newTechOpenOffer.company
                                        ? {
                                            label: newTechOpenOffer.company,
                                            value:
                                              newTechOpenOffer.code ||
                                              newTechOpenOffer.company,
                                          }
                                        : null
                                    }
                                    onChange={(val) => {
                                      const selectedComp = (
                                        companyOptions || []
                                      ).find(
                                        (c) =>
                                          c.value === val?.value ||
                                          c.companyName === val?.label,
                                      );
                                      setNewTechOpenOffer({
                                        ...newTechOpenOffer,
                                        company: val?.label || "",
                                        code:
                                          selectedComp?.companyCode ||
                                          val?.value ||
                                          "",
                                        securityApproval:
                                          selectedComp?.securityApprovalNumber ||
                                          "",
                                        approvalDate:
                                          selectedComp?.securityApprovalDate ||
                                          "",
                                      });
                                    }}
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    value={newTechOpenOffer.offerType}
                                    onChange={(e) =>
                                      setNewTechOpenOffer({
                                        ...newTechOpenOffer,
                                        offerType: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    value={newTechOpenOffer.initialInsurance}
                                    onChange={(e) =>
                                      setNewTechOpenOffer({
                                        ...newTechOpenOffer,
                                        initialInsurance: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    value={newTechOpenOffer.securityApproval}
                                    onChange={(e) =>
                                      setNewTechOpenOffer({
                                        ...newTechOpenOffer,
                                        securityApproval: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    type="date"
                                    value={
                                      newTechOpenOffer.approvalDate
                                        ? formatMyDate(
                                            newTechOpenOffer.approvalDate,
                                          )
                                        : ""
                                    }
                                    onChange={(e) =>
                                      setNewTechOpenOffer({
                                        ...newTechOpenOffer,
                                        approvalDate: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    value={newTechOpenOffer.documentCount}
                                    onChange={(e) =>
                                      setNewTechOpenOffer({
                                        ...newTechOpenOffer,
                                        documentCount: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    value={newTechOpenOffer.documentType}
                                    onChange={(e) =>
                                      setNewTechOpenOffer({
                                        ...newTechOpenOffer,
                                        documentType: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <input
                                    type="checkbox"
                                    checked={newTechOpenOffer.isSatisfied}
                                    onChange={(e) =>
                                      setNewTechOpenOffer({
                                        ...newTechOpenOffer,
                                        isSatisfied: e.target.checked,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <button
                                    onClick={() => {
                                      setProcedures((prev) => ({
                                        ...prev,
                                        technicalOpening: {
                                          ...prev.technicalOpening,
                                          offersDetails: [
                                            ...prev.technicalOpening
                                              .offersDetails,
                                            newTechOpenOffer,
                                          ],
                                        },
                                      }));
                                      setIsAddingTechOpenOffer(false);
                                    }}
                                    className={successTextButtonClass}
                                  >
                                    حفظ
                                  </button>
                                  <button
                                    onClick={() =>
                                      setIsAddingTechOpenOffer(false)
                                    }
                                    className={dangerTextButtonClass}
                                  >
                                    إلغاء
                                  </button>
                                </td>
                              </tr>
                            )}
                            {procedures.technicalOpening.offersDetails.map(
                              (o, idx) => (
                                <tr key={idx}>
                                  {editingTechOpenOfferIndex === idx ? (
                                    <>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={o.serial}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const details = [
                                                ...prev.technicalOpening
                                                  .offersDetails,
                                              ];
                                              details[idx] = {
                                                ...details[idx],
                                                serial: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalOpening: {
                                                  ...prev.technicalOpening,
                                                  offersDetails: details,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={o.code}
                                          readOnly
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <CompanySelect
                                          value={
                                            o.company
                                              ? {
                                                  label: o.company,
                                                  value: o.code || o.company,
                                                }
                                              : null
                                          }
                                          onChange={(val) => {
                                            const selectedComp = (
                                              companyOptions || []
                                            ).find(
                                              (c) =>
                                                c.value === val?.value ||
                                                c.companyName === val?.label,
                                            );
                                            setProcedures((prev) => {
                                              const details = [
                                                ...prev.technicalOpening
                                                  .offersDetails,
                                              ];
                                              details[idx] = {
                                                ...details[idx],
                                                company: val?.label || "",
                                                code:
                                                  selectedComp?.companyCode ||
                                                  val?.value ||
                                                  "",
                                                securityApproval:
                                                  selectedComp?.securityApprovalNumber ||
                                                  details[idx].securityApproval,
                                                approvalDate:
                                                  selectedComp?.securityApprovalDate ||
                                                  details[idx].approvalDate,
                                              };
                                              return {
                                                ...prev,
                                                technicalOpening: {
                                                  ...prev.technicalOpening,
                                                  offersDetails: details,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={o.offerType}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const details = [
                                                ...prev.technicalOpening
                                                  .offersDetails,
                                              ];
                                              details[idx] = {
                                                ...details[idx],
                                                offerType: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalOpening: {
                                                  ...prev.technicalOpening,
                                                  offersDetails: details,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={o.initialInsurance}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const details = [
                                                ...prev.technicalOpening
                                                  .offersDetails,
                                              ];
                                              details[idx] = {
                                                ...details[idx],
                                                initialInsurance: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalOpening: {
                                                  ...prev.technicalOpening,
                                                  offersDetails: details,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={o.securityApproval}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const details = [
                                                ...prev.technicalOpening
                                                  .offersDetails,
                                              ];
                                              details[idx] = {
                                                ...details[idx],
                                                securityApproval: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalOpening: {
                                                  ...prev.technicalOpening,
                                                  offersDetails: details,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          type="date"
                                          value={
                                            o.approvalDate
                                              ? formatMyDate(o.approvalDate)
                                              : ""
                                          }
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const details = [
                                                ...prev.technicalOpening
                                                  .offersDetails,
                                              ];
                                              details[idx] = {
                                                ...details[idx],
                                                approvalDate: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalOpening: {
                                                  ...prev.technicalOpening,
                                                  offersDetails: details,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={o.documentCount}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const details = [
                                                ...prev.technicalOpening
                                                  .offersDetails,
                                              ];
                                              details[idx] = {
                                                ...details[idx],
                                                documentCount: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalOpening: {
                                                  ...prev.technicalOpening,
                                                  offersDetails: details,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={o.documentType}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const details = [
                                                ...prev.technicalOpening
                                                  .offersDetails,
                                              ];
                                              details[idx] = {
                                                ...details[idx],
                                                documentType: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalOpening: {
                                                  ...prev.technicalOpening,
                                                  offersDetails: details,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <input
                                          type="checkbox"
                                          checked={o.isSatisfied}
                                          onChange={(e) => {
                                            const val = e.target.checked;
                                            setProcedures((prev) => {
                                              const details = [
                                                ...prev.technicalOpening
                                                  .offersDetails,
                                              ];
                                              details[idx] = {
                                                ...details[idx],
                                                isSatisfied: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalOpening: {
                                                  ...prev.technicalOpening,
                                                  offersDetails: details,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <button
                                          onClick={() =>
                                            setEditingTechOpenOfferIndex(-1)
                                          }
                                          className={successTextButtonClass}
                                        >
                                          حفظ
                                        </button>
                                        <button
                                          onClick={() =>
                                            setEditingTechOpenOfferIndex(-1)
                                          }
                                          className={dangerTextButtonClass}
                                        >
                                          إلغاء
                                        </button>
                                      </td>
                                    </>
                                  ) : (
                                    <>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {o.serial || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {o.code || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {o.company || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {o.offerType || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {o.initialInsurance || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {o.securityApproval || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {formatMyDate(o.approvalDate) || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {o.documentCount || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {o.documentType || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                        <input
                                          type="checkbox"
                                          checked={o.isSatisfied}
                                          readOnly
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                        <div className="flex justify-center gap-2">
                                          <button
                                            onClick={() =>
                                              setEditingTechOpenOfferIndex(idx)
                                            }
                                            className={actionTextButtonClass}
                                          >
                                            تعديل
                                          </button>
                                          <button
                                            onClick={() =>
                                              handleModalDelete(
                                                "techOpenOffer",
                                                idx,
                                              )
                                            }
                                            className={dangerTextButtonClass}
                                          >
                                            حذف
                                          </button>
                                        </div>
                                      </td>
                                    </>
                                  )}
                                </tr>
                              ),
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                    <div className="mt-4 flex justify-end">
                      <Button
                        onClick={saveAllProcedures}
                        disabled={isLoading}
                        className="bg-green-700 hover:bg-green-800 shadow-md"
                      >
                        {isLoading
                          ? "جاري الحفظ..."
                          : "حفظ بيانات الفتح الفني حفظ"}
                      </Button>
                    </div>
                  </div>
                )}

                {/* TAB 3: Tech Decision */}
                {activeTab === "technicalDecision" && (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
                    <div className="flex flex-col lg:flex-row gap-6">
                      {/* Print Buttons Sidebar */}
                      <div className="lg:w-56 shrink-0">
                        <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                          <h4 className="mb-2 border-b border-slate-200 pb-3 text-center text-sm font-black text-slate-900">
                            نماذج البت الفني
                          </h4>
                          {systemModels1.map((model) => (
                            <Button
                              key={model}
                              variant="outline"
                              className="w-full text-sm font-semibold justify-start text-right"
                              onClick={() => handleDynamicPrint(model)}
                            >
                              {model}
                            </Button>
                          ))}
                        </div>
                      </div>

                      <div className="flex-1 overflow-hidden">
                        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                          <h3 className="font-bold text-xl text-center lg:text-right">
                            أعضاء لجنة البت الفني
                          </h3>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="bg-primary-50/40"
                              onClick={() => {
                                const regMembers =
                                  selectedProject.financialRegistrationMembers ||
                                  [];
                                if (regMembers.length > 0) {
                                  setProcedures((prev) => ({
                                    ...prev,
                                    technicalDecision: {
                                      ...prev.technicalDecision,
                                      committeeMembers: regMembers.map((m) => ({
                                        rank: m.jobTitle || m.position || "",
                                        name: m.memberName || m.name || "",
                                        position:
                                          m.position || m.jobTitle || "",
                                        isSigned: false,
                                      })),
                                    },
                                  }));
                                  toast.success(
                                    "تم نسخ أعضاء اللجنة من تسجيل بيان المشروع",
                                  );
                                } else {
                                  toast.error(
                                    "لا يوجد أعضاء مسجلين في بيانات المشروع",
                                  );
                                }
                              }}
                            >
                              نسخ من تسجيل بيان المشروع
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setIsAddingTechDecMember(true);
                                setNewTechDecMember({
                                  rank: "",
                                  name: "",
                                  position: "",
                                  isSigned: false,
                                });
                              }}
                            >
                              + إضافة عضو للجنة
                            </Button>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className={`${tableClass} text-center`}>
                            <thead className={headClass}>
                              <tr>
                                <th className="w-24 border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  الرتبة
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  اسم العضو
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  الوظيفة
                                </th>
                                <th className="w-20 border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  توقيع
                                </th>
                                <th className="w-24 border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  الإجراءات
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {isAddingTechDecMember && (
                                <tr className="bg-blue-50/50">
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      value={newTechDecMember.rank}
                                      onChange={(e) =>
                                        setNewTechDecMember({
                                          ...newTechDecMember,
                                          rank: e.target.value,
                                        })
                                      }
                                      placeholder="الرتبة"
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      value={newTechDecMember.name}
                                      onChange={(e) =>
                                        setNewTechDecMember({
                                          ...newTechDecMember,
                                          name: e.target.value,
                                        })
                                      }
                                      placeholder="الاسم"
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      value={newTechDecMember.position}
                                      onChange={(e) =>
                                        setNewTechDecMember({
                                          ...newTechDecMember,
                                          position: e.target.value,
                                        })
                                      }
                                      placeholder="الوظيفة"
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                    <div className="flex justify-center">
                                      <input
                                        type="checkbox"
                                        checked={newTechDecMember.isSigned}
                                        onChange={(e) =>
                                          setNewTechDecMember({
                                            ...newTechDecMember,
                                            isSigned: e.target.checked,
                                          })
                                        }
                                      />
                                    </div>
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                    <div className="flex justify-center gap-2">
                                      <button
                                        onClick={() => {
                                          setProcedures((prev) => ({
                                            ...prev,
                                            technicalDecision: {
                                              ...prev.technicalDecision,
                                              committeeMembers: [
                                                ...prev.technicalDecision
                                                  .committeeMembers,
                                                newTechDecMember,
                                              ],
                                            },
                                          }));
                                          setIsAddingTechDecMember(false);
                                        }}
                                        className={successTextButtonClass}
                                      >
                                        حفظ
                                      </button>
                                      <button
                                        onClick={() =>
                                          setIsAddingTechDecMember(false)
                                        }
                                        className={dangerTextButtonClass}
                                      >
                                        إلغاء
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              )}
                              {procedures.technicalDecision.committeeMembers.map(
                                (m, idx) => (
                                  <tr key={idx}>
                                    {editingTechDecMemberIndex === idx ? (
                                      <>
                                        <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                          <Input
                                            size="sm"
                                            value={m.rank}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              setProcedures((prev) => {
                                                const members = [
                                                  ...prev.technicalDecision
                                                    .committeeMembers,
                                                ];
                                                members[idx] = {
                                                  ...members[idx],
                                                  rank: val,
                                                };
                                                return {
                                                  ...prev,
                                                  technicalDecision: {
                                                    ...prev.technicalDecision,
                                                    committeeMembers: members,
                                                  },
                                                };
                                              });
                                            }}
                                          />
                                        </td>
                                        <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                          <Input
                                            size="sm"
                                            value={m.name}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              setProcedures((prev) => {
                                                const members = [
                                                  ...prev.technicalDecision
                                                    .committeeMembers,
                                                ];
                                                members[idx] = {
                                                  ...members[idx],
                                                  name: val,
                                                };
                                                return {
                                                  ...prev,
                                                  technicalDecision: {
                                                    ...prev.technicalDecision,
                                                    committeeMembers: members,
                                                  },
                                                };
                                              });
                                            }}
                                          />
                                        </td>
                                        <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                          <Input
                                            size="sm"
                                            value={m.position}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              setProcedures((prev) => {
                                                const members = [
                                                  ...prev.technicalDecision
                                                    .committeeMembers,
                                                ];
                                                members[idx] = {
                                                  ...members[idx],
                                                  position: val,
                                                };
                                                return {
                                                  ...prev,
                                                  technicalDecision: {
                                                    ...prev.technicalDecision,
                                                    committeeMembers: members,
                                                  },
                                                };
                                              });
                                            }}
                                          />
                                        </td>
                                        <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                          <input
                                            type="checkbox"
                                            checked={m.isSigned}
                                            onChange={(e) => {
                                              const val = e.target.checked;
                                              setProcedures((prev) => {
                                                const members = [
                                                  ...prev.technicalDecision
                                                    .committeeMembers,
                                                ];
                                                members[idx] = {
                                                  ...members[idx],
                                                  isSigned: val,
                                                };
                                                return {
                                                  ...prev,
                                                  technicalDecision: {
                                                    ...prev.technicalDecision,
                                                    committeeMembers: members,
                                                  },
                                                };
                                              });
                                            }}
                                          />
                                        </td>
                                        <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                          <div className="flex justify-center gap-2">
                                            <button
                                              onClick={() =>
                                                setEditingTechDecMemberIndex(-1)
                                              }
                                              className={successTextButtonClass}
                                            >
                                              حفظ
                                            </button>
                                            <button
                                              onClick={() =>
                                                setEditingTechDecMemberIndex(-1)
                                              }
                                              className={dangerTextButtonClass}
                                            >
                                              إلغاء
                                            </button>
                                          </div>
                                        </td>
                                      </>
                                    ) : (
                                      <>
                                        <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                          {m.rank || "-"}
                                        </td>
                                        <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                          {m.name || "-"}
                                        </td>
                                        <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                          {m.position || "-"}
                                        </td>
                                        <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                          <div className="flex justify-center">
                                            <input
                                              type="checkbox"
                                              checked={m.isSigned}
                                              readOnly
                                            />
                                          </div>
                                        </td>
                                        <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                          <div className="flex justify-center gap-2">
                                            <button
                                              onClick={() =>
                                                setEditingTechDecMemberIndex(
                                                  idx,
                                                )
                                              }
                                              className={actionTextButtonClass}
                                            >
                                              تعديل
                                            </button>
                                            <button
                                              onClick={() =>
                                                handleModalDelete(
                                                  "techDecMember",
                                                  idx,
                                                )
                                              }
                                              className={dangerTextButtonClass}
                                            >
                                              حذف
                                            </button>
                                          </div>
                                        </td>
                                      </>
                                    )}
                                  </tr>
                                ),
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-start gap-4 mb-4">
                      <Button
                        variant="outline"
                        size="sm"
                        className="bg-primary-50/40"
                        onClick={() => {
                          const nominated =
                            selectedProject.nominatedCompanies || [];
                          if (nominated.length > 0) {
                            setProcedures((prev) => ({
                              ...prev,
                              technicalDecision: {
                                ...prev.technicalDecision,
                                companiesDecisions: nominated.map((c, idx) => ({
                                  serial: (idx + 1).toString(),
                                  companyCode:
                                    typeof c.company === "object"
                                      ? c.company.companyCode
                                      : "",
                                  companyName:
                                    c.companyName ||
                                    (typeof c.company === "object"
                                      ? c.company.companyName
                                      : ""),
                                  offerType: "عرض اساسي",
                                  committeeDecision: "",
                                  decisionDate: null,
                                  decisionReason: "",
                                  decisionItems: [],
                                })),
                              },
                            }));
                            toast.success("تم جلب الشركات المرشحة");
                          } else {
                            toast.error("لا توجد شركات مرشحة لهذا المشروع");
                          }
                        }}
                      >
                        جلب الشركات المرشحة للبت
                      </Button>
                    </div>

                    {/* Company Decisions Table */}
                    <div>
                      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <h3 className="font-black text-slate-900">
                          قرارات البت للشركات
                        </h3>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setIsAddingTechDecCompany(true);
                            setNewTechDecCompany({
                              companyCode: "",
                              serial: "",
                              companyName: "",
                              offerType: "عرض اساسي",
                              committeeDecision: "",
                              decisionDate: "",
                              decisionReason: "",
                              decisionItems: [],
                            });
                          }}
                        >
                          + إضافة قرار لشركة
                        </Button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className={`${tableClass} text-center`}>
                          <thead className={headClass}>
                            <tr>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                كود الشركة
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                اسم الشركة
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                نوع العرض
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                قرار اللجنة
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                تاريخ البت
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                القرار التفصيلي
                              </th>
                              <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                الإجراءات
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {isAddingTechDecCompany && (
                              <tr className="bg-primary-50/40">
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    value={newTechDecCompany.companyCode}
                                    readOnly
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <CompanySelect
                                    value={
                                      newTechDecCompany.companyName
                                        ? {
                                            label:
                                              newTechDecCompany.companyName,
                                            value:
                                              newTechDecCompany.companyCode ||
                                              newTechDecCompany.companyName,
                                          }
                                        : null
                                    }
                                    onChange={(val) => {
                                      const selectedComp = (
                                        companyOptions || []
                                      ).find(
                                        (c) =>
                                          c.value === val?.value ||
                                          c.companyName === val?.label,
                                      );
                                      setNewTechDecCompany({
                                        ...newTechDecCompany,
                                        companyName: val?.label || "",
                                        companyCode:
                                          selectedComp?.companyCode ||
                                          val?.value ||
                                          "",
                                      });
                                    }}
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    value={newTechDecCompany.offerType}
                                    onChange={(e) =>
                                      setNewTechDecCompany({
                                        ...newTechDecCompany,
                                        offerType: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <select
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
                                    value={newTechDecCompany.committeeDecision}
                                    onChange={(e) =>
                                      setNewTechDecCompany({
                                        ...newTechDecCompany,
                                        committeeDecision: e.target.value,
                                      })
                                    }
                                  >
                                    <option value="">-- اختر --</option>
                                    <option value="مقبول">مقبول</option>
                                    <option value="مرفوض">مرفوض</option>
                                    <option value="تحت الدراسة">
                                      تحت الدراسة
                                    </option>
                                  </select>
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    type="date"
                                    value={newTechDecCompany.decisionDate}
                                    onChange={(e) =>
                                      setNewTechDecCompany({
                                        ...newTechDecCompany,
                                        decisionDate: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <Input
                                    size="sm"
                                    value={newTechDecCompany.decisionReason}
                                    onChange={(e) =>
                                      setNewTechDecCompany({
                                        ...newTechDecCompany,
                                        decisionReason: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  <div className="flex justify-center gap-2">
                                    <button
                                      onClick={() => {
                                        setProcedures((prev) => ({
                                          ...prev,
                                          technicalDecision: {
                                            ...prev.technicalDecision,
                                            companiesDecisions: [
                                              ...prev.technicalDecision
                                                .companiesDecisions,
                                              newTechDecCompany,
                                            ],
                                          },
                                        }));
                                        setIsAddingTechDecCompany(false);
                                      }}
                                      className={successTextButtonClass}
                                    >
                                      حفظ
                                    </button>
                                    <button
                                      onClick={() =>
                                        setIsAddingTechDecCompany(false)
                                      }
                                      className={dangerTextButtonClass}
                                    >
                                      إلغاء
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )}
                            {procedures.technicalDecision.companiesDecisions.map(
                              (c, idx) => (
                                <tr
                                  key={idx}
                                  className={`hover:bg-gray-50 cursor-pointer ${selectedCompanyDecisionIndex === idx ? "bg-blue-50" : ""}`}
                                  onClick={() =>
                                    setSelectedCompanyDecisionIndex(idx)
                                  }
                                >
                                  {editingTechDecCompanyIndex === idx ? (
                                    <>
                                      <td
                                        className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <Input
                                          size="sm"
                                          value={c.companyCode}
                                          readOnly
                                        />
                                      </td>
                                      <td
                                        className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <CompanySelect
                                          value={
                                            c.companyName
                                              ? {
                                                  label: c.companyName,
                                                  value:
                                                    c.companyCode ||
                                                    c.companyName,
                                                }
                                              : null
                                          }
                                          onChange={(val) => {
                                            const selectedComp = (
                                              companyOptions || []
                                            ).find(
                                              (c) =>
                                                c.value === val?.value ||
                                                c.companyName === val?.label,
                                            );
                                            setProcedures((prev) => {
                                              const decisions = [
                                                ...prev.technicalDecision
                                                  .companiesDecisions,
                                              ];
                                              decisions[idx] = {
                                                ...decisions[idx],
                                                companyName: val?.label || "",
                                                companyCode:
                                                  selectedComp?.companyCode ||
                                                  val?.value ||
                                                  "",
                                              };
                                              return {
                                                ...prev,
                                                technicalDecision: {
                                                  ...prev.technicalDecision,
                                                  companiesDecisions: decisions,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td
                                        className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <Input
                                          size="sm"
                                          value={c.offerType}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const decisions = [
                                                ...prev.technicalDecision
                                                  .companiesDecisions,
                                              ];
                                              decisions[idx] = {
                                                ...decisions[idx],
                                                offerType: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalDecision: {
                                                  ...prev.technicalDecision,
                                                  companiesDecisions: decisions,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td
                                        className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <select
                                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
                                          value={c.committeeDecision}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const decisions = [
                                                ...prev.technicalDecision
                                                  .companiesDecisions,
                                              ];
                                              decisions[idx] = {
                                                ...decisions[idx],
                                                committeeDecision: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalDecision: {
                                                  ...prev.technicalDecision,
                                                  companiesDecisions: decisions,
                                                },
                                              };
                                            });
                                          }}
                                        >
                                          <option value="">-- اختر --</option>
                                          <option value="مقبول">مقبول</option>
                                          <option value="مرفوض">مرفوض</option>
                                          <option value="تحت الدراسة">
                                            تحت الدراسة
                                          </option>
                                        </select>
                                      </td>
                                      <td
                                        className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <Input
                                          size="sm"
                                          type="date"
                                          value={
                                            c.decisionDate
                                              ? formatMyDate(c.decisionDate)
                                              : ""
                                          }
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const decisions = [
                                                ...prev.technicalDecision
                                                  .companiesDecisions,
                                              ];
                                              decisions[idx] = {
                                                ...decisions[idx],
                                                decisionDate: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalDecision: {
                                                  ...prev.technicalDecision,
                                                  companiesDecisions: decisions,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td
                                        className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <Input
                                          size="sm"
                                          value={c.decisionReason || c.decision}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const decisions = [
                                                ...prev.technicalDecision
                                                  .companiesDecisions,
                                              ];
                                              decisions[idx] = {
                                                ...decisions[idx],
                                                decisionReason: val,
                                                decision: val,
                                              };
                                              return {
                                                ...prev,
                                                technicalDecision: {
                                                  ...prev.technicalDecision,
                                                  companiesDecisions: decisions,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td
                                        className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <div className="flex justify-center gap-2">
                                          <button
                                            onClick={() =>
                                              setEditingTechDecCompanyIndex(-1)
                                            }
                                            className={successTextButtonClass}
                                          >
                                            حفظ
                                          </button>
                                          <button
                                            onClick={() =>
                                              setEditingTechDecCompanyIndex(-1)
                                            }
                                            className={dangerTextButtonClass}
                                          >
                                            إلغاء
                                          </button>
                                        </div>
                                      </td>
                                    </>
                                  ) : (
                                    <>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {c.companyCode || "-"}
                                      </td>
                                      <td className="border px-2 py-1 font-semibold">
                                        {c.companyName || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {c.offerType || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {c.committeeDecision || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {formatMyDate(c.decisionDate) || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {c.decisionReason || c.decision || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                        <div className="flex justify-center gap-2">
                                          <button
                                            onClick={() =>
                                              setEditingTechDecCompanyIndex(idx)
                                            }
                                            className={actionTextButtonClass}
                                          >
                                            تعديل
                                          </button>
                                          <button
                                            onClick={() =>
                                              handleModalDelete(
                                                "techDecCompany",
                                                idx,
                                              )
                                            }
                                            className={dangerTextButtonClass}
                                          >
                                            حذف
                                          </button>
                                        </div>
                                      </td>
                                    </>
                                  )}
                                </tr>
                              ),
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Items Breakdown Table */}
                    {selectedCompanyDecisionIndex >= 0 && (
                      <div className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 pt-6">
                        <div className="flex justify-between items-center">
                          <h3 className="font-black text-slate-900">
                            تفصيل بنود اللجنة للشركة -{" "}
                            <span>
                              {
                                procedures.technicalDecision.companiesDecisions[
                                  selectedCompanyDecisionIndex
                                ].companyName
                              }
                            </span>
                          </h3>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setIsAddingTechDecItem(true);
                              setNewTechDecItem({
                                itemName: "",
                                companyItemName: "",
                                committeeDecision: "",
                                reason: "",
                              });
                            }}
                          >
                            + إضافة صنف للقرار
                          </Button>
                        </div>
                        <div className="overflow-x-auto">
                          <table className={`${tableClass} text-center`}>
                            <thead className={headClass}>
                              <tr>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  الصنف
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  اسم صنف الشركة في العرض
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  قرار اللجنة
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  أسباب القرار
                                </th>
                                <th className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                  الإجراءات
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {isAddingTechDecItem && (
                                <tr className="bg-primary-50/40">
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      value={newTechDecItem.itemName}
                                      onChange={(e) =>
                                        setNewTechDecItem({
                                          ...newTechDecItem,
                                          itemName: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      value={newTechDecItem.companyItemName}
                                      onChange={(e) =>
                                        setNewTechDecItem({
                                          ...newTechDecItem,
                                          companyItemName: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <select
                                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
                                      value={newTechDecItem.committeeDecision}
                                      onChange={(e) =>
                                        setNewTechDecItem({
                                          ...newTechDecItem,
                                          committeeDecision: e.target.value,
                                        })
                                      }
                                    >
                                      <option value="">-- اختر --</option>
                                      <option value="مقبول">مقبول</option>
                                      <option value="مرفوض">مرفوض</option>
                                      <option value="تحت الدراسة">
                                        تحت الدراسة
                                      </option>
                                    </select>
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <Input
                                      size="sm"
                                      value={newTechDecItem.reason}
                                      onChange={(e) =>
                                        setNewTechDecItem({
                                          ...newTechDecItem,
                                          reason: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                    <div className="flex justify-center gap-2">
                                      <button
                                        onClick={() => {
                                          setProcedures((prev) => {
                                            const decisions = [
                                              ...prev.technicalDecision
                                                .companiesDecisions,
                                            ];
                                            const items = [
                                              ...(decisions[
                                                selectedCompanyDecisionIndex
                                              ].decisionItems || []),
                                              newTechDecItem,
                                            ];
                                            decisions[
                                              selectedCompanyDecisionIndex
                                            ] = {
                                              ...decisions[
                                                selectedCompanyDecisionIndex
                                              ],
                                              decisionItems: items,
                                            };
                                            return {
                                              ...prev,
                                              technicalDecision: {
                                                ...prev.technicalDecision,
                                                companiesDecisions: decisions,
                                              },
                                            };
                                          });
                                          setIsAddingTechDecItem(false);
                                        }}
                                        className={successTextButtonClass}
                                      >
                                        حفظ
                                      </button>
                                      <button
                                        onClick={() =>
                                          setIsAddingTechDecItem(false)
                                        }
                                        className={dangerTextButtonClass}
                                      >
                                        إلغاء
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              )}
                              {(
                                procedures.technicalDecision.companiesDecisions[
                                  selectedCompanyDecisionIndex
                                ].decisionItems || []
                              ).map((item, iidx) => (
                                <tr key={iidx} className="hover:bg-gray-50">
                                  {editingTechDecItemIndex === iidx ? (
                                    <>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={item.itemName}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const decisions = [
                                                ...prev.technicalDecision
                                                  .companiesDecisions,
                                              ];
                                              const items = [
                                                ...decisions[
                                                  selectedCompanyDecisionIndex
                                                ].decisionItems,
                                              ];
                                              items[iidx] = {
                                                ...items[iidx],
                                                itemName: val,
                                              };
                                              decisions[
                                                selectedCompanyDecisionIndex
                                              ] = {
                                                ...decisions[
                                                  selectedCompanyDecisionIndex
                                                ],
                                                decisionItems: items,
                                              };
                                              return {
                                                ...prev,
                                                technicalDecision: {
                                                  ...prev.technicalDecision,
                                                  companiesDecisions: decisions,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={item.companyItemName}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const decisions = [
                                                ...prev.technicalDecision
                                                  .companiesDecisions,
                                              ];
                                              const items = [
                                                ...decisions[
                                                  selectedCompanyDecisionIndex
                                                ].decisionItems,
                                              ];
                                              items[iidx] = {
                                                ...items[iidx],
                                                companyItemName: val,
                                              };
                                              decisions[
                                                selectedCompanyDecisionIndex
                                              ] = {
                                                ...decisions[
                                                  selectedCompanyDecisionIndex
                                                ],
                                                decisionItems: items,
                                              };
                                              return {
                                                ...prev,
                                                technicalDecision: {
                                                  ...prev.technicalDecision,
                                                  companiesDecisions: decisions,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <select
                                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
                                          value={item.committeeDecision}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const decisions = [
                                                ...prev.technicalDecision
                                                  .companiesDecisions,
                                              ];
                                              const items = [
                                                ...decisions[
                                                  selectedCompanyDecisionIndex
                                                ].decisionItems,
                                              ];
                                              items[iidx] = {
                                                ...items[iidx],
                                                committeeDecision: val,
                                              };
                                              decisions[
                                                selectedCompanyDecisionIndex
                                              ] = {
                                                ...decisions[
                                                  selectedCompanyDecisionIndex
                                                ],
                                                decisionItems: items,
                                              };
                                              return {
                                                ...prev,
                                                technicalDecision: {
                                                  ...prev.technicalDecision,
                                                  companiesDecisions: decisions,
                                                },
                                              };
                                            });
                                          }}
                                        >
                                          <option value="">-- اختر --</option>
                                          <option value="مقبول">مقبول</option>
                                          <option value="مرفوض">مرفوض</option>
                                          <option value="تحت الدراسة">
                                            تحت الدراسة
                                          </option>
                                        </select>
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        <Input
                                          size="sm"
                                          value={item.reason}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setProcedures((prev) => {
                                              const decisions = [
                                                ...prev.technicalDecision
                                                  .companiesDecisions,
                                              ];
                                              const items = [
                                                ...decisions[
                                                  selectedCompanyDecisionIndex
                                                ].decisionItems,
                                              ];
                                              items[iidx] = {
                                                ...items[iidx],
                                                reason: val,
                                              };
                                              decisions[
                                                selectedCompanyDecisionIndex
                                              ] = {
                                                ...decisions[
                                                  selectedCompanyDecisionIndex
                                                ],
                                                decisionItems: items,
                                              };
                                              return {
                                                ...prev,
                                                technicalDecision: {
                                                  ...prev.technicalDecision,
                                                  companiesDecisions: decisions,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                        <div className="flex justify-center gap-2">
                                          <button
                                            onClick={() =>
                                              setEditingTechDecItemIndex(-1)
                                            }
                                            className={successTextButtonClass}
                                          >
                                            حفظ
                                          </button>
                                          <button
                                            onClick={() =>
                                              setEditingTechDecItemIndex(-1)
                                            }
                                            className={dangerTextButtonClass}
                                          >
                                            إلغاء
                                          </button>
                                        </div>
                                      </td>
                                    </>
                                  ) : (
                                    <>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {item.itemName || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {item.companyItemName || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                        {item.committeeDecision || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 align-middle text-slate-700">
                                        {item.reason || "-"}
                                      </td>
                                      <td className="border-b border-slate-100 px-3 py-3 text-center align-middle text-slate-700">
                                        <div className="flex justify-center gap-2">
                                          <button
                                            onClick={() =>
                                              setEditingTechDecItemIndex(iidx)
                                            }
                                            className={actionTextButtonClass}
                                          >
                                            تعديل
                                          </button>
                                          <button
                                            onClick={() =>
                                              handleTechDecItemDelete(iidx)
                                            }
                                            className={dangerTextButtonClass}
                                          >
                                            حذف
                                          </button>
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
                    <div className="mt-4 flex justify-end">
                      <Button
                        onClick={saveAllProcedures}
                        disabled={isLoading}
                        className="bg-indigo-700 hover:bg-indigo-800 shadow-md"
                      >
                        {isLoading ? "جاري الحفظ..." : "حفظ بيانات البت الفني"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </>
        ) : (
          <Card className={`${panelClass} p-10 text-center sm:p-16`}>
            <div className="mx-auto max-w-xl">
              <p className="text-lg font-black text-slate-900">
                ابدأ باختيار مصدر
              </p>
              <p className="mt-2 text-sm leading-7 text-slate-500">
                الرجاء اختيار مشروع أو أمر توريد من القائمة أعلاه لعرض إجراءات
                المشتريات داخل واجهة منظمة.
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
