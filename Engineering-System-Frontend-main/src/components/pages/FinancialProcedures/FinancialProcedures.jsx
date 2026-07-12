// src/components/pages/FinancialProcedures/FinancialProcedures.jsx
import React, { useState, useEffect } from "react";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import toast from "react-hot-toast";

// ---------- STATIC MOCK DATA ----------
// Projects list (for the dropdown)
const projects = [
  { id: "1", code: "PRJ-001", name: "تطوير البنية التحتية" },
  { id: "2", code: "PRJ-002", name: "توريد معدات طبية" },
];

// First table data – keyed by project ID
const firstTableData = {
  "1": [
    {
      id: "row1",
      projectCode: "4585551456",
      projectName: "البناء الهندسي رقم 9",
      projectCost: "100,000,000",
      branchCode: "2546",
      branchName: "الفرع 152 للانشاءات",
    },
    {
      id: "row2",
      projectCode: "4585551457",
      projectName: "البناء الهندسي رقم 10",
      projectCost: "85,000,000",
      branchCode: "2547",
      branchName: "فرع القاهرة",
    },
  ],
  "2": [
    {
      id: "row3",
      projectCode: "4585551458",
      projectName: "توريد أجهزة طبية",
      projectCost: "120,000,000",
      branchCode: "2550",
      branchName: "فرع المشتريات",
    },
  ],
};

// ---------- TAB 1: عروض الشركات ----------
// Offers data keyed by first table row ID
const companyOffersData = {
  row1: [
    {
      id: "o1",
      company: "المقاولون العرب",
      offerNumber: "عرض 1",
      offerType: "فني",
      offerDate: "2025-01-10",
      endDate: "2025-02-10",
      serialOrder: "1",
      additionalConditions: "ضمان 5%",
    },
    {
      id: "o2",
      company: "شركة الأمل",
      offerNumber: "عرض 2",
      offerType: "مالي",
      offerDate: "2025-01-15",
      endDate: "2025-02-15",
      serialOrder: "2",
      additionalConditions: "لا شيء",
    },
  ],
  row2: [
    {
      id: "o3",
      company: "مؤسسة النور",
      offerNumber: "عرض 3",
      offerType: "فني",
      offerDate: "2025-02-01",
      endDate: "2025-03-01",
      serialOrder: "1",
      additionalConditions: "تأمين 10%",
    },
  ],
  row3: [
    {
      id: "o4",
      company: "مجموعة البناء الحديث",
      offerNumber: "عرض 4",
      offerType: "مالي",
      offerDate: "2025-03-01",
      endDate: "2025-04-01",
      serialOrder: "1",
      additionalConditions: "",
    },
  ],
};

// Items sub-table data (for selected offer) – keyed by offer ID
const offerItemsData = {
  o1: [
    {
      id: "i1",
      itemCode: "ITM-001",
      itemName: "أسمنت",
      unit: "طن",
      quantity: "100",
      unitPrice: "500",
      total: "50,000",
      itemNumber: "1",
    },
    {
      id: "i2",
      itemCode: "ITM-002",
      itemName: "حديد تسليح",
      unit: "طن",
      quantity: "50",
      unitPrice: "800",
      total: "40,000",
      itemNumber: "2",
    },
  ],
  o2: [
    {
      id: "i3",
      itemCode: "ITM-003",
      itemName: "معدات ثقيلة",
      unit: "قطعة",
      quantity: "5",
      unitPrice: "10000",
      total: "50,000",
      itemNumber: "1",
    },
  ],
  o3: [
    {
      id: "i4",
      itemCode: "ITM-004",
      itemName: "أجهزة طبية",
      unit: "جهاز",
      quantity: "20",
      unitPrice: "2000",
      total: "40,000",
      itemNumber: "1",
    },
  ],
  o4: [
    {
      id: "i5",
      itemCode: "ITM-005",
      itemName: "مواد بناء",
      unit: "كيس",
      quantity: "1000",
      unitPrice: "25",
      total: "25,000",
      itemNumber: "1",
    },
  ],
};

// ---------- TAB 2: اجراءات الفتح المالي ----------
// Fields data keyed by first table row ID
const financialOpeningFieldsData = {
  row1: {
    companyCode: "CMP-101",
    companyName: "المقاولون العرب",
    serial: "1",
    offerType: "مالي",
    initialInsurance: "500,000",
    numberOfFinancialPapers: "5",
    financialOfferValue: "10,000,000",
    percentageType: "تخفيض",
    percentage: "10",
    percentageValue: "1,000,000",
    offerAfterPercentage: "9,000,000",
    advancePaymentPercentage: "20",
  },
  row2: {
    companyCode: "CMP-102",
    companyName: "شركة الأمل",
    serial: "2",
    offerType: "مالي",
    initialInsurance: "300,000",
    numberOfFinancialPapers: "3",
    financialOfferValue: "8,500,000",
    percentageType: "تخفيض",
    percentage: "5",
    percentageValue: "425,000",
    offerAfterPercentage: "8,075,000",
    advancePaymentPercentage: "15",
  },
  row3: {
    companyCode: "CMP-103",
    companyName: "مجموعة البناء الحديث",
    serial: "1",
    offerType: "مالي",
    initialInsurance: "600,000",
    numberOfFinancialPapers: "4",
    financialOfferValue: "12,000,000",
    percentageType: "زيادة",
    percentage: "8",
    percentageValue: "960,000",
    offerAfterPercentage: "12,960,000",
    advancePaymentPercentage: "25",
  },
};

// Members table data for financial opening – keyed by first table row ID
const financialOpeningMembersData = {
  row1: [
    { id: "fom1", rank: "رئيس", name: "أحمد محمود", position: "مهندس أول", isActive: true },
    { id: "fom2", rank: "عضو", name: "سارة علي", position: "محاسب", isActive: false },
  ],
  row2: [
    { id: "fom3", rank: "رئيس", name: "كريم حسن", position: "مدير", isActive: true },
  ],
  row3: [
    { id: "fom4", rank: "عضو", name: "منى رشدي", position: "مهندس", isActive: false },
  ],
};

// ---------- TAB 3: اجراءات البت المالي ----------
// Fields data keyed by first table row ID
const financialDecisionFieldsData = {
  row1: {
    companyCode: "CMP-101",
    companyName: "المقاولون العرب",
    initialOrder: "2",
    offerType: "مالي",
    beforePercentage: "10",
    financialValueBeforeReview: "10,000,000",
    financialValueBeforeReviewArithmetic: "9,000,000",
    advancePayment: "1,800,000",
    bankInterest: "50,000",
    finalValueAfterBeforePercentage: "8,150,000",
    advancePaymentInterestBefore: "90,000",
    bidValueBefore: "8,240,000",
    afterPercentage: "5",
    advancePaymentInterestAfter: "45,000",
    finalBidValue: "8,285,000",
  },
  row2: {
    companyCode: "CMP-102",
    companyName: "شركة الأمل",
    initialOrder: "1",
    offerType: "مالي",
    beforePercentage: "5",
    financialValueBeforeReview: "8,500,000",
    financialValueBeforeReviewArithmetic: "8,075,000",
    advancePayment: "1,211,250",
    bankInterest: "30,000",
    finalValueAfterBeforePercentage: "6,833,750",
    advancePaymentInterestBefore: "60,562",
    bidValueBefore: "6,894,312",
    afterPercentage: "3",
    advancePaymentInterestAfter: "36,337",
    finalBidValue: "6,930,649",
  },
  row3: {
    companyCode: "CMP-103",
    companyName: "مجموعة البناء الحديث",
    initialOrder: "1",
    offerType: "مالي",
    beforePercentage: "8",
    financialValueBeforeReview: "12,000,000",
    financialValueBeforeReviewArithmetic: "12,960,000",
    advancePayment: "3,240,000",
    bankInterest: "80,000",
    finalValueAfterBeforePercentage: "9,680,000",
    advancePaymentInterestBefore: "162,000",
    bidValueBefore: "9,842,000",
    afterPercentage: "4",
    advancePaymentInterestAfter: "129,600",
    finalBidValue: "9,971,600",
  },
};

// Members table data for financial decision – keyed by first table row ID
const financialDecisionMembersData = {
  row1: [
    { id: "fdm1", rank: "رئيس", name: "أحمد محمود", position: "مهندس أول", isSigned: true },
    { id: "fdm2", rank: "عضو", name: "سارة علي", position: "محاسب", isSigned: false },
  ],
  row2: [
    { id: "fdm3", rank: "رئيس", name: "كريم حسن", position: "مدير", isSigned: true },
  ],
  row3: [
    { id: "fdm4", rank: "عضو", name: "منى رشدي", position: "مهندس", isSigned: false },
  ],
};

// Percentage type options
const percentageTypeOptions = [
  { value: "تخفيض", label: "تخفيض" },
  { value: "زيادة", label: "زيادة" },
];

// Offer type options
const offerTypeOptions = [
  { value: "فني", label: "فني" },
  { value: "مالي", label: "مالي" },
  { value: "فني ومالي", label: "فني ومالي" },
];

// Tabs configuration
const tabs = [
  { id: "offers", label: "عروض الشركات" },
  { id: "financialOpening", label: "اجراءات الفتح المالي" },
  { id: "financialDecision", label: "اجراءات البت المالي" },
];

export default function FinancialProcedures() {
  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [firstTableRows, setFirstTableRows] = useState([]);
  const [selectedRow, setSelectedRow] = useState(null);
  const [activeTab, setActiveTab] = useState("offers");

  // ----- State for Tab 1: Company Offers -----
  const [offersRows, setOffersRows] = useState([]);
  const [offersEditingId, setOffersEditingId] = useState(null);
  const [offersEditData, setOffersEditData] = useState({});
  // Selected offer row (to show items sub-table)
  const [selectedOfferRow, setSelectedOfferRow] = useState(null);
  // Items sub-table state (keyed by offer ID)
  const [itemsRows, setItemsRows] = useState([]);
  const [itemsEditingId, setItemsEditingId] = useState(null);
  const [itemsEditData, setItemsEditData] = useState({});

  // ----- State for Tab 2: Financial Opening -----
  // Fields (one object per main row)
  const [financialOpeningFields, setFinancialOpeningFields] = useState({
    companyCode: "",
    companyName: "",
    serial: "",
    offerType: "",
    initialInsurance: "",
    numberOfFinancialPapers: "",
    financialOfferValue: "",
    percentageType: "",
    percentage: "",
    percentageValue: "",
    offerAfterPercentage: "",
    advancePaymentPercentage: "",
  });
  // Members table
  const [financialOpeningMembers, setFinancialOpeningMembers] = useState([]);
  const [financialOpeningMembersEditingId, setFinancialOpeningMembersEditingId] = useState(null);
  const [financialOpeningMembersEditData, setFinancialOpeningMembersEditData] = useState({});

  // ----- State for Tab 3: Financial Decision -----
  // Fields
  const [financialDecisionFields, setFinancialDecisionFields] = useState({
    companyCode: "",
    companyName: "",
    initialOrder: "",
    offerType: "",
    beforePercentage: "",
    financialValueBeforeReview: "",
    financialValueBeforeReviewArithmetic: "",
    advancePayment: "",
    bankInterest: "",
    finalValueAfterBeforePercentage: "",
    advancePaymentInterestBefore: "",
    bidValueBefore: "",
    afterPercentage: "",
    advancePaymentInterestAfter: "",
    finalBidValue: "",
  });
  // Members table
  const [financialDecisionMembers, setFinancialDecisionMembers] = useState([]);
  const [financialDecisionMembersEditingId, setFinancialDecisionMembersEditingId] = useState(null);
  const [financialDecisionMembersEditData, setFinancialDecisionMembersEditData] = useState({});

  // Auto-calculation for financial opening fields (percentage and financialOfferValue)
  useEffect(() => {
    const { percentage, financialOfferValue, percentageType } = financialOpeningFields;
    if (percentage && financialOfferValue && !isNaN(parseFloat(percentage)) && !isNaN(parseFloat(financialOfferValue))) {
      const percent = parseFloat(percentage);
      const value = parseFloat(financialOfferValue.replace(/,/g, ""));
      const calculatedValue = (percent / 100) * value;
      setFinancialOpeningFields((prev) => ({
        ...prev,
        percentageValue: calculatedValue.toLocaleString(),
        offerAfterPercentage:
          percentageType === "تخفيض"
            ? (value - calculatedValue).toLocaleString()
            : (value + calculatedValue).toLocaleString(),
      }));
    } else {
      setFinancialOpeningFields((prev) => ({
        ...prev,
        percentageValue: "",
        offerAfterPercentage: "",
      }));
    }
  }, [
    financialOpeningFields.percentage,
    financialOpeningFields.financialOfferValue,
    financialOpeningFields.percentageType,
  ]);

  // Handle project selection
  const handleProjectSelect = (option) => {
    setSelectedProjectOption(option);
    if (option) {
      const project = projects.find((p) => p.id === option.value);
      setSelectedProject(project);
      const rows = (firstTableData[option.value] || []).map((r) => ({ ...r }));
      setFirstTableRows(rows);
      setSelectedRow(null);
      setSelectedOfferRow(null);
      // Reset all tab data
      setOffersRows([]);
      setFinancialOpeningFields({});
      setFinancialOpeningMembers([]);
      setFinancialDecisionFields({});
      setFinancialDecisionMembers([]);
      setItemsRows([]);
    } else {
      setSelectedProject(null);
      setFirstTableRows([]);
      setSelectedRow(null);
    }
  };

  // Click on a row in the first table – load data for all tabs
  const handleRowClick = (row) => {
    setSelectedRow(row);
    setSelectedOfferRow(null);
    // Load Tab 1 data
    setOffersRows((companyOffersData[row.id] || []).map((r) => ({ ...r })));
    // Load Tab 2 data
    setFinancialOpeningFields({ ...(financialOpeningFieldsData[row.id] || {}) });
    setFinancialOpeningMembers((financialOpeningMembersData[row.id] || []).map((r) => ({ ...r })));
    // Load Tab 3 data
    setFinancialDecisionFields({ ...(financialDecisionFieldsData[row.id] || {}) });
    setFinancialDecisionMembers((financialDecisionMembersData[row.id] || []).map((r) => ({ ...r })));
    // Reset editing states
    setOffersEditingId(null);
    setFinancialOpeningMembersEditingId(null);
    setFinancialDecisionMembersEditingId(null);
    setItemsRows([]);
    setItemsEditingId(null);
  };

  // Handle click on an offer row – load items sub-table
  const handleOfferRowClick = (offer) => {
    setSelectedOfferRow(offer);
    setItemsRows((offerItemsData[offer.id] || []).map((i) => ({ ...i })));
    setItemsEditingId(null);
  };

  // ========== Generic CRUD helpers ==========
  const addRow = (setRows, setEditingId, setEditData, newRowTemplate) => {
    const newId = Date.now();
    const newRow = { id: newId, ...newRowTemplate };
    setRows((prev) => [...prev, newRow]);
    setEditingId(newId);
    setEditData(newRow);
  };

  const startEdit = (row, setEditingId, setEditData) => {
    setEditingId(row.id);
    setEditData({ ...row });
  };

  const cancelEdit = (setEditingId, setEditData) => {
    setEditingId(null);
    setEditData({});
  };

  const saveEdit = (rows, editingId, editData, setRows, setEditingId, setEditData) => {
    const updated = rows.map((r) => (r.id === editingId ? { ...editData, id: editingId } : r));
    setRows(updated);
    setEditingId(null);
    setEditData({});
  };

  const deleteRow = (id, rows, setRows) => {
    if (window.confirm("هل تريد حذف هذا السجل؟")) {
      setRows(rows.filter((r) => r.id !== id));
    }
  };

  // ========== Tab 1: Company Offers ==========
  const addOffer = () =>
    addRow(setOffersRows, setOffersEditingId, setOffersEditData, {
      company: "",
      offerNumber: "",
      offerType: "",
      offerDate: "",
      endDate: "",
      serialOrder: "",
      additionalConditions: "",
    });
  const startEditOffer = (row) => startEdit(row, setOffersEditingId, setOffersEditData);
  const cancelEditOffer = () => cancelEdit(setOffersEditingId, setOffersEditData);
  const saveEditOffer = () =>
    saveEdit(offersRows, offersEditingId, offersEditData, setOffersRows, setOffersEditingId, setOffersEditData);
  const deleteOffer = (id) => deleteRow(id, offersRows, setOffersRows);
  const handleOfferEditChange = (e, field) =>
    setOffersEditData((prev) => ({ ...prev, [field]: e.target.value }));

  // Items sub-table CRUD
  const addItem = () =>
    addRow(setItemsRows, setItemsEditingId, setItemsEditData, {
      itemCode: "",
      itemName: "",
      unit: "",
      quantity: "",
      unitPrice: "",
      total: "",
      itemNumber: "",
    });
  const startEditItem = (row) => startEdit(row, setItemsEditingId, setItemsEditData);
  const cancelEditItem = () => cancelEdit(setItemsEditingId, setItemsEditData);
  const saveEditItem = () =>
    saveEdit(itemsRows, itemsEditingId, itemsEditData, setItemsRows, setItemsEditingId, setItemsEditData);
  const deleteItem = (id) => deleteRow(id, itemsRows, setItemsRows);
  const handleItemEditChange = (e, field) =>
    setItemsEditData((prev) => ({ ...prev, [field]: e.target.value }));

  const renderOfferRow = (row) => {
    if (offersEditingId === row.id) {
      return (
        <tr key={row.id} className="bg-yellow-50">
          <td className="border px-2 py-1">
            <input
              type="text"
              value={offersEditData.company || ""}
              onChange={(e) => handleOfferEditChange(e, "company")}
              className="w-full border rounded p-1"
            />
          </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={offersEditData.offerNumber || ""}
              onChange={(e) => handleOfferEditChange(e, "offerNumber")}
              className="w-full border rounded p-1"
            />
          </td>
          <td className="border px-2 py-1">
            <select
              value={offersEditData.offerType || ""}
              onChange={(e) => handleOfferEditChange(e, "offerType")}
              className="w-full border rounded p-1"
            >
              <option value="">-- اختر --</option>
              {offerTypeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
           </td>
          <td className="border px-2 py-1">
            <input
              type="date"
              value={offersEditData.offerDate || ""}
              onChange={(e) => handleOfferEditChange(e, "offerDate")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="date"
              value={offersEditData.endDate || ""}
              onChange={(e) => handleOfferEditChange(e, "endDate")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={offersEditData.serialOrder || ""}
              onChange={(e) => handleOfferEditChange(e, "serialOrder")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={offersEditData.additionalConditions || ""}
              onChange={(e) => handleOfferEditChange(e, "additionalConditions")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1 text-center">
            <button onClick={saveEditOffer} className="text-green-600 mx-1">
              💾
            </button>
            <button onClick={cancelEditOffer} className="text-red-600 mx-1">
              ✖
            </button>
           </td>
        </tr>
      );
    }
    return (
      <tr
        key={row.id}
        className={`cursor-pointer hover:bg-gray-100 ${
          selectedOfferRow?.id === row.id ? "bg-blue-50" : ""
        }`}
        onClick={() => handleOfferRowClick(row)}
      >
        <td className="border px-2 py-1">{row.company || "-"}</td>
        <td className="border px-2 py-1">{row.offerNumber || "-"}</td>
        <td className="border px-2 py-1">{row.offerType || "-"}</td>
        <td className="border px-2 py-1">{row.offerDate || "-"}</td>
        <td className="border px-2 py-1">{row.endDate || "-"}</td>
        <td className="border px-2 py-1">{row.serialOrder || "-"}</td>
        <td className="border px-2 py-1">{row.additionalConditions || "-"}</td>
        <td className="border px-2 py-1 text-center">
          <button
            onClick={(e) => {
              e.stopPropagation();
              startEditOffer(row);
            }}
            className="text-blue-600 mx-1"
          >
            ✏️
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              deleteOffer(row.id);
            }}
            className="text-red-600 mx-1"
          >
            🗑️
          </button>
        </td>
      </tr>
    );
  };

  const renderItemRow = (row) => {
    if (itemsEditingId === row.id) {
      return (
        <tr key={row.id} className="bg-yellow-50">
          <td className="border px-2 py-1">
            <input
              type="text"
              value={itemsEditData.itemCode || ""}
              onChange={(e) => handleItemEditChange(e, "itemCode")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={itemsEditData.itemName || ""}
              onChange={(e) => handleItemEditChange(e, "itemName")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={itemsEditData.unit || ""}
              onChange={(e) => handleItemEditChange(e, "unit")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={itemsEditData.quantity || ""}
              onChange={(e) => handleItemEditChange(e, "quantity")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={itemsEditData.unitPrice || ""}
              onChange={(e) => handleItemEditChange(e, "unitPrice")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={itemsEditData.total || ""}
              onChange={(e) => handleItemEditChange(e, "total")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={itemsEditData.itemNumber || ""}
              onChange={(e) => handleItemEditChange(e, "itemNumber")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1 text-center">
            <button onClick={saveEditItem} className="text-green-600 mx-1">
              💾
            </button>
            <button onClick={cancelEditItem} className="text-red-600 mx-1">
              ✖
            </button>
           </td>
        </tr>
      );
    }
    return (
      <tr key={row.id} className="hover:bg-gray-50">
        <td className="border px-2 py-1">{row.itemCode || "-"}</td>
        <td className="border px-2 py-1">{row.itemName || "-"}</td>
        <td className="border px-2 py-1">{row.unit || "-"}</td>
        <td className="border px-2 py-1">{row.quantity || "-"}</td>
        <td className="border px-2 py-1">{row.unitPrice || "-"}</td>
        <td className="border px-2 py-1">{row.total || "-"}</td>
        <td className="border px-2 py-1">{row.itemNumber || "-"}</td>
        <td className="border px-2 py-1 text-center">
          <button onClick={() => startEditItem(row)} className="text-blue-600 mx-1">
            ✏️
          </button>
          <button onClick={() => deleteItem(row.id)} className="text-red-600 mx-1">
            🗑️
          </button>
        </td>
      </tr>
    );
  };

  // ========== Tab 2: Financial Opening ==========
  // Handle field changes
  const handleFinancialOpeningFieldChange = (field, value) => {
    setFinancialOpeningFields((prev) => ({ ...prev, [field]: value }));
  };

  // Members CRUD
  const addFinancialOpeningMember = () =>
    addRow(setFinancialOpeningMembers, setFinancialOpeningMembersEditingId, setFinancialOpeningMembersEditData, {
      rank: "",
      name: "",
      position: "",
      isActive: false,
    });
  const startEditFinancialOpeningMember = (row) =>
    startEdit(row, setFinancialOpeningMembersEditingId, setFinancialOpeningMembersEditData);
  const cancelEditFinancialOpeningMember = () =>
    cancelEdit(setFinancialOpeningMembersEditingId, setFinancialOpeningMembersEditData);
  const saveEditFinancialOpeningMember = () =>
    saveEdit(
      financialOpeningMembers,
      financialOpeningMembersEditingId,
      financialOpeningMembersEditData,
      setFinancialOpeningMembers,
      setFinancialOpeningMembersEditingId,
      setFinancialOpeningMembersEditData
    );
  const deleteFinancialOpeningMember = (id) =>
    deleteRow(id, financialOpeningMembers, setFinancialOpeningMembers);
  const handleFinancialOpeningMemberEditChange = (e, field) =>
    setFinancialOpeningMembersEditData((prev) => ({ ...prev, [field]: e.target.value }));
  const toggleFinancialOpeningMemberCheck = (id) => {
    setFinancialOpeningMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isActive: !m.isActive } : m))
    );
  };

  const renderFinancialOpeningMemberRow = (row) => {
    if (financialOpeningMembersEditingId === row.id) {
      return (
        <tr key={row.id} className="bg-yellow-50">
          <td className="border px-2 py-1">
            <input
              type="text"
              value={financialOpeningMembersEditData.rank || ""}
              onChange={(e) => handleFinancialOpeningMemberEditChange(e, "rank")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={financialOpeningMembersEditData.name || ""}
              onChange={(e) => handleFinancialOpeningMemberEditChange(e, "name")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={financialOpeningMembersEditData.position || ""}
              onChange={(e) => handleFinancialOpeningMemberEditChange(e, "position")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1 text-center">
            <input
              type="checkbox"
              checked={financialOpeningMembersEditData.isActive || false}
              onChange={(e) =>
                setFinancialOpeningMembersEditData((prev) => ({ ...prev, isActive: e.target.checked }))
              }
            />
           </td>
          <td className="border px-2 py-1 text-center">
            <button
              onClick={() => toast.info("طباعة نموذج الفتح المالي")}
              className="bg-blue-500 text-white px-2 py-1 rounded"
            >
              طباعة
            </button>
           </td>
          <td className="border px-2 py-1 text-center">
            <button onClick={saveEditFinancialOpeningMember} className="text-green-600 mx-1">
              💾
            </button>
            <button onClick={cancelEditFinancialOpeningMember} className="text-red-600 mx-1">
              ✖
            </button>
           </td>
        </tr>
      );
    }
    return (
      <tr key={row.id} className="hover:bg-gray-50">
        <td className="border px-2 py-1">{row.rank || "-"}</td>
        <td className="border px-2 py-1">{row.name || "-"}</td>
        <td className="border px-2 py-1">{row.position || "-"}</td>
        <td className="border px-2 py-1 text-center">
          <input
            type="checkbox"
            checked={row.isActive}
            onChange={() => toggleFinancialOpeningMemberCheck(row.id)}
          />
        </td>
        <td className="border px-2 py-1 text-center">
          <button
            onClick={() => toast.info("طباعة نموذج الفتح المالي")}
            className="bg-blue-500 text-white px-2 py-1 rounded"
          >
            طباعة
          </button>
        </td>
        <td className="border px-2 py-1 text-center">
          <button onClick={() => startEditFinancialOpeningMember(row)} className="text-blue-600 mx-1">
            ✏️
          </button>
          <button onClick={() => deleteFinancialOpeningMember(row.id)} className="text-red-600 mx-1">
            🗑️
          </button>
        </td>
      </tr>
    );
  };

  // ========== Tab 3: Financial Decision ==========
  const handleFinancialDecisionFieldChange = (field, value) => {
    setFinancialDecisionFields((prev) => ({ ...prev, [field]: value }));
  };

  // Members CRUD
  const addFinancialDecisionMember = () =>
    addRow(setFinancialDecisionMembers, setFinancialDecisionMembersEditingId, setFinancialDecisionMembersEditData, {
      rank: "",
      name: "",
      position: "",
      isSigned: false,
    });
  const startEditFinancialDecisionMember = (row) =>
    startEdit(row, setFinancialDecisionMembersEditingId, setFinancialDecisionMembersEditData);
  const cancelEditFinancialDecisionMember = () =>
    cancelEdit(setFinancialDecisionMembersEditingId, setFinancialDecisionMembersEditData);
  const saveEditFinancialDecisionMember = () =>
    saveEdit(
      financialDecisionMembers,
      financialDecisionMembersEditingId,
      financialDecisionMembersEditData,
      setFinancialDecisionMembers,
      setFinancialDecisionMembersEditingId,
      setFinancialDecisionMembersEditData
    );
  const deleteFinancialDecisionMember = (id) =>
    deleteRow(id, financialDecisionMembers, setFinancialDecisionMembers);
  const handleFinancialDecisionMemberEditChange = (e, field) =>
    setFinancialDecisionMembersEditData((prev) => ({ ...prev, [field]: e.target.value }));
  const toggleFinancialDecisionMemberCheck = (id) => {
    setFinancialDecisionMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isSigned: !m.isSigned } : m))
    );
  };

  const renderFinancialDecisionMemberRow = (row) => {
    if (financialDecisionMembersEditingId === row.id) {
      return (
        <tr key={row.id} className="bg-yellow-50">
          <td className="border px-2 py-1">
            <input
              type="text"
              value={financialDecisionMembersEditData.rank || ""}
              onChange={(e) => handleFinancialDecisionMemberEditChange(e, "rank")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={financialDecisionMembersEditData.name || ""}
              onChange={(e) => handleFinancialDecisionMemberEditChange(e, "name")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1">
            <input
              type="text"
              value={financialDecisionMembersEditData.position || ""}
              onChange={(e) => handleFinancialDecisionMemberEditChange(e, "position")}
              className="w-full border rounded p-1"
            />
           </td>
          <td className="border px-2 py-1 text-center">
            <input
              type="checkbox"
              checked={financialDecisionMembersEditData.isSigned || false}
              onChange={(e) =>
                setFinancialDecisionMembersEditData((prev) => ({ ...prev, isSigned: e.target.checked }))
              }
            />
           </td>
          <td className="border px-2 py-1 text-center">
            <button
              onClick={() => toast.info("تسجيل العرض المالي")}
              className="bg-green-500 text-white px-2 py-1 rounded ml-1"
            >
              تسجيل العرض المالي
            </button>
           </td>
          <td className="border px-2 py-1 text-center">
            <button
              onClick={() => toast.info("طباعة نموذج 13")}
              className="bg-blue-500 text-white px-2 py-1 rounded"
            >
              طباعة نموذج 13
            </button>
           </td>
          <td className="border px-2 py-1 text-center">
            <button onClick={saveEditFinancialDecisionMember} className="text-green-600 mx-1">
              💾
            </button>
            <button onClick={cancelEditFinancialDecisionMember} className="text-red-600 mx-1">
              ✖
            </button>
           </td>
        </tr>
      );
    }
    return (
      <tr key={row.id} className="hover:bg-gray-50">
        <td className="border px-2 py-1">{row.rank || "-"}</td>
        <td className="border px-2 py-1">{row.name || "-"}</td>
        <td className="border px-2 py-1">{row.position || "-"}</td>
        <td className="border px-2 py-1 text-center">
          <input
            type="checkbox"
            checked={row.isSigned}
            onChange={() => toggleFinancialDecisionMemberCheck(row.id)}
          />
        </td>
        <td className="border px-2 py-1 text-center">
          <button
            onClick={() => toast.info("تسجيل العرض المالي")}
            className="bg-green-500 text-white px-2 py-1 rounded ml-1"
          >
            تسجيل العرض المالي
          </button>
        </td>
        <td className="border px-2 py-1 text-center">
          <button
            onClick={() => toast.info("طباعة نموذج 13")}
            className="bg-blue-500 text-white px-2 py-1 rounded"
          >
            طباعة نموذج 13
          </button>
        </td>
        <td className="border px-2 py-1 text-center">
          <button onClick={() => startEditFinancialDecisionMember(row)} className="text-blue-600 mx-1">
            ✏️
          </button>
          <button onClick={() => deleteFinancialDecisionMember(row.id)} className="text-red-600 mx-1">
            🗑️
          </button>
        </td>
      </tr>
    );
  };

  const projectOptions = projects.map((p) => ({ value: p.id, label: `${p.code} - ${p.name}` }));

  return (
    <div dir="rtl" className="space-y-4">
      {/* Header */}
      <Card className="p-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex flex-col gap-2">
            <span className="border border-gray-300 rounded px-3 py-1 text-sm bg-base">TRDD_UF</span>
            <span className="border border-gray-300 rounded px-3 py-1 text-sm bg-base">20252028</span>
          </div>
          <div className="flex-1 flex justify-center">
            <h1 className="text-xl font-bold bg-primary-500 text-white px-8 py-2 rounded">
              الاجراءات المالية
            </h1>
          </div>
          <div className="flex flex-col gap-2">
            <button className="border border-gray-300 rounded px-3 py-1 text-sm bg-base hover:bg-primary-50">
              قسم المشاريع
            </button>
            <button className="border border-gray-300 rounded px-3 py-1 text-sm bg-base hover:bg-primary-50">
              إدارة العقود
            </button>
          </div>
        </div>
      </Card>

      {/* Project Dropdown */}
      <Card className="p-4">
        <AppSelect
          options={projectOptions}
          label="اختر المشروع"
          placeholder="-- اختر مشروع --"
          value={selectedProjectOption}
          onChange={handleProjectSelect}
          isClearable
        />
      </Card>

      {/* First Table */}
      {selectedProject && firstTableRows.length > 0 && (
        <Card className="p-4">
          <h3 className="font-bold mb-3">بيانات المشروع</h3>
          <div className="overflow-x-auto">
            <table className="w-full border border-gray-300 text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border px-3 py-2">رقم المشروع</th>
                  <th className="border px-3 py-2">اسم المشروع</th>
                  <th className="border px-3 py-2">تكلفة المشروع</th>
                  <th className="border px-3 py-2">كود الفرع</th>
                  <th className="border px-3 py-2">اسم الفرع المنفذ</th>
                </tr>
              </thead>
              <tbody>
                {firstTableRows.map((row) => (
                  <tr
                    key={row.id}
                    className={`cursor-pointer hover:bg-gray-100 ${
                      selectedRow?.id === row.id ? "bg-blue-50" : ""
                    }`}
                    onClick={() => handleRowClick(row)}
                  >
                    <td className="border px-3 py-2">{row.projectCode}</td>
                    <td className="border px-3 py-2">{row.projectName}</td>
                    <td className="border px-3 py-2">{row.projectCost}</td>
                    <td className="border px-3 py-2">{row.branchCode}</td>
                    <td className="border px-3 py-2">{row.branchName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tabs and Tables (only when a row is selected) */}
      {selectedRow && (
        <>
          <div className="flex border-b border-gray-200 mb-4">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`px-4 py-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? "border-b-2 border-primary-500 text-primary-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab 1: عروض الشركات */}
          {activeTab === "offers" && (
            <>
              <Card className="p-4 mb-4">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-bold">عروض الشركات</h3>
                  <Button variant="secondary" size="sm" onClick={addOffer}>
                    + إضافة عرض
                  </Button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border border-gray-300 text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="border px-2 py-1">الشركة</th>
                        <th className="border px-2 py-1">رقم العرض</th>
                        <th className="border px-2 py-1">نوع العرض</th>
                        <th className="border px-2 py-1">تاريخ العرض</th>
                        <th className="border px-2 py-1">تاريخ نهاية العرض</th>
                        <th className="border px-2 py-1">الترتيب المسلسل</th>
                        <th className="border px-2 py-1">الشروط الاضافية</th>
                        <th className="border px-2 py-1">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {offersRows.length ? (
                        offersRows.map(renderOfferRow)
                      ) : (
                        <tr>
                          <td colSpan="8" className="text-center py-4">
                            لا توجد بيانات
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Items sub-table (appears when an offer is selected) */}
              {selectedOfferRow && (
                <Card className="p-4">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold">
                      تفاصيل أصناف العرض: {selectedOfferRow.company} - {selectedOfferRow.offerNumber}
                    </h3>
                    <Button variant="secondary" size="sm" onClick={addItem}>
                      + إضافة صنف
                    </Button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border border-gray-300 text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="border px-2 py-1">كود الصنف</th>
                          <th className="border px-2 py-1">اسم الصنف</th>
                          <th className="border px-2 py-1">الوحدة</th>
                          <th className="border px-2 py-1">الكمية</th>
                          <th className="border px-2 py-1">سعر الوحدة</th>
                          <th className="border px-2 py-1">الاجمالي</th>
                          <th className="border px-2 py-1">رقم البند</th>
                          <th className="border px-2 py-1">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {itemsRows.length ? (
                          itemsRows.map(renderItemRow)
                        ) : (
                          <tr>
                            <td colSpan="8" className="text-center py-4">
                              لا توجد أصناف لهذا العرض
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </>
          )}

          {/* Tab 2: اجراءات الفتح المالي */}
          {activeTab === "financialOpening" && (
            <>
              <Card className="p-4 mb-4">
                <h3 className="font-bold mb-3">بيانات الفتح المالي</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <Input
                    label="كود الشركة"
                    value={financialOpeningFields.companyCode || ""}
                    onChange={(e) => handleFinancialOpeningFieldChange("companyCode", e.target.value)}
                  />
                  <Input
                    label="اسم الشركة"
                    value={financialOpeningFields.companyName || ""}
                    onChange={(e) => handleFinancialOpeningFieldChange("companyName", e.target.value)}
                  />
                  <Input
                    label="المسلسل"
                    value={financialOpeningFields.serial || ""}
                    onChange={(e) => handleFinancialOpeningFieldChange("serial", e.target.value)}
                  />
                  <AppSelect
                    label="نوع العرض"
                    options={offerTypeOptions}
                    value={offerTypeOptions.find(
                      (opt) => opt.value === financialOpeningFields.offerType
                    )}
                    onChange={(opt) => handleFinancialOpeningFieldChange("offerType", opt?.value || "")}
                  />
                  <Input
                    label="التأمين الابتدائي"
                    value={financialOpeningFields.initialInsurance || ""}
                    onChange={(e) => handleFinancialOpeningFieldChange("initialInsurance", e.target.value)}
                  />
                  <Input
                    label="عدد الاوراق المالية"
                    value={financialOpeningFields.numberOfFinancialPapers || ""}
                    onChange={(e) =>
                      handleFinancialOpeningFieldChange("numberOfFinancialPapers", e.target.value)
                    }
                  />
                  <Input
                    label="قيمة العرض المالي"
                    value={financialOpeningFields.financialOfferValue || ""}
                    onChange={(e) => handleFinancialOpeningFieldChange("financialOfferValue", e.target.value)}
                  />
                  <AppSelect
                    label="نوع النسبة"
                    options={percentageTypeOptions}
                    value={percentageTypeOptions.find(
                      (opt) => opt.value === financialOpeningFields.percentageType
                    )}
                    onChange={(opt) => handleFinancialOpeningFieldChange("percentageType", opt?.value || "")}
                  />
                  <Input
                    label="النسبة (%)"
                    value={financialOpeningFields.percentage || ""}
                    onChange={(e) => handleFinancialOpeningFieldChange("percentage", e.target.value)}
                  />
                  <Input
                    label="قيمة النسبة"
                    value={financialOpeningFields.percentageValue || ""}
                    onChange={(e) => handleFinancialOpeningFieldChange("percentageValue", e.target.value)}
                  />
                  <Input
                    label="العرض بعد النسبة"
                    value={financialOpeningFields.offerAfterPercentage || ""}
                    onChange={(e) => handleFinancialOpeningFieldChange("offerAfterPercentage", e.target.value)}
                  />
                  <Input
                    label="نسبة الدفعة المقدمة (%)"
                    value={financialOpeningFields.advancePaymentPercentage || ""}
                    onChange={(e) =>
                      handleFinancialOpeningFieldChange("advancePaymentPercentage", e.target.value)
                    }
                  />
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-bold">أعضاء لجنة الفتح المالي</h3>
                  <Button variant="secondary" size="sm" onClick={addFinancialOpeningMember}>
                    + إضافة عضو
                  </Button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border border-gray-300 text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="border px-2 py-1">الرتبة</th>
                        <th className="border px-2 py-1">الاسم</th>
                        <th className="border px-2 py-1">الوظيفة</th>
                        <th className="border px-2 py-1">تعمل</th>
                        <th className="border px-2 py-1">طباعة نموذج</th>
                        <th className="border px-2 py-1">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {financialOpeningMembers.length ? (
                        financialOpeningMembers.map(renderFinancialOpeningMemberRow)
                      ) : (
                        <tr>
                          <td colSpan="6" className="text-center py-4">
                            لا توجد بيانات
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}

          {/* Tab 3: اجراءات البت المالي */}
          {activeTab === "financialDecision" && (
            <>
              <Card className="p-4 mb-4">
                <h3 className="font-bold mb-3">بيانات البت المالي</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <Input
                    label="كود الشركة"
                    value={financialDecisionFields.companyCode || ""}
                    onChange={(e) => handleFinancialDecisionFieldChange("companyCode", e.target.value)}
                  />
                  <Input
                    label="اسم الشركة"
                    value={financialDecisionFields.companyName || ""}
                    onChange={(e) => handleFinancialDecisionFieldChange("companyName", e.target.value)}
                  />
                  <Input
                    label="الترتيب المبدئي"
                    value={financialDecisionFields.initialOrder || ""}
                    onChange={(e) => handleFinancialDecisionFieldChange("initialOrder", e.target.value)}
                  />
                  <AppSelect
                    label="نوع العرض"
                    options={offerTypeOptions}
                    value={offerTypeOptions.find((opt) => opt.value === financialDecisionFields.offerType)}
                    onChange={(opt) => handleFinancialDecisionFieldChange("offerType", opt?.value || "")}
                  />
                  <Input
                    label="نسبة قبل (%)"
                    value={financialDecisionFields.beforePercentage || ""}
                    onChange={(e) => handleFinancialDecisionFieldChange("beforePercentage", e.target.value)}
                  />
                  <Input
                    label="القيمة المالية قبل المراجعة"
                    value={financialDecisionFields.financialValueBeforeReview || ""}
                    onChange={(e) =>
                      handleFinancialDecisionFieldChange("financialValueBeforeReview", e.target.value)
                    }
                  />
                  <Input
                    label="القيمة المالية قبل المراجعة الحسابية"
                    value={financialDecisionFields.financialValueBeforeReviewArithmetic || ""}
                    onChange={(e) =>
                      handleFinancialDecisionFieldChange(
                        "financialValueBeforeReviewArithmetic",
                        e.target.value
                      )
                    }
                  />
                  <Input
                    label="الدفعة المقدمة"
                    value={financialDecisionFields.advancePayment || ""}
                    onChange={(e) => handleFinancialDecisionFieldChange("advancePayment", e.target.value)}
                  />
                  <Input
                    label="فائدة البنك"
                    value={financialDecisionFields.bankInterest || ""}
                    onChange={(e) => handleFinancialDecisionFieldChange("bankInterest", e.target.value)}
                  />
                  <Input
                    label="القيمة النهائية بعد النسبة قبل"
                    value={financialDecisionFields.finalValueAfterBeforePercentage || ""}
                    onChange={(e) =>
                      handleFinancialDecisionFieldChange("finalValueAfterBeforePercentage", e.target.value)
                    }
                  />
                  <Input
                    label="قيمة الفائدة للدفعة المقدمة قبل"
                    value={financialDecisionFields.advancePaymentInterestBefore || ""}
                    onChange={(e) =>
                      handleFinancialDecisionFieldChange("advancePaymentInterestBefore", e.target.value)
                    }
                  />
                  <Input
                    label="قيمة العطاء قبل"
                    value={financialDecisionFields.bidValueBefore || ""}
                    onChange={(e) => handleFinancialDecisionFieldChange("bidValueBefore", e.target.value)}
                  />
                  <Input
                    label="نسبة بعد (%)"
                    value={financialDecisionFields.afterPercentage || ""}
                    onChange={(e) => handleFinancialDecisionFieldChange("afterPercentage", e.target.value)}
                  />
                  <Input
                    label="قيمة الفائدة للدفعة المقدمة بعد"
                    value={financialDecisionFields.advancePaymentInterestAfter || ""}
                    onChange={(e) =>
                      handleFinancialDecisionFieldChange("advancePaymentInterestAfter", e.target.value)
                    }
                  />
                  <Input
                    label="قيمة العطاء النهائية"
                    value={financialDecisionFields.finalBidValue || ""}
                    onChange={(e) => handleFinancialDecisionFieldChange("finalBidValue", e.target.value)}
                  />
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-bold">أعضاء لجنة البت المالي</h3>
                  <Button variant="secondary" size="sm" onClick={addFinancialDecisionMember}>
                    + إضافة عضو
                  </Button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border border-gray-300 text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="border px-2 py-1">الرتبة</th>
                        <th className="border px-2 py-1">الاسم</th>
                        <th className="border px-2 py-1">الوظيفة</th>
                        <th className="border px-2 py-1">توقيع</th>
                        <th className="border px-2 py-1">تسجيل العرض المالي</th>
                        <th className="border px-2 py-1">طباعة نموذج 13</th>
                        <th className="border px-2 py-1">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {financialDecisionMembers.length ? (
                        financialDecisionMembers.map(renderFinancialDecisionMemberRow)
                      ) : (
                        <tr>
                          <td colSpan="7" className="text-center py-4">
                            لا توجد بيانات
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </>
      )}

      {selectedProject && firstTableRows.length === 0 && (
        <div className="text-center py-10 text-gray-500 bg-white shadow rounded-lg">
          لا توجد بيانات لهذا المشروع
        </div>
      )}
      {!selectedProject && (
        <div className="text-center py-10 text-gray-500 bg-white shadow rounded-lg">
          اختر مشروعاً من القائمة أعلاه
        </div>
      )}
    </div>
  );
}