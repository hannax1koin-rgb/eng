import { useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { getAllContracts, getContract } from "../../../api/contractAPI";
import { getBillOfQuantities, getBillOfQuantitie } from "../../../api/billOfQuantitieAPI";
import { getProcurements, getProcurement } from "../../../api/procurementsAPI";
import { getSubprocurements, getSubprocurement } from "../../../api/subprocurementsAPI";
import { getExtractAdvances, getExtractAdvance } from "../../../api/extractAdvancesApi";
import { getProjects } from "../../../api/projectApi";

const toArray = (res, keys = []) => {
  if (Array.isArray(res)) return res;
  if (!res || typeof res !== "object") return [];
  for (const key of keys) {
    if (Array.isArray(res[key])) return res[key];
    if (Array.isArray(res?.data?.[key])) return res.data[key];
  }
  if (Array.isArray(res.data)) return res.data;
  return [];
};

const getEntityMeta = (entity = {}, type) => {
  const id = entity?._id || entity?.id;
  const code =
    entity?.projectCode ||
    entity?.contractNumber ||
    entity?.code ||
    entity?.number ||
    entity?.extractNumber ||
    "-";
  const name =
    entity?.projectName ||
    entity?.name ||
    entity?.title ||
    entity?.description ||
    entity?.itemDescription ||
    "بدون اسم";

  return {
    value: id,
    label: `${code} - ${name}`,
    entityType: type,
    entity,
  };
};

export const mapEntityToFields = (entity = {}, entityType = "") => {
  const project = entity?.project || (entityType === "project" ? entity : {});
  const ownerEntity = project?.ownerEntity || entity?.ownerEntity || {};
  const company = entity?.company || {};
  
  // Helper to ensure we don't return raw Object IDs as names
  const getName = (val) => {
    if (typeof val === "object" && val?.name) return val.name;
    if (typeof val === "string" && /^[0-9a-fA-F]{24}$/.test(val)) return ""; // It's an ID
    return val || "";
  };

  return {
    projectCode: entity?.projectCode || entity?.code || entity?.contractNumber || entity?.committeeNumber || project?.code || "",
    projectDuration: entity?.projectDuration || entity?.billOfQuantities?.projectDuration || "-",
    projectTypeCode: entity?.projectType || entity?.type || project?.contractingParty || project?.type || "",
    fiscalYear: entity?.financialYear || entity?.fiscalYear || project?.fiscalYear || project?.financialYear || "",
    projectName: entity?.projectName || entity?.name || entity?.title || entity?.contractName || project?.name || "",
    cardReceiptDate: entity?.cardReceiptDate || "",
    issueDate: entity?.issueDate || entity?.createdAt || "",
    procurementMethod: entity?.publicationAndContractMethod || entity?.procurementMethod || entity?.procurementType || "",
    actualStartDate: entity?.actualStartDate || entity?.startDate || "",
    actualEndDate: entity?.actualEndDate || entity?.endDate || "",
    requestingEntity: ownerEntity?._id || ownerEntity?.id || (typeof entity?.requestingEntity === "string" ? entity.requestingEntity : ""),
    requestingEntityName: getName(ownerEntity) || getName(entity?.requestingEntity),
    estimatedCost:
      entity?.estimatedCost?.value || entity?.estimatedCost || entity?.value || entity?.totalAmount || entity?.contractValue || project?.estimatedCost?.value || "",
    commitmentValue: entity?.commitmentValue || entity?.linkValue || entity?.contractValue || entity?.value || project?.currentValue || "0",
    exchangeValue: entity?.exchangeValue || entity?.disbursedValue || entity?.totalDisbursed || entity?.previousDisbursed || "0",
    responsibleBranch: entity?.executingBranchName || entity?.mainUnit || entity?.branchName || entity?.responsibleBranch || project?.location || "",
    beneficiaryEntity: getName(ownerEntity) || getName(entity?.beneficiaryEntity) || getName(entity?.beneficiaryName),
    companyName: company?.companyName || company?.name || entity?.companyName || "-",
    companyCode: company?.companyCode || entity?.companyCode || "-",
    bonusRate: entity?.bonusRate || "",
    financialBranchMemo: entity?.financialBranchMemo || "",
    publishDate: entity?.publishDate || entity?.publicationDate || project?.publicationDate || "",
    actualOpeningDate: entity?.actualOpeningDate || project?.actualOpeningDate || "",
    financialDecisionDate: entity?.financialDecisionDate || entity?.awardDate || "",
    technicalDecisionDate: entity?.technicalDecisionDate || entity?.technicalAwardDate || "",
    responsibleEmployee: entity?.responsibleEmployee || entity?.createdBy?.fullNameArabic || project?.createdBy?.fullNameArabic || "",
    mainProject: project?._id || project?.id || "",
    lastStatus: entity?.lastStatus || entity?.status || project?.status || "",
    sourceType: entityType,
  };
};

export default function useEntitySearch(options_param = {}) {
  const { allowedTypes = null } = options_param;
  const [selectedEntity, setSelectedEntity] = useState(null);

  const [contractsQ, boqsQ, procurementsQ, subprocurementsQ, extractsQ, projectsQ] = useQueries({
    queries: [
      { queryKey: ["publishing-contracts"], queryFn: () => getAllContracts({ page: 1, limit: 300 }) },
      { queryKey: ["publishing-boqs"], queryFn: () => getBillOfQuantities({ page: 1, limit: 300 }) },
      { queryKey: ["publishing-procurements"], queryFn: () => getProcurements({ page: 1, limit: 300 }) },
      { queryKey: ["publishing-subprocurements"], queryFn: () => getSubprocurements({ page: 1, limit: 300 }) },
      { queryKey: ["publishing-extract-advances"], queryFn: () => getExtractAdvances({ page: 1, limit: 300 }) },
      { queryKey: ["publishing-main-projects"], queryFn: () => getProjects({ page: 1, limit: 300 }) },
    ],
  });

  const contracts = toArray(contractsQ.data, ["contracts"]);
  const boqs = toArray(boqsQ.data, ["billOfQuantities", "boqs"]);
  const procurements = toArray(procurementsQ.data, ["procurements"]);
  const subprocurements = toArray(subprocurementsQ.data, ["subprocurements", "procurements"]);
  const extractAdvances = toArray(extractsQ.data, ["extractAdvances"]);
  const projects = toArray(projectsQ.data, ["projects", "results"]);

  const options = useMemo(() => {
    const all = [
      { id: "contract", label: "العقود", options: contracts.map((item) => getEntityMeta(item, "contract")) },
      { id: "boq", label: "المقايسات", options: boqs.map((item) => getEntityMeta(item, "boq")) },
      { id: "procurement", label: "أوامر التوريد", options: procurements.map((item) => getEntityMeta(item, "procurement")) },
      { id: "subprocurement", label: "طلبات التدبير", options: subprocurements.map((item) => getEntityMeta(item, "subprocurement")) },
      { id: "extractAdvance", label: "المستخلصات والسلف", options: extractAdvances.map((item) => getEntityMeta(item, "extractAdvance")) },
      { id: "project", label: "المشاريع", options: projects.map((item) => getEntityMeta(item, "project")) },
    ];

    if (!allowedTypes) return all;
    return all.filter((cat) => allowedTypes.includes(cat.id));
  }, [contracts, boqs, procurements, subprocurements, extractAdvances, allowedTypes]);

  const mainProjectOptions = useMemo(
    () =>
      projects.map((p) => ({
        value: p?._id || p?.id,
        label: `${p?.projectCode || p?.code || "-"} - ${p?.projectName || p?.name || "بدون اسم"}`,
        entityType: "project",
        entity: p,
      })),
    [projects]
  );

  const handleSelect = async (option, callback) => {
    if (!option) {
      setSelectedEntity(null);
      return null;
    }

    const resolver = {
      contract: getContract,
      boq: getBillOfQuantitie,
      procurement: getProcurement,
      subprocurement: getSubprocurement,
      extractAdvance: getExtractAdvance,
      project: (id) => projects.find(p => (p?._id || p?.id) === id) || { _id: id } // Using local find as a fallback
    }[option.entityType];

    const response = resolver ? await resolver(option.value) : null;
    const details = response?.data || response;
    const next = { ...option, details };
    setSelectedEntity(next);

    if (callback && typeof callback === "function") {
      callback(details);
    }

    return next;
  };

  return {
    options,
    isLoading: [contractsQ, boqsQ, procurementsQ, subprocurementsQ, extractsQ, projectsQ].some((q) => q.isLoading),
    selectedEntity,
    handleSelect,
    mainProjectOptions,
  };
}
