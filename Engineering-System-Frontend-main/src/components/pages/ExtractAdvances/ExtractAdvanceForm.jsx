import React, {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { Controller, useForm } from "react-hook-form";
import PageTitle from "../../ui/PageTitle/PageTitle";
import { getProjectsOptions } from "../../../api/projectApi";
import AppSelect from "../../ui/AppSelect/AppSelect";
import { getCompaniesOptions } from "../../../api/companyAPI";
import {
  getContractsOptions,
  getNextBatchNumber,
  getContract,
} from "../../../api/contractAPI";
import { getBillOfQuantitiesOptions } from "../../../api/billOfQuantitieAPI";
import Input from "../../ui/Input/Input";
import FileInput from "../../ui/FileInput/FileInput";
import toast from "react-hot-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createExtractAdvance,
  getExtractAdvance,
  updateExtractAdvance,
} from "../../../api/extractAdvancesApi";
import { useAuth } from "../../../hooks/useAuth";
import { useNavigate, useParams } from "react-router";
import Loading from "../../common/Loading/Loading";
import {
  getMaterialTransactions,
  getMaterialsByContract,
} from "../../../api/materialsAPI";
import Button from "../../ui/Button/Button";
import useFormPersistence from "../../../hooks/useFormPersistence";
import {
  calculateTotalDeduction,
  resolveMaterialRate,
  toSafeNumber,
} from "./deductionUtils";
import getFileUrl from "../../../utils/getDownladLink";
import { translateError } from "../../../utils/errorTranslator";
import { FiRefreshCcw } from "react-icons/fi";
// *** FIX: import the API function to fetch a single organizational unit ***
import { getOrganizationalUnit } from "../../../api/organizationUnitsAPI";
import { getLastOrganizationalUnit } from "../../../utils/organizationalUnitDisplay";

// أنواع المستخلصات
const extractTypeOptions = [
  { value: "جاري", label: "جاري" },
  { value: "ختامي", label: "ختامي" },
  { value: "اول ختامي", label: "اول ختامي" },
  { value: "تامين نهائي", label: "تامين نهائي" },
  { value: "سلفة", label: "سلفة" },
];

const attachmentFieldConfigs = [
  { key: "extractDocument", label: "المستخلص (PDF)", accept: ".pdf", requiredFor: ["جاري", "ختامي", "اول ختامي", "تامين نهائي"] },
  { key: "materialsCertificate", label: "شهادة الخامات (PDF)", accept: ".pdf", requiredFor: ["جاري", "ختامي", "اول ختامي"] },
  { key: "initialReceiptCommitteeRequest", label: "طلب لجنة الاستلام (PDF)", accept: ".pdf", requiredFor: ["ختامي", "اول ختامي"] },
  { key: "advanceDocument", label: "السلفة", accept: undefined, requiredFor: ["سلفة"] },
  { key: "executionCertificate", label: "شهادة نسبة التنفيذ (PDF)", accept: ".pdf", requiredFor: ["سلفة"] },
];

const normalizeAttachments = (attachments = {}) => {
  if (!attachments || typeof attachments !== "object") return [];

  return attachmentFieldConfigs
    .map((config) => {
      const path = attachments[config.key];
      if (!path) return null;

      return {
        ...config,
        path,
        url: getFileUrl(path),
        fileName: path.split("/").pop(),
      };
    })
    .filter(Boolean);
};

// التحقق من أن الملف هو PDF
const validatePdfFile = (files) => {
  if (!files || files.length === 0) return true;
  const file = files[0];
  if (
    file.type !== "application/pdf" &&
    !file.name.toLowerCase().endsWith(".pdf")
  ) {
    return false;
  }
  return true;
};

// تطبيع أي معرف عقد إلى نص صرف
const normalizeId = (val) => {
  if (!val) return null;
  if (typeof val === "string") return val;
  if (typeof val === "object") {
    if (val._id) return val._id.toString();
    if (typeof val.toString === "function") return val.toString();
  }
  return String(val);
};

const normalizeMaterialText = (value) => value?.trim().replace(/\s+/g, " ");
const normalizeOrganizationalUnitOption = (unit) => {
  if (!unit) return null;
  if (typeof unit === "string") {
    return { _id: unit, value: unit, label: unit, name: unit };
  }
  return {
    ...unit,
    _id: unit._id || unit.value,
    value: unit.value || unit._id,
    name: unit.name || unit.label,
    label: unit.label || unit.name,
  };
};

const resolveExtractTarget = (data) => {
  if (!data) return { id: null, type: null, entity: null };

  const contractEntity = data.contract;
  const boqEntity = data.billOfQuantities;
  const contractId = normalizeId(contractEntity);
  const boqId = normalizeId(boqEntity);

  if (contractId) {
    return { id: contractId, type: "contract", entity: contractEntity };
  }

  if (boqId) {
    return { id: boqId, type: "boq", entity: boqEntity };
  }

  return { id: null, type: null, entity: null };
};

const buildContractSelectionLabel = ({
  baseLabel,
  contractNumber,
  contractName,
  contractValue,
}) => {
  const resolvedBaseLabel =
    baseLabel ||
    [contractNumber, contractName].filter(Boolean).join(" - ") ||
    "غير محدد - غير محدد";

  return `عقد: ${resolvedBaseLabel} | القيمة: ${Number(contractValue || 0).toLocaleString()} `;
};

const buildBoqSelectionLabel = ({ baseLabel, boqName, contractValue }) => {
  const resolvedBaseLabel = baseLabel || boqName || "غير محدد";

  return `مقايسة: ${resolvedBaseLabel} | القيمة: ${Number(contractValue || 0).toLocaleString()}`;
};

const extractLastUnit = (entity) => {
  const rawUnit = getLastOrganizationalUnit(entity?.organizationalUnit);
  if (!rawUnit) return null;
  if (typeof rawUnit === "object") {
    const id = rawUnit._id || rawUnit.id || rawUnit.value;
    return {
      ...rawUnit,
      _id: id,
      value: id,
      name: rawUnit.name || rawUnit.label || rawUnit.title || id,
      label: rawUnit.label || rawUnit.name || rawUnit.title || id,
    };
  }

  return {
    _id: rawUnit,
    value: rawUnit,
    name: String(rawUnit),
    label: String(rawUnit),
  };
};

export default function ExtractAdvanceForm({ mode = "create" }) {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // الحالات المحلية
  const [materials, setMaterials] = useState([]);
  const [contractMaterials, setContractMaterials] = useState([]);
  const [previouslyDeductedMap, setPreviouslyDeductedMap] = useState({});
  const [
    totalAllocatedMaterialsOnProject,
    setTotalAllocatedMaterialsOnProject,
  ] = useState(0);
  const [selectedContractType, setSelectedContractType] = useState(null);
  const [steelPrice] = useState(1);
  const [cementPrice] = useState(1);
  const [previousNonAdvanceTotal, setPreviousNonAdvanceTotal] = useState(0);
  const [projectExtractMaterialsTotal, setProjectExtractMaterialsTotal] =
    useState(0);
  const [contractExtractMaterialsTotal, setContractExtractMaterialsTotal] =
    useState(0);
  const [activeTab, setActiveTab] = useState("basic");
  const isEditInitializing = useRef(false);

  // *** FIX: new state for organizational unit name display ***
  const [organizationalUnitName, setOrganizationalUnitName] = useState("");
  const [loadingUnitName, setLoadingUnitName] = useState(false);

  const isUpdate = mode === "update";

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm({
    defaultValues: {
      project: null,
      company: null,
      contract: null,
      committeeNumber: null,
      securityApprovalCode: "",
      contractNumber: "",
      contractName: "",
      projectName: "",
      companyName: "",
      subUnit: "",
      unitSub: "",
      organizationalUnit: null,
      contractValue: "",
      previousDisbursed: "",
      extractType: null,
      paymentNumber: "",
      extractValue: "",
      deductedMaterials: "",
      advanceValue: "",
      advancePercentage: "",
      executionPercentage: "",
      receiptDate: "",
      notes: "",
      extractDocument: null,
      materialsCertificate: null,
      initialReceiptCommitteeRequest: null,
      advanceDocument: null,
      executionCertificate: null,
    },
  });

  const watchCompany = watch("company");
  const watchProject = watch("project");
  const extractType = watch("extractType");
  const advancePercentage = watch("advancePercentage");
  const contractValue = watch("contractValue");
  const selectedContract = watch("contract");
  const extractValue = watch("extractValue");
  const deductedMaterials = watch("deductedMaterials");
  const advanceValue = watch("advanceValue");

  const selectedContractValue = selectedContract?.value;
  const selectedContractSourceType = selectedContract?.type;
  const selectedProjectValue = watchProject?.value;
  const extractTypeValue = extractType?.value;

  const { clearStorage } = useFormPersistence(
    "extract_advance_form",
    watch,
    setValue,
    mode,
  );

  // *** FIX: helper function to fetch the organizational unit name from its ID ***
  // *** FIX: helper function to fetch the organizational unit name from its ID ***
  const fetchOrganizationalUnitName = async (unitId) => {
      if (!unitId) return "";
      try {
          const response = await getOrganizationalUnit(unitId);
          // The response structure might be different - adjust based on your actual API response
          return response?.name || response?.data?.name || String(unitId);
      } catch (error) {
          console.error("Error fetching organizational unit:", error);
          return String(unitId);
      }
  };

  // Function to reset all form data and cache
  const handleResetForm = () => {
    // Reset all form fields to default values
    reset({
      project: null,
      company: null,
      contract: null,
      committeeNumber: null,
      securityApprovalCode: "",
      contractNumber: "",
      contractName: "",
      projectName: "",
      companyName: "",
      subUnit: "",
      unitSub: "",
      organizationalUnit: user?.role === "SUPER_ADMIN" ? { _id: "ك512", value: "ك512", label: "ك512", name: "ك512" } : user?.organizationalUnit ? normalizeOrganizationalUnitOption(user.organizationalUnit) : null,
      contractValue: "",
      previousDisbursed: "",
      extractType: null,
      paymentNumber: "",
      extractValue: "",
      deductedMaterials: "",
      advanceValue: "",
      advancePercentage: "",
      executionPercentage: "",
      receiptDate: "",
      notes: "",
      extractDocument: null,
      materialsCertificate: null,
      initialReceiptCommitteeRequest: null,
      advanceDocument: null,
      executionCertificate: null,
    });
    
    // Reset local state
    setMaterials([]);
    setContractMaterials([]);
    setPreviouslyDeductedMap({});
    setTotalAllocatedMaterialsOnProject(0);
    setSelectedContractType(null);
    setPreviousNonAdvanceTotal(0);
    setProjectExtractMaterialsTotal(0);
    setContractExtractMaterialsTotal(0);
    setOrganizationalUnitName(user?.role === "SUPER_ADMIN" ? "ك512" : "");
    
    // Clear persisted form data
    clearStorage();
    
    // Invalidate and refetch queries to clear cache
    queryClient.invalidateQueries({ queryKey: ["extractAdvances"] });
    queryClient.invalidateQueries({ queryKey: ["materialsByContract"] });
    
    toast.success("تم إعادة تعيين جميع البيانات بنجاح");
  };

  useEffect(() => {
    if (user?.role === "SUPER_ADMIN") {
      setOrganizationalUnitName("ك512");
      setValue("organizationalUnit", { _id: "ك512", value: "ك512", label: "ك512", name: "ك512" });
      setValue("unitSub", "ك512");
      setValue("subUnit", "");
    } else if (user?.organizationalUnit) {
      const normalizedUnit = normalizeOrganizationalUnitOption(user.organizationalUnit);
      setValue("organizationalUnit", normalizedUnit, {
        shouldValidate: true,
      });
      setValue(
        "unitSub",
        normalizedUnit?.name || user.organizationalUnit,
      );
      if (normalizedUnit?.name) {
        setOrganizationalUnitName(normalizedUnit.name);
      }
    }
  }, [user, setValue]);

  const { data: extractData, isLoading } = useQuery({
    queryKey: ["extractAdvance", id],
    queryFn: () => getExtractAdvance(id),
    select: (res) => res.data,
    enabled: isUpdate,
  });

  const buildEditContractOption = useCallback((data) => {
    if (!data) return null;

    const target = resolveExtractTarget(data);
    if (!target.id || !target.type) return null;

    const contractNumber =
      data.contractNumber ||
      data.contract?.contractNumber ||
      data.billOfQuantities?.contractNumber ||
      data.contract?.billOfQuantities?.contractNumber ||
      "";
    const contractName =
      data.contractName ||
      data.contract?.contractName ||
      data.billOfQuantities?.name ||
      data.contract?.billOfQuantities?.name ||
      data.billOfQuantities?.contractName ||
      "";
    const committeeNumber =
      data.committeeNumber ||
      data.billOfQuantities?.committeeNumber ||
      data.contract?.billOfQuantities?.committeeNumber ||
      "غير محدد";
    const resolvedContractValue = Number(
      data.contractValue ||
        data.contract?.contractValue ||
        data.billOfQuantities?.contractValue ||
        0,
    );

    const label =
      target.type === "boq"
        ? buildBoqSelectionLabel({
            baseLabel:
              target.entity?.name ||
              [contractNumber, contractName].filter(Boolean).join(" - ") ||
              contractName,
            boqName: target.entity?.name || contractName || contractNumber,
            contractValue: resolvedContractValue,
            committeeNumber,
          })
        : buildContractSelectionLabel({
            baseLabel:
              [contractNumber, contractName].filter(Boolean).join(" - ") ||
              target.entity?.contractName ||
              target.entity?.name,
            contractNumber,
            contractName,
            contractValue: resolvedContractValue,
          });

    return {
      value: target.id,
      label,
      type: target.type,
      data: target.entity,
    };
  }, []);

  const fetchExtractsForContract = useCallback(
    async (contractId, options = {}) => {
      const { excludeId, sourceType = "contract" } = options;
      const { getExtractAdvances } =
        await import("../../../api/extractAdvancesApi");
      const res = await getExtractAdvances({ limit: 1000, page: 1 });
      const allExtracts = res.data || [];
      const targetId = normalizeId(contractId);
      const excludedId = normalizeId(excludeId);

      return allExtracts.filter((e) => {
        const matchesContract =
          sourceType === "boq"
            ? normalizeId(e.billOfQuantities) === targetId
            : normalizeId(e.contract) === targetId;

        if (!matchesContract) return false;
        if (!excludedId) return true;

        return normalizeId(e._id) !== excludedId;
      });
    },
    [],
  );

  const applyExtractSummaries = useCallback((filteredExtracts) => {
    const prevMap = {};

    filteredExtracts.forEach((extract) => {
      if (Array.isArray(extract.materials)) {
        extract.materials.forEach((mat) => {
          const materialKey =
            mat.globalMaterialKey || mat.materialId || mat.materialName;
          if (!materialKey) return;

          prevMap[materialKey] =
            (prevMap[materialKey] || 0) +
            toSafeNumber(mat.currentDeductionQuantity);
        });
      }
    });

    setPreviouslyDeductedMap(prevMap);

    const contractDeductedMaterialsSum = filteredExtracts
      .filter((e) => e.extractType !== "سلفة")
      .reduce((sum, e) => sum + (parseFloat(e.deductedMaterials) || 0), 0);

    setContractExtractMaterialsTotal(contractDeductedMaterialsSum);

    const nonAdvanceSum = filteredExtracts
      .filter((e) => e.extractType !== "سلفة")
      .reduce((sum, e) => sum + (parseFloat(e.extractValue) || 0), 0);

    const advanceSum = filteredExtracts
      .filter((e) => e.extractType === "سلفة")
      .reduce((sum, e) => sum + (parseFloat(e.extractValue) || 0), 0);

    // FIX 2: preserve the correct running total in edit mode by excluding the current extract.
    setPreviousNonAdvanceTotal(nonAdvanceSum + advanceSum);
  }, []);

  useEffect(() => {
    if (!isUpdate || !extractData) return;

    const contractOption = buildEditContractOption(extractData);

    const projectOption = extractData.project
      ? {
          value: extractData.project._id || extractData.project,
          label: extractData.project.name || extractData.projectName,
          data: extractData.project,
        }
      : null;

    const companyOption = extractData.company
      ? {
          value: extractData.company._id || extractData.company,
          label: extractData.company.companyName || extractData.companyName,
          data: extractData.company,
        }
      : null;

    // FIX 2: mark the initial edit hydration so the contract watcher does not reset totals.
    isEditInitializing.current = true;

    setValue("contract", contractOption, { shouldDirty: false });
    setValue("project", projectOption, { shouldDirty: false });
    setValue("company", companyOption, { shouldDirty: false });
    setValue(
      "committeeNumber",
      extractData.committeeNumber
        ? {
            value: extractData.committeeNumber,
            label: extractData.committeeNumber,
          }
        : null,
      { shouldDirty: false },
    );
    setValue("securityApprovalCode", extractData.securityApprovalCode || "", {
      shouldDirty: false,
    });
    setValue(
      "contractNumber",
      extractData.contract?.contractNumber || extractData.contractNumber || "",
      { shouldDirty: false },
    );
    setValue(
      "contractName",
      extractData.contract?.contractName || extractData.contractName || "",
      { shouldDirty: false },
    );
    setValue(
      "projectName",
      extractData.projectName || extractData.project?.name || "",
      { shouldDirty: false },
    );
    setValue(
      "companyName",
      extractData.companyName || extractData.company?.companyName || "",
      { shouldDirty: false },
    );
    setValue("subUnit", extractData.subUnit || "", {
      shouldDirty: false,
    });
    setValue("unitSub", extractData.unitSub || extractData.subUnit || "", {
      shouldDirty: false,
    });
    setValue(
      "organizationalUnit",
      normalizeOrganizationalUnitOption(extractLastUnit(extractData)),
      {
      shouldDirty: false,
      shouldValidate: true,
      },
    );
    setValue("contractValue", extractData.contractValue?.toString() || "", {
      shouldDirty: false,
    });
    setValue(
      "previousDisbursed",
      extractData.previousDisbursed?.toString() || "0",
      { shouldDirty: false },
    );
    setValue(
      "extractType",
      extractData.extractType
        ? { value: extractData.extractType, label: extractData.extractType }
        : null,
      { shouldDirty: false },
    );
    setValue("paymentNumber", extractData.paymentNumber || "", {
      shouldDirty: false,
    });
    setValue("extractValue", extractData.extractValue?.toString() || "", {
      shouldDirty: false,
    });
    setValue(
      "deductedMaterials",
      extractData.deductedMaterials?.toString() || "",
      { shouldDirty: false },
    );
    setValue("advanceValue", extractData.advanceValue?.toString() || "", {
      shouldDirty: false,
    });
    setValue(
      "advancePercentage",
      extractData.advancePercentage?.toString() || "",
      { shouldDirty: false },
    );
    setValue(
      "executionPercentage",
      extractData.executionPercentage?.toString() || "",
      { shouldDirty: false },
    );
    setValue(
      "receiptDate",
      extractData.receiptDate
        ? new Date(extractData.receiptDate).toISOString().split("T")[0]
        : "",
      { shouldDirty: false },
    );
    setValue("notes", extractData.notes || "", { shouldDirty: false });

    setSelectedContractType(contractOption?.type || null);
    setContractMaterials(
      Array.isArray(extractData.contract?.materials)
        ? extractData.contract.materials
        : [],
    );

    setMaterials(
      Array.isArray(extractData.materials)
        ? extractData.materials.map((material) => ({
            ...material,
            globalMaterialKey:
              normalizeId(material.globalMaterialKey) ||
              normalizeId(material.materialId) ||
              normalizeId(material.contractMaterialId) ||
              normalizeMaterialText(material.materialName) ||
              "",
            materialId: normalizeId(material.materialId) || "",
            currentDeductionQuantity: toSafeNumber(
              material.currentDeductionQuantity ?? material.deductedQuantity,
            ),
          }))
        : [],
    );

    // *** FIX: fetch organizational unit name in update/edit mode ***
    const loadUnitNameForEdit = async () => {
      const lastUnit = extractLastUnit(extractData);
      if (!lastUnit) {
        setOrganizationalUnitName("");
        return;
      }

      // If the unit object already has a name, use it directly
      if (lastUnit.name && typeof lastUnit.name === "string" && !lastUnit.name.match(/^[a-f\d]{24}$/i)) {
        setOrganizationalUnitName(lastUnit.name);
        return;
      }

      // Otherwise fetch from API using the ID
      const unitId = lastUnit._id || lastUnit.value;
      if (unitId) {
        setLoadingUnitName(true);
        const name = await fetchOrganizationalUnitName(unitId);
        setOrganizationalUnitName(name);
        setLoadingUnitName(false);
      }
    };

    loadUnitNameForEdit();

    const initializeEditTotals = async () => {
      if (!contractOption?.value) {
        setPreviouslyDeductedMap({});
        setPreviousNonAdvanceTotal(0);
        setContractExtractMaterialsTotal(0);
        return;
      }

      try {
        const filtered = await fetchExtractsForContract(contractOption.value, {
          excludeId: id,
          sourceType: contractOption.type,
        });
        applyExtractSummaries(filtered);
      } catch (error) {
        console.error("Error initializing edit extract summaries:", error);
        setPreviouslyDeductedMap({});
        setPreviousNonAdvanceTotal(0);
        setContractExtractMaterialsTotal(0);
      }
    };

    initializeEditTotals();
  }, [
    applyExtractSummaries,
    buildEditContractOption,
    extractData,
    fetchExtractsForContract,
    id,
    isUpdate,
    setValue,
  ]);

  const { data: globalMaterialsData, isLoading: loadingMaterials } = useQuery({
    queryKey: ["materialsByContract", selectedContractValue],
    queryFn: () => getMaterialsByContract(selectedContractValue),
    enabled: !!selectedContractValue && extractTypeValue !== "سلفة",
    staleTime: 5 * 60 * 1000,
    retry: 2,
    onError: (error) => {
      toast.error("فشل في تحميل الخامات المسكنة على العقد");
    },
  });

  const globalMaterials = useMemo(
    () => globalMaterialsData?.data || [],
    [globalMaterialsData],
  );

  const existingAttachments = useMemo(
    () => normalizeAttachments(extractData?.attachments),
    [extractData?.attachments],
  );

  const findMatchingGlobalMaterial = useCallback(
    (mat) => {
      if (!mat) return null;

      const matchedGlobalMaterial = globalMaterials.find((gm) => {
        if (!gm) return false;

        // FIX-R2-2: match edit-mode materials against all known ID and text variants.
        if (
          mat.globalMaterialKey &&
          gm._id?.toString() === mat.globalMaterialKey?.toString()
        )
          return true;
        if (mat.materialId && gm._id?.toString() === mat.materialId?.toString())
          return true;
        if (
          mat.materialId &&
          gm.materialId?.toString() === mat.materialId?.toString()
        )
          return true;
        if (mat.materialName && gm.name) {
          if (normalizeMaterialText(mat.materialName) === normalizeMaterialText(gm.name))
            return true;
        }
        if (mat.materialType && gm.materialType === mat.materialType)
          return true;

        return false;
      });

      if (matchedGlobalMaterial) return matchedGlobalMaterial;

      if (!isUpdate || !mat.materialName) return null;

      const savedRate = toSafeNumber(mat.rate);
      const savedAllocation = toSafeNumber(mat.contractAllocation);

      // FIX-R2-2: fall back to the saved edit payload so rows display exactly how create mode persisted them.
      return {
        _id:
          mat.globalMaterialKey ||
          normalizeId(mat.materialId) ||
          normalizeMaterialText(mat.materialName),
        materialId: normalizeId(mat.materialId),
        name: mat.materialName,
        materialType: mat.materialType || mat.category || "",
        category: savedRate || mat.category,
        allocatedQuantity:
          savedRate > 0 ? savedAllocation / savedRate : toSafeNumber(mat.remaining),
        allocatedValue: savedAllocation,
        isSavedEditFallback: true,
      };
    },
    [globalMaterials, isUpdate],
  );

  useEffect(() => {
    if (!isUpdate || !globalMaterials.length || !materials.length) return;

    let needsUpdate = false;
    const patchedMaterials = materials.map((mat) => {
      if (mat.globalMaterialKey) {
        const alreadyMatched = globalMaterials.find(
          (gm) => gm._id?.toString() === mat.globalMaterialKey?.toString(),
        );
        if (alreadyMatched) return mat;
      }

      // FIX-R2-2: re-hydrate edit-mode rows once global materials arrive after the saved materials state.
      const matched = globalMaterials.find((gm) => {
        if (!gm) return false;
        if (mat.materialId && gm._id?.toString() === mat.materialId?.toString())
          return true;
        if (
          mat.materialId &&
          gm.materialId?.toString() === mat.materialId?.toString()
        )
          return true;
        if (mat.materialName && gm.name) {
          return (
            normalizeMaterialText(mat.materialName) ===
            normalizeMaterialText(gm.name)
          );
        }
        return false;
      });

      if (matched) {
        needsUpdate = true;
        return {
          ...mat,
          globalMaterialKey: matched._id?.toString() || mat.globalMaterialKey,
          materialId:
            normalizeId(matched.materialId) ||
            normalizeId(mat.materialId) ||
            mat.materialId,
          materialType: matched.materialType || mat.materialType,
          materialName: matched.name || mat.materialName,
        };
      }

      return mat;
    });

    if (needsUpdate) {
      setMaterials(patchedMaterials);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalMaterials, isUpdate]);

  const getPreviouslyDeductedQuantity = useCallback(
    (mat, globalMat) => {
      const candidateKeys = [
        mat?.globalMaterialKey,
        mat?.materialId,
        mat?.materialName,
        globalMat?._id,
        globalMat?.materialId,
        globalMat?.name,
      ]
        .map((value) => (value ? value.toString() : null))
        .filter(Boolean);

      return candidateKeys.reduce((resolvedValue, key) => {
        if (resolvedValue > 0) return resolvedValue;
        return toSafeNumber(previouslyDeductedMap[key]);
      }, 0);
    },
    [previouslyDeductedMap],
  );

  const totalAllocatedMaterialsOnContract = useMemo(() => {
    return globalMaterials.reduce(
      (sum, gm) => sum + (gm.allocatedValue || 0),
      0,
    );
  }, [globalMaterials]);

  const totalDeductionValueFromTable = useMemo(() => {
    return materials.reduce((sum, mat) => {
      const globalMat = findMatchingGlobalMaterial(mat);
      const rate = resolveMaterialRate({
        categoryValue: globalMat?.category || mat.category,
        materialType: globalMat?.materialType || mat.materialType,
        steelPrice,
        cementPrice,
      });

      const currentDeductionQty = toSafeNumber(mat.currentDeductionQuantity);
      const totalDeductionValue = calculateTotalDeduction(
        rate,
        currentDeductionQty,
      );
      return sum + totalDeductionValue;
    }, 0);
  }, [materials, findMatchingGlobalMaterial, steelPrice, cementPrice]);

  const unallocatedMaterialsOnProjectValue = useMemo(() => {
    return totalAllocatedMaterialsOnProject - projectExtractMaterialsTotal;
  }, [totalAllocatedMaterialsOnProject, projectExtractMaterialsTotal]);

  const netExtractwithLast =
    parseFloat(extractValue || 0) - parseFloat(previousNonAdvanceTotal || 0);
  const netExtract =
    parseFloat(extractValue || 0) -
    parseFloat(previousNonAdvanceTotal || 0) -
    parseFloat(deductedMaterials || 0);
  const netExtractwithout = netExtract * 0.86;

  const netRemainingMaterialsValue = useMemo(() => {
    return (
      totalAllocatedMaterialsOnContract -
      contractExtractMaterialsTotal -
      totalDeductionValueFromTable
    );
  }, [
    totalAllocatedMaterialsOnContract,
    contractExtractMaterialsTotal,
    totalDeductionValueFromTable,
  ]);

  const netNextExtractAfterMaterials = useMemo(() => {
    const cv = parseFloat(contractValue || 0);
    const ev = parseFloat(extractValue || 0);
    return cv - (netRemainingMaterialsValue + ev);
  }, [contractValue, extractValue, netRemainingMaterialsValue]);

  const netExtractError =
    extractType?.value !== "سلفة" && netExtract <= 1
      ? "صافي المستخلص يجب أن يكون أكبر من 1"
      : null;

  useEffect(() => {
    const fetchTotalAllocatedMaterialsOnProject = async () => {
      const projectId = selectedProjectValue;

      if (!projectId) {
        setTotalAllocatedMaterialsOnProject(0);
        return;
      }

      try {
        const contractsRes = await getMaterialTransactions({
          transactionType: "تسكين علي العقود",
          project: projectId,
          limit: 1000,
        });

        const contractsTotal = (contractsRes.data || []).reduce(
          (sum, transaction) => {
            const allocations = Array.isArray(transaction.contractAllocations)
              ? transaction.contractAllocations
              : [];

            const allocationTotal = allocations.reduce(
              (allocationSum, allocation) =>
                allocationSum + (parseFloat(allocation?.allocatedValue) || 0),
              0,
            );

            return sum + allocationTotal;
          },
          0,
        );

        setTotalAllocatedMaterialsOnProject(contractsTotal);
      } catch (err) {
        console.error(
          "Failed to load total allocated materials on project:",
          err,
        );
        setTotalAllocatedMaterialsOnProject(0);
      }
    };

    fetchTotalAllocatedMaterialsOnProject();
  }, [selectedProjectValue]);

  useEffect(() => {
    const fetchProjectExtractMaterialsTotal = async () => {
      if (!selectedProjectValue) {
        setProjectExtractMaterialsTotal(0);
        return;
      }

      try {
        const { getExtractAdvances } =
          await import("../../../api/extractAdvancesApi");
        const res = await getExtractAdvances({
          project: selectedProjectValue,
          limit: 1000,
          page: 1,
        });
        const projectExtracts = res.data || [];

        const totalDeductedMaterials = projectExtracts.reduce(
          (sum, extract) => {
            return sum + (parseFloat(extract?.deductedMaterials) || 0);
          },
          0,
        );

        setProjectExtractMaterialsTotal(totalDeductedMaterials);
      } catch (err) {
        console.error(
          "Failed to load extracted materials total on project:",
          err,
        );
        setProjectExtractMaterialsTotal(0);
      }
    };

    fetchProjectExtractMaterialsTotal();
  }, [selectedProjectValue]);

  useEffect(() => {
    const fetchContractData = async () => {
      if (!selectedContractValue) {
        resetContractData();
        return;
      }

      try {
        // FIX 2: skip the first contract watcher pass during edit hydration to preserve computed values.
        if (isEditInitializing.current) {
          isEditInitializing.current = false;
          return;
        }

        const isBOQ = selectedContractSourceType === "boq";
        setSelectedContractType(isBOQ ? "boq" : "contract");

        if (isBOQ) {
          const { getBillOfQuantitie } =
            await import("../../../api/billOfQuantitieAPI");
          const boqData = await getBillOfQuantitie(selectedContractValue);
          const boq = boqData.data;

          setValue("contractNumber", boq.contractNumber || "");
          setValue("contractName", boq.name || "");
          setValue(
            "project",
            boq.project
              ? {
                  value: boq.project._id || boq.project,
                  label: boq.project.name,
                }
              : null,
          );
          setValue("projectName", boq.project?.name || "");
          setValue(
            "company",
            boq.company
              ? {
                  value: boq.company._id || boq.company,
                  label: boq.company.companyName,
                }
              : null,
          );
          setValue("companyName", boq.company?.companyName || "");
          setValue("securityApprovalCode", "");
          const boqValue = (boq.disciplines || []).reduce(
            (sum, d) => sum + (parseFloat(d.amount) || 0),
            0,
          );
          setValue("contractValue", boqValue.toString());
          setValue("previousDisbursed", "0");
          if (boq.committeeNumber) {
            setValue("committeeNumber", {
              value: boq.committeeNumber,
              label: boq.committeeNumber,
            });
          }
          setContractMaterials([]);
          setPreviouslyDeductedMap({});
          setPreviousNonAdvanceTotal(0);
          setContractExtractMaterialsTotal(0);
        } else {
          const contractData = await getContract(selectedContractValue);
          const contract = contractData.data;

          setValue("contractNumber", contract.contractNumber || "");
          setValue("contractName", contract.contractName || "");
          setValue(
            "project",
            contract.project
              ? {
                  value: contract.project._id || contract.project,
                  label: contract.projectName,
                }
              : null,
          );
          setValue("projectName", contract.projectName || "");
          setValue(
            "company",
            contract.company
              ? {
                  value: contract.company._id || contract.company,
                  label: contract.companyName,
                }
              : null,
          );
          setValue("companyName", contract.companyName || "");
          setValue("securityApprovalCode", contract.securityApprovalCode || "");
          setValue("contractValue", contract.contractValue?.toString() || "");
          setValue(
            "previousDisbursed",
            contract.totalDisbursed?.toString() || "0",
          );
          if (contract.committeeNumber) {
            setValue("committeeNumber", {
              value: contract.committeeNumber,
              label: contract.committeeNumber,
            });
          }
          setContractMaterials(contract.materials || []);

          const filtered = await fetchExtractsForContract(
            selectedContractValue,
            {
              excludeId: isUpdate ? id : null,
              sourceType: "contract",
            },
          );
          applyExtractSummaries(filtered);
        }
      } catch (error) {
        toast.error("حدث خطأ أثناء تحميل بيانات العقد");
        resetContractData();
      }
    };

    const resetContractData = () => {
      setContractMaterials([]);
      setPreviouslyDeductedMap({});
      setSelectedContractType(null);
      setPreviousNonAdvanceTotal(0);
      setContractExtractMaterialsTotal(0);
      if (user?.role === "SUPER_ADMIN") {
        setValue("subUnit", "");
        setValue("unitSub", "ك512");
        setValue("organizationalUnit", { _id: "ك512", value: "ك512", label: "ك512", name: "ك512" }, {
          shouldValidate: true,
          shouldDirty: false,
        });
        setOrganizationalUnitName("ك512");
      } else if (user?.organizationalUnit) {
        const normalizedUnit = normalizeOrganizationalUnitOption(user.organizationalUnit);
        setValue("subUnit", "");
        setValue("unitSub", normalizedUnit?.name || "");
        setValue("organizationalUnit", normalizedUnit, {
          shouldValidate: true,
          shouldDirty: false,
        });
        setOrganizationalUnitName(normalizedUnit?.name || "");
      } else {
        setValue("subUnit", "");
        setValue("unitSub", "");
        setValue("organizationalUnit", null, {
          shouldValidate: true,
          shouldDirty: false,
        });
        setOrganizationalUnitName("");
      }
    };

    fetchContractData();
  }, [
    applyExtractSummaries,
    fetchExtractsForContract,
    id,
    isUpdate,
    selectedContractSourceType,
    selectedContractValue,
    setValue,
  ]);

  useEffect(() => {
    const fetchNextBatch = async () => {
      if (isUpdate) return;

      if (selectedContractValue) {
        try {
          const res = await getNextBatchNumber(selectedContractValue);
          setValue("paymentNumber", res.data.toString(), {
            shouldValidate: false,
            shouldDirty: false,
          });
        } catch (error) {
          console.error("Error fetching next batch number:", error);
          setValue("paymentNumber", "", {
            shouldValidate: false,
            shouldDirty: false,
          });
        }
      } else {
        setValue("paymentNumber", "", {
          shouldValidate: false,
          shouldDirty: false,
        });
      }
    };
    fetchNextBatch();
  }, [isUpdate, selectedContractValue, setValue]);

  useEffect(() => {
    if (extractTypeValue === "سلفة") {
      setValue("deductedMaterials", "0", {
        shouldValidate: false,
        shouldDirty: false,
      });
    }
  }, [extractTypeValue, setValue]);

  useEffect(() => {
    if (extractTypeValue === "سلفة" && advancePercentage && contractValue) {
      const calculated =
        (parseFloat(advancePercentage) / 100) * parseFloat(contractValue);
      const nextAdvanceValue = calculated.toString();
      if ((advanceValue || "") !== nextAdvanceValue) {
        setValue("advanceValue", nextAdvanceValue, {
          shouldValidate: false,
          shouldDirty: false,
        });
      }
    }
  }, [
    extractTypeValue,
    advancePercentage,
    contractValue,
    advanceValue,
    setValue,
  ]);

  useEffect(() => {
    if (selectedContractType === "boq" && extractTypeValue !== "سلفة") {
      setValue(
        "extractType",
        { value: "سلفة", label: "سلفة" },
        { shouldValidate: false, shouldDirty: false },
      );
    }
  }, [selectedContractType, extractTypeValue, setValue]);

  const filteredExtractTypeOptions = useMemo(() => {
    if (selectedContractType === "boq") {
      return [{ value: "سلفة", label: "سلفة" }];
    }
    return extractTypeOptions;
  }, [selectedContractType]);

  useEffect(() => {
    const total = materials.reduce((sum, mat) => {
      const globalMat = findMatchingGlobalMaterial(mat);
      const rate = resolveMaterialRate({
        categoryValue: globalMat?.category || mat.category,
        materialType: globalMat?.materialType || mat.materialType,
        steelPrice,
        cementPrice,
      });
      const currentDeductionQuantity = toSafeNumber(
        mat.currentDeductionQuantity || mat.deductedQuantity,
      );
      return sum + calculateTotalDeduction(rate, currentDeductionQuantity);
    }, 0);
    const nextDeductedMaterials = total.toFixed(2);
    if (nextDeductedMaterials !== (deductedMaterials || "")) {
      setValue("deductedMaterials", nextDeductedMaterials, {
        shouldValidate: false,
        shouldDirty: false,
      });
    }
  }, [
    materials,
    findMatchingGlobalMaterial,
    deductedMaterials,
    setValue,
    steelPrice,
    cementPrice,
  ]);

  const loadContractsAndBoqsOptions = useCallback(
    async (inputValue) => {
      try {
        const filters = {};
        if (watchCompany?.value) filters.company = watchCompany.value;
        if (watchProject?.value) filters.project = watchProject.value;

        const [contracts, boqs] = await Promise.all([
          getContractsOptions(inputValue, filters),
          getBillOfQuantitiesOptions(inputValue, filters),
        ]);

        const filteredContracts = contracts.filter((c) => {
          const contractType = c.data?.type;
          return contractType !== "ختامي" && contractType !== "اول ختامي";
        });

        const contractOptions = filteredContracts.map((c) => {
          const contractValue = c.data?.contractValue || 0;
          return {
            ...c,
            label: buildContractSelectionLabel({
              baseLabel: c.label,
              contractNumber: c.data?.contractNumber,
              contractName: c.data?.contractName,
              contractValue,
            }),
            type: "contract",
          };
        });
        const boqOptions = boqs.map((b) => {
          const boqValue =
            b.data?.disciplines?.reduce((sum, d) => sum + (d.amount || 0), 0) ||
            0;
          const committeeNumber = b.data?.committeeNumber || "غير محدد";
          return {
            ...b,
            label: buildBoqSelectionLabel({
              baseLabel: b.label,
              boqName: b.data?.name,
              contractValue: boqValue,
              committeeNumber,
            }),
            type: "boq",
          };
        });
        return [...contractOptions, ...boqOptions];
      } catch (error) {
        toast.error("حدث خطأ في تحميل العقود");
        return [];
      }
    },
    [watchCompany?.value, watchProject?.value],
  );

  const mutation = useMutation({
    mutationFn: ({ data }) =>
      isUpdate
        ? updateExtractAdvance({ id, data })
        : createExtractAdvance({ data }),
    onSuccess: () => {
      toast.success(
        isUpdate
          ? "تم تحديث المستخلص/السلفة بنجاح"
          : "تم إنشاء المستخلص/السلفة بنجاح",
      );
      if (!isUpdate) {
        clearStorage();
      }
      setActiveTab("basic");
      queryClient.invalidateQueries({ queryKey: ["extractAdvances"] });
      queryClient.invalidateQueries({ queryKey: ["extractAdvance", id] });
      if (isUpdate) {
        navigate("/extract-advances");
      }
    },
    onError: (err) => {
      toast.error(
        translateError(err) ||
          (isUpdate
            ? "حدث خطأ في تحديث المستخلص/السلفة"
            : "حدث خطأ في إنشاء المستخلص/السلفة"),
      );
    },
  });

  const onSubmit = async (data) => {
    try {
      if (data.extractType?.value !== "سلفة") {
        const netExt =
          parseFloat(data.extractValue || 0) -
          parseFloat(data.deductedMaterials || 0);
        if (netExt <= 1) {
          toast.error("صافي المستخلص يجب أن يكون أكبر من 1");
          return;
        }
      }

      const missingMaterials = materials.filter(
        (mat) => !findMatchingGlobalMaterial(mat),
      );
      if (missingMaterials.length > 0 && data.extractType?.value !== "سلفة") {
        toast.error(
          `المواد التالية غير موجودة في الخامات المسكنة: ${missingMaterials.map((m) => m.materialType || m.materialId).join("، ")}`,
        );
        return;
      }

      if (data.extractType?.value === "سلفة") {
        const hasNewExecutionCertificate =
          data.executionCertificate && data.executionCertificate.length > 0;
        const hasExistingExecutionCertificate = existingAttachments.some(
          (attachment) => attachment.key === "executionCertificate",
        );

        if (!hasNewExecutionCertificate && !hasExistingExecutionCertificate) {
          toast.error("شهادة نسبة التنفيذ مطلوبة للسلفة");
          return;
        }
        if (
          hasNewExecutionCertificate &&
          !validatePdfFile(data.executionCertificate)
        ) {
          toast.error("شهادة نسبة التنفيذ يجب أن تكون ملف PDF");
          return;
        }
      }

      const pdfFields = [
        "extractDocument",
        "materialsCertificate",
        "initialReceiptCommitteeRequest",
      ];
      for (const field of pdfFields) {
        if (data[field] && data[field].length > 0) {
          if (!validatePdfFile(data[field])) {
            const fieldLabel = {
              extractDocument: "المستخلص",
              materialsCertificate: "شهادة الخامات",
              initialReceiptCommitteeRequest:
                "طلب تشكيل لجنة الاستلام الابتدائي",
            }[field];
            toast.error(`${fieldLabel} يجب أن يكون ملف PDF`);
            return;
          }
        }
      }

      const formData = new FormData();
      const fields = [
        "project",
        "company",
        "contract",
        "committeeNumber",
        "securityApprovalCode",
        "contractNumber",
        "contractName",
        "projectName",
        "companyName",
        "unitSub",
        "subUnit",
        "contractValue",
        "previousDisbursed",
        "extractType",
        "paymentNumber",
        "extractValue",
        "deductedMaterials",
        "advanceValue",
        "advancePercentage",
        "executionPercentage",
        "receiptDate",
        "notes",
      ];
      fields.forEach((field) => {
        if (data[field] !== undefined && data[field] !== null) {
          if (typeof data[field] === "object" && data[field]?.value) {
            formData.append(field, data[field].value);
          } else {
            formData.append(field, data[field]);
          }
        }
      });

      if (data.organizationalUnit) {
        const unitId =
          data.organizationalUnit?._id ||
          data.organizationalUnit?.value ||
          data.organizationalUnit;
        formData.append(
          "organizationalUnit",
          JSON.stringify([unitId]),
        );
      }

      if (materials.length > 0) {
        const normalizedMaterials = materials.map((mat) => {
          const globalMat = findMatchingGlobalMaterial(mat);
          const rate = resolveMaterialRate({
            categoryValue: globalMat?.category,
            materialType: globalMat?.materialType || mat.materialType,
            steelPrice,
            cementPrice,
          });
          const currentDeductionQuantity = toSafeNumber(
            mat.currentDeductionQuantity,
          );
          const name =
            mat.materialName || globalMat?.name || "";
          const category = globalMat?.category || mat.category || "متنوع";
          const contractAllocation =
            globalMat?.allocatedValue !== undefined
              ? toSafeNumber(globalMat.allocatedValue)
              : toSafeNumber(mat.contractAllocation);
          const previouslyDeducted = toSafeNumber(mat.previouslyDeducted);

          return {
            materialId: mat.materialId,
            materialName: name,
            category,
            rate,
            currentDeductionQuantity,
            totalDeduction: calculateTotalDeduction(
              rate,
              currentDeductionQuantity,
            ),
            contractAllocation,
            previouslyDeducted,
            remaining: Math.max(0, contractAllocation - previouslyDeducted),
            totalRemaining: Math.max(
              0,
              contractAllocation -
                previouslyDeducted -
                calculateTotalDeduction(rate, currentDeductionQuantity),
            ),
          };
        });
        formData.append("materials", JSON.stringify(normalizedMaterials));
      }

      const fileFields = [
        "extractDocument",
        "materialsCertificate",
        "initialReceiptCommitteeRequest",
        "advanceDocument",
        "executionCertificate",
      ];
      fileFields.forEach((field) => {
        const value = data[field];
        if (value instanceof FileList && value.length > 0) {
          formData.append(field, value[0]);
        }
      });

      mutation.mutate({ data: formData });
    } catch (error) {
      toast.error("حدث خطأ أثناء الإرسال");
    }
  };

  if (isLoading || loadingMaterials) return <Loading />;

  const tabs = [
    { id: "basic", label: "البيانات الاساسية" },
    { id: "files", label: "الملفات" },
  ];

  // Helper function to get attachments for current extract type with specific grid layout
  const getAttachmentsForCurrentType = () => {
    if (!extractTypeValue) return { attachments: [], gridCols: "grid-cols-1" };

    let attachments = [];
    let gridCols = "grid-cols-1";

    switch (extractTypeValue) {
      case "سلفة":
        attachments = attachmentFieldConfigs.filter((field) => 
          field.requiredFor.includes("سلفة")
        );
        gridCols = "grid-cols-1 md:grid-cols-2";
        break;
      case "جاري":
        attachments = attachmentFieldConfigs.filter((field) => 
          field.requiredFor.includes("جاري")
        );
        gridCols = "grid-cols-1 md:grid-cols-2";
        break;
      case "ختامي":
        attachments = attachmentFieldConfigs.filter((field) => 
          field.requiredFor.includes("ختامي")
        );
        gridCols = "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";
        break;
      case "اول ختامي":
        attachments = attachmentFieldConfigs.filter((field) => 
          field.requiredFor.includes("اول ختامي")
        );
        gridCols = "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";
        break;
      case "تامين نهائي":
        attachments = attachmentFieldConfigs.filter((field) => 
          field.requiredFor.includes("تامين نهائي")
        );
        gridCols = "grid-cols-1";
        break;
      default:
        attachments = [];
        gridCols = "grid-cols-1";
    }

    return { attachments, gridCols };
  };

  const { attachments: currentAttachments, gridCols } = getAttachmentsForCurrentType();

  return (
    <>
      <section>
        <div className="mb-4 flex justify-between items-center">
          <PageTitle
            title={
              isUpdate ? "تعديل المستخلص/السلفة" : "إضافة مستخلص/سلفة جديد"
            }
          />
        </div>

        <div>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="flex border-b border-gray-200 mb-6 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === "basic" && (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
                  {/* اختيار العقد / المقايسة */}
                  <Controller
                    name="contract"
                    control={control}
                    rules={{ required: "العقد مطلوب" }}
                    render={({ field, fieldState }) => (
                      <AppSelect
                        loadOptionsFn={loadContractsAndBoqsOptions}
                        isCreatable={false}
                        label="العقد"
                        value={field.value}
                        onChange={field.onChange}
                        isInvalid={!!fieldState.error}
                        error={fieldState.error?.message}
                        isRequired
                      />
                    )}
                  />

                  <Controller
                    name="project"
                    control={control}
                    rules={{ required: "المشروع مطلوب" }}
                    render={({ field, fieldState }) => (
                      <AppSelect
                        loadOptionsFn={getProjectsOptions}
                        isCreatable={false}
                        label="المشروع"
                        value={field.value}
                        onChange={(val) => {
                          field.onChange(val);
                          setValue("contract", null);
                          setValue("company", null);
                        }}
                        isInvalid={!!fieldState.error}
                        error={fieldState.error?.message}
                        isRequired
                      />
                    )}
                  />

                  <Controller
                    name="company"
                    control={control}
                    rules={{ required: "الشركة مطلوبة" }}
                    render={({ field, fieldState }) => (
                      <AppSelect
                        loadOptionsFn={getCompaniesOptions}
                        isCreatable={false}
                        label="الشركة"
                        value={field.value}
                        onChange={(val) => {
                          field.onChange(val);
                          setValue("contract", null);
                          setValue("project", null);
                        }}
                        isInvalid={!!fieldState.error}
                        error={fieldState.error?.message}
                        isRequired
                      />
                    )}
                  />

                  {/* *** FIX: display organizational unit name fetched from API *** */}
                  {extractType?.value !== "سلفة" && (
                    <Input
                      label="الوحدة الفرعية"
                      value={loadingUnitName ? "جاري التحميل..." : organizationalUnitName}
                      disabled
                      readOnly
                    />
                  )}

                  {extractType?.value !== "سلفة" && (
                    <Input
                      type="number"
                      label="السابق صرفه"
                      {...register("previousDisbursed", {
                        required: "مطلوب",
                        min: 0,
                      })}
                      error={errors.previousDisbursed}
                      disabled
                    />
                  )}

                  <Controller
                    name="extractType"
                    control={control}
                    rules={{ required: "نوع المستخلص مطلوب" }}
                    render={({ field, fieldState }) => (
                      <AppSelect
                        options={filteredExtractTypeOptions}
                        isCreatable={false}
                        label="نوع المستخلص"
                        value={field.value}
                        onChange={field.onChange}
                        isInvalid={!!fieldState.error}
                        error={fieldState.error?.message}
                        isRequired
                      />
                    )}
                  />

                  {extractType?.value === "جاري" && (
                    <Input
                      label="رقم الدفعة"
                      {...register("paymentNumber", { required: false })}
                      error={errors.paymentNumber}
                      disabled
                    />
                  )}
                  {extractType?.value !== "سلفة" && (
                    <Input
                      type="number"
                      label="قيمة المستخلص"
                      {...register("extractValue", {
                        required: "مطلوب",
                        min: 0,
                      })}
                      error={errors.extractValue}
                    />
                  )}

                  {extractType?.value === "سلفة" && (
                    <>
                      <Input
                        type="number"
                        label="نسبة السلفة (%)"
                        {...register("advancePercentage", {
                          min: 0,
                          max: 100,
                          required: "نسبة السلفة مطلوبة للسلفة",
                        })}
                        error={errors.advancePercentage}
                      />
                      <Input
                        type="number"
                        label="قيمة السلفة"
                        {...register("advanceValue", { min: 0 })}
                        error={errors.advanceValue}
                      />
                    </>
                  )}

                  {extractType?.value === "سلفة" && (
                    <Input
                      type="number"
                      label="نسبة التنفيذ"
                      {...register("executionPercentage", { min: 0, max: 100 })}
                      error={errors.executionPercentage}
                    />
                  )}

                  {selectedContract && extractType?.value !== "سلفة" && (
                    <>
                      <Input
                        type="number"
                        label="صافي المستخلص"
                        value={netExtract.toFixed(2)}
                        disabled
                        error={netExtractError}
                      />
                      <Input
                        type="number"
                        label="صافي المستخلص بدون خامات"
                        value={netExtractwithLast.toFixed(2)}
                        disabled
                      />
                      <Input
                        type="number"
                        label="صافي المستخلص بدون خامات بدون استقطاعات"
                        value={netExtractwithout.toFixed(2)}
                        disabled
                      />
                      <Input
                        type="number"
                        label="صافي قيمة الخامات المتبقية على العقد"
                        value={netRemainingMaterialsValue.toFixed(2)}
                        disabled
                      />
                      <Input
                        type="number"
                        label="صافي المستخلص التالي بعد خصم الخامات"
                        value={netNextExtractAfterMaterials.toFixed(2)}
                        disabled
                      />
                      <Input
                        type="number"
                        label="اجمالي الخامات الغير مسكنة علي عقود بالمشروع"
                        value={unallocatedMaterialsOnProjectValue.toFixed(2)}
                        disabled
                      />
                    </>
                  )}

                  {selectedContract && extractType?.value === "سلفة" && (
                    <>
                      <Input
                        type="number"
                        label="اجمالي الخامات المسكنة علي المشروع"
                        value={totalAllocatedMaterialsOnProject.toFixed(2)}
                        disabled
                      />
                      <Input
                        type="number"
                        label="اجمالي الخامات المسكنة علي العقد"
                        value={totalAllocatedMaterialsOnContract.toFixed(2)}
                        disabled
                      />
                    </>
                  )}
                </div>

                {selectedContract && extractType?.value !== "سلفة" && (
                  <div className="col-span-full mt-10">
                    <div className="flex justify-between items-center mb-4">
                      <label className="block text-xl font-semibold text-gray-800">
                        الخامات المخصمة
                      </label>
                      <Button
                        type="button"
                        onClick={() =>
                          setMaterials([
                            ...materials,
                            {
                              materialId: "",
                              materialType: "",
                              globalMaterialKey: "",
                              currentDeductionQuantity: 0,
                            },
                          ])
                        }
                        className="bg-green-500 hover:bg-green-600"
                      >
                        إضافة مادة
                      </Button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="min-w-full bg-white border border-gray-300">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="px-4 py-2 border">المادة</th>
                            <th className="px-4 py-2 border">الفئة</th>
                            <th className="px-4 py-2 border">
                              كمية الخصم الجاري
                            </th>
                            <th className="px-4 py-2 border">إجمالي الخصم</th>
                            <th className="px-4 py-2 border">
                              المخصص على العقد
                            </th>
                            <th className="px-4 py-2 border">المخصوم سابقاً</th>
                            <th className="px-4 py-2 border">المتبقي</th>
                            <th className="px-4 py-2 border">إجراءات</th>
                          </tr>
                        </thead>
                        <tbody>
                          {materials.map((mat, index) => {
                            const globalMat = findMatchingGlobalMaterial(mat);
                            const contractMat = contractMaterials.find(
                              (cm) =>
                                normalizeId(cm?._id) ===
                                normalizeId(mat.materialId),
                            );
                            const selectedMaterialValue =
                              mat.globalMaterialKey || globalMat?._id || "";

                            if (!mat.materialId) {
                              return (
                                <tr key={index}>
                                  <td className="px-4 py-2 border">
                                    <select
                                      value={selectedMaterialValue}
                                      onChange={(e) => {
                                        const newMaterials = [...materials];
                                        const selectedGlobalMaterial =
                                          globalMaterials.find(
                                            (gm) => gm._id === e.target.value,
                                          );
                                        newMaterials[index].globalMaterialKey =
                                          selectedGlobalMaterial?._id || "";
                                        newMaterials[index].materialId =
                                          selectedGlobalMaterial?.materialId ||
                                          "";
                                        newMaterials[index].materialType =
                                          selectedGlobalMaterial?.materialType ||
                                          "";
                                        newMaterials[index].materialName =
                                          selectedGlobalMaterial?.name ||
                                          selectedGlobalMaterial?.materialName ||
                                          "";
                                        setMaterials(newMaterials);
                                      }}
                                      className="w-full p-1 border rounded"
                                    >
                                      <option value="">اختر المادة</option>
                                      {globalMat?.isSavedEditFallback && (
                                        <option
                                          value={selectedMaterialValue}
                                        >
                                          {globalMat.name}
                                        </option>
                                      )}
                                      {globalMaterials.map((gm) => (
                                        <option key={gm._id} value={gm._id}>
                                          {gm.name}
                                        </option>
                                      ))}
                                    </select>
                                  </td>
                                  <td className="px-4 py-2 border text-center">
                                    -
                                  </td>
                                  <td className="px-4 py-2 border text-center">
                                    0
                                  </td>
                                  <td className="px-4 py-2 border text-center">
                                    0.00
                                  </td>
                                  <td className="px-4 py-2 border text-center">
                                    0.00
                                  </td>
                                  <td className="px-4 py-2 border text-center">
                                    0.00
                                  </td>
                                  <td className="px-4 py-2 border text-center">
                                    0.00
                                  </td>
                                  <td className="px-4 py-2 border">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setMaterials(
                                          materials.filter(
                                            (_, i) => i !== index,
                                          ),
                                        )
                                      }
                                      className="bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600"
                                    >
                                      حذف
                                    </button>
                                  </td>
                                </tr>
                              );
                            }

                            if (!globalMat) {
                              return (
                                <tr key={index}>
                                  <td
                                    colSpan="8"
                                    className="px-4 py-2 border text-center text-red-500"
                                  >
                                    المادة غير موجودة في الخامات المسكنة على هذا
                                    العقد
                                  </td>
                                </tr>
                              );
                            }

                            const materialCategory = globalMat.category;
                            const rate = resolveMaterialRate({
                              categoryValue: materialCategory,
                              materialType: globalMat.materialType,
                              steelPrice,
                              cementPrice,
                            });
                            let effectiveRate = rate;
                            if (!effectiveRate && contractMat) {
                              const name = contractMat.name || "";
                              if (name.includes("حديد")) {
                                effectiveRate = steelPrice;
                              } else if (name.includes("اسمنت")) {
                                effectiveRate = cementPrice;
                              }
                            }

                            const allocatedQty =
                              globalMat.allocatedQuantity || 0;
                            const baseValue = globalMat.allocatedValue || 0;
                            const prevQty = getPreviouslyDeductedQuantity(
                              mat,
                              globalMat,
                            );
                            const currentDeductionQty = toSafeNumber(
                              mat.currentDeductionQuantity,
                            );

                            const totalDeductionValue = calculateTotalDeduction(
                              effectiveRate,
                              currentDeductionQty,
                            );
                            const previousDeductedValue =
                              calculateTotalDeduction(effectiveRate, prevQty);
                            const remainingQty =
                              allocatedQty - (prevQty + currentDeductionQty);
                            const remainingValue = calculateTotalDeduction(
                              effectiveRate,
                              remainingQty,
                            );

                            return (
                              <tr key={index}>
                                <td className="px-4 py-2 border">
                                  <select
                                    value={selectedMaterialValue}
                                    onChange={(e) => {
                                      const newMaterials = [...materials];
                                      const selectedGlobalMaterial =
                                        globalMaterials.find(
                                          (gm) => gm._id === e.target.value,
                                        );
                                      newMaterials[index].globalMaterialKey =
                                        selectedGlobalMaterial?._id || "";
                                      newMaterials[index].materialId =
                                        selectedGlobalMaterial?.materialId ||
                                        "";
                                      newMaterials[index].materialType =
                                        selectedGlobalMaterial?.materialType ||
                                        "";
                                      newMaterials[index].materialName =
                                        selectedGlobalMaterial?.name ||
                                        selectedGlobalMaterial?.materialName ||
                                        "";
                                      setMaterials(newMaterials);
                                    }}
                                    className="w-full p-1 border rounded"
                                  >
                                    <option value="">اختر المادة</option>
                                    {globalMat?.isSavedEditFallback && (
                                      <option value={selectedMaterialValue}>
                                        {globalMat.name}
                                      </option>
                                    )}
                                    {globalMaterials.map((gm) => (
                                      <option key={gm._id} value={gm._id}>
                                        {gm.name}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="px-4 py-2 border text-center">
                                  {effectiveRate}
                                </td>
                                <td className="px-4 py-2 border">
                                  <input
                                    type="number"
                                    value={mat.currentDeductionQuantity}
                                    onChange={(e) => {
                                      const newMaterials = [...materials];
                                      newMaterials[
                                        index
                                      ].currentDeductionQuantity =
                                        parseFloat(e.target.value) || 0;
                                      setMaterials(newMaterials);
                                    }}
                                    className="w-full p-1 border rounded"
                                    min="0"
                                  />
                                </td>
                                <td className="px-4 py-2 border text-center">
                                  {totalDeductionValue.toFixed(2)}
                                </td>
                                <td className="px-4 py-2 border text-center">
                                  {baseValue.toFixed(2)}
                                </td>
                                <td className="px-4 py-2 border text-center">
                                  {previousDeductedValue.toFixed(2)}
                                </td>
                                <td className="px-4 py-2 border text-center">
                                  {remainingValue.toFixed(2)}
                                </td>
                                <td className="px-4 py-2 border">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setMaterials(
                                        materials.filter((_, i) => i !== index),
                                      )
                                    }
                                    className="bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600"
                                  >
                                    حذف
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-4 p-3 bg-gray-50 border border-gray-300 rounded">
                      <p className="font-semibold">
                        إجمالي الخامات المخصمة:{" "}
                        {materials
                          .reduce((sum, mat) => {
                            const globalMat = findMatchingGlobalMaterial(mat);
                            const rate = resolveMaterialRate({
                              categoryValue: globalMat?.category || mat.category,
                              materialType: globalMat?.materialType || mat.materialType,
                              steelPrice,
                              cementPrice,
                            });
                            const currentDeductionQuantity = toSafeNumber(
                              mat.currentDeductionQuantity,
                            );
                            return (
                              sum +
                              calculateTotalDeduction(
                                rate,
                                currentDeductionQuantity,
                              )
                            );
                          }, 0)
                          .toFixed(2)}
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === "files" && (
              <div className="mt-10">
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-blue-700 text-sm">
                    <span className="font-bold">ملاحظة:</span> المرفقات المطلوبة تختلف حسب نوع المستخلص المختار
                  </p>
                </div>

                {extractTypeValue ? (
                  <div className={`grid ${gridCols} gap-6`}>
                    {currentAttachments.map((field) => {
                      const currentAttachment = existingAttachments.find(
                        (attachment) => attachment.key === field.key,
                      );

                      // تحديد إذا كان الحقل مطلوباً
                      const isRequired = 
                        (field.key === "executionCertificate" && extractTypeValue === "سلفة") ||
                        (field.key === "advanceDocument" && extractTypeValue === "سلفة") ||
                        (field.key === "extractDocument" && extractTypeValue !== "سلفة");

                      return (
                        <div key={field.key} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                          <label className="block text-sm font-medium mb-2 text-gray-700">
                            {field.label}
                            {isRequired && <span className="text-red-500 mr-1">*</span>}
                          </label>
                          <div className="mt-1">
                            <FileInput
                              id={field.key}
                              accept={field.accept}
                              existingFiles={
                                currentAttachment ? [currentAttachment.path] : []
                              }
                              hideLabel={true}
                              {...register(field.key, {
                                required: isRequired && !isUpdate
                                  ? `${field.label} مطلوب`
                                  : false,
                                validate: (files) => {
                                  if (files && files.length > 0 && field.accept === ".pdf") {
                                    if (!validatePdfFile(files)) {
                                      return "الملف يجب أن يكون بصيغة PDF";
                                    }
                                  }
                                  return true;
                                },
                              })}
                            />
                          </div>
                          {errors[field.key] && (
                            <p className="text-red-500 text-sm mt-2">
                              {errors[field.key].message}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border border-gray-200">
                    يرجى اختيار نوع المستخلص أولاً لعرض المرفقات المطلوبة
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex gap-3">
              {/* *** FIX: disable save button while unit name is loading *** */}
              <Button type="submit" disabled={netExtractError !== null || loadingUnitName}>
                حفظ
              </Button>
              <Button type="button" variant="secondary" onClick={handleResetForm}>
                إعادة تعيين
              </Button>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
