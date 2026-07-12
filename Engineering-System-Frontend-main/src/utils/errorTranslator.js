const fieldLabels = {
  previousDisbursed: "المصروف سابقاً",
  extractType: "نوع المستخلص",
  extractValue: "قيمة المستخلص",
  advancePercentage: "نسبة السلفة",
  advanceValue: "قيمة السلفة",
  executionPercentage: "نسبة التنفيذ",
  materials: "الخامات",
  materialName: "اسم المادة",
  materialId: "المادة",
  materialType: "نوع المادة",
  category: "الفئة",
  rate: "السعر",
  currentDeductionQuantity: "كمية الخصم الجاري",
  totalDeduction: "إجمالي الخصم",
  contractAllocation: "المخصص على العقد",
  previouslyDeducted: "المخصوم سابقاً",
  remaining: "المتبقي",
  project: "المشروع",
  company: "الشركة",
  contract: "العقد",
  committeeNumber: "رقم اللجنة",
  securityApprovalCode: "كود الاعتماد الأمني",
  contractNumber: "رقم العقد",
  contractValue: "قيمة العقد",
  paymentNumber: "رقم الدفعة",
  deductedMaterials: "الخامات المسكنة",
  receiptDate: "تاريخ الاستلام",
  notes: "الملاحظات",
  extractDocument: "المستخلص",
  materialsCertificate: "شهادة الخامات",
  initialReceiptCommitteeRequest: "طلب لجنة الاستلام",
  advanceDocument: "وثيقة السلفة",
  executionCertificate: "شهادة نسبة التنفيذ",
};

function getFieldLabel(fieldName) {
  if (!fieldName) return "";
  const parts = fieldName.split(".");
  const baseName = parts[parts.length - 1];
  return fieldLabels[fieldName] || fieldLabels[baseName] || fieldName;
}

function extractFieldErrors(err) {
  const errors = err?.response?.data?.errors;
  if (!errors || typeof errors !== "object") return null;
  const fields = Object.keys(errors);
  if (fields.length === 0) return null;
  return fields;
}

const errorMap = {
  "duplicate key": "القيمة مكررة ولا يمكن تكرارها",
  "E11000": "عنصر مكرر موجود بالفعل",
  "Cast to ObjectId": "معرف غير صالح",
  "not found": "العنصر غير موجود",
  "unauthorized": "غير مصرح لك بهذا الإجراء",
  "forbidden": "ليس لديك صلاحية للوصول",
  "not authenticated": "يرجى تسجيل الدخول أولاً",
  "token expired": "انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً",
  "invalid credentials": "اسم المستخدم أو كلمة المرور غير صحيحة",
  "network error": "خطأ في الاتصال بالخادم، تحقق من اتصالك بالإنترنت",
  "timeout": "انتهت مهلة الطلب، حاول مرة أخرى",
  "already exists": "العنصر موجود مسبقاً",
  "already approved": "تمت الموافقة مسبقاً",
  "cannot delete": "لا يمكن الحذف، العنصر مرتبط ببيانات أخرى",
  "invalid file type": "نوع الملف غير مدعوم",
  "file too large": "حجم الملف كبير جداً",
  "invalid date": "التاريخ غير صالح",
  "invalid email": "البريد الإلكتروني غير صالح",
  "invalid phone": "رقم الهاتف غير صالح",
  "invalid value": "القيمة المدخلة غير صالحة",
  "required field": "هذا الحقل مطلوب",
  "not allowed": "غير مسموح بهذا الإجراء",
  "in use": "لا يمكن الحذف لأنه قيد الاستخدام",
};

export function translateError(err) {
  if (!err) return "حدث خطأ غير متوقع";

  const serverMsg =
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    "";

  if (!serverMsg) {
    return err?.response?.data?.errors
      ? "البيانات المدخلة غير صالحة، يرجى التحقق من الحقول"
      : "حدث خطأ غير متوقع";
  }

  const fieldErrors = extractFieldErrors(err);
  if (fieldErrors) {
    const fieldLabelsAr = fieldErrors.map(getFieldLabel);
    return `الحقول التالية مطلوبة: ${fieldLabelsAr.join("، ")}`;
  }

  const lowerMsg = serverMsg.toLowerCase();

  for (const [key, translation] of Object.entries(errorMap)) {
    if (lowerMsg.includes(key)) {
      return translation;
    }
  }

  return serverMsg;
}
