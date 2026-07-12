import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import Modal from "../../ui/Modal/Modal";
import useEntitySearch, { mapEntityToFields } from "../PublishingOffice/useEntitySearch";
import { getProcurementProcedures, updateProcurementProcedures } from "../../../api/procurementProceduresAPI";
import * as contractsOfficeAPI from "../../../api/contractsOfficeAPI";
import { useLocation, useSearchParams } from "react-router-dom";
import { getOwnerEntity, createOwnerEntity } from "../../../api/ownerEntityApi";
import { TaskOfficeNav, hasTaskOfficeContext, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";
import {
  getSharedCommitteeMembers,
  syncFinancialProcedureCommittee,
  toContractsFinancialCommitteeMembers,
} from "../../../utils/committeeMembers";


const tabs = [
  { id: "offers", label: "عروض الشركات" }, // Shared / read-only conceptually, but we can edit
  { id: "financialOpening", label: "اجراءات الفتح المالي" },
  { id: "financialDecision", label: "اجراءات البت المالي" },
];

export default function FinancialActions() {
  const location = useLocation();
  const isContractsOffice = location.pathname.startsWith("/contracts-office");
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();
  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeTab, setActiveTab] = useState("offers");
  const [isLoading, setIsLoading] = useState(false);
  const [publicationId, setPublicationId] = useState(null);
  const [nominatedCompanies, setNominatedCompanies] = useState([]);
  const [technicalOfferDetails, setTechnicalOfferDetails] = useState([]);
  const [technicalAwardDecisions, setTechnicalAwardDecisions] = useState([]);


  const [searchParams] = useSearchParams();

  // Main data payload matching backend schema
  const [procedures, setProcedures] = useState({
    offers: [],
    financialOpening: { committeeMembers: [], extraDetails: [] },
    financialDecision: { committeeMembers: [], mainDecisions: [] }
  });

  const [selectedFinOpenCompanyIdx, setSelectedFinOpenCompanyIdx] = useState(-1);
  const [selectedFinDecCompanyIdx, setSelectedFinDecCompanyIdx] = useState(-1);

  // Inline editing for Financial Opening Committee
  const [editingFinOpenMemberIdx, setEditingFinOpenMemberIdx] = useState(-1);
  const [tempFinOpenMember, setTempFinOpenMember] = useState(null);
  const [isAddingFinOpenMember, setIsAddingFinOpenMember] = useState(false);

  // Inline editing for Financial Decision Committee
  const [editingFinDecMemberIdx, setEditingFinDecMemberIdx] = useState(-1);
  const [tempFinDecMember, setTempFinDecMember] = useState(null);
  const [isAddingFinDecMember, setIsAddingFinDecMember] = useState(false);

  // Offers Items Logic
  const [selectedOfferIdx, setSelectedOfferIdx] = useState(-1);
  const [editingOfferItemIdx, setEditingOfferItemIdx] = useState(-1);
  const [tempOfferItem, setTempOfferItem] = useState(null);
  const [isAddingOfferItem, setIsAddingOfferItem] = useState(false);

  const fetchProcedures = async (projectCode, pubId = publicationId) => {
    setIsLoading(true);
    try {
      if (isContractsOffice) {
        if (!pubId) {
          setIsLoading(false);
          return;
        }
        const result = await contractsOfficeAPI.getContractsOfficeById(pubId);
        const doc = result?.data || result;
        const noms = doc.nominatedCompanies || [];
        setNominatedCompanies(noms);
        setTechnicalOfferDetails(doc.technicalOfferDetails || []);
        setTechnicalAwardDecisions(doc.awardDecisionsForCompanies || []);

        const initialOffers = doc.technicalAwardOffers || [];
        const existingNoms = new Set(initialOffers.map(o => (o.company?._id || o.company)));
        const missingNoms = noms.filter(n => !existingNoms.has(n.company?._id || n.company)).map(n => ({
          company: n.company?._id || n.company,
          companyName: n.companyName || n.company?.companyName || n.company?.name || "",
          offerNumber: "",
          offerType: "عرض اساسي",
          offerDate: null,
          offerEndDate: null,
          order: ""
        }));
        const sharedCommitteeMembers = getSharedCommitteeMembers(
          doc.financialOpeningCommitteeMembers,
          doc.financialAwardCommitteeMembers,
        );

        setProcedures({
          offers: [...initialOffers, ...missingNoms].map(o => {
            const companyObj = noms.find(n => (n.company?._id || n.company) === (o.company?._id || o.company));
            return {
              ...o,
              company: o.company?._id || o.company,
              companyName: o.companyName || companyObj?.companyName || companyObj?.company?.companyName || companyObj?.company?.name || ""
            };
          }),
          financialOpening: {
            committeeMembers: toContractsFinancialCommitteeMembers(
              sharedCommitteeMembers,
              doc.financialOpeningCommitteeMembers || [],
            ),
            extraDetails: doc.financialOpeningProcedures || []
          },
          financialDecision: {
            committeeMembers: toContractsFinancialCommitteeMembers(
              sharedCommitteeMembers,
              doc.financialAwardCommitteeMembers || [],
            ),
            mainDecisions: doc.financialAwardProcedures || []
          }
        });
        // Merge saved project details into selectedProject for Contracts Office
        setSelectedProject(prev => {
          const rawEstimatedCost = doc.estimatedCost ?? prev?.estimatedCost;
          const flattenedEstimatedCost = (rawEstimatedCost && typeof rawEstimatedCost === 'object') ? rawEstimatedCost.value : rawEstimatedCost;

          return {
            ...prev,
            projectName: doc.projectName || prev?.projectName,
            requestingEntity: doc.requestingEntity?._id || doc.requestingEntity || prev?.requestingEntity,
            requestingEntityName: doc.requestingEntity?.name || doc.requestingEntityName || prev?.requestingEntityName,
            procurementMethod: doc.publicationAndContractMethod || prev?.procurementMethod,
            estimatedCost: flattenedEstimatedCost,
            projectCode: doc.projectCode || prev?.projectCode,
            fiscalYear: doc.fiscalYear || prev?.fiscalYear,
            projectTypeCode: doc.projectTypeCode || prev?.projectTypeCode,
            cardReceiptDate: doc.cardReceiptDate ? doc.cardReceiptDate.slice(0, 10) : prev?.cardReceiptDate,
            issueDate: doc.issueDate ? doc.issueDate.slice(0, 10) : prev?.issueDate,
            actualStartDate: doc.actualStartDate ? doc.actualStartDate.slice(0, 10) : prev?.actualStartDate,
            actualEndDate: doc.actualEndDate ? doc.actualEndDate.slice(0, 10) : prev?.actualEndDate,
            publicationDate: doc.publicationDate ? doc.publicationDate.slice(0, 10) : prev?.publicationDate,
            actualOpeningDate: doc.actualOpeningDate ? doc.actualOpeningDate.slice(0, 10) : prev?.actualOpeningDate,
            financialDecisionDate: doc.financialDecisionDate ? doc.financialDecisionDate.slice(0, 10) : prev?.financialDecisionDate,
            bonusPercentage: doc.bonusPercentage || prev?.bonusPercentage,
            memoNumberFinanceBranch: doc.memoNumberFinanceBranch || prev?.memoNumberFinanceBranch,
            responsibleEmployee: doc.responsibleEmployee || prev?.responsibleEmployee,
            beneficiaryEntity: doc.beneficiaryEntity || prev?.beneficiaryEntity,
            mainProject: doc.mainProject?._id || doc.mainProject || prev?.mainProject,
            branchCode: doc.branchCode || prev?.branchCode,
            branchName: doc.branchName || prev?.branchName,
            committeeType: doc.committeeType || prev?.committeeType,
            committeeDate: doc.committeeDate ? doc.committeeDate.slice(0, 10) : prev?.committeeDate,
            committeeDay: doc.committeeDay || prev?.committeeDay,
            committeeStatement: doc.committeeStatement || prev?.committeeStatement,
          };
        });
      } else {
        const res = await getProcurementProcedures(projectCode);
        if (res.data?.data) {
          const doc = res.data.data;
          setProcedures(syncFinancialProcedureCommittee({
            offers: (doc.offers || []).map(o => ({
              ...o,
              companyName: o.companyName || o.company?.companyName || o.company?.name || ""
            })),
            financialOpening: doc.financialOpening || { committeeMembers: [], extraDetails: [] },
            financialDecision: doc.financialDecision || { committeeMembers: [], mainDecisions: [] }
          }));
          // Merge saved project details into selectedProject
          setSelectedProject(prev => {
            const rawEstimatedCost = doc.estimatedCost ?? prev?.estimatedCost;
            const flattenedEstimatedCost = (rawEstimatedCost && typeof rawEstimatedCost === 'object') ? rawEstimatedCost.value : rawEstimatedCost;

            return {
              ...prev,
              projectName: doc.projectName || prev?.projectName,
              requestingEntity: doc.requestingEntity?._id || doc.requestingEntity || prev?.requestingEntity,
              requestingEntityName: doc.requestingEntity?.name || doc.requestingEntityName || prev?.requestingEntityName,
              procurementMethod: doc.publicationAndContractMethod || prev?.procurementMethod,
              estimatedCost: flattenedEstimatedCost,
              projectCode: doc.projectCode || prev?.projectCode,
              fiscalYear: doc.fiscalYear || prev?.fiscalYear,
              projectTypeCode: doc.projectTypeCode || prev?.projectTypeCode,
              branchCode: doc.branchCode || prev?.branchCode,
              branchName: doc.branchName || prev?.branchName,
              committeeType: doc.committeeType || prev?.committeeType,
              committeeDate: doc.committeeDate ? doc.committeeDate.slice(0, 10) : prev?.committeeDate,
              committeeDay: doc.committeeDay || prev?.committeeDay,
              committeeStatement: doc.committeeStatement || prev?.committeeStatement,
            };
          });
        }
      }
    } catch (error) {
      toast.error("فشل تحميل البيانات");
    } finally {
      setIsLoading(false);
    }
  };

  const saveAllProcedures = async () => {
    if (!selectedProject?.projectCode && !selectedProject?.code) return;
    try {
      const projectCode = selectedProject.projectCode || selectedProject.code || selectedProject.contractNumber;
      if (isContractsOffice) {
        const sharedCommitteeMembers = getSharedCommitteeMembers(
          procedures.financialOpening?.committeeMembers,
          procedures.financialDecision?.committeeMembers,
        );
        const financialCommitteeMembers = toContractsFinancialCommitteeMembers(
          sharedCommitteeMembers,
          procedures.financialOpening?.committeeMembers || procedures.financialDecision?.committeeMembers || [],
        );
        const payload = {
          projectName: selectedProject.projectName,
          projectCode: selectedProject.projectCode,
          requestingEntity: selectedProject.requestingEntity?._id || selectedProject.requestingEntity || null,
          estimatedCost: selectedProject.estimatedCost,
          publicationAndContractMethod: selectedProject.procurementMethod || selectedProject.publicationAndContractMethod,
          fiscalYear: selectedProject.fiscalYear,
          projectTypeCode: selectedProject.projectTypeCode,
          cardReceiptDate: selectedProject.cardReceiptDate,
          issueDate: selectedProject.issueDate,
          actualStartDate: selectedProject.actualStartDate,
          actualEndDate: selectedProject.actualEndDate,
          publicationDate: selectedProject.publicationDate,
          actualOpeningDate: selectedProject.actualOpeningDate,
          financialDecisionDate: selectedProject.financialDecisionDate,
          bonusPercentage: selectedProject.bonusPercentage,
          memoNumberFinanceBranch: selectedProject.memoNumberFinanceBranch,
          responsibleEmployee: selectedProject.responsibleEmployee,
          beneficiaryEntity: selectedProject.beneficiaryEntity,
          mainProject: selectedProject.mainProject?._id || selectedProject.mainProject || null,
          technicalAwardOffers: procedures.offers,
          financialOpeningCommitteeMembers: financialCommitteeMembers,
          financialOpeningProcedures: procedures.financialOpening.extraDetails,
          financialAwardCommitteeMembers: financialCommitteeMembers,
          financialAwardProcedures: procedures.financialDecision.mainDecisions,
          branchCode: selectedProject.branchCode,
          branchName: selectedProject.branchName,
          committeeType: selectedProject.committeeType,
          committeeDate: selectedProject.committeeDate,
          committeeDay: selectedProject.committeeDay,
          committeeStatement: selectedProject.committeeStatement,
        };
        setProcedures((prev) => ({
          ...prev,
          financialOpening: {
            ...prev.financialOpening,
            committeeMembers: financialCommitteeMembers,
          },
          financialDecision: {
            ...prev.financialDecision,
            committeeMembers: financialCommitteeMembers,
          },
        }));
        await contractsOfficeAPI.updateContractsOffice(publicationId, payload);
      } else {
        const syncedProcedures = syncFinancialProcedureCommittee(procedures);
        setProcedures(syncedProcedures);
        await updateProcurementProcedures({ 
          ...syncedProcedures,
          projectCode,
          projectName: selectedProject.projectName,
          requestingEntity: selectedProject.requestingEntity?._id || selectedProject.requestingEntity || null,
          estimatedCost: selectedProject.estimatedCost,
          publicationAndContractMethod: selectedProject.procurementMethod,
        });
      }
      toast.success("تم الحفظ بنجاح");
      await fetchProcedures(projectCode, publicationId);
    } catch (err) {
      toast.error("فشل الحفظ");
    }
  };

  const syncNominatedCompanies = () => {
    if (!nominatedCompanies.length) {
      toast.error("لا توجد شركات مرشحة لهذا المشروع");
      return;
    }
    const currentOffers = procedures.offers || [];
    const existingCompanyIds = new Set(currentOffers.map(o => o.company?._id || o.company));
    
    const toAdd = nominatedCompanies
      .filter(c => !existingCompanyIds.has(c.company?._id || c.company))
      .map(c => ({
        company: c.company?._id || c.company,
        companyName: c.companyName || c.company?.companyName || c.company?.name || "",
        offerNumber: "",
        offerType: "عرض اساسي",
        offerDate: null,
        offerEndDate: null,
        order: ""
      }));

    if (toAdd.length === 0) {
      toast.error("جميع الشركات المرشحة مضافة بالفعل");
      return;
    }

    setProcedures(prev => ({
      ...prev,
      offers: [...prev.offers, ...toAdd]
    }));
    toast.success(`تمت إضافة ${toAdd.length} شركات من الترشيحات`);
  };

  // Inline editing state for Offers
  const [editingOfferIdx, setEditingOfferIdx] = useState(-1);
  const [tempOffer, setTempOffer] = useState(null);

  const startAddOffer = () => {
    const newOffer = { 
      company: "", 
      companyName: "", 
      offerNumber: "", 
      offerType: "عرض اساسي", 
      offerDate: "",
      offerEndDate: "",
      order: ""
    };
    const newList = [...procedures.offers, newOffer];
    setProcedures({ ...procedures, offers: newList });
    setEditingOfferIdx(newList.length - 1);
    setTempOffer(newOffer);
  };

  const startEditOffer = (idx, offer) => {
    setEditingOfferIdx(idx);
    setTempOffer({ ...offer });
  };

  const saveOffer = (idx) => {
    const newList = [...procedures.offers];
    newList[idx] = tempOffer;
    setProcedures({ ...procedures, offers: newList });
    setEditingOfferIdx(-1);
    setTempOffer(null);
  };

  const cancelOfferEdit = (idx) => {
    const offer = procedures.offers[idx];
    if (!offer.companyName && !offer.offerNumber) {
      const newList = [...procedures.offers];
      newList.splice(idx, 1);
      setProcedures({ ...procedures, offers: newList });
    }
    setEditingOfferIdx(-1);
    setTempOffer(null);
  };

  const handleOfferDelete = (idx) => {
    if (!window.confirm("هل تريد الحذف بالتأكيد؟")) return;
    const newList = [...procedures.offers];
    newList.splice(idx, 1);
    setProcedures({ ...procedures, offers: newList });
    if (selectedOfferIdx === idx) setSelectedOfferIdx(-1);
  };

  // Offer Items Handlers
  const startAddOfferItem = () => {
    const newItem = { 
      itemCode: "", 
      itemName: "", 
      unit: "", 
      quantity: "", 
      specifications: "",
      estimatedPrice: "",
      unitPrice: "",
      discount: "",
      afterDiscount: "",
      total: "",
      itemNumber: ""
    };
    setIsAddingOfferItem(true);
    setEditingOfferItemIdx(-1);
    setTempOfferItem(newItem);
  };

  const startEditOfferItem = (idx, item) => {
    setEditingOfferItemIdx(idx);
    setIsAddingOfferItem(false);
    setTempOfferItem({ ...item });
  };

  const saveOfferItem = (idx) => {
    const nextOffers = [...procedures.offers];
    const nextItems = [...(nextOffers[selectedOfferIdx].items || [])];
    
    if (idx === -1) nextItems.push(tempOfferItem);
    else nextItems[idx] = tempOfferItem;
    
    nextOffers[selectedOfferIdx] = { ...nextOffers[selectedOfferIdx], items: nextItems };
    
    setProcedures(prev => ({
      ...prev,
      offers: nextOffers
    }));
    setEditingOfferItemIdx(-1);
    setIsAddingOfferItem(false);
    setTempOfferItem(null);
  };

  const cancelOfferItemEdit = () => {
    setEditingOfferItemIdx(-1);
    setIsAddingOfferItem(false);
    setTempOfferItem(null);
  };

  const handleOfferItemDelete = (idx) => {
    if (!window.confirm("هل تريد الحذف بالتأكيد؟")) return;
    const nextOffers = [...procedures.offers];
    const nextItems = [...(nextOffers[selectedOfferIdx].items || [])];
    nextItems.splice(idx, 1);
    nextOffers[selectedOfferIdx] = { ...nextOffers[selectedOfferIdx], items: nextItems };
    
    setProcedures(prev => ({
      ...prev,
      offers: nextOffers
    }));
  };

  const handleProjectSelect = async (option) => {
    setSelectedProjectOption(option);
    setSelectedOfferIdx(-1);
    if (option) {
      const selected = await handleSelect(option);
      const details = selected?.details || {};
      const mapped = mapEntityToFields(details, option.entityType);
      setSelectedProject({ ...details, ...mapped });
      const projectCode = mapped.projectCode || details.projectCode || details.code || details.contractNumber;
      let pubId = publicationId;
      if (isContractsOffice) {
        const taskTypeMapAr = { contract: "عقد", boq: "مقايسة", procurement: "امر توريد", extractAdvance: "مستخلص" };
        const result = await contractsOfficeAPI.findOrCreateContractsOffice({
          taskId: option.value,
          taskType: taskTypeMapAr[option.entityType] || "عقد",
          mainProject: details?.project?._id || details?.project,
        });
        const doc = result?.data || result;
        pubId = doc._id;
        setPublicationId(pubId);
      }
      if (projectCode) await fetchProcedures(projectCode, pubId);

    } else {
      setSelectedProject(null);
      setProcedures({
        offers: [],
        financialOpening: { committeeMembers: [], extraDetails: [] },
        financialDecision: { committeeMembers: [], mainDecisions: [] }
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
  }, [options, searchParams, selectedProjectOption]);

  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedProjectOption,
    onSelect: handleProjectSelect,
  });

  const handleModalDelete = (type, index) => {
    if (!window.confirm("هل تريد الحذف بالتأكيد؟")) return;
    const newProcedures = { ...procedures };
    if (type === "offer") newProcedures.offers.splice(index, 1);
    else if (type === "finOpenMember") newProcedures.financialOpening.committeeMembers.splice(index, 1);
    else if (type === "finDecMember") newProcedures.financialDecision.committeeMembers.splice(index, 1);
    
    setProcedures(newProcedures);
  };

  // Committee Members Logic - Financial Opening
  const startAddFinOpenMember = () => {
    const newItem = { rank: "", name: "", position: "", isActive: true };
    setIsAddingFinOpenMember(true);
    setEditingFinOpenMemberIdx(-1);
    setTempFinOpenMember(newItem);
  };

  const startEditFinOpenMember = (idx, member) => {
    setEditingFinOpenMemberIdx(idx);
    setIsAddingFinOpenMember(false);
    setTempFinOpenMember({ ...member });
  };

  const saveFinOpenMember = (idx) => {
    const nextList = [...procedures.financialOpening.committeeMembers];
    if (idx === -1) nextList.push(tempFinOpenMember);
    else nextList[idx] = tempFinOpenMember;
    
    setProcedures(prev => ({
      ...prev,
      financialOpening: { ...prev.financialOpening, committeeMembers: nextList }
    }));
    setEditingFinOpenMemberIdx(-1);
    setIsAddingFinOpenMember(false);
    setTempFinOpenMember(null);
  };

  const cancelFinOpenMemberEdit = () => {
    setEditingFinOpenMemberIdx(-1);
    setIsAddingFinOpenMember(false);
    setTempFinOpenMember(null);
  };

  // Committee Members Logic - Financial Decision
  const startAddFinDecMember = () => {
    const newItem = { rank: "", name: "", position: "", isSigned: false };
    setIsAddingFinDecMember(true);
    setEditingFinDecMemberIdx(-1);
    setTempFinDecMember(newItem);
  };

  const startEditFinDecMember = (idx, member) => {
    setEditingFinDecMemberIdx(idx);
    setIsAddingFinDecMember(false);
    setTempFinDecMember({ ...member });
  };

  const saveFinDecMember = (idx) => {
    const nextList = [...procedures.financialDecision.committeeMembers];
    if (idx === -1) nextList.push(tempFinDecMember);
    else nextList[idx] = tempFinDecMember;

    setProcedures(prev => ({
      ...prev,
      financialDecision: { ...prev.financialDecision, committeeMembers: nextList }
    }));
    setEditingFinDecMemberIdx(-1);
    setIsAddingFinDecMember(false);
    setTempFinDecMember(null);
  };

  const cancelFinDecMemberEdit = () => {
    setEditingFinDecMemberIdx(-1);
    setIsAddingFinDecMember(false);
    setTempFinDecMember(null);
  };

  const formatMyDate = (d) => {
    if (!d) return "";
    return new Date(d).toISOString().slice(0, 10);
  };

  return (
    <div dir="rtl" className="space-y-6 pb-12 max-w-[1400px] mx-auto px-4 md:px-6">
      {/* Header */}
      <Card className="p-6 bg-slate-50 border border-slate-200 rounded-2xl shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
           <div className="flex flex-col gap-2">

          </div>

          <div className="flex-1 flex justify-center">
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 pb-1">
               محضر اجراءات الفتح والبت المالي
            </h1>
          </div>

          <div className="flex flex-col items-end gap-1">

          </div>
        </div>


      </Card>

      <Card className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
        {taskContext.isTaskContext ? (
          <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedProjectOption?.label} />
        ) : (
          <AppSelect
          options={options}
          label="اختر مصدر البيانات (مشروع / مقايسة)"
          placeholder="-- اختر من القائمة --"
          value={selectedProjectOption}
          onChange={handleProjectSelect}
          isLoading={searchLoading}
          isClearable
          />
        )}
      </Card>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <Input label="العام المالي" value={selectedProject?.fiscalYear || ""} onChange={(e) => setSelectedProject(prev => ({ ...prev, fiscalYear: e.target.value }))} />
          <Input label="كود المشروع" value={selectedProject?.projectCode || selectedProject?.code || ""} readOnly disabled />
          <Input label="اسم المشروع" value={selectedProject?.projectName || selectedProject?.name || ""} 
            onChange={(e) => setSelectedProject(prev => ({ ...prev, projectName: e.target.value }))}
            containerClassName="lg:col-span-2"
          />
          
          <Input label="تكلفة المشروع" value={selectedProject?.estimatedCost ?? ""} 
            onChange={(e) => setSelectedProject(prev => ({ ...prev, estimatedCost: e.target.value }))}
          />
          <Input label="كود الفرع" value={selectedProject?.branchCode || ""} onChange={(e) => setSelectedProject(prev => ({ ...prev, branchCode: e.target.value }))} />
          <Input label="اسم الفرع المنفذ" value={selectedProject?.branchName || ""} 
            onChange={(e) => setSelectedProject(prev => ({ ...prev, branchName: e.target.value }))}
            containerClassName="lg:col-span-2"
          />

          <Input 
            type="select" 
            label="نوع اللجنة" 
            value={selectedProject?.committeeType || ""} 
            onChange={(e) => setSelectedProject(prev => ({ ...prev, committeeType: e.target.value }))}
            options={[
              { label: "-- اختر نوع اللجنة --", value: "" },
              { label: "لجنة فتح المظاريف المالية", value: "لجنة فتح المظاريف المالية" },
              { label: "لجنة البت المالي", value: "لجنة البت المالي" }
            ]}
          />
          <Input type="date" label="التاريخ" value={selectedProject?.committeeDate || ""} onChange={(e) => {
            const date = e.target.value;
            const days = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
            const dayName = date ? days[new Date(date).getDay()] : "";
            setSelectedProject(prev => ({ ...prev, committeeDate: date, committeeDay: dayName }));
          }} />
          <Input label="اليوم" value={selectedProject?.committeeDay || ""} readOnly disabled />
          <Input label="بيان اللجنة" value={selectedProject?.committeeStatement || ""} onChange={(e) => setSelectedProject(prev => ({ ...prev, committeeStatement: e.target.value }))} />
        </div>
      {selectedProject && (
        <>
          {/* TABS */}
          <Card className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 mb-6">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`px-4 py-2.5 rounded-lg font-semibold transition-all duration-200 ${
                    activeTab === t.id ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: Offers */}
            {activeTab === "offers" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold">عروض الشركات </h3>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={syncNominatedCompanies}>
                      مزامنة الشركات المرشحة
                    </Button>
                    <Button variant="secondary" onClick={startAddOffer}>
                      إضافة عرض
                    </Button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border border-slate-200 text-sm rounded-xl overflow-hidden">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="border px-2 py-1">الشركة</th>
                        <th className="border px-2 py-1">رقم العرض</th>
                        <th className="border px-2 py-1">نوع العرض</th>
                        <th className="border px-2 py-1">تاريخ العرض</th>
                        <th className="border px-2 py-1 text-center">نهاية العرض</th>
                        <th className="border px-2 py-1 text-center">الترتيب</th>
                        <th className="border px-2 py-1 text-center">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {procedures.offers.map((offer, idx) => (
                        <tr 
                          key={idx} 
                          className={`cursor-pointer hover:bg-gray-50 ${editingOfferIdx === idx ? "bg-primary-50" : ""} ${selectedOfferIdx === idx ? "bg-blue-50 border-r-4 border-blue-500" : ""}`}
                          onClick={() => setSelectedOfferIdx(idx)}
                        >
                          {editingOfferIdx === idx ? (
                            <>
                              <td className="border px-1 py-1" onClick={(e) => e.stopPropagation()}>
                                <input
                                  className="w-full px-2 py-1 border rounded"
                                  placeholder="اسم الشركة"
                                  value={tempOffer.companyName || ""}
                                  onChange={(e) => setTempOffer({ ...tempOffer, companyName: e.target.value })}
                                />
                              </td>
                              <td className="border px-1 py-1" onClick={(e) => e.stopPropagation()}>
                                <input
                                  className="w-full px-2 py-1 border rounded"
                                  placeholder="رقم العرض"
                                  value={tempOffer.offerNumber || ""}
                                  onChange={(e) => setTempOffer({ ...tempOffer, offerNumber: e.target.value })}
                                />
                              </td>
                              <td className="border px-1 py-1" onClick={(e) => e.stopPropagation()}>
                                <select
                                  className="w-full px-2 py-1 border rounded"
                                  value={tempOffer.offerType || ""}
                                  onChange={(e) => setTempOffer({ ...tempOffer, offerType: e.target.value })}
                                >
                                  <option value="عرض اساسي">عرض اساسي</option>
                                  <option value="عرض بديل">عرض بديل</option>
                                </select>
                              </td>
                              <td className="border px-1 py-1" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="date"
                                  className="w-full px-2 py-1 border rounded"
                                  value={tempOffer.offerDate ? new Date(tempOffer.offerDate).toISOString().slice(0, 10) : ""}
                                  onChange={(e) => setTempOffer({ ...tempOffer, offerDate: e.target.value })}
                                />
                              </td>
                              <td className="border px-1 py-1" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="date"
                                  className="w-full px-2 py-1 border rounded"
                                  value={tempOffer.offerEndDate ? new Date(tempOffer.offerEndDate).toISOString().slice(0, 10) : ""}
                                  onChange={(e) => setTempOffer({ ...tempOffer, offerEndDate: e.target.value })}
                                />
                              </td>
                              <td className="border px-1 py-1" onClick={(e) => e.stopPropagation()}>
                                <input
                                  className="w-full px-2 py-1 border rounded"
                                  placeholder="الترتيب"
                                  value={tempOffer.order || ""}
                                  onChange={(e) => setTempOffer({ ...tempOffer, order: e.target.value })}
                                />
                              </td>
                              <td className="border px-1 py-1 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                <button onClick={() => saveOffer(idx)} className="text-green-600 mx-1 font-bold">حفظ</button>
                                <button onClick={() => cancelOfferEdit(idx)} className="text-gray-600 mx-1">إلغاء</button>
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="border px-2 py-1">{offer.companyName || offer.company?.companyName || offer.company?.name || "-"}</td>
                              <td className="border px-2 py-1 text-center">{offer.offerNumber || "-"}</td>
                              <td className="border px-2 py-1 text-center">{offer.offerType || "-"}</td>
                              <td className="border px-2 py-1 text-center">{formatMyDate(offer.offerDate) || "-"}</td>
                              <td className="border px-2 py-1 text-center">{formatMyDate(offer.offerEndDate) || "-"}</td>
                              <td className="border px-2 py-1 text-center font-bold">{offer.order || "-"}</td>
                              <td className="border px-2 py-1 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                <button onClick={() => startEditOffer(idx, offer)} className="text-blue-600 mx-1">تعديل</button>
                                <button onClick={() => handleOfferDelete(idx)} className="text-red-600 mx-1">حذف</button>
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                      {procedures.offers.length === 0 && (
                        <tr><td colSpan="7" className="text-center py-4 text-gray-400">لا توجد عروض مضافة</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* بنود العرض table, opens when a row is clicked */}
                {selectedOfferIdx >= 0 && (
                  <div className="mt-8 space-y-4 border-t-2 border-primary-100 pt-6 animate-in fade-in slide-in-from-top-4">
                    <div className="flex justify-between items-center bg-primary-50 p-3 rounded-lg border border-primary-100">
                      <h3 className="font-bold text-primary-800">
                        بنود العرض - {procedures.offers[selectedOfferIdx].companyName || procedures.offers[selectedOfferIdx].company?.companyName || "شركة غير محددة"}
                      </h3>
                      <Button variant="secondary" size="sm" onClick={startAddOfferItem}>
                        + إضافة صنف للعرض
                      </Button>
                    </div>
                    <div className="overflow-x-auto text-sm">
                      <table className="w-full border border-gray-300">
                        <thead className="bg-slate-100">
                          <tr>
                            <th className="border px-2 py-1">رقم البند</th>
                            <th className="border px-2 py-1">الاجمالي</th>
                            <th className="border px-2 py-1">سعر الوحدة</th>
                            <th className="border px-2 py-1">الكمية</th>
                            <th className="border px-2 py-1">الوحدة</th>
                            <th className="border px-2 py-1">اسم الصنف</th>
                            <th className="border px-2 py-1">كود الصنف</th>
                            <th className="border px-2 py-1 text-center">الإجراءات</th>
                          </tr>
                        </thead>
                        <tbody>
                          {isAddingOfferItem && (
                            <tr className="bg-green-50">
                               <td className="border px-1 py-1">
                                 <input className="w-full px-2 py-1 border rounded text-center font-mono font-bold" value={tempOfferItem.itemNumber || ""} onChange={e => setTempOfferItem({ ...tempOfferItem, itemNumber: e.target.value })} />
                               </td>
                               <td className="border px-1 py-1 text-center font-bold bg-yellow-50 text-yellow-900">
                                 {tempOfferItem.total || "0.00"}
                               </td>
                               <td className="border px-1 py-1 bg-yellow-100">
                                 <input type="number" className="w-full px-2 py-1 border rounded text-center font-bold bg-yellow-100" value={tempOfferItem.unitPrice || ""} 
                                   onChange={e => {
                                     const up = parseFloat(e.target.value) || 0;
                                     const q = parseFloat(tempOfferItem.quantity) || 0;
                                     setTempOfferItem({ ...tempOfferItem, unitPrice: e.target.value, total: (up * q).toFixed(3) });
                                   }} 
                                 />
                               </td>
                               <td className="border px-1 py-1">
                                 <input type="number" className="w-full px-2 py-1 border rounded text-center" value={tempOfferItem.quantity || ""} 
                                   onChange={e => {
                                     const q = parseFloat(e.target.value) || 0;
                                     const up = parseFloat(tempOfferItem.unitPrice) || 0;
                                     setTempOfferItem({ ...tempOfferItem, quantity: e.target.value, total: (q * up).toFixed(3) });
                                   }} 
                                 />
                               </td>
                               <td className="border px-1 py-1">
                                 <input className="w-full px-2 py-1 border rounded text-center" value={tempOfferItem.unit || ""} onChange={e => setTempOfferItem({ ...tempOfferItem, unit: e.target.value })} />
                               </td>
                               <td className="border px-1 py-1">
                                 <input className="w-full px-2 py-1 border rounded" value={tempOfferItem.itemName || ""} onChange={e => setTempOfferItem({ ...tempOfferItem, itemName: e.target.value })} />
                               </td>
                               <td className="border px-1 py-1">
                                 <input className="w-full px-2 py-1 border rounded text-center" value={tempOfferItem.itemCode || ""} onChange={e => setTempOfferItem({ ...tempOfferItem, itemCode: e.target.value })} />
                               </td>
                               <td className="border px-1 py-1 text-center whitespace-nowrap">
                                 <button onClick={() => saveOfferItem(-1)} className="text-green-600 mx-1 font-bold">حفظ</button>
                                 <button onClick={cancelOfferItemEdit} className="text-gray-600 mx-1">إلغاء</button>
                               </td>
                             </tr>
                          )}
                          {(procedures.offers[selectedOfferIdx].items || []).map((item, iidx) => (
                            <tr key={iidx} className={editingOfferItemIdx === iidx ? "bg-primary-50" : "hover:bg-gray-50"}>
                              {editingOfferItemIdx === iidx ? (
                                <>
                                   <td className="border px-1 py-1">
                                     <input className="w-full px-2 py-1 border rounded text-center font-mono font-bold" value={tempOfferItem.itemNumber || ""} onChange={e => setTempOfferItem({ ...tempOfferItem, itemNumber: e.target.value })} />
                                   </td>
                                   <td className="border px-1 py-1 text-center font-bold bg-yellow-50 text-yellow-900">
                                     {tempOfferItem.total || "0.00"}
                                   </td>
                                   <td className="border px-1 py-1 bg-yellow-100">
                                     <input type="number" className="w-full px-2 py-1 border rounded text-center font-bold bg-yellow-100" value={tempOfferItem.unitPrice || ""} 
                                       onChange={e => {
                                         const up = parseFloat(e.target.value) || 0;
                                         const q = parseFloat(tempOfferItem.quantity) || 0;
                                         setTempOfferItem({ ...tempOfferItem, unitPrice: e.target.value, total: (up * q).toFixed(3) });
                                       }} 
                                     />
                                   </td>
                                   <td className="border px-1 py-1">
                                     <input type="number" className="w-full px-2 py-1 border rounded text-center" value={tempOfferItem.quantity || ""} 
                                       onChange={e => {
                                         const q = parseFloat(e.target.value) || 0;
                                         const up = parseFloat(tempOfferItem.unitPrice) || 0;
                                         setTempOfferItem({ ...tempOfferItem, quantity: e.target.value, total: (q * up).toFixed(3) });
                                       }} 
                                     />
                                   </td>
                                   <td className="border px-1 py-1">
                                     <input className="w-full px-2 py-1 border rounded text-center" value={tempOfferItem.unit || ""} onChange={e => setTempOfferItem({ ...tempOfferItem, unit: e.target.value })} />
                                   </td>
                                   <td className="border px-1 py-1">
                                     <input className="w-full px-2 py-1 border rounded" value={tempOfferItem.itemName || ""} onChange={e => setTempOfferItem({ ...tempOfferItem, itemName: e.target.value })} />
                                   </td>
                                   <td className="border px-1 py-1">
                                     <input className="w-full px-2 py-1 border rounded text-center" value={tempOfferItem.itemCode || ""} onChange={e => setTempOfferItem({ ...tempOfferItem, itemCode: e.target.value })} />
                                   </td>
                                   <td className="border px-1 py-1 text-center whitespace-nowrap">
                                     <button onClick={() => saveOfferItem(iidx)} className="text-green-600 mx-1 font-bold">حفظ</button>
                                     <button onClick={cancelOfferItemEdit} className="text-gray-600 mx-1">إلغاء</button>
                                   </td>
                                </>
                              ) : (
                                <>
                                  <td className="border px-2 py-1 text-center font-mono font-bold text-gray-700 bg-gray-50">{item.itemNumber || "-"}</td>
                                  <td className="border px-2 py-1 text-center font-bold text-yellow-900 bg-yellow-50">{item.total || "-"}</td>
                                  <td className="border px-2 py-1 text-center font-bold bg-yellow-100">{item.unitPrice || "-"}</td>
                                  <td className="border px-2 py-1 text-center text-blue-700 font-bold">{item.quantity || "0"}</td>
                                  <td className="border px-2 py-1 text-center text-gray-600">{item.unit || "-"}</td>
                                  <td className="border px-2 py-1">{item.itemName || "-"}</td>
                                  <td className="border px-2 py-1 text-center text-gray-500">{item.itemCode || "-"}</td>
                                  <td className="border px-2 py-1 text-center whitespace-nowrap">
                                    <button onClick={() => startEditOfferItem(iidx, item)} className="text-blue-600 mx-1">تعديل</button>
                                    <button onClick={() => handleOfferItemDelete(iidx)} className="text-red-600 mx-1">حذف</button>
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                          {(procedures.offers[selectedOfferIdx].items || []).length === 0 && !isAddingOfferItem && (
                            <tr><td colSpan="6" className="text-center py-4 text-gray-400">لا توجد بنود مضافة لهذا العرض</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex justify-end gap-2">
                       <Button variant="secondary" onClick={() => setSelectedOfferIdx(-1)}>إغلاق البنود</Button>
                       <Button onClick={saveAllProcedures} disabled={isLoading}>
                        {isLoading ? "جاري الحفظ..." : "حفظ بنود العرض"}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex justify-end">
                  <Button onClick={saveAllProcedures} disabled={isLoading}>
                    {isLoading ? "جاري الحفظ..." : "حفظ عروض الشركات"}
                  </Button>
                </div>
              </div>
            )}

            {/* TAB 2: Financial Opening */}
            {activeTab === "financialOpening" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Print Buttons Sidebar */}
                  <div className="lg:w-56 shrink-0">
                    <div className="flex flex-col gap-2 p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
                      <h4 className="text-primary-800 text-center font-bold border-b border-gray-200 pb-2 mb-2">نماذج الطباعة والاجراءات</h4>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>
                        طباعة نموذج ١٢/أ
                      </Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>
                        طباعة نموذج ١٢/ب
                      </Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري المراجعة...")}>
                        المراجعة الحسابية
                      </Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>
                        نموذج ١٢/ب ١٨٢
                      </Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>
                        نموذج ١٢/أ ١٨٢
                      </Button>
                    </div>
                  </div>

                  {/* Main Content Area */}
                  <div className="flex-1 overflow-hidden space-y-8">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="font-bold text-xl">أعضاء لجنة الفتح المالي</h3>
                        <Button variant="secondary" onClick={startAddFinOpenMember}>إضافة عضو</Button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full border border-slate-200 text-sm rounded-xl overflow-hidden">
                          <thead className="bg-slate-100">
                            <tr>
                              <th className="border px-2 py-1">الرتبة</th>
                              <th className="border px-2 py-1">الاسم</th>
                              <th className="border px-2 py-1">الوظيفة</th>
                              <th className="border px-2 py-1">تعمل</th>
                              <th className="border px-2 py-1 text-center">الإجراءات</th>
                            </tr>
                          </thead>
                          <tbody>
                            {procedures.financialOpening.committeeMembers.map((m, idx) => (
                              <tr key={idx} className={editingFinOpenMemberIdx === idx ? "bg-primary-50" : ""}>
                                {editingFinOpenMemberIdx === idx ? (
                                  <>
                                    <td className="border px-1 py-1">
                                      <input className="w-full px-2 py-1 border rounded" value={tempFinOpenMember.rank || ""} onChange={e => setTempFinOpenMember({ ...tempFinOpenMember, rank: e.target.value })} />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input className="w-full px-2 py-1 border rounded" value={tempFinOpenMember.name || ""} onChange={e => setTempFinOpenMember({ ...tempFinOpenMember, name: e.target.value })} />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input className="w-full px-2 py-1 border rounded" value={tempFinOpenMember.position || ""} onChange={e => setTempFinOpenMember({ ...tempFinOpenMember, position: e.target.value })} />
                                    </td>
                                    <td className="border px-1 py-1 text-center">
                                      <input type="checkbox" checked={tempFinOpenMember.isActive} onChange={e => setTempFinOpenMember({ ...tempFinOpenMember, isActive: e.target.checked })} />
                                    </td>
                                    <td className="border px-1 py-1 text-center whitespace-nowrap">
                                      <button onClick={() => saveFinOpenMember(idx)} className="text-green-600 mx-1 font-bold">حفظ</button>
                                      <button onClick={cancelFinOpenMemberEdit} className="text-gray-600 mx-1">إلغاء</button>
                                    </td>
                                  </>
                                ) : (
                                  <>
                                    <td className="border px-2 py-1">{m.rank || "-"}</td>
                                    <td className="border px-2 py-1">{m.name || "-"}</td>
                                    <td className="border px-2 py-1">{m.position || "-"}</td>
                                    <td className="border px-2 py-1 text-center">
                                      <input type="checkbox" checked={!!m.isActive} onChange={(e) => {
                                        const newMembers = [...procedures.financialOpening.committeeMembers];
                                        newMembers[idx] = { ...newMembers[idx], isActive: e.target.checked };
                                        setProcedures(prev => ({ ...prev, financialOpening: { ...prev.financialOpening, committeeMembers: newMembers } }));
                                      }} />
                                    </td>
                                    <td className="border px-2 py-1 text-center whitespace-nowrap">
                                      <button onClick={() => startEditFinOpenMember(idx, m)} className="text-blue-600 mx-1">تعديل</button>
                                      <button onClick={() => handleModalDelete("finOpenMember", idx)} className="text-red-600 mx-1">حذف</button>
                                    </td>
                                  </>
                                )}
                              </tr>
                            ))}
                            {isAddingFinOpenMember && (
                               <tr className="bg-primary-50">
                                  <td className="border px-1 py-1">
                                    <input className="w-full px-2 py-1 border rounded" value={tempFinOpenMember.rank || ""} onChange={e => setTempFinOpenMember({ ...tempFinOpenMember, rank: e.target.value })} />
                                  </td>
                                  <td className="border px-1 py-1">
                                    <input className="w-full px-2 py-1 border rounded" value={tempFinOpenMember.name || ""} onChange={e => setTempFinOpenMember({ ...tempFinOpenMember, name: e.target.value })} />
                                  </td>
                                  <td className="border px-1 py-1">
                                    <input className="w-full px-2 py-1 border rounded" value={tempFinOpenMember.position || ""} onChange={e => setTempFinOpenMember({ ...tempFinOpenMember, position: e.target.value })} />
                                  </td>
                                  <td className="border px-1 py-1 text-center">
                                    <input type="checkbox" checked={tempFinOpenMember.isActive} onChange={e => setTempFinOpenMember({ ...tempFinOpenMember, isActive: e.target.checked })} />
                                  </td>
                                  <td className="border px-1 py-1 text-center whitespace-nowrap">
                                    <button onClick={() => saveFinOpenMember(-1)} className="text-green-600 mx-1 font-bold">حفظ</button>
                                    <button onClick={cancelFinOpenMemberEdit} className="text-gray-600 mx-1">إلغاء</button>
                                  </td>
                               </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                      <div className="mb-4">
                        <AppSelect
                          label="اختر الشركة لإدخال التفاصيل"
                          options={procedures.offers.map((o, idx) => ({ 
                            value: idx, 
                            label: o.companyName || o.company?.companyName || o.company?.name || `عرض ${idx + 1}` 
                          }))}
                          value={selectedFinOpenCompanyIdx >= 0 ? { 
                            value: selectedFinOpenCompanyIdx, 
                            label: procedures.offers[selectedFinOpenCompanyIdx].companyName || `عرض ${selectedFinOpenCompanyIdx + 1}` 
                          } : null}
                          onChange={(opt) => {
                            const idx = opt?.value ?? -1;
                            setSelectedFinOpenCompanyIdx(idx);
                            if (idx >= 0) {
                              const companyId = procedures.offers[idx].company?._id || procedures.offers[idx].company || procedures.offers[idx].companyName;
                              const existing = procedures.financialOpening.extraDetails.find(d => d.companyId === companyId);
                              if (!existing) {
                                const techDetails = technicalOfferDetails.find(d => (d.company?._id || d.company) === companyId) || {};
                                
                                setProcedures(prev => ({
                                  ...prev,
                                  financialOpening: {
                                    ...prev.financialOpening,
                                    extraDetails: [...prev.financialOpening.extraDetails, { 
                                      companyId, 
                                      commercialRegister: techDetails.commercialRegister || techDetails.code || techDetails.companyCode || "", 
                                      companyName: procedures.offers[idx].companyName,
                                      serial: techDetails.serial || "",
                                      offerType: procedures.offers[idx].offerType || techDetails.offerType || "عرض اساسي",
                                      initialInsurance: techDetails.initialInsurance || "",
                                      papersCount: techDetails.numberOfPapers || "",
                                      financialOfferValue: "",
                                      percentageType: "خصم",
                                      percentage: "",
                                      percentageValue: "",
                                      valueAfterPercentage: "",
                                      downPaymentPercentage: ""
                                    }]
                                  }
                                }));
                              }
                            }
                          }}
                          isClearable
                        />
                      </div>

                      {selectedFinOpenCompanyIdx >= 0 && (() => {
                        const companyId = procedures.offers[selectedFinOpenCompanyIdx].company?._id || procedures.offers[selectedFinOpenCompanyIdx].company || procedures.offers[selectedFinOpenCompanyIdx].companyName;
                        const detailIdx = procedures.financialOpening.extraDetails.findIndex(d => d.companyId === companyId);
                        const details = procedures.financialOpening.extraDetails[detailIdx] || {};

                        const updateDetails = (fields) => {
                          const newExtra = [...procedures.financialOpening.extraDetails];
                          newExtra[detailIdx] = { ...newExtra[detailIdx], ...fields };
                          setProcedures(prev => ({ ...prev, financialOpening: { ...prev.financialOpening, extraDetails: newExtra } }));
                        };

                        return (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 bg-gray-50 p-4 rounded-lg border">
                            <Input label="كود الشركة" value={details.commercialRegister || ""} onChange={(e) => updateDetails({ commercialRegister: e.target.value })} />
                            <Input label="الشركة" value={details.companyName || ""} onChange={(e) => updateDetails({ companyName: e.target.value })} />
                            <Input label="المسلسل" value={details.serial || ""} onChange={(e) => updateDetails({ serial: e.target.value })} />
                            <Input label="عدد الاوراق المالية" value={details.papersCount || ""} onChange={(e) => updateDetails({ papersCount: e.target.value })} />
                            
                            <Input label="نوع العرض" value={details.offerType || ""} onChange={(e) => updateDetails({ offerType: e.target.value })} />
                            <Input label="التأمين الابتدائي" value={details.initialInsurance || ""} onChange={(e) => updateDetails({ initialInsurance: e.target.value })} />
                            
                            <Input label="قيمة العرض المالي" value={details.financialOfferValue || ""} onChange={(e) => updateDetails({ financialOfferValue: e.target.value })} />
                            <div className="flex flex-col gap-1">
                              <label className="text-sm font-bold">نوع النسبة</label>
                              <select className="border rounded p-2" value={details.percentageType || "خصم"} onChange={(e) => updateDetails({ percentageType: e.target.value })}>
                                <option value="خصم">خصم</option>
                                <option value="اضافة">اضافة</option>
                              </select>
                            </div>
                            <Input label="النسبة %" value={details.percentage || ""} onChange={(e) => updateDetails({ percentage: e.target.value })} />
                            <Input label="قيمة النسبة" value={details.percentageValue || ""} onChange={(e) => updateDetails({ percentageValue: e.target.value })} />
                            <Input label="العرض بعد النسبة" value={details.valueAfterPercentage || ""} onChange={(e) => updateDetails({ valueAfterPercentage: e.target.value })} />
                            <Input label="نسبة الدفعة المقدمة %" value={details.downPaymentPercentage || ""} onChange={(e) => updateDetails({ downPaymentPercentage: e.target.value })} />
                          </div>
                        );
                      })()}
                    </div>

                    <div className="mt-4 flex justify-end">
                      <Button onClick={saveAllProcedures} disabled={isLoading}>
                        {isLoading ? "جاري الحفظ..." : "حفظ إجراءات الفتح المالي"}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Financial Decision */}
            {activeTab === "financialDecision" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Print Buttons Sidebar */}
                  <div className="lg:w-56 shrink-0">
                    <div className="flex flex-col gap-2 p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
                      <h4 className="text-primary-800 text-center font-bold border-b border-gray-200 pb-2 mb-2">نماذج الطباعة والاجراءات</h4>
                      <Button variant="primary" className="w-full text-sm font-bold justify-start mb-2" onClick={() => toast.success("جاري تسجيل العرض المالي...")}>
                        تسجيل العرض المالي
                      </Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>
                        طباعة نموذج ١٥/أ
                      </Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>
                        طباعة نموذج ١٣
                      </Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>
                        طباعة نموذج ١٥/ب
                      </Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>
                        نموذج ١٤
                      </Button>
                      <div className="grid grid-cols-2 gap-2 mt-1">
                        <Button variant="outline" className="w-full text-sm font-semibold justify-center" onClick={() => toast.success("جاري الطباعة...")}>٢/١٩</Button>
                        <Button variant="outline" className="w-full text-sm font-semibold justify-center" onClick={() => toast.success("جاري الطباعة...")}>١/١٩</Button>
                      </div>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>اخطار تنفيذ/خصم</Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>اخطار صيانة/خصم</Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>اخطار سيادة/بدون خصم</Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>اخطار تنفيذ/بدون خصم</Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>
                        نموذج ١٥/ب ١٨٢
                      </Button>
                      <Button variant="outline" className="w-full text-sm font-semibold justify-start" onClick={() => toast.success("جاري الطباعة...")}>١٨٢ - ١/١٩</Button>
                    </div>
                  </div>

                  {/* Main Content Area */}
                  <div className="flex-1 overflow-hidden space-y-8">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="font-bold text-xl">أعضاء لجنة البت المالي</h3>
                        <Button variant="secondary" onClick={startAddFinDecMember}>إضافة عضو</Button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full border border-slate-200 text-sm rounded-xl overflow-hidden">
                          <thead className="bg-slate-100">
                            <tr>
                              <th className="border px-2 py-1">الرتبة</th>
                              <th className="border px-2 py-1">اسم العضو</th>
                              <th className="border px-2 py-1">الوظيفة</th>
                              <th className="border px-2 py-1">توقيع</th>
                              <th className="border px-2 py-1 text-center">الإجراءات</th>
                            </tr>
                          </thead>
                          <tbody>
                            {procedures.financialDecision.committeeMembers.map((m, idx) => (
                              <tr key={idx} className={editingFinDecMemberIdx === idx ? "bg-primary-50" : ""}>
                                {editingFinDecMemberIdx === idx ? (
                                  <>
                                    <td className="border px-1 py-1">
                                      <input className="w-full px-2 py-1 border rounded" value={tempFinDecMember.rank || ""} onChange={e => setTempFinDecMember({ ...tempFinDecMember, rank: e.target.value })} />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input className="w-full px-2 py-1 border rounded" value={tempFinDecMember.name || ""} onChange={e => setTempFinDecMember({ ...tempFinDecMember, name: e.target.value })} />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input className="w-full px-2 py-1 border rounded" value={tempFinDecMember.position || ""} onChange={e => setTempFinDecMember({ ...tempFinDecMember, position: e.target.value })} />
                                    </td>
                                    <td className="border px-1 py-1 text-center">
                                      <input type="checkbox" checked={tempFinDecMember.isSigned} onChange={e => setTempFinDecMember({ ...tempFinDecMember, isSigned: e.target.checked })} />
                                    </td>
                                    <td className="border px-1 py-1 text-center whitespace-nowrap">
                                      <button onClick={() => saveFinDecMember(idx)} className="text-green-600 mx-1 font-bold">حفظ</button>
                                      <button onClick={cancelFinDecMemberEdit} className="text-gray-600 mx-1">إلغاء</button>
                                    </td>
                                  </>
                                ) : (
                                  <>
                                    <td className="border px-2 py-1">{m.rank || "-"}</td>
                                    <td className="border px-2 py-1">{m.name || "-"}</td>
                                    <td className="border px-2 py-1">{m.position || "-"}</td>
                                    <td className="border px-2 py-1 text-center">
                                      <input type="checkbox" checked={!!m.isSigned} onChange={(e) => {
                                        const newMembers = [...procedures.financialDecision.committeeMembers];
                                        newMembers[idx] = { ...newMembers[idx], isSigned: e.target.checked };
                                        setProcedures(prev => ({ ...prev, financialDecision: { ...prev.financialDecision, committeeMembers: newMembers } }));
                                      }} />
                                    </td>
                                    <td className="border px-2 py-1 text-center whitespace-nowrap">
                                      <button onClick={() => startEditFinDecMember(idx, m)} className="text-blue-600 mx-1">تعديل</button>
                                      <button onClick={() => handleModalDelete("finDecMember", idx)} className="text-red-600 mx-1">حذف</button>
                                    </td>
                                  </>
                                )}
                              </tr>
                            ))}
                            {isAddingFinDecMember && (
                               <tr className="bg-primary-50">
                                  <td className="border px-1 py-1">
                                    <input className="w-full px-2 py-1 border rounded" value={tempFinDecMember.rank || ""} onChange={e => setTempFinDecMember({ ...tempFinDecMember, rank: e.target.value })} />
                                  </td>
                                  <td className="border px-1 py-1">
                                    <input className="w-full px-2 py-1 border rounded" value={tempFinDecMember.name || ""} onChange={e => setTempFinDecMember({ ...tempFinDecMember, name: e.target.value })} />
                                  </td>
                                  <td className="border px-1 py-1">
                                    <input className="w-full px-2 py-1 border rounded" value={tempFinDecMember.position || ""} onChange={e => setTempFinDecMember({ ...tempFinDecMember, position: e.target.value })} />
                                  </td>
                                  <td className="border px-1 py-1 text-center">
                                    <input type="checkbox" checked={tempFinDecMember.isSigned} onChange={e => setTempFinDecMember({ ...tempFinDecMember, isSigned: e.target.checked })} />
                                  </td>
                                  <td className="border px-1 py-1 text-center whitespace-nowrap">
                                    <button onClick={() => saveFinDecMember(-1)} className="text-green-600 mx-1 font-bold">حفظ</button>
                                    <button onClick={cancelFinDecMemberEdit} className="text-gray-600 mx-1">إلغاء</button>
                                  </td>
                               </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                      <div className="mb-4">
                        <AppSelect
                          label="اختر الشركة لإدخال التفاصيل"
                          options={procedures.offers.map((o, idx) => ({ 
                            value: idx, 
                            label: o.companyName || o.company?.companyName || o.company?.name || `عرض ${idx + 1}` 
                          }))}
                          value={selectedFinDecCompanyIdx >= 0 ? { 
                            value: selectedFinDecCompanyIdx, 
                            label: procedures.offers[selectedFinDecCompanyIdx].companyName || `عرض ${selectedFinDecCompanyIdx + 1}` 
                          } : null}
                          onChange={(opt) => {
                            const idx = opt?.value ?? -1;
                            setSelectedFinDecCompanyIdx(idx);
                            if (idx >= 0) {
                              const companyId = procedures.offers[idx].company?._id || procedures.offers[idx].company || procedures.offers[idx].companyName;
                              const existing = procedures.financialDecision.mainDecisions.find(d => d.companyId === companyId);
                              if (!existing) {
                                const techDecision = technicalAwardDecisions.find(d => (d.company?._id || d.company || d.companyName) === companyId) || {};

                                setProcedures(prev => ({
                                  ...prev,
                                  financialDecision: {
                                    ...prev.financialDecision,
                                    mainDecisions: [...prev.financialDecision.mainDecisions, { 
                                      companyId, 
                                      commercialRegister: techDecision.commercialRegister || techDecision.code || techDecision.companyCode || "", 
                                      companyName: procedures.offers[idx].companyName,
                                      initialRanking: techDecision.initialRanking || "",
                                      offerType: procedures.offers[idx].offerType || techDecision.offerType || "عرض اساسي",
                                      percentageBefore: "",
                                      valueBeforeReview: "",
                                      valueAfterReview: "",
                                      downPaymentPercentage: "",
                                      interestValueBefore: "",
                                      bankInterest: "",
                                      offerValueBeforePerc: "",
                                      offerValueBefore: "",
                                      percentageAfter: "",
                                      interestValueAfter: "",
                                      finalOfferValue: ""
                                    }]
                                  }
                                }));
                              }
                            }
                          }}
                          isClearable
                        />
                      </div>

                      {selectedFinDecCompanyIdx >= 0 && (() => {
                        const companyId = procedures.offers[selectedFinDecCompanyIdx].company?._id || procedures.offers[selectedFinDecCompanyIdx].company || procedures.offers[selectedFinDecCompanyIdx].companyName;
                        const detailIdx = procedures.financialDecision.mainDecisions.findIndex(d => d.companyId === companyId);
                        const details = procedures.financialDecision.mainDecisions[detailIdx] || {};

                        const updateDetails = (fields) => {
                          const newMain = [...procedures.financialDecision.mainDecisions];
                          newMain[detailIdx] = { ...newMain[detailIdx], ...fields };
                          setProcedures(prev => ({ ...prev, financialDecision: { ...prev.financialDecision, mainDecisions: newMain } }));
                        };

                        return (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 bg-gray-50 p-4 rounded-lg border">
                            <Input label="كود الشركة" value={details.commercialRegister || ""} onChange={(e) => updateDetails({ commercialRegister: e.target.value })} />
                            <Input label="الشركة" value={details.companyName || ""} onChange={(e) => updateDetails({ companyName: e.target.value })} />
                            <Input label="الترتيب المبدئي" value={details.initialRanking || ""} onChange={(e) => updateDetails({ initialRanking: e.target.value })} />
                            <Input label="نوع العرض" value={details.offerType || ""} onChange={(e) => updateDetails({ offerType: e.target.value })} />
                            
                            <Input label="نسبة قبل %" value={details.percentageBefore || ""} onChange={(e) => updateDetails({ percentageBefore: e.target.value })} />
                            <Input label="القيمة المالية قبل المراجعة" value={details.valueBeforeReview || ""} onChange={(e) => updateDetails({ valueBeforeReview: e.target.value })} />
                            <Input label="القيمة المالية بعد المراجعة الحسابية" value={details.valueAfterReview || ""} onChange={(e) => updateDetails({ valueAfterReview: e.target.value })} />
                            
                            <Input label="الدفعة المقدمة %" value={details.downPaymentPercentage || ""} onChange={(e) => updateDetails({ downPaymentPercentage: e.target.value })} />
                            <Input label="فائدة البنك %" value={details.bankInterest || ""} onChange={(e) => updateDetails({ bankInterest: e.target.value })} />
                            <Input label="القيمة النهائية بعد النسبة قبل %" value={details.offerValueBeforePerc || ""} onChange={(e) => updateDetails({ offerValueBeforePerc: e.target.value })} />
                            
                            <Input label="قيمة الفائدة للدفعة المقدمة قبل" value={details.interestValueBefore || ""} onChange={(e) => updateDetails({ interestValueBefore: e.target.value })} />
                            <Input label="قيمة العطاء قبل" value={details.offerValueBefore || ""} onChange={(e) => updateDetails({ offerValueBefore: e.target.value })} />
                            
                            <Input label="نسبة بعد %" value={details.percentageAfter || ""} onChange={(e) => updateDetails({ percentageAfter: e.target.value })} />
                            <Input label="قيمة الفائدة للدفعة المقدمة بعد" value={details.interestValueAfter || ""} onChange={(e) => updateDetails({ interestValueAfter: e.target.value })} />
                            <Input label="قيمة العطاء النهائية" value={details.finalOfferValue || ""} onChange={(e) => updateDetails({ finalOfferValue: e.target.value })} />
                          </div>
                        );
                      })()}
                    </div>

                    <div className="mt-4 flex justify-end">
                      <Button onClick={saveAllProcedures} disabled={isLoading}>
                        {isLoading ? "جاري الحفظ..." : "حفظ إجراءات البت المالي"}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </>
      )}

    </div>
  );
}
