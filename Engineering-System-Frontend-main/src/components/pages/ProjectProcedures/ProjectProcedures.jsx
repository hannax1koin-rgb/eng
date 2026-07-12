import React, { useMemo, useState } from "react";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import Modal from "../../ui/Modal/Modal";
import useEntitySearch, {
  mapEntityToFields,
} from "../PublishingOffice/useEntitySearch";
import {
  getProcurementProcedures,
  updateProcurementProcedures,
} from "../../../api/procurementProceduresAPI";
import * as contractsOfficeAPI from "../../../api/contractsOfficeAPI";
import { useLocation } from "react-router-dom";
import { getOwnerEntity, createOwnerEntity } from "../../../api/ownerEntityApi";
import { TaskOfficeNav, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";
import {
  getSharedCommitteeMembers,
  syncTechnicalProcedureCommittee,
  toContractsDecisionCommitteeMembers,
  toContractsOpeningCommitteeMembers,
} from "../../../utils/committeeMembers";

const tabs = [
  { id: "offers", label: "عروض الشركات" },
  { id: "technicalOpening", label: "اجراءات الفتح الفني" },
  { id: "technicalDecision", label: "اجراءات البت الفني" },
];

export default function ProjectProcedures() {
  const location = useLocation();
  const isContractsOffice = location.pathname.startsWith("/contracts-office");

  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();
  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeTab, setActiveTab] = useState("offers");
  const [isLoading, setIsLoading] = useState(false);
  const [publicationId, setPublicationId] = useState(null);
  const [nominatedCompanies, setNominatedCompanies] = useState([]);

  // Main data payload matching backend schema
  const [procedures, setProcedures] = useState({
    offers: [],
    technicalOpening: { committeeMembers: [], offersDetails: [] },
    technicalDecision: { committeeMembers: [], companiesDecisions: [] },
    committeeType: "",
    date: "",
    day: "",
    committeeData: "",
  });

  const fetchProcedures = async (
    projectCode,
    taskId,
    mainProjectId,
    projectName,
    pubId = publicationId,
  ) => {
    if (!projectCode && !taskId && !mainProjectId && !projectName && !pubId)
      return;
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

        const initialOffers = doc.technicalAwardOffers || [];
        const sharedCommitteeMembers = getSharedCommitteeMembers(
          doc.openingCommitteeMembers,
          doc.awardCommitteeMembers,
          doc.financialRegistrationMembers,
        );
        setProcedures({
          offers:
            initialOffers.length > 0
              ? initialOffers
              : noms.map((c) => ({
                  company: c.company?._id || c.company,
                  companyName:
                    c.companyName ||
                    c.company?.companyName ||
                    c.company?.name ||
                    "",
                  offerNumber: "",
                  offerType: "عرض اساسي",
                  offerDate: null,
                })),
          technicalOpening: {
            committeeMembers: toContractsOpeningCommitteeMembers(
              sharedCommitteeMembers,
              doc.openingCommitteeMembers || [],
            ),
            offersDetails: doc.technicalOfferDetails || [],
          },
          technicalDecision: {
            committeeMembers: toContractsDecisionCommitteeMembers(
              sharedCommitteeMembers,
              doc.awardCommitteeMembers || [],
            ),
            companiesDecisions: doc.awardDecisionsForCompanies || [],
          },
          committeeType: doc.committeeType || "",
          date: doc.committeeDate || doc.date || "",
          day: doc.committeeDay || doc.day || "",
          committeeData: doc.committeeStatement || doc.committeeData || "",
        });
        // Merge saved project details into selectedProject for Contracts Office
        setSelectedProject((prev) => ({
          ...prev,
          projectName: doc.projectName || prev?.projectName,
          requestingEntity: doc.requestingEntity || prev?.requestingEntity,
          requestingEntityName:
            doc.requestingEntity?.name || prev?.requestingEntityName,
          publicationAndContractMethod:
            doc.publicationAndContractMethod ||
            prev?.publicationAndContractMethod,
          estimatedCost: doc.estimatedCost || prev?.estimatedCost,
          projectCode: doc.projectCode || prev?.projectCode,
        }));
      } else {
        const res = await getProcurementProcedures(projectCode);
        if (res.data?.data) {
          const doc = res.data.data;
          setProcedures(syncTechnicalProcedureCommittee({
            offers: doc.offers || [],
            technicalOpening: doc.technicalOpening || {
              committeeMembers: [],
              offersDetails: [],
            },
            technicalDecision: doc.technicalDecision || {
              committeeMembers: [],
              companiesDecisions: [],
            },
          }));
          // Merge saved project details into selectedProject
          setSelectedProject((prev) => ({
            ...prev,
            projectName: doc.projectName || prev?.projectName,
            requestingEntity: doc.requestingEntity || prev?.requestingEntity,
            requestingEntityName:
              doc.requestingEntity?.name || prev?.requestingEntityName,
            publicationAndContractMethod:
              doc.publicationAndContractMethod ||
              prev?.publicationAndContractMethod,
            estimatedCost: doc.estimatedCost || prev?.estimatedCost,
            projectCode: doc.projectCode || prev?.projectCode,
          }));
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
      const projectCode =
        selectedProject.projectCode ||
        selectedProject.code ||
        selectedProject.contractNumber;
      const taskId = selectedProject.taskId || selectedProject._id || null;
      const mainProjectId = selectedProject.mainProjectId || null;
      const projectName = selectedProject.projectName;
      if (!projectCode && !taskId && !mainProjectId && !projectName) return;
      const syncedProcedures = syncTechnicalProcedureCommittee(procedures);
      if (isContractsOffice) {
        const sharedCommitteeMembers = getSharedCommitteeMembers(
          procedures.technicalOpening?.committeeMembers,
          procedures.technicalDecision?.committeeMembers,
        );
        const openingCommitteeMembers = toContractsOpeningCommitteeMembers(
          sharedCommitteeMembers,
          procedures.technicalOpening?.committeeMembers || [],
        );
        const awardCommitteeMembers = toContractsDecisionCommitteeMembers(
          sharedCommitteeMembers,
          procedures.technicalDecision?.committeeMembers || [],
        );
        const payload = {
          projectName: selectedProject.projectName,
          projectCode: selectedProject.projectCode,
          requestingEntity:
            selectedProject.requestingEntity?._id ||
            selectedProject.requestingEntity ||
            null,
          estimatedCost: selectedProject.estimatedCost,
          publicationAndContractMethod:
            selectedProject.publicationAndContractMethod,
          technicalAwardOffers: procedures.offers,
          openingCommitteeMembers,
          technicalOfferDetails: procedures.technicalOpening.offersDetails,
          awardCommitteeMembers,
          awardDecisionsForCompanies:
            procedures.technicalDecision.companiesDecisions,
          committeeType: procedures.committeeType,
          committeeDate: procedures.date,
          committeeDay: procedures.day,
          committeeStatement: procedures.committeeData,
        };
        setProcedures({
          ...procedures,
          technicalOpening: {
            ...procedures.technicalOpening,
            committeeMembers: openingCommitteeMembers,
          },
          technicalDecision: {
            ...procedures.technicalDecision,
            committeeMembers: awardCommitteeMembers,
          },
        });
        await contractsOfficeAPI.updateContractsOffice(publicationId, payload);
      } else {
        const payload = {
          ...syncedProcedures,
          projectCode,
          taskId: selectedProject.taskId || selectedProject._id || null,
          mainProjectId: selectedProject.mainProjectId || null,
          projectName: selectedProject.projectName,
          publicationAndContractMethod:
            selectedProject.publicationAndContractMethod,
          requestingEntity:
            selectedProject.requestingEntity?._id ||
            selectedProject.requestingEntity ||
            null,
          estimatedCost: selectedProject.estimatedCost,
        };
        setProcedures(syncedProcedures);
        await updateProcurementProcedures(payload);
      }
      toast.success("تم الحفظ بنجاح");
      await fetchProcedures(
        projectCode,
        taskId,
        mainProjectId,
        projectName,
        publicationId,
      );
    } catch {
      toast.error("فشل الحفظ");
    }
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
      let pubId = publicationId;
      if (isContractsOffice) {
        const taskTypeMapAr = {
          contract: "عقد",
          boq: "مقايسة",
          procurement: "امر توريد",
          extractAdvance: "مستخلص",
        };
        const result = await contractsOfficeAPI.findOrCreateContractsOffice({
          taskId: option.value,
          taskType: taskTypeMapAr[option.entityType] || "عقد",
          mainProject: details?.project?._id || details?.project,
        });
        const doc = result?.data || result;
        pubId = doc._id;
        setPublicationId(pubId);
      }
      if (projectCode || option.taskId || option._id) {
        await fetchProcedures(
          projectCode,
          option.taskId || option._id,
          option.mainProjectId,
          option.projectName,
          pubId,
        );
      }
    } else {
      setSelectedProject(null);
      setProcedures({
        offers: [],
        technicalOpening: { committeeMembers: [], offersDetails: [] },
        technicalDecision: { committeeMembers: [], companiesDecisions: [] },
      });
    }
  };

  const syncNominatedCompanies = () => {
    if (!nominatedCompanies.length) {
      toast.error("لا توجد شركات مرشحة لهذا المشروع");
      return;
    }
    const currentOffers = procedures.offers || [];
    const existingCompanyIds = new Set(
      currentOffers.map((o) => o.company?._id || o.company),
    );

    const toAdd = nominatedCompanies
      .filter((c) => !existingCompanyIds.has(c.company?._id || c.company))
      .map((c) => ({
        company: c.company?._id || c.company,
        companyName:
          c.companyName || c.company?.companyName || c.company?.name || "",
        offerNumber: "",
        offerType: "عرض اساسي",
        offerDate: null,
      }));

    if (toAdd.length === 0) {
      toast.error("جميع الشركات المرشحة مضافة بالفعل");
      return;
    }

    setProcedures((prev) => ({
      ...prev,
      offers: [...prev.offers, ...toAdd],
    }));
    toast.success(`تمت إضافة ${toAdd.length} شركات من الترشيحات`);
  };

  // Inline editing state for Offers
  const companyOptions = React.useMemo(() => {
    return nominatedCompanies
      .map((c) => ({
        value: c.company?._id || c.company,
        label: c.companyName || c.company?.companyName || c.company?.name || "",
        securityApprovalNumber: c.company?.securityApprovalNumber || "",
      }))
      .filter((o) => o.value);
  }, [nominatedCompanies]);

  const getCompanyName = (companyId) => {
    if (!companyId) return "";
    const opt = companyOptions.find((o) => o.value === companyId);
    return opt?.label || "";
  };

  const [editingOfferIdx, setEditingOfferIdx] = useState(-1);
  const [tempOffer, setTempOffer] = useState(null);

  // Inline editing for Technical Opening
  const [editingTechMemberIdx, setEditingTechMemberIdx] = useState(-1);
  const [tempTechMember, setTempTechMember] = useState(null);

  const [editingTechOfferIdx, setEditingTechOfferIdx] = useState(-1);
  const [tempTechOffer, setTempTechOffer] = useState(null);

  // Inline editing for Technical Decision
  const [editingTechDecMemberIdx, setEditingTechDecMemberIdx] = useState(-1);
  const [tempTechDecMember, setTempTechDecMember] = useState(null);

  const [editingTechDecCompanyIdx, setEditingTechDecCompanyIdx] = useState(-1);
  const [tempTechDecCompany, setTempTechDecCompany] = useState(null);

  const startAddOffer = () => {
    const newOffer = {
      company: "",
      companyName: "",
      ranking: "",
      offerNumber: "",
      offerType: "عرض اساسي",
      offerDate: "",
      offerEndDate: "",
      additionalConditions: "",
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
  };

  // Tech Member Logic
  const startAddTechMember = () => {
    const newItem = { rank: "", name: "", position: "", isActive: true };
    const nextList = [...procedures.technicalOpening.committeeMembers, newItem];
    setProcedures((prev) => ({
      ...prev,
      technicalOpening: {
        ...prev.technicalOpening,
        committeeMembers: nextList,
      },
    }));
    setEditingTechMemberIdx(nextList.length - 1);
    setTempTechMember(newItem);
  };

  const startEditTechMember = (idx, member) => {
    setEditingTechMemberIdx(idx);
    setTempTechMember({ ...member });
  };

  const saveTechMember = (idx) => {
    const nextList = [...procedures.technicalOpening.committeeMembers];
    nextList[idx] = tempTechMember;
    setProcedures((prev) => ({
      ...prev,
      technicalOpening: {
        ...prev.technicalOpening,
        committeeMembers: nextList,
      },
    }));
    setEditingTechMemberIdx(-1);
    setTempTechMember(null);
  };

  const cancelTechMemberEdit = (idx) => {
    const member = procedures.technicalOpening.committeeMembers[idx];
    if (!member.name && !member.rank) {
      const nextList = [...procedures.technicalOpening.committeeMembers];
      nextList.splice(idx, 1);
      setProcedures((prev) => ({
        ...prev,
        technicalOpening: {
          ...prev.technicalOpening,
          committeeMembers: nextList,
        },
      }));
    }
    setEditingTechMemberIdx(-1);
    setTempTechMember(null);
  };

  // Tech Offer Logic
  const startAddTechOffer = () => {
    const newItem = {
      serial: "",
      code: "",
      company: "",
      offerType: "عرض اساسي",
      initialInsurance: "",
      securityApproval: "",
      offerDate: null,
      numberOfPapers: "",
      paperType: "",
      isDone: false,
    };
    const nextList = [...procedures.technicalOpening.offersDetails, newItem];
    setProcedures((prev) => ({
      ...prev,
      technicalOpening: { ...prev.technicalOpening, offersDetails: nextList },
    }));
    setEditingTechOfferIdx(nextList.length - 1);
    setTempTechOffer(newItem);
  };

  const startEditTechOffer = (idx, offer) => {
    setEditingTechOfferIdx(idx);
    setTempTechOffer({ ...offer });
  };

  const saveTechOffer = (idx) => {
    const nextList = [...procedures.technicalOpening.offersDetails];
    nextList[idx] = tempTechOffer;
    setProcedures((prev) => ({
      ...prev,
      technicalOpening: { ...prev.technicalOpening, offersDetails: nextList },
    }));
    setEditingTechOfferIdx(-1);
    setTempTechOffer(null);
  };

  const cancelTechOfferEdit = (idx) => {
    const offer = procedures.technicalOpening.offersDetails[idx];
    if (!offer.company && !offer.serial) {
      const nextList = [...procedures.technicalOpening.offersDetails];
      nextList.splice(idx, 1);
      setProcedures((prev) => ({
        ...prev,
        technicalOpening: { ...prev.technicalOpening, offersDetails: nextList },
      }));
    }
    setEditingTechOfferIdx(-1);
    setTempTechOffer(null);
  };

  // Tech Decision Member Logic
  const startAddTechDecMember = () => {
    const newItem = { rank: "", name: "", isSigned: false };
    const nextList = [
      ...procedures.technicalDecision.committeeMembers,
      newItem,
    ];
    setProcedures((prev) => ({
      ...prev,
      technicalDecision: {
        ...prev.technicalDecision,
        committeeMembers: nextList,
      },
    }));
    setEditingTechDecMemberIdx(nextList.length - 1);
    setTempTechDecMember(newItem);
  };

  const startEditTechDecMember = (idx, member) => {
    setEditingTechDecMemberIdx(idx);
    setTempTechDecMember({ ...member });
  };

  const saveTechDecMember = (idx) => {
    const nextList = [...procedures.technicalDecision.committeeMembers];
    nextList[idx] = tempTechDecMember;
    setProcedures((prev) => ({
      ...prev,
      technicalDecision: {
        ...prev.technicalDecision,
        committeeMembers: nextList,
      },
    }));
    setEditingTechDecMemberIdx(-1);
    setTempTechDecMember(null);
  };

  const cancelTechDecMemberEdit = (idx) => {
    const member = procedures.technicalDecision.committeeMembers[idx];
    if (!member.name && !member.rank) {
      const nextList = [...procedures.technicalDecision.committeeMembers];
      nextList.splice(idx, 1);
      setProcedures((prev) => ({
        ...prev,
        technicalDecision: {
          ...prev.technicalDecision,
          committeeMembers: nextList,
        },
      }));
    }
    setEditingTechDecMemberIdx(-1);
    setTempTechDecMember(null);
  };

  // Tech Decision Company Logic
  const startAddTechDecCompany = () => {
    const newItem = {
      company: "",
      companyName: "",
      offerType: "عرض اساسي",
      committeeDecision: "تحت الدراسة",
      decisionReason: "",
      decisionDate: null,
    };
    const nextList = [
      ...procedures.technicalDecision.companiesDecisions,
      newItem,
    ];
    setProcedures((prev) => ({
      ...prev,
      technicalDecision: {
        ...prev.technicalDecision,
        companiesDecisions: nextList,
      },
    }));
    setEditingTechDecCompanyIdx(nextList.length - 1);
    setTempTechDecCompany(newItem);
  };

  const startEditTechDecCompany = (idx, decision) => {
    setEditingTechDecCompanyIdx(idx);
    setTempTechDecCompany({ ...decision });
  };

  const saveTechDecCompany = (idx) => {
    const nextList = [...procedures.technicalDecision.companiesDecisions];
    nextList[idx] = tempTechDecCompany;
    setProcedures((prev) => ({
      ...prev,
      technicalDecision: {
        ...prev.technicalDecision,
        companiesDecisions: nextList,
      },
    }));
    setEditingTechDecCompanyIdx(-1);
    setTempTechDecCompany(null);
  };

  const cancelTechDecCompanyEdit = (idx) => {
    const decision = procedures.technicalDecision.companiesDecisions[idx];
    if (!decision.companyName && !decision.decisionReason) {
      const nextList = [...procedures.technicalDecision.companiesDecisions];
      nextList.splice(idx, 1);
      setProcedures((prev) => ({
        ...prev,
        technicalDecision: {
          ...prev.technicalDecision,
          companiesDecisions: nextList,
        },
      }));
    }
    setEditingTechDecCompanyIdx(-1);
    setTempTechDecCompany(null);
  };

  // ----- MODALS STATE -----
  const [modalState, setModalState] = useState({
    isOpen: false,
    type: "",
    data: null,
    index: -1,
  });
  const closeModal = () =>
    setModalState({ isOpen: false, type: "", data: null, index: -1 });

  const handleModalSave = (updatedData) => {
    const { type, index } = modalState;

    setProcedures((prev) => {
      const next = { ...prev };

      if (type === "techOpenMember") {
        const nextMembers = [...prev.technicalOpening.committeeMembers];
        if (index >= 0) nextMembers[index] = updatedData;
        else nextMembers.push(updatedData);
        next.technicalOpening = {
          ...prev.technicalOpening,
          committeeMembers: nextMembers,
        };
      } else if (type === "techOpenOffer") {
        const nextOffers = [...prev.technicalOpening.offersDetails];
        if (index >= 0) nextOffers[index] = updatedData;
        else nextOffers.push(updatedData);
        next.technicalOpening = {
          ...prev.technicalOpening,
          offersDetails: nextOffers,
        };
      } else if (type === "techDecMember") {
        const nextMembers = [...prev.technicalDecision.committeeMembers];
        if (index >= 0) nextMembers[index] = updatedData;
        else nextMembers.push(updatedData);
        next.technicalDecision = {
          ...prev.technicalDecision,
          committeeMembers: nextMembers,
        };
      } else if (type === "techDecCompany") {
        const nextDecisions = [...prev.technicalDecision.companiesDecisions];
        if (index >= 0) nextDecisions[index] = updatedData;
        else nextDecisions.push(updatedData);
        next.technicalDecision = {
          ...prev.technicalDecision,
          companiesDecisions: nextDecisions,
        };
      }

      return next;
    });
    closeModal();
  };

  const handleModalDelete = (type, index) => {
    if (!window.confirm("هل تريد الحذف بالتأكيد؟")) return;

    setProcedures((prev) => {
      const next = { ...prev };
      if (type === "techOpenMember") {
        const nextMembers = [...prev.technicalOpening.committeeMembers];
        nextMembers.splice(index, 1);
        next.technicalOpening = {
          ...prev.technicalOpening,
          committeeMembers: nextMembers,
        };
      } else if (type === "techOpenOffer") {
        const nextOffers = [...prev.technicalOpening.offersDetails];
        nextOffers.splice(index, 1);
        next.technicalOpening = {
          ...prev.technicalOpening,
          offersDetails: nextOffers,
        };
      } else if (type === "techDecMember") {
        const nextMembers = [...prev.technicalDecision.committeeMembers];
        nextMembers.splice(index, 1);
        next.technicalDecision = {
          ...prev.technicalDecision,
          committeeMembers: nextMembers,
        };
      } else if (type === "techDecCompany") {
        const nextDecisions = [...prev.technicalDecision.companiesDecisions];
        nextDecisions.splice(index, 1);
        next.technicalDecision = {
          ...prev.technicalDecision,
          companiesDecisions: nextDecisions,
        };
      }
      return next;
    });
  };

  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedProjectOption,
    onSelect: handleProjectSelect,
  });

  const formatMyDate = (d) => {
    if (!d) return "";
    return new Date(d).toISOString().slice(0, 10);
  };

  const procedureStats = useMemo(
    () => [
      { label: "عروض الشركات", value: procedures.offers?.length || 0 },
      {
        label: "أعضاء الفتح",
        value: procedures.technicalOpening?.committeeMembers?.length || 0,
      },
      {
        label: "تفاصيل العروض",
        value: procedures.technicalOpening?.offersDetails?.length || 0,
      },
      {
        label: "قرارات البت",
        value: procedures.technicalDecision?.companiesDecisions?.length || 0,
      },
    ],
    [procedures],
  );

  return (
    <div
      dir="rtl"
      className="contracts-procedures-page min-h-screen px-3 py-4 text-slate-900 sm:px-5 lg:px-8"
    >
      <div className="mx-auto max-w-10xl space-y-6">
        {/* Header */}
        <Card className="cp-panel overflow-hidden p-0">
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="cp-kicker">
                  {isContractsOffice
                    ? "إدارة العقود"
                    : "إدارة الإجراءات الفنية"}
                </span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                    الإجراءات الفنية
                  </h1>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[34rem]">
                {procedureStats.map((stat) => (
                  <div key={stat.label} className="cp-stat-card">
                    <p className="text-xs font-semibold text-slate-500">
                      {stat.label}
                    </p>
                    <p className="mt-1 text-2xl font-black text-slate-900">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card className="cp-panel overflow-hidden p-0">
          <div className="grid gap-5 bg-slate-50/70 px-5 py-5 sm:px-7 lg:grid-cols-[1fr_auto] lg:px-8">
            {taskContext.isTaskContext ? (
              <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedProjectOption?.label} />
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <AppSelect
                options={options}
                label="اختر المصدر (عقد / مقايسة / مشتريات / مستخلص)"
                placeholder="-- اختر من القائمة --"
                value={selectedProjectOption}
                onChange={handleProjectSelect}
                isLoading={searchLoading}
                isClearable
                />
              </div>
            )}
            <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm lg:min-w-64">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                الحالة الحالية
              </p>
              <p className="mt-1 text-sm font-bold text-slate-800">
                {selectedProjectOption
                  ? selectedProjectOption.label
                  : "لم يتم اختيار مصدر"}
              </p>
            </div>
          </div>
        </Card>

        {selectedProject && (
          <>
            <Card className="cp-panel p-5 sm:p-7">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-end">
                <Input
                  label="كود المشروع"
                  value={selectedProject.projectCode || "-"}
                  readOnly
                />
                <Input
                  label="اسم المشروع"
                  value={selectedProject.projectName || "-"}
                  onChange={(e) =>
                    setSelectedProject((prev) => ({
                      ...prev,
                      projectName: e.target.value,
                    }))
                  }
                />
                <div className="lg:col-span-1">
                  <AppSelect
                    label="الجهة الطالبة"
                    placeholder="-- اختر الجهة الطالبة --"
                    isCreatable={true}
                    loadOptionsFn={getOwnerEntity}
                    createOptionsFn={createOwnerEntity}
                    value={
                      selectedProject.requestingEntity
                        ? {
                            value:
                              selectedProject.requestingEntity?._id ||
                              selectedProject.requestingEntity,
                            label:
                              selectedProject.requestingEntityName ||
                              selectedProject.ownerEntity?.name ||
                              "...",
                          }
                        : null
                    }
                    onChange={(opt) => {
                      setSelectedProject((prev) => ({
                        ...prev,
                        requestingEntity: opt?.value || "",
                        requestingEntityName: opt?.label || "",
                      }));
                    }}
                    isClearable
                  />
                </div>
                <Input
                  label="التكلفة التقديرية"
                  value={selectedProject.estimatedCost || "-"}
                  onChange={(e) =>
                    setSelectedProject((prev) => ({
                      ...prev,
                      estimatedCost: e.target.value,
                    }))
                  }
                />
                <Input
                  label="اسلوب النشر والتعاقد"
                  value={selectedProject.publicationAndContractMethod || "-"}
                  onChange={(e) =>
                    setSelectedProject((prev) => ({
                      ...prev,
                      publicationAndContractMethod: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button onClick={saveAllProcedures} disabled={isLoading}>
                  {isLoading ? "جاري الحفظ..." : "حفظ جميع الإجراءات"}
                </Button>
              </div>
            </Card>

            {/* Committee Header */}
            <Card className="cp-panel border-t-4 border-t-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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

            {/* TABS */}
            <Card className="cp-panel p-5 sm:p-7">
              <div className="mb-5 flex flex-wrap gap-2 border-b border-slate-100 pb-4">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`rounded-xl px-4 py-3 text-sm font-bold transition-all duration-200 sm:px-5 ${
                      activeTab === t.id
                        ? "bg-slate-950 text-white shadow-lg shadow-slate-950/15"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: Offers */}
              {activeTab === "offers" && (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold">عروض الشركات </h3>
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        onClick={syncNominatedCompanies}
                      >
                        مزامنة الشركات المرشحة
                      </Button>
                      <Button variant="secondary" onClick={startAddOffer}>
                        + إضافة عرض
                      </Button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border border-gray-300 text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="border px-2 py-1">الشركة</th>
                          <th className="border px-2 py-1">الترتيب</th>
                          <th className="border px-2 py-1">رقم العرض</th>
                          <th className="border px-2 py-1">نوع العرض</th>
                          <th className="border px-2 py-1">تاريخ العرض</th>
                          <th className="border px-2 py-1">
                            تاريخ نهاية العرض
                          </th>
                          <th className="border px-2 py-1">الشروط الاضافية</th>
                          <th className="border px-2 py-1">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {procedures.offers.map((offer, idx) => (
                          <tr
                            key={idx}
                            className={
                              editingOfferIdx === idx ? "bg-primary-50" : ""
                            }
                          >
                            {editingOfferIdx === idx ? (
                              <>
                                <td className="border px-1 py-1">
                                  <input
                                    className="w-full px-2 py-1 border rounded"
                                    placeholder="اسم الشركة"
                                    value={tempOffer.companyName || ""}
                                    onChange={(e) =>
                                      setTempOffer({
                                        ...tempOffer,
                                        companyName: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border px-1 py-1">
                                  <input
                                    className="w-20 px-2 py-1 border rounded text-center"
                                    placeholder="الترتيب"
                                    value={tempOffer.ranking || ""}
                                    onChange={(e) =>
                                      setTempOffer({
                                        ...tempOffer,
                                        ranking: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border px-1 py-1">
                                  <input
                                    className="w-full px-2 py-1 border rounded"
                                    placeholder="رقم العرض"
                                    value={tempOffer.offerNumber || ""}
                                    onChange={(e) =>
                                      setTempOffer({
                                        ...tempOffer,
                                        offerNumber: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border px-1 py-1">
                                  <select
                                    className="w-full px-2 py-1 border rounded"
                                    value={tempOffer.offerType || ""}
                                    onChange={(e) =>
                                      setTempOffer({
                                        ...tempOffer,
                                        offerType: e.target.value,
                                      })
                                    }
                                  >
                                    <option value="عرض اساسي">عرض اساسي</option>
                                    <option value="عرض بديل">عرض بديل</option>
                                  </select>
                                </td>
                                <td className="border px-1 py-1">
                                  <input
                                    type="date"
                                    className="w-full px-2 py-1 border rounded"
                                    value={
                                      tempOffer.offerDate
                                        ? new Date(tempOffer.offerDate)
                                            .toISOString()
                                            .slice(0, 10)
                                        : ""
                                    }
                                    onChange={(e) =>
                                      setTempOffer({
                                        ...tempOffer,
                                        offerDate: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border px-1 py-1">
                                  <input
                                    type="date"
                                    className="w-full px-2 py-1 border rounded"
                                    value={
                                      tempOffer.offerEndDate
                                        ? new Date(tempOffer.offerEndDate)
                                            .toISOString()
                                            .slice(0, 10)
                                        : ""
                                    }
                                    onChange={(e) =>
                                      setTempOffer({
                                        ...tempOffer,
                                        offerEndDate: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border px-1 py-1">
                                  <input
                                    className="w-full px-2 py-1 border rounded"
                                    placeholder="الشروط الاضافية"
                                    value={tempOffer.additionalConditions || ""}
                                    onChange={(e) =>
                                      setTempOffer({
                                        ...tempOffer,
                                        additionalConditions: e.target.value,
                                      })
                                    }
                                  />
                                </td>
                                <td className="border px-1 py-1 text-center whitespace-nowrap">
                                  <button
                                    onClick={() => saveOffer(idx)}
                                    className="text-green-600 mx-1 font-bold"
                                  >
                                    حفظ
                                  </button>
                                  <button
                                    onClick={() => cancelOfferEdit(idx)}
                                    className="text-gray-600 mx-1"
                                  >
                                    إلغاء
                                  </button>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="border px-2 py-1">
                                  {getCompanyName(
                                    offer.company?._id || offer.company,
                                  ) ||
                                    offer.companyName ||
                                    offer.company?.companyName ||
                                    offer.company?.name ||
                                    "-"}
                                </td>
                                <td className="border px-2 py-1 text-center">
                                  {offer.ranking || "-"}
                                </td>
                                <td className="border px-2 py-1 text-center">
                                  {offer.offerNumber || "-"}
                                </td>
                                <td className="border px-2 py-1 text-center">
                                  {offer.offerType || "-"}
                                </td>
                                <td className="border px-2 py-1 text-center">
                                  {formatMyDate(offer.offerDate) || "-"}
                                </td>
                                <td className="border px-2 py-1 text-center">
                                  {formatMyDate(offer.offerEndDate) || "-"}
                                </td>
                                <td className="border px-2 py-1">
                                  {offer.additionalConditions || "-"}
                                </td>
                                <td className="border px-2 py-1 text-center whitespace-nowrap">
                                  <button
                                    onClick={() => startEditOffer(idx, offer)}
                                    className="text-blue-600 mx-1"
                                  >
                                    ✏️
                                  </button>
                                  <button
                                    onClick={() => handleOfferDelete(idx)}
                                    className="text-red-600 mx-1"
                                  >
                                    🗑️
                                  </button>
                                </td>
                              </>
                            )}
                          </tr>
                        ))}
                        {procedures.offers.length === 0 && (
                          <tr>
                            <td
                              colSpan="5"
                              className="text-center py-4 text-gray-400"
                            >
                              لا توجد عروض مضافة
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 2: Tech Opening */}
              {activeTab === "technicalOpening" && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
                  {/* Project Details row inside Technical Opening tab */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <div className="lg:col-span-1">
                      <AppSelect
                        label="الجهة الطالبة"
                        placeholder="-- اختر الجهة الطالبة --"
                        isCreatable={true}
                        loadOptionsFn={getOwnerEntity}
                        createOptionsFn={createOwnerEntity}
                        value={
                          selectedProject.requestingEntity
                            ? {
                                value:
                                  selectedProject.requestingEntity?._id ||
                                  selectedProject.requestingEntity,
                                label:
                                  selectedProject.requestingEntityName ||
                                  selectedProject.ownerEntity?.name ||
                                  "...",
                              }
                            : null
                        }
                        onChange={(opt) => {
                          setSelectedProject((prev) => ({
                            ...prev,
                            requestingEntity: opt?.value || "",
                            requestingEntityName: opt?.label || "",
                          }));
                        }}
                        isClearable
                      />
                    </div>
                    <Input
                      label="اسلوب النشر والتعاقد"
                      value={selectedProject.publicationAndContractMethod || ""}
                      onChange={(e) =>
                        setSelectedProject((prev) => ({
                          ...prev,
                          publicationAndContractMethod: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="font-bold">أعضاء لجنة الفتح</h3>
                      <div className="flex gap-2 items-center">
                        <div className="flex gap-1.5 border-l border-gray-300 pl-2">
                          <Button
                            variant="primary"
                            className="h-8 px-2 text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all"
                          >
                            طباعة نموذج 6/أ
                          </Button>
                          <Button
                            variant="primary"
                            className="h-8 px-2 text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all"
                          >
                            طباعة نموذج 6/ب
                          </Button>
                          <Button
                            variant="primary"
                            className="h-8 px-2 text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all"
                          >
                            طباعة نموذج 6/ج
                          </Button>
                          <Button
                            variant="primary"
                            className="h-8 px-2 text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all"
                          >
                            نموذج 6/ب 182
                          </Button>
                        </div>
                        <Button
                          variant="secondary"
                          onClick={startAddTechMember}
                        >
                          + إضافة عضو
                        </Button>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border border-gray-300 text-sm">
                        <thead className="bg-gray-100">
                          <tr>
                            <th className="border px-2 py-1">الرتبة</th>
                            <th className="border px-2 py-1">الاسم</th>
                            <th className="border px-2 py-1">الوظيفة</th>
                            <th className="border px-2 py-1">يعمل</th>
                            <th className="border px-2 py-1">الإجراءات</th>
                          </tr>
                        </thead>
                        <tbody>
                          {procedures.technicalOpening.committeeMembers.map(
                            (m, idx) => (
                              <tr
                                key={idx}
                                className={
                                  editingTechMemberIdx === idx
                                    ? "bg-primary-50"
                                    : ""
                                }
                              >
                                {editingTechMemberIdx === idx ? (
                                  <>
                                    <td className="border px-1 py-1">
                                      <input
                                        className="w-full px-2 py-1 border rounded"
                                        value={tempTechMember.rank || ""}
                                        onChange={(e) =>
                                          setTempTechMember({
                                            ...tempTechMember,
                                            rank: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input
                                        className="w-full px-2 py-1 border rounded"
                                        value={tempTechMember.name || ""}
                                        onChange={(e) =>
                                          setTempTechMember({
                                            ...tempTechMember,
                                            name: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input
                                        className="w-full px-2 py-1 border rounded"
                                        value={tempTechMember.position || ""}
                                        onChange={(e) =>
                                          setTempTechMember({
                                            ...tempTechMember,
                                            position: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1 text-center">
                                      <input
                                        type="checkbox"
                                        checked={tempTechMember.isActive}
                                        onChange={(e) =>
                                          setTempTechMember({
                                            ...tempTechMember,
                                            isActive: e.target.checked,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1 text-center whitespace-nowrap">
                                      <button
                                        onClick={() => saveTechMember(idx)}
                                        className="text-green-600 mx-1 font-bold"
                                      >
                                        حفظ
                                      </button>
                                      <button
                                        onClick={() =>
                                          cancelTechMemberEdit(idx)
                                        }
                                        className="text-gray-600 mx-1"
                                      >
                                        إلغاء
                                      </button>
                                    </td>
                                  </>
                                ) : (
                                  <>
                                    <td className="border px-2 py-1">
                                      {m.rank || "-"}
                                    </td>
                                    <td className="border px-2 py-1">
                                      {m.name || "-"}
                                    </td>
                                    <td className="border px-2 py-1">
                                      {m.position || "-"}
                                    </td>
                                    <td className="border px-2 py-1 text-center">
                                      {m.isActive ? "نعم" : "لا"}
                                    </td>
                                    <td className="border px-2 py-2 text-center whitespace-nowrap">
                                      <div className="inline-flex flex-col gap-2 items-center min-w-[220px]">
                                        <div className="flex gap-4 justify-center w-full border-b border-gray-100 pb-2">
                                          <button
                                            onClick={() =>
                                              startEditTechMember(idx, m)
                                            }
                                            className="text-xl hover:scale-110 transition-transform"
                                            title="تعديل"
                                          >
                                            ✏️
                                          </button>
                                          <button
                                            onClick={() =>
                                              handleModalDelete(
                                                "techOpenMember",
                                                idx,
                                              )
                                            }
                                            className="text-xl hover:scale-110 transition-transform"
                                            title="حذف"
                                          >
                                            🗑️
                                          </button>
                                        </div>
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

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="font-bold">تفاصيل العروض - الفتح الفني</h3>
                      <Button variant="secondary" onClick={startAddTechOffer}>
                        + إضافة تفاصيل عرض
                      </Button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border border-gray-300 text-sm">
                        <thead className="bg-gray-100">
                          <tr>
                            <th className="border px-2 py-1">المسلسل</th>
                            <th className="border px-2 py-1">الكود</th>
                            <th className="border px-2 py-1">الشركة</th>
                            <th className="border px-2 py-1">نوع العرض</th>
                            <th className="border px-2 py-1">
                              التأمين الابتدائي
                            </th>
                            <th className="border px-2 py-1">
                              الموافقة الأمنية
                            </th>
                            <th className="border px-2 py-1">عدد الأوراق</th>
                            <th className="border px-2 py-1">نوع الورقة</th>
                            <th className="border px-2 py-1">تاريخ العرض</th>
                            <th className="border px-2 py-1">تم</th>
                            <th className="border px-2 py-1">الإجراءات</th>
                          </tr>
                        </thead>
                        <tbody>
                          {procedures.technicalOpening.offersDetails.map(
                            (o, idx) => (
                              <tr
                                key={idx}
                                className={
                                  editingTechOfferIdx === idx
                                    ? "bg-primary-50"
                                    : ""
                                }
                              >
                                {editingTechOfferIdx === idx ? (
                                  <>
                                    <td className="border px-1 py-1">
                                      <input
                                        className="w-20 px-2 py-1 border rounded"
                                        value={tempTechOffer.serial || ""}
                                        onChange={(e) =>
                                          setTempTechOffer({
                                            ...tempTechOffer,
                                            serial: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input
                                        className="w-24 px-2 py-1 border rounded"
                                        value={tempTechOffer.code || ""}
                                        onChange={(e) =>
                                          setTempTechOffer({
                                            ...tempTechOffer,
                                            code: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <div style={{ minWidth: "150px" }}>
                                        <AppSelect
                                          size="sm"
                                          options={companyOptions}
                                          value={companyOptions.find(
                                            (o) =>
                                              o.value === tempTechOffer.company,
                                          )}
                                          onChange={(val) =>
                                            setTempTechOffer({
                                              ...tempTechOffer,
                                              company: val?.value || "",
                                              securityApproval:
                                                val?.securityApprovalNumber ||
                                                tempTechOffer.securityApproval,
                                            })
                                          }
                                          label="الشركة"
                                          isCreatable={false}
                                          menuPortalTarget={document.body}
                                        />
                                      </div>
                                    </td>
                                    <td className="border px-1 py-1">
                                      <select
                                        className="w-full px-2 py-1 border rounded"
                                        value={tempTechOffer.offerType || ""}
                                        onChange={(e) =>
                                          setTempTechOffer({
                                            ...tempTechOffer,
                                            offerType: e.target.value,
                                          })
                                        }
                                      >
                                        <option value="عرض اساسي">
                                          عرض اساسي
                                        </option>
                                        <option value="عرض بديل">
                                          عرض بديل
                                        </option>
                                      </select>
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input
                                        className="w-24 px-2 py-1 border rounded"
                                        value={
                                          tempTechOffer.initialInsurance || ""
                                        }
                                        onChange={(e) =>
                                          setTempTechOffer({
                                            ...tempTechOffer,
                                            initialInsurance: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input
                                        className="w-24 px-2 py-1 border rounded"
                                        value={
                                          tempTechOffer.securityApproval || ""
                                        }
                                        onChange={(e) =>
                                          setTempTechOffer({
                                            ...tempTechOffer,
                                            securityApproval: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input
                                        className="w-20 px-2 py-1 border rounded"
                                        value={
                                          tempTechOffer.numberOfPapers || ""
                                        }
                                        onChange={(e) =>
                                          setTempTechOffer({
                                            ...tempTechOffer,
                                            numberOfPapers: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input
                                        className="w-full px-2 py-1 border rounded"
                                        value={tempTechOffer.paperType || ""}
                                        onChange={(e) =>
                                          setTempTechOffer({
                                            ...tempTechOffer,
                                            paperType: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1">
                                      <input
                                        type="date"
                                        className="w-full px-2 py-1 border rounded"
                                        value={
                                          tempTechOffer.offerDate
                                            ? new Date(tempTechOffer.offerDate)
                                                .toISOString()
                                                .slice(0, 10)
                                            : ""
                                        }
                                        onChange={(e) =>
                                          setTempTechOffer({
                                            ...tempTechOffer,
                                            offerDate: e.target.value,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1 text-center">
                                      <input
                                        type="checkbox"
                                        checked={tempTechOffer.isDone}
                                        onChange={(e) =>
                                          setTempTechOffer({
                                            ...tempTechOffer,
                                            isDone: e.target.checked,
                                          })
                                        }
                                      />
                                    </td>
                                    <td className="border px-1 py-1 text-center whitespace-nowrap">
                                      <button
                                        onClick={() => saveTechOffer(idx)}
                                        className="text-green-600 mx-1 font-bold"
                                      >
                                        حفظ
                                      </button>
                                      <button
                                        onClick={() => cancelTechOfferEdit(idx)}
                                        className="text-gray-600 mx-1"
                                      >
                                        إلغاء
                                      </button>
                                    </td>
                                  </>
                                ) : (
                                  <>
                                    <td className="border px-2 py-1">
                                      {o.serial || "-"}
                                    </td>
                                    <td className="border px-2 py-1">
                                      {o.code || "-"}
                                    </td>
                                    <td className="border px-2 py-1">
                                      {o.company || "-"}
                                    </td>
                                    <td className="border px-2 py-1">
                                      {o.offerType || "-"}
                                    </td>
                                    <td className="border px-2 py-1">
                                      {o.initialInsurance || "-"}
                                    </td>
                                    <td className="border px-2 py-1">
                                      {o.securityApproval || "-"}
                                    </td>
                                    <td className="border px-2 py-1">
                                      {o.numberOfPapers || "-"}
                                    </td>
                                    <td className="border px-2 py-1">
                                      {o.paperType || "-"}
                                    </td>
                                    <td className="border px-2 py-1">
                                      {formatMyDate(o.offerDate) || "-"}
                                    </td>
                                    <td className="border px-2 py-1 text-center">
                                      {o.isDone ? "نعم" : "لا"}
                                    </td>
                                    <td className="border px-2 py-1 text-center whitespace-nowrap">
                                      <button
                                        onClick={() =>
                                          startEditTechOffer(idx, o)
                                        }
                                        className="text-blue-600 mx-1"
                                      >
                                        ✏️
                                      </button>
                                      <button
                                        onClick={() =>
                                          handleModalDelete(
                                            "techOpenOffer",
                                            idx,
                                          )
                                        }
                                        className="text-red-600 mx-1"
                                      >
                                        🗑️
                                      </button>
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
              )}

              {/* TAB 3: Tech Decision */}
              {activeTab === "technicalDecision" && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="font-bold">أعضاء لجنة البت</h3>
                      <div className="flex gap-2 items-center">
                        <div className="flex gap-1.5 border-l border-gray-300 pl-2">
                          <Button
                            variant="primary"
                            className="h-8 px-2 text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all"
                          >
                            طباعة نموذج 7
                          </Button>
                          <Button
                            variant="primary"
                            className="h-8 px-2 text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all"
                          >
                            طباعة نموذج 8
                          </Button>
                          <Button
                            variant="primary"
                            className="h-8 px-2 text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all"
                          >
                            طباعة نموذج 10/أ
                          </Button>
                          <Button
                            variant="primary"
                            className="h-8 px-2 text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all"
                          >
                            طباعة نموذج 10/ب
                          </Button>
                          <Button
                            variant="primary"
                            className="h-8 px-2 text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all"
                          >
                            طباعة نموذج 11/أ
                          </Button>
                        </div>
                        <Button
                          variant="secondary"
                          onClick={startAddTechDecMember}
                        >
                          + إضافة عضو
                        </Button>
                      </div>
                    </div>
                    <table className="w-full border border-gray-300 text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="border px-2 py-1">الرتبة</th>
                          <th className="border px-2 py-1">الاسم</th>
                          <th className="border px-2 py-1">تم التوقيع</th>
                          <th className="border px-2 py-1 text-center">
                            الإجراءات
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {procedures.technicalDecision.committeeMembers.map(
                          (m, idx) => (
                            <tr
                              key={idx}
                              className={
                                editingTechDecMemberIdx === idx
                                  ? "bg-primary-50"
                                  : ""
                              }
                            >
                              {editingTechDecMemberIdx === idx ? (
                                <>
                                  <td className="border px-1 py-1">
                                    <input
                                      className="w-full px-2 py-1 border rounded"
                                      value={tempTechDecMember.rank || ""}
                                      onChange={(e) =>
                                        setTempTechDecMember({
                                          ...tempTechDecMember,
                                          rank: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border px-1 py-1">
                                    <input
                                      className="w-full px-2 py-1 border rounded"
                                      value={tempTechDecMember.name || ""}
                                      onChange={(e) =>
                                        setTempTechDecMember({
                                          ...tempTechDecMember,
                                          name: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border px-1 py-1 text-center">
                                    <input
                                      type="checkbox"
                                      checked={tempTechDecMember.isSigned}
                                      onChange={(e) =>
                                        setTempTechDecMember({
                                          ...tempTechDecMember,
                                          isSigned: e.target.checked,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border px-1 py-1 text-center whitespace-nowrap">
                                    <button
                                      onClick={() => saveTechDecMember(idx)}
                                      className="text-green-600 mx-1 font-bold"
                                    >
                                      حفظ
                                    </button>
                                    <button
                                      onClick={() =>
                                        cancelTechDecMemberEdit(idx)
                                      }
                                      className="text-gray-600 mx-1"
                                    >
                                      إلغاء
                                    </button>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td className="border px-2 py-1">
                                    {m.rank || "-"}
                                  </td>
                                  <td className="border px-2 py-1">
                                    {m.name || "-"}
                                  </td>
                                  <td className="border px-2 py-1 text-center">
                                    {m.isSigned ? "نعم" : "لا"}
                                  </td>
                                  <td className="border px-2 py-1 text-center whitespace-nowrap">
                                    <button
                                      onClick={() =>
                                        startEditTechDecMember(idx, m)
                                      }
                                      className="text-blue-600 mx-1"
                                    >
                                      ✏️
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleModalDelete("techDecMember", idx)
                                      }
                                      className="text-red-600 mx-1"
                                    >
                                      🗑️
                                    </button>
                                  </td>
                                </>
                              )}
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="font-bold">قرارات البت للشركات</h3>
                      <Button
                        variant="secondary"
                        onClick={startAddTechDecCompany}
                      >
                        + إضافة قرار لشركة
                      </Button>
                    </div>
                    <table className="w-full border border-gray-300 text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="border px-2 py-1">الشركة</th>
                          <th className="border px-2 py-1">نوع العرض</th>
                          <th className="border px-2 py-1">القرار</th>
                          <th className="border px-2 py-1">اسباب القرار</th>
                          <th className="border px-2 py-1">تاريخ القرار</th>
                          <th className="border px-2 py-1 text-center">
                            الإجراءات
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {procedures.technicalDecision.companiesDecisions.map(
                          (c, idx) => (
                            <tr
                              key={idx}
                              className={
                                editingTechDecCompanyIdx === idx
                                  ? "bg-primary-50"
                                  : ""
                              }
                            >
                              {editingTechDecCompanyIdx === idx ? (
                                <>
                                  <td className="border px-1 py-1">
                                    <div style={{ minWidth: "150px" }}>
                                      <AppSelect
                                        size="sm"
                                        options={companyOptions}
                                        value={companyOptions.find(
                                          (o) =>
                                            o.value ===
                                            tempTechDecCompany.company,
                                        )}
                                        onChange={(val) =>
                                          setTempTechDecCompany({
                                            ...tempTechDecCompany,
                                            company: val?.value || "",
                                            companyName: val?.label || "",
                                          })
                                        }
                                        label="الشركة"
                                        isCreatable={false}
                                        menuPortalTarget={document.body}
                                      />
                                    </div>
                                  </td>
                                  <td className="border px-1 py-1">
                                    <select
                                      className="w-full px-2 py-1 border rounded"
                                      value={tempTechDecCompany.offerType || ""}
                                      onChange={(e) =>
                                        setTempTechDecCompany({
                                          ...tempTechDecCompany,
                                          offerType: e.target.value,
                                        })
                                      }
                                    >
                                      <option value="عرض اساسي">
                                        عرض اساسي
                                      </option>
                                      <option value="عرض بديل">عرض بديل</option>
                                    </select>
                                  </td>
                                  <td className="border px-1 py-1">
                                    <select
                                      className="w-full px-2 py-1 border rounded"
                                      value={
                                        tempTechDecCompany.committeeDecision ||
                                        ""
                                      }
                                      onChange={(e) =>
                                        setTempTechDecCompany({
                                          ...tempTechDecCompany,
                                          committeeDecision: e.target.value,
                                        })
                                      }
                                    >
                                      <option value="مقبول">مقبول</option>
                                      <option value="مرفوض">مرفوض</option>
                                      <option value="تحت الدراسة">
                                        تحت الدراسة
                                      </option>
                                    </select>
                                  </td>
                                  <td className="border px-1 py-1">
                                    <input
                                      className="w-full px-2 py-1 border rounded"
                                      value={
                                        tempTechDecCompany.decisionReason || ""
                                      }
                                      onChange={(e) =>
                                        setTempTechDecCompany({
                                          ...tempTechDecCompany,
                                          decisionReason: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border px-1 py-1">
                                    <input
                                      type="date"
                                      className="w-full px-2 py-1 border rounded"
                                      value={
                                        tempTechDecCompany.decisionDate
                                          ? new Date(
                                              tempTechDecCompany.decisionDate,
                                            )
                                              .toISOString()
                                              .slice(0, 10)
                                          : ""
                                      }
                                      onChange={(e) =>
                                        setTempTechDecCompany({
                                          ...tempTechDecCompany,
                                          decisionDate: e.target.value,
                                        })
                                      }
                                    />
                                  </td>
                                  <td className="border px-1 py-1 text-center whitespace-nowrap">
                                    <button
                                      onClick={() => saveTechDecCompany(idx)}
                                      className="text-green-600 mx-1 font-bold"
                                    >
                                      حفظ
                                    </button>
                                    <button
                                      onClick={() =>
                                        cancelTechDecCompanyEdit(idx)
                                      }
                                      className="text-gray-600 mx-1"
                                    >
                                      إلغاء
                                    </button>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td className="border px-2 py-1">
                                    {c.companyName || "-"}
                                  </td>
                                  <td className="border px-2 py-1">
                                    {c.offerType || "-"}
                                  </td>
                                  <td className="border px-2 py-1 text-center">
                                    <span
                                      className={`px-2 py-1 rounded text-white text-xs ${c.committeeDecision === "مقبول" ? "bg-green-500" : c.committeeDecision === "مرفوض" ? "bg-red-500" : "bg-gray-500"}`}
                                    >
                                      {c.committeeDecision || "-"}
                                    </span>
                                  </td>
                                  <td className="border px-2 py-1">
                                    {c.decisionReason || c.decision || "-"}
                                  </td>
                                  <td className="border px-2 py-1">
                                    {formatMyDate(c.decisionDate) || "-"}
                                  </td>
                                  <td className="border px-2 py-1 text-center whitespace-nowrap">
                                    <button
                                      onClick={() =>
                                        startEditTechDecCompany(idx, c)
                                      }
                                      className="text-blue-600 mx-1"
                                    >
                                      ✏️
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleModalDelete("techDecCompany", idx)
                                      }
                                      className="text-red-600 mx-1"
                                    >
                                      🗑️
                                    </button>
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
              )}
            </Card>
          </>
        )}
      </div>

      {/* --- MODAL DECLARATIONS --- */}
      {modalState.isOpen && modalState.type.includes("Member") && (
        <MemberModal
          type={modalState.type}
          data={modalState.data}
          onSave={handleModalSave}
          onClose={closeModal}
        />
      )}
      {modalState.isOpen && modalState.type === "techOpenOffer" && (
        <TechOpenOfferModal
          data={modalState.data}
          onSave={handleModalSave}
          onClose={closeModal}
        />
      )}
      {modalState.isOpen && modalState.type === "techDecCompany" && (
        <TechDecCompanyModal
          data={modalState.data}
          onSave={handleModalSave}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

// --------- MODAL SUB-COMPONENTS ---------

function MemberModal({ type, data, onSave, onClose }) {
  const [formData, setFormData] = useState({ ...data });
  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <Modal isOpen={true} onClose={onClose} title="بيانات العضو" size="sm">
      <div className="space-y-4">
        <Input
          label="الصفة"
          name="rank"
          value={formData.rank || ""}
          onChange={handleChange}
        />
        <Input
          label="الاسم"
          name="name"
          value={formData.name || ""}
          onChange={handleChange}
        />
        <Input
          label="الوظيفة"
          name="position"
          value={formData.position || ""}
          onChange={handleChange}
        />
        <div className="flex items-center gap-2 pt-2">
          <input
            type="checkbox"
            checked={
              type.includes("techOpen") ? formData.isActive : formData.isSigned
            }
            onChange={(e) =>
              setFormData({
                ...formData,
                [type.includes("techOpen") ? "isActive" : "isSigned"]:
                  e.target.checked,
              })
            }
          />
          <label>
            {type.includes("techOpen")
              ? "مفعل (Active)"
              : "تم التوقيع (Signed)"}
          </label>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t pt-4">
        <Button variant="secondary" onClick={onClose}>
          إلغاء
        </Button>
        <Button variant="primary" onClick={() => onSave(formData)}>
          حفظ
        </Button>
      </div>
    </Modal>
  );
}

function TechOpenOfferModal({ data, onSave, onClose }) {
  const [formData, setFormData] = useState({ ...data });
  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="تفاصيل العرض للفتح الفني"
      size="md"
    >
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="المسلسل"
          name="serial"
          value={formData.serial || ""}
          onChange={handleChange}
        />
        <Input
          label="كود العرض"
          name="code"
          value={formData.code || ""}
          onChange={handleChange}
        />
        <Input
          label="الشركة"
          name="company"
          value={formData.company || ""}
          onChange={handleChange}
        />
        <Input
          label="نوع العرض"
          name="offerType"
          value={formData.offerType || ""}
          onChange={handleChange}
        />
        <Input
          label="التأمين الابتدائي"
          name="initialInsurance"
          value={formData.initialInsurance || ""}
          onChange={handleChange}
        />
        <Input
          label="الموافقة الأمنية"
          name="securityApproval"
          value={formData.securityApproval || ""}
          onChange={handleChange}
        />
        <Input
          label="عدد المستندات"
          name="documentCount"
          type="number"
          value={formData.documentCount || ""}
          onChange={handleChange}
        />
        <Input
          label="نوع المستندات"
          name="documentType"
          value={formData.documentType || ""}
          onChange={handleChange}
        />
        <Input
          label="تاريخ العرض"
          name="offerDate"
          type="date"
          value={
            formData.offerDate
              ? new Date(formData.offerDate).toISOString().slice(0, 10)
              : ""
          }
          onChange={handleChange}
        />
        <div className="flex items-center gap-2 pt-6">
          <input
            type="checkbox"
            checked={formData.isDone || false}
            onChange={(e) =>
              setFormData({ ...formData, isDone: e.target.checked })
            }
          />
          <label>مستوفي الشروط</label>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t pt-4">
        <Button variant="secondary" onClick={onClose}>
          إلغاء
        </Button>
        <Button variant="primary" onClick={() => onSave(formData)}>
          حفظ
        </Button>
      </div>
    </Modal>
  );
}

function TechDecCompanyModal({ data, onSave, onClose }) {
  const [formData, setFormData] = useState({ ...data });
  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <Modal isOpen={true} onClose={onClose} title="قرارات البت" size="md">
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="الشركة"
          name="companyName"
          value={formData.companyName || ""}
          onChange={handleChange}
        />
        <Input
          label="نوع العرض"
          name="offerType"
          value={formData.offerType || ""}
          onChange={handleChange}
        />
        <div className="flex flex-col gap-1">
          <label className="font-bold text-sm">قرار اللجنة</label>
          <select
            className="border border-gray-300 rounded p-2"
            name="committeeDecision"
            value={formData.committeeDecision || ""}
            onChange={handleChange}
          >
            <option value="">-- اختر --</option>
            <option value="مقبول">مقبول</option>
            <option value="مرفوض">مرفوض</option>
            <option value="تحت الدراسة">تحت الدراسة</option>
          </select>
        </div>
        <Input
          label="تاريخ القرار"
          name="decisionDate"
          type="date"
          value={
            formData.decisionDate
              ? new Date(formData.decisionDate).toISOString().slice(0, 10)
              : ""
          }
          onChange={handleChange}
        />
        <div className="col-span-2">
          <Input
            label="القرار التفصيلي"
            name="decision"
            value={formData.decision || ""}
            onChange={handleChange}
          />
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t pt-4">
        <Button variant="secondary" onClick={onClose}>
          إلغاء
        </Button>
        <Button variant="primary" onClick={() => onSave(formData)}>
          حفظ
        </Button>
      </div>
    </Modal>
  );
}
