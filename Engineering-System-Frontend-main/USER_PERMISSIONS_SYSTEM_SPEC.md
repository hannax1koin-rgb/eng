# مواصفة نظام صلاحيات المستخدمين حسب صفحات الواجهة

تم توليد هذا الملف من كود الواجهة الأمامية في `Engineering-System-Frontend-main`، اعتمادا على `src/components/ui/Sidebar/Sidebar.jsx` و `src/App.jsx` وفحص مكونات الصفحات المرتبطة. الهدف هو أن يستخدمه Codex لبناء صفحة صلاحيات تفصيلية تحت الإعدادات باسم `صلاحيات المستخدمين`.

## ملخص المطلوب

- إضافة عنصر جديد في الشريط الجانبي تحت `الإعدادات` باسم `صلاحيات المستخدمين`.
- الصفحة تحتوي حقل قائمة منسدلة لاختيار المستخدم.
- بعد اختيار المستخدم تظهر شجرة متداخلة: المنظومة، الصفحة/المكتب، الصفحات الفرعية، التبويبات، الحقول، النصوص، والأزرار.
- لكل عنصر يمكن ضبط صلاحيات مثل: `view`, `create`, `update`, `delete`, `enable`, `hide`, `readonly`, `approve`, `print`, `export`.
- يجب دعم صلاحيات دقيقة على مستوى الصفحة والتبويب والحقل والزر، مع توريث الإعدادات من الأب للابن وإمكانية كسر التوريث.

## صفحات الشريط الجانبي بالعربية

### الصفحة الرئيسية

- الصفحة الرئيسية - `/`

### منظومة الكتائب

- الشركات - `/companies`
- المشاريع - `/projects`
- المقايسات - `/bill-of-quantitie`
- فرع المقايسات
  - إدارة فروع المقايسات - `/boq-branch`
  - نظام فرع المقايسات الشامل - `/boq-workflow`
  - مرحلة 1 - `/boq-branch/steps/1`
  - مرحلة 2 - `/boq-branch/steps/2`
  - مرحلة 3 - `/boq-branch/steps/3`
  - مرحلة 4 - `/boq-branch/steps/4`
  - مرحلة 5 - `/boq-branch/steps/5`
  - مرحلة 6 - `/boq-branch/steps/6`
  - مرحلة 7 - `/boq-branch/steps/7`
  - مرحلة 8 - `/boq-branch/steps/8`
  - مرحلة 9 - `/boq-branch/steps/9`
  - مرحلة 10 - `/boq-branch/steps/10`
  - مرحلة 11 - `/boq-branch/steps/11`
  - مرحلة 12 - `/boq-branch/steps/12`
  - مرحلة 13 - `/boq-branch/steps/13`
  - مرحلة 14 - `/boq-branch/steps/14`
- العقود - `/contracts`
- طلبات التدبير - `/subprocurements`
- أوامر التوريد - `/procurements`
- المستخلصات - `/extract-advances`
- طلبات التصديق - `/authentication-requests`
- الخامات
  - التفاويض - `/authorizations`
  - تسكين علي الشركات - `/materials/assign-to-companies-page`
  - تسكين علي العقود - `/materials/assign-to-contracts-page`
  - تحويل داخلي - `/materials/internal-transfer-page`
  - تحويل خارجي - `/materials/external-transfer-page`
- الخطابات
  - الخطابات الواردة - `/incoming-letters`
  - الخطابات الصادرة - `/outgoing-letters`

### منظومة الإدارة

- مكتب النشر
  - استكمال بيانات المشروع - `/publishing-office/projects-details`
  - بيانات المشروع - `/publishing-office/projects-data`
  - التحصيلات - `/collections`
  - بيع الكراسات و استلام التأمين الابتدائي - `/booklet-sales`
  - طباعة مذكرات النشر - `/publication-memos`
  - صفحة المدير - `/publishing-office/manager`
  - صفحة الموظف - `/publishing-office/employee`
- مكتب الحسابات
  - تسجيل خطابات الضمان - `/guarantee-letters/register`
  - متابعة خروج و دخول المستخلصات - `/guarantee-letters/claims-tracking`
  - التقارير - `/guarantee-letters/reports`
  - صفحة المدير - `/accounting-office/manager`
  - صفحة الموظف - `/accounting-office/employee`
- مكتب المشتريات
  - بيانات المشروع - `/procurement-office/projects-details`
  - محضر اجراءات الفتح و البت الفني - `/procurement-office/project-procedures`
  - محضر اجراءات الفتح والبت المالي - `/procurement-office/financial-procedures`
  - صفحة المدير - `/procurement-office/manager`
  - صفحة الموظف - `/procurement-office/employee`
- مكتب العقود
  - بيانات المشروع - `/contracts-office/projects-data`
  - استكمال بيانات المشروع - `/contracts-office/projects-details`
  - الاجراءات - `/contracts-office/procedures`
  - تسجيل بيان المشروع - `/contracts-office/financial-registration`
  - شراء كراسات - `/contracts-office/booklet-sales`
  - الاجرائات المالية - `/contracts-office/financial-actions`
  - صفحة المدير - `/contracts-office/manager`
  - صفحة الموظف - `/contracts-office/employee`
- مكتب الميزانية
  - تسجيل المخصص المالي - `/budget-office/financial-deductions`
  - تسجيل الموقف المالي للمشروعات - `/budget-office/financial-status`
  - نموذج بيان التعاقد/الموازنة/الصرف - `/budget-office/contract-budget-statement/form`
  - صفحة المدير - `/budget-office/manager`
  - صفحة الموظف - `/budget-office/employee`
- مكتب التوريدات
  - متابعة التسويات - `/project-collection-followup/settlements`
  - متابعة التقارير - `/project-collection-followup/reports`
  - تسجيل الموقف المالي للمشروع - `/project-collection-followup/project-status`
  - بيان بأوامر التوريد المرسلة للفرع المالي - `/project-collection-followup`
  - نموذج ضريبة المبيعات - توريدات - `/project-collection-followup/sales-tax`
  - صفحة المدير - `/supplies-office/manager`
  - صفحة الموظف - `/supplies-office/employee`
- مكتب الصيانة
  - بيان بالمتوقف تحصيله في قسم الصيانة - `/maintenance-reports`
  - إضافة تقرير صيانة - `/maintenance-reports/create`
  - صفحة المدير - `/maintenance-office/manager`
  - صفحة الموظف - `/maintenance-office/employee`

### الإعدادات

- سير العمل - `/task-workflow`
- اعدادات المكاتب - `/office-settings`
- إدارة المستخدمين - `/users`
- الإعدادات
  - استيراد بيانات مجمعة - `/bulk-import`
  - الوحدات التنظيمية - `/organization-units`
  - Super Admin Edit Mode - `/super-admin-edit-mode`
  - وضع التعديل الذكي (عربي) - `/super-admin-edit-mode-ar`

## شجرة الصفحات والصفحات المتاحة من داخلها

### الصفحة الرئيسية

- Sidebar id: `home`
- Sidebar path: `/`
- Section: الصفحة الرئيسية
- Related reachable routes:
  - `/` -> Home (src/components/pages/Home/Home.jsx)
- Scanned files: `src/components/pages/Home/Home.jsx`, `src/components/pages/Home/ExportContext.jsx`, `src/components/pages/Home/tabs/BranchesDepartments.jsx`, `src/components/pages/Home/tabs/CommitmentPayment.jsx`, `src/components/pages/Home/tabs/CompaniesStatus.jsx`, `src/components/pages/Home/tabs/ContractsAndDisbursement.jsx`, `src/components/pages/Home/tabs/ContractsSupplyOrders.jsx`, `src/components/pages/Home/tabs/DisbursementForms.jsx`, `src/components/pages/Home/tabs/FinancialStatus.jsx`, `src/components/pages/Home/tabs/MaterialsCompanies.jsx`, `src/components/pages/Home/tabs/MaterialsProjects.jsx`, `src/components/pages/Home/tabs/Priorities.jsx`
- Tabs detected:
  - موقف المشاريع
  - موقف الشركات
  - الأولويات
  - الموقف المالي
  - التعاقدات والصرف
  - استمارات الصرف
  - موقف الخامات شركات
  - موقف الخامات مشاريع
  - متابعة المهام
  - موقف الافرع والأقسام
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | select | AppSelect | {selectedValues.map(toOption)} |
- Buttons detected:
  - تصدير إكسل
  - setActiveTab(tab.value)} className=`} >
  - } onClick=} > إغلاق

### الشركات

- Sidebar id: `companies`
- Sidebar path: `/companies`
- Section: منظومة الكتائب
- Existing sidebar permissions: `companies:read`, `companies:update`, `companies:delete`
- Related reachable routes:
  - `/companies` -> Company (src/components/pages/Company/Company.jsx); guard: `requirePermissions={["companies:read"]}`
  - `/companies/create` -> AddCompany (src/components/pages/Company/AddCompany.jsx); guard: `requirePermissions={["companies:create"]}`
  - `/companies/update/:id` -> UpdateCompany (src/components/pages/Company/UpdateCompany.jsx); guard: `requirePermissions={["companies:update"]}`
  - `/companies/read/:id` -> SpecificCompany (src/components/pages/Company/SpecificCompany.jsx); guard: `requirePermissions={["companies:read"]}`
- Scanned files: `src/components/pages/Company/Company.jsx`, `src/components/pages/Company/AddCompany.jsx`, `src/components/pages/Company/SpecificCompany.jsx`, `src/components/pages/Company/UpdateCompany.jsx`
- Tabs detected:
  - كود الشركة
  - اسم الشركة
  - رقم السجل التجاري
  - رقم الموافقة الامنية
  - السمة التجارية للشركة
  - نشاط الشركة
  - اسم مالك الشركة
  - رقم الهوية لمالك الشركة
  - اسم المنوب
  - الشكل القانوني
  - العام المالي
  - الوقف الأمني
  - هل انت متاكد من حذف الشركة؟
  - أولي
  - ثانية
  - ثالثة
  - رابعة
  - خامسة
  - سادسة
  - سابعة
  - استشارات
  - تضامن
  - توصية بسيطة
  - مكتب استشاري هندسي
  - مساهمة مصرية
  - مساهمة
  - مهندس استشاري
  - نظرة عامة
  - المستندات
  - المعلومات الاساسية
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | كود الشركة | text | Input |  |
  | اسم الشركة | text | Input |  |
  | رقم السجل التجاري | text | Input |  |
  | رقم الموافقة الامنية | text | Input |  |
  | تاريخ الموافقة الامنية | date | Input |  |
  | رقم الملف بمكتب الامن | text | Input |  |
  | فئة الشركة | select | AppSelect | {field.value} |
  | العلامة التجارية للشركة | text | Input |  |
  | نشاط الشركة | text | Input |  |
  | مالك الشركة | text | Input |  |
  | رقم هوية مالك الشركة | text | Input |  |
  | اسم المندوب | text | Input |  |
  | عنوان الشركة | text | Input |  |
  | البريد الالكتروني | email | Input |  |
  | الشكل القانوني | select | AppSelect | {field.value} |
  | العام المالي | text | Input |  |
  | {`رقم هاتف ${index + 1} | tel | Input |  |
  | فاكس الشركة | text | Input |  |
  | ملف الموافقة الامنية | file | FileInput | securityApprovalFile |
  | مستندات الشركة | file | FileInput | companyDocuments |
  | كود الشركة | text | Input |  |
  | اسم الشركة | text | Input |  |
  | رقم السجل | text | Input |  |
  | رقم الموافقة الامنية | text | Input |  |
  | تاريخ الموافقة الامنية | date | Input |  |
  | رقم الملف بمكتب الامن | text | Input |  |
  | فئة الشركة | select | AppSelect | {field.value} |
  | السمة التجارية | text | Input |  |
  | نشاط الشركة | text | Input |  |
  | مالك الشركة | text | Input |  |
  | رقم هوية المالك | text | Input |  |
  | اسم المندوب | text | Input |  |
  | العنوان | text | Input |  |
  | البريد الالكتروني | email | Input |  |
  | الشكل القانوني | select | AppSelect | {field.value} |
  | العام المالي | text | Input |  |
  | رقم هاتف | text | Input |  |
  | فاكس الشركة | text | Input |  |
  | اختر التاريخ | date | input |  |
  | أدخل ملاحظات حول الموقف الأمني (اختياري) | textarea | textarea |  |
  | تغيير الموافقة الأمنية (اختياري) | file | FileInput | securityApprovalFile |
  | إضافة مستندات جديدة | file | FileInput | companyDocuments |
  | أرقام الهاتف | label-only/associated control | label |  |
  | تاريخ الوقف الأمني | label-only/associated control | label |  |
  | ملاحظات | label-only/associated control | label |  |
- Buttons detected:
  - handelDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" >
  - } onClick= // ← لازم .mutate() disabled= // ← loading state >
  - navigate("/companies/create")} icon={} > اضافة شركة
  - setActiveTab("basic")} className=`} > المعلومات الاساسية
  - setActiveTab("phones")} className=`} > أرقام الهواتف والفاكس
  - setActiveTab("files")} className=`} > الملفات
  - remove(index)} className="mt-6" > حذف
  - append()}> + اضافة رقم هاتف
  - } > إعادة تعيين
  - file && window.open(getFileUrl(file), "_blank")} icon={} /> ); const EmptyState = () => ( onClick=>
  - navigate("/companies")}>
  - إزالة الفلتر
  - setActiveTab(tab.id)} className=`} >
  - remove(index)} > حذف
  - append()}> اضافة رقم
  - setShowStatusHistory(!showStatusHistory)} className="text-sm text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1" > عرض سجل الموقف الأمني

### المشاريع

- Sidebar id: `projects`
- Sidebar path: `/projects`
- Section: منظومة الكتائب
- Existing sidebar permissions: `projects:read`, `projects:update`, `projects:delete`
- Related reachable routes:
  - `/projects` -> Project (src/components/pages/Project/Project.jsx); guard: `requirePermissions={["projects:read"]}`
  - `/projects/owner-entity/:ownerEntityId` -> OwnerEntityProjectsPage (src/components/pages/Project/OwnerEntityProjectsPage.jsx); guard: `requirePermissions={["projects:read"]}`
  - `/projects/military` -> MilitaryProjectsPage (src/components/pages/Project/MilitaryProjectsPage.jsx); guard: `requirePermissions={["projects:read"]}`
  - `/projects/civilian` -> CivilianProjectsPage (src/components/pages/Project/CivilianProjectsPage.jsx); guard: `requirePermissions={["projects:read"]}`
  - `/projects/military` -> MilitaryProjectsPage (src/components/pages/Project/MilitaryProjectsPage.jsx); guard: `requirePermissions={["projects:read"]}`
  - `/projects/budget` -> BudgetProjectsPage (src/components/pages/Project/BudgetProjectsPage.jsx); guard: `requirePermissions={["projects:read"]}`
  - `/projects/create` -> ProjectForm (src/components/pages/Project/ProjectForm.jsx); guard: `requirePermissions={["projects:create:project"]}`
  - `/projects/update/:id` -> ProjectForm (src/components/pages/Project/ProjectForm.jsx); guard: `requirePermissions={["projects:update:project"]}`
  - `/projects/read/:id` -> SpecificProject (src/components/pages/Project/SpecificProject.jsx); guard: `requirePermissions={["projects:read"]}`
  - `/projects/:id/transfer-funds` -> ProjectFinancialTransferForm (src/components/pages/ProjectFinancialTransfer/ProjectFinancialTransferForm.jsx); guard: `requirePermissions={["projects:update:project"]}`
  - `/projects/financial-transfer/:id` -> ProjectFinancialTransferForm (src/components/pages/ProjectFinancialTransfer/ProjectFinancialTransferForm.jsx); guard: `requirePermissions={["projects:update:project"]}`
- Scanned files: `src/components/pages/Project/Project.jsx`, `src/components/pages/Project/AdditionalFilesModal.jsx`, `src/components/pages/Project/AddProtocolModal.jsx`, `src/components/pages/Project/AerialPhotographyFileForm.jsx`, `src/components/pages/Project/BudgetProjectsPage.jsx`, `src/components/pages/Project/CivilianProjectsPage.jsx`, `src/components/pages/Project/ContractPermissionCard.jsx`, `src/components/pages/Project/ContractPermissionModal.jsx`, `src/components/pages/Project/ContractPermissionsForm.jsx`, `src/components/pages/Project/EstimatedCostCard.jsx`, `src/components/pages/Project/EstimatedCostFileForm.jsx`, `src/components/pages/Project/EstimatedCostForm.jsx`
- Tabs detected:
  - اسم المشروع
  - كود المشروع
  - موقع المشروع
  - حالة المشروع
  - جهة التعاقد
  - هل انت متاكد من حذف المشروع؟
  - دراسة
  - جاري
  - منهي
  - جهة مدنية
  - جهة عسكرية
  - جهة موازنة
  - هل أنت متأكد؟
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اسم البروتوكول | text | Input |  |
  | قيمة البروتوكول | text | Input |  |
  | ملف البروتوكول (اختياري - للتعديل يستبدل الملف الحالي) | file | FileInput | protocol-file |
  | نسبة التنفيذ | number | Input |  |
  | تاريخ التنفيذ | date | Input |  |
  | قيمة المستخلص الختامي | number | Input |  |
  | تاريخ المستخلص الختامي | date | Input |  |
  | ملف 1 (المستخلص الختامي) | file | FileInput | finalExtractFile1 |
  | ملف 2 (المستخلص الختامي) | file | FileInput | finalExtractFile2 |
  | الملاحظة | text | Input |  |
  | نسبة التنفيذ % | number | Input |  |
  | نسبة الصرف % | number | Input |  |
  | نسبة الأعمال العاجلة % | number | Input |  |
  | نسبة الحوافز % | number | Input |  |
  | نسبة الاستهلاك العمالي % | number | Input |  |
  | نسبة الفائض العام % | number | Input |  |
  | رقم امر الدفع | number | Input |  |
  | قيمة امر الدفع | number | Input |  |
  | رقم امر الدفع | date | Input |  |
  | ملف امر الدفع | file | FileInput | {`paymentOrders.${index} |
  | ملف التصوير الجوي | file | FileInput | file |
  | قيمة التسميح بالتعاقد | number | Input |  |
  | تاريخ التسميح بالتعاقد | date | Input |  |
  | ملف التسميح بالتعاقد | file | FileInput | file |
  | ملف التكلفة التقديرية | file | FileInput | file |
  | قيمة التكلفة التقديرية | number | Input |  |
  | تاريخ التكلفة التقديرية | date | Input |  |
  | ملف التكلفة التقديرية | file | FileInput | file |
- Buttons detected:
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" title="حذف" >
  - } onClick= disabled= >
  - navigate("/projects/create")} icon={} > اضافة مشروع
  - handleDeleteCashFlow(index, field)} icon={} > حذف
  - append() } icon={} > إضافة تدفق مالي جديد
  - handleDeletePaymentOrder(index, field)} > حذف
  - اضافة
  - إلغاء
  - setStep((prev) => prev - 1)} > السابق
  - window.open(getFileUrl(contract.file), "_blank")} >
  - } > تعديل
  - window.open(getFileUrl(estimatedCost.file), "_blank") } >

### المقايسات

- Sidebar id: `bill-of-quantitie`
- Sidebar path: `/bill-of-quantitie`
- Section: منظومة الكتائب
- Existing sidebar permissions: `billOfQuantitie:read`, `billOfQuantitie:update`, `billOfQuantitie:delete`
- Related reachable routes:
  - `/bill-of-quantitie` -> BillOfQuantitie (src/components/pages/BillOfQuantitie/BillOfQuantitie.jsx); guard: `requirePermissions={["billOfQuantitie:read"]}`
  - `/bill-of-quantitie/:id` -> SpecificBillOfQuantitie (src/components/pages/BillOfQuantitie/SpecificBillOfQuantitie.jsx); guard: `requirePermissions={["billOfQuantitie:read"]}`
  - `/bill-of-quantitie/update/:id` -> BillOfQuantitieForm (src/components/pages/BillOfQuantitie/BillOfQuantitieForm.jsx); guard: `requirePermissions={["billOfQuantitie:update:billOfQuantitie"]}`
  - `/bill-of-quantitie/create` -> BillOfQuantitieForm (src/components/pages/BillOfQuantitie/BillOfQuantitieForm.jsx); guard: `requirePermissions={["billOfQuantitie:create"]}`
- Scanned files: `src/components/pages/BillOfQuantitie/BillOfQuantitie.jsx`, `src/components/pages/BillOfQuantitie/BillOfQuantitieForm.jsx`, `src/components/pages/BillOfQuantitie/ConfirmBOQModal.jsx`, `src/components/pages/BillOfQuantitie/ConsultantValueModal.jsx`, `src/components/pages/BillOfQuantitie/ManagementValueModal.jsx`, `src/components/pages/BillOfQuantitie/NumbersModal.jsx`, `src/components/pages/BillOfQuantitie/SpecificBillOfQuantitie.jsx`, `src/components/pages/BillOfQuantitie/StepBillOfQuantitieForm.jsx`, `src/components/pages/BillOfQuantitie/StepBillOfQuantitieModal.jsx`, `src/components/pages/BillOfQuantitie/UnitModal.jsx`
- Tabs detected:
  - اسم المقايسة
  - اسم الشركة
  - اسم المشروع
  - التمام الرئيسي
  - التمام الفرعي
  - هل أنت متأكد من حذف المقايسة؟
  - اعتيادي
  - صحي
  - حريق
  - كهرباء
  - تكييف
  - صيانة
  - زراعات
  - شبكة مرافق
  - حمامات سباحة
  - قيد المراجعة
  - قائد المكتب الفني / قائد الكتيبة
  - مكتب فني اللواء
  - تم الارسال لادارة الاشغال
  - معتمد
  - مرفوض
  - شبكات مرافق
  - عروض وتحليل اسعار
  - اعتماد الاستشاري
  - ملف الشركة
  - ملف قيمة الاستشاري
  - ملف قيمة الادارة
  - خطاب اعتماد الأسعار
  - نسخة العقد
  - مذكرة التغير
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | {availableOptions.length === 0 ? "تم اختيار جميع التخصصات" : "اختر التخصص"} | select | AppSelect | {!!fieldState.error} |
  | (بدون تسمية ظاهرة) | number | input |  |
  | المشروع | select | AppSelect | {!!fieldState.error} |
  | الشركة | select | AppSelect | {!!fieldState.error} |
  | اسم المقايسة | text | Input |  |
  | مدة المشروع (بالشهور) | number | Input |  |
  | المسطح | number | Input |  |
  | سعر المتر المسطح | number | Input | pricePerMeter |
  | سعر الحديد | number | Input |  |
  | سعر الاسمنت | number | Input |  |
  | نسبة التنفيذ | number | Input |  |
  | {label} | file | FileInput | {key} |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | قيمة العقد | number | Input | {contractValue} |
  | ملف التأكيد (PDF / Excel) | file | FileInput | confirmationFile |
  | قيمة الاستشاري | number | Input | {consultantValue} |
  | ملف قيمة الاستشاري (PDF) | file | FileInput | consultantValueFile |
  | قيمة الإدارة | number | Input | {managementValue} |
  | ملف قيمة الإدارة (PDF) | file | FileInput | managementValueFile |
  | رقم اللجنة | text | Input | {committeeNumber} |
  | رقم العقد | text | Input | {contractNumber} |
  | تسجيل خطاب المقايسة | file | FileInput | boqPdf |
  | اكتب الملاحظة هنا... | textarea | textarea | {`notes.${index} |
  | التمام الرئيسي | text | Input | {mainUnit} |
  | التمام الفرعي | text | Input | {subUnit} |
  | الوحدة التابع لها * | label-only/associated control | label |  |
  | نوع التخصص * | label-only/associated control | label |  |
  | التكلفة * | label-only/associated control | label |  |
  | ملاحظة | label-only/associated control | label |  |
- Buttons detected:
  - , }); }} >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" title="حذف المقايسة" >
  - } className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-blue-50 focus:outline-none" > التمام الرئيسي والفرعي
  - } className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-green-50 focus:outline-none" > رقم العقد و رقم اللجنة
  - } className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-amber-50 focus:outline-none" > قيمة الاستشاري
  - } className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-purple-50 focus:outline-none" > قيمة الإدارة
  - } disabled= className= text-sm transition-all duration-200 hover:scale-[1.02] focus:outline-none`} > تم التعاقد
  - } onClick= disabled= >
  - navigate("/bill-of-quantitie/create")} icon={} > اضافة مقايسة
  - } className="text-xs bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1 rounded-full transition-colors" > الذهاب للأخطاء
  - setFormErrors([])} className="text-xs text-red-600 hover:text-red-800 px-3 py-1" > إخفاء
  - setActiveTab("basic")} className=`} > المعلومات الأساسية
  - setActiveTab("disciplines")} className=`} > التخصصات والتكاليف
  - setActiveTab("documents")} className=`} > المرفقات
  - remove(index)} variant="danger" size="icon" className="mt-6" >
  - append()} icon={} className="mt-4" disabled= > إضافة تخصص
  - إلغاء
  - } >
  - } /> ); }; const EmptyState = () => ( onClick=>
  - window.open(getFileUrl(reviewStatus.management.file), "_blank")} icon={} > تحميل ملف الإدارة
  - window.open(getFileUrl(reviewStatus.entity.file), "_blank")} icon={} > تحميل ملف الهيئة
  - window.open(getFileUrl(reviewStatus.priceApprovalLetter), "_blank")} icon={} > تحميل
  - window.open(getFileUrl(doc.extractDocument), "_blank")} icon={} > المستخلص
  - window.open(getFileUrl(doc.materialsCertificate), "_blank")} icon={} > شهادة الخامات
  - alert(`تفاصيل الخامات: $`)} // Replace with modal >
  - } onClick= > تحميل خطاب المقايسة
  - } onClick=} > رفع المقايسة
  - } onClick=} > استيفاء المقايسة
  - remove(index)} className="px-3 py-2 bg-red-500 text-white rounded-e-2xl cursor-pointer hover:bg-red-600 transition " >
  - } onClick=)} > اضافة ملاحظة
  - } onClick= > إلغاء

### إدارة فروع المقايسات

- Sidebar id: `boq-branch-list`
- Sidebar path: `/boq-branch`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:
  - `/boq-branch` -> BOQBranchList (src/components/pages/BOQBranch/BOQBranch.jsx); guard: `requirePermissions={["boqBranch:read"]}`
  - `/boq-branch/create` -> BOQBranchForm (src/components/pages/BOQBranch/BOQBranchForm.jsx); guard: `requirePermissions={["boqBranch:create"]}`
  - `/boq-branch/update/:id` -> BOQBranchForm (src/components/pages/BOQBranch/BOQBranchForm.jsx); guard: `requirePermissions={["boqBranch:update:boqBranch"]}`
  - `/boq-branch/:id` -> SpecificBOQBranch (src/components/pages/BOQBranch/SpecificBOQBranch.jsx); guard: `requirePermissions={["boqBranch:read"]}`
  - `/boq-branch/steps/:stepNumber` -> BOQBranchStepPage (src/components/pages/BOQBranch/BOQBranchStepPage.jsx); guard: `requirePermissions={["boqBranch:read"]}`
- Scanned files: `src/components/pages/BOQBranch/BOQBranch.jsx`, `src/components/pages/BOQBranch/BOQBranchForm.jsx`, `src/components/pages/BOQBranch/BOQBranchStepPage.jsx`, `src/components/pages/BOQBranch/SpecificBOQBranch.jsx`, `src/components/pages/BOQBranch/StepBOQBranchForm.jsx`, `src/components/pages/BOQBranch/StepBOQBranchModal.jsx`
- Tabs detected:
  - مراجعة
  - فني
  - عام
  - مرسل
  - معتمد
  - مرفوض
  - هل أنت متأكد من حذف فرع المقايسة؟
  - اعتيادي
  - صحي
  - حريق
  - كهرباء
  - تكييف
  - صيانة
  - زراعات
  - شبكة مرافق
  - حمامات سباحة
  - قيد المراجعة
  - قائد المكتب الفني / قائد الكتيبة
  - مكتب فني اللواء
  - تم الارسال لادارة الاشغال
  - شبكات مرافق
  - عروض وتحليل اسعار
  - اعتماد الاستشاري
  - ملف الشركة
  - ملف قيمة الاستشاري
  - ملف قيمة الادارة
  - خطاب اعتماد الأسعار
  - نسخة العقد
  - مذكرة التغير
  - مستند العقد
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | {availableOptions.length === 0 ? "تم اختيار جميع التخصصات" : "اختر التخصص"} | select | AppSelect | {!!fieldState.error} |
  | (بدون تسمية ظاهرة) | number | input |  |
  | المقايسة الأصلية | select | AppSelect | {!!fieldState.error} |
  | كود الفرع | text | Input |  |
  | اسم الفرع | text | Input |  |
  | مدة المشروع (بالشهور) | number | Input |  |
  | المسطح | number | Input |  |
  | سعر المتر المسطح | number | Input | pricePerMeter |
  | سعر الحديد | number | Input |  |
  | سعر الاسمنت | number | Input |  |
  | نسبة التنفيذ | number | Input |  |
  | {label} | file | FileInput | {key} |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | تسجيل خطاب المقايسة | file | FileInput | boqPdf |
  | اكتب الملاحظة هنا... | textarea | textarea | {`notes.${index} |
  | الوحدة التابع لها * | label-only/associated control | label |  |
  | نوع التخصص * | label-only/associated control | label |  |
  | التكلفة * | label-only/associated control | label |  |
  | ملاحظة | label-only/associated control | label |  |
- Buttons detected:
  - openAction(branch, setIsUnitModalOpen, onClose)} className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm hover:bg-blue-50"> التمام الرئيسي والفرعي
  - openAction(branch, setIsNumbersModalOpen, onClose)} className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm hover:bg-green-50"> رقم العقد و رقم اللجنة
  - openAction(branch, setIsConsultantValueModalOpen, onClose)} className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm hover:bg-amber-50"> قيمة الاستشاري
  - openAction(branch, setIsManagementValueModalOpen, onClose)} className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm hover:bg-purple-50"> قيمة الإدارة
  - , }); }} >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" title="حذف فرع المقايسة"> حذف
  - } onClick= disabled=>
  - navigate("/boq-branch/create")} icon={}>اضافة فرع مقايسة
  - } className="text-xs bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1 rounded-full transition-colors" > الذهاب للأخطاء
  - setFormErrors([])} className="text-xs text-red-600 hover:text-red-800 px-3 py-1" > إخفاء
  - setActiveTab("basic")} className=`} > المعلومات الأساسية
  - setActiveTab("disciplines")} className=`} > التخصصات والتكاليف
  - setActiveTab("documents")} className=`} > المرفقات
  - remove(index)} variant="danger" size="icon" className="mt-6" >
  - append()} icon={} className="mt-4" disabled= > إضافة تخصص
  - } onClick=`)}> فتح
  - } /> ); }; const EmptyState = () => ( onClick=>
  - window.open(getFileUrl(reviewStatus.management.file), "_blank")} icon={} > تحميل ملف الإدارة
  - window.open(getFileUrl(reviewStatus.entity.file), "_blank")} icon={} > تحميل ملف الهيئة
  - window.open(getFileUrl(reviewStatus.priceApprovalLetter), "_blank")} icon={} > تحميل
  - window.open(getFileUrl(doc.extractDocument), "_blank")} icon={} > المستخلص
  - window.open(getFileUrl(doc.materialsCertificate), "_blank")} icon={} > شهادة الخامات
  - alert(`تفاصيل الخامات: $`)} // Replace with modal >
  - } onClick= > تحميل خطاب فرع مقايسة
  - } onClick=} > رفع فرع مقايسة
  - } onClick=} > استيفاء فرع مقايسة
  - remove(index)} className="px-3 py-2 bg-red-500 text-white rounded-e-2xl cursor-pointer hover:bg-red-600 transition " >
  - } onClick=)} > اضافة ملاحظة
  - } onClick= > إلغاء
  - } >

### نظام فرع المقايسات الشامل

- Sidebar id: `boq-workflow-system`
- Sidebar path: `/boq-workflow`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:
  - `/boq-workflow` -> BOQWorkflow (src/components/pages/BOQWorkflow/BOQWorkflow.jsx); guard: `requirePermissions={["billOfQuantitie:read"]}`
  - `/boq-workflow/steps/:stageKey` -> BOQWorkflowStepNew (src/components/pages/BOQWorkflow/BOQWorkflowStepNew.jsx); guard: `requirePermissions={["billOfQuantitie:read"]}`
  - `/boq-workflow/steps/:stageKey/:id` -> BOQWorkflowStagePageNew (src/components/pages/BOQWorkflow/BOQWorkflowStagePageNew.jsx); guard: `requirePermissions={["billOfQuantitie:read", "billOfQuantitie:update"]}`
  - `/boq-workflow/steps/:stageKey/:id/branch/:branchKey` -> BOQWorkflowStagePage (src/components/pages/BOQWorkflow/BOQWorkflowStagePage.jsx); guard: `requirePermissions={["billOfQuantitie:read"]}`
  - `/boq-workflow/steps/:stageKey/:id/branch/:branchKey/employee/:employeeKey` -> BOQWorkflowStagePage (src/components/pages/BOQWorkflow/BOQWorkflowStagePage.jsx); guard: `requirePermissions={["billOfQuantitie:read"]}`
- Scanned files: `src/components/pages/BOQWorkflow/BOQWorkflow.jsx`, `src/components/pages/BOQWorkflow/BattalionRegistrationEditPage.jsx`, `src/components/pages/BOQWorkflow/BattalionRegistrationWorkspace.jsx`, `src/components/pages/BOQWorkflow/BoqDistributionStageFields.jsx`, `src/components/pages/BOQWorkflow/BOQWorkflowStagePage.jsx`, `src/components/pages/BOQWorkflow/BOQWorkflowStagePageNew.jsx`, `src/components/pages/BOQWorkflow/BOQWorkflowStep.jsx`, `src/components/pages/BOQWorkflow/BOQWorkflowStepNew.jsx`
- Tabs detected:
  - لوحة الإدارة
  - صفحات العمل
  - المهام الحية
  - تسجيل مقايسة جديدة
  - الإجراءات والانتقالات
  - تفاصيل مقايسة حقيقية
  - اعتيادي
  - صحي
  - حريق
  - كهرباء
  - تكييف
  - صيانة
  - زراعات
  - شبكات مرافق
  - حمامات سباحة
  - عروض وتحليل أسعار
  - اعتماد الاستشاري
  - ملف الشركة
  - الكارت المطبوع
  - الكراسات
  - خطاب الموافقة
  - خطاب إعادة الدراسة
  - نسخة العقد
  - مذكرة التغير
  - توقيع المقايسة النهائي
  - اسم المشروع
  - اسم الشركة وكود الموافقة الأمنية
  - كود الموافقة الأمنية
  - اسم المقايسة
  - تصنيف المقايسة
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | text | input |  |
  | class | radio | input | class |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | number | input | {selectedSpecs[spec] \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input |  |
  | (بدون تسمية ظاهرة) | select | select | {activeStage} |
  | (بدون تسمية ظاهرة) | select | select | {selectedBoq?._id \|\| ""} |
  | التمام الرئيسي | text | Input | {unitsForm.mainUnit} |
  | التمام الفرعي | text | Input | {unitsForm.subUnit} |
  | رقم اللجنة | text | Input | {numbersForm.committeeNumber} |
  | رقم العقد | text | Input | {numbersForm.contractNumber} |
  | قيمة الاستشاري | number | Input | {consultantValue} |
  | ملف قيمة الاستشاري | file | FileInput | consultant-value-file |
  | قيمة الإدارة | number | Input | {managementValue} |
  | ملف قيمة الإدارة | file | FileInput | management-value-file |
  | (بدون تسمية ظاهرة) | select | select | {selectedSubStatus} |
  | (بدون تسمية ظاهرة) | select | select | {assignment?.branchName \|\| ""} |
  | (بدون تسمية ظاهرة) | select | select | {getReviewerValue(row, assignment)} |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | textarea | textarea | {value \|\| ""} |
  | (بدون تسمية ظاهرة) | date | input | {value \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {value \|\| ""} |
  | (بدون تسمية ظاهرة) | select | select | {current.branchReviewerName \|\| ""} |
  | (بدون تسمية ظاهرة) | select | select | {selectedSpecialization} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {formState[field] \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {formState[field] \|\| ""} |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | select | select | {formState.subStatus \|\| "جاري المراجعة"} |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | textarea | textarea | {formState.justification \|\| ""} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | select | select | {formState.subStatus \|\| "جاري الإرسال لاستشاري الهيئة الهندسية"} |
  | (بدون تسمية ظاهرة) | number | input | {data.consultantValue \|\| ""} |
  | (بدون تسمية ظاهرة) | select | select | {formState.subStatus \|\| "مراجعة"} |
  | (بدون تسمية ظاهرة) | select | AppSelect | {formData.assignedTo \|\| null} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | number | input | {restudyValues[row.key] \|\| ""} |
  | (بدون تسمية ظاهرة) | select | AppSelect | {formData[fieldName]} |
  | (بدون تسمية ظاهرة) | select | AppSelect | {formData[fieldName]} |
  | (بدون تسمية ظاهرة) | select | AppSelect | {formData[fieldName] ? { value: formData[fieldName], label: formData[fieldName]} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | textarea | textarea | {formData[fieldName] \|\| ""} |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | text | input | {formData[fieldName] \|\| ""} |
  | (بدون تسمية ظاهرة) | select | AppSelect | {disc.type} |
  | (بدون تسمية ظاهرة) | number | input | {disc.amount \|\| ""} |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | {existingFile ? "تحديث الملف" : "إرفاق الملف"} | file | FileInput |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | textarea | textarea | {value \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {value \|\| ""} |
  | اكتب اسم المقايسة... | text | input | {filters.searchTerm} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | اختر المرحلة | label-only/associated control | label |  |
  | المقايسة | label-only/associated control | label |  |
  | نوع التخصص | label-only/associated control | label |  |
  | القيمة | label-only/associated control | label |  |
  | البحث بالاسم أو رقم المقايسة | label-only/associated control | label |  |
- Buttons detected:
  - setActiveTab(tab.id)} >
  - إنشاء خطاب
  - فتح شاشة الحفظ الفعلية
  - فتح صفحة عمل هذه المرحلة
  - } className="w-full sm:w-auto" >
  - navigate(`/boq-workflow/battalion-registration/edit/$`)}>تعديل
  - onSubmit?.()} className="rounded-xl bg-[#1B3A6B] px-5 py-3 text-sm font-black text-white disabled:opacity-50" > حفظ وإرسال تعيينات الموظفين
  - onApprove(branchApprovalPayload)} className="rounded-xl bg-[#1B3A6B] px-5 py-3 text-sm font-black text-white disabled:opacity-50"> اعتماد الفرع / إرسال لقسم المقايسات
  - setShowRestudyPanel(true)} className="rounded-xl bg-amber-600 px-5 py-3 text-sm font-black text-white disabled:opacity-50"> إعادة دراسة
  - setShowRestudyPanel(false)} className="rounded-full bg-slate-100 px-4 py-2 text-sm font-black text-slate-700">إغلاق
  - onRestudy(restudyPayload)} className="w-full rounded-xl bg-amber-600 px-5 py-3 text-sm font-black text-white disabled:opacity-50"> إرسال إعادة الدراسة للمراجع
  - setIsRestudyMode(!isRestudyMode)} className=`} >
  - handleAction(action)} className="rounded-xl bg-[#1B3A6B] px-5 py-3 text-sm font-black text-white disabled:opacity-50"> إلى $`}
  - } /> )} ); } const toNumber = (value) => Number(value || 0); const formatNumber = (value, options = {}) => new Intl.NumberFormat("ar-EG", ).format(toNumber(value)); const formatCurrency = (value) => `$ ج.م`; function getOriginalTotal(boq) function getManagementReviewTotal(boq) function getConsultantReview(boq) ; } function getConsultantReviewValue(boq, formData = {}) function getConsultantSteelPrice(boq, formData = {}) function getConsultantCementPrice(boq, formData = {}) function getOverrunPercent(baseValue, reviewValue) function getOldToNewPercent(oldValue, newValue) function formatPercent(value) %`; } function CardGenerationSection() %`, durationMonths: boq?.projectDuration || boq?.duration || "—", area: boq?.area ?? "—", squareMeterPrice: boq?.squareMeterPrice || boq?.pricePerMeter || "—", steelPrice: boq?.steelPrice ? formatCurrency(boq?.steelPrice) : "—", cementPrice: boq?.cementPrice ? formatCurrency(boq?.cementPrice) : "—", }; const filled = String(boqCardTemplateText || "").replaceAll(/\\}/g, (match, key) => ); const lines = filled.split(/\r?\n/); const blob = createSimpleTextPdf(`, lines, }); const fileNameSafe = String(variables.boqNumber || "boq").replaceAll(/[^\w\-]+/g, "_"); const generatedFileName = `boq-card-$.pdf`; const file = new File([blob], generatedFileName, ); const url = window.URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.setAttribute("download", generatedFileName); document.body.appendChild(link); link.click(); link.remove(); window.URL.revokeObjectURL(url); setFormData(); toast.success("تم توليد وتنزيل ملف الكارت (PDF) — ويمكنك الآن رفعه"); }, [boq, formData, setFormData]); return ( طباعة الكارت (Generate) يتم توليد PDF تجريبي من ملف Template نصّي داخل المشروع: src/templates/boq-card-template.txt. عند تعديل الملف، يتغير محتوى PDF الناتج. } className="flex-1"> توليد ملف PDF للكارت
  - } onClick= > فتح
  - window.open(getFileUrl(file), "_blank")} icon={}> فتح الملف
  - ); }} >
  - = DISCIPLINES.length} onClick=], }) } icon={} > إضافة تخصص
  - onReturn(action)} disabled= variant="secondary" icon={} className="w-full" >
  - onApprove(action)} disabled= variant="primary" icon={} className="w-full" >
  - navigate("/boq-workflow")} className="mb-6 flex items-center gap-2 rounded-lg bg-slate-700 px-4 py-2 text-white hover:bg-slate-800" > العودة لصفحة BOQ
  - } variant="secondary" className="flex-1" > حفظ البيانات
  - إغلاق
  - onAction(action)} className="rounded-xl bg-[#1B3A6B] px-5 py-3 text-sm font-black text-white disabled:opacity-50"> إلى
  - handleActionForBoq(row.original, "APPROVE")} className="rounded-md bg-[#1B3A6B] px-3 py-2 text-xs font-black text-white transition hover:bg-[#142b50] disabled:opacity-50" > تم الموافقة ارسل لظابط المقايسات
  - handleActionForBoq(row.original, "RESTUDY")} className="rounded-md bg-amber-600 px-3 py-2 text-xs font-black text-white transition hover:bg-amber-700 disabled:opacity-50" > اعادة دراسة للمراجع
  - setSelectedBoqId(row.original._id)} className=`} > تحديد
  - handleAction(action)} className="rounded-xl bg-[#1B3A6B] px-5 py-3 font-black text-white disabled:opacity-50"> `}
  - navigate("/boq-workflow")} className="mb-6 flex items-center gap-2 rounded-lg bg-slate-700 px-4 py-2 text-white hover:bg-slate-800" > العودة
  - إنشاء مقايسة جديدة
  - العودة للوحة التحكم

### مرحلة 1

- Sidebar id: `boq-branch-step-1`
- Sidebar path: `/boq-branch/steps/1`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 2

- Sidebar id: `boq-branch-step-2`
- Sidebar path: `/boq-branch/steps/2`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 3

- Sidebar id: `boq-branch-step-3`
- Sidebar path: `/boq-branch/steps/3`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 4

- Sidebar id: `boq-branch-step-4`
- Sidebar path: `/boq-branch/steps/4`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 5

- Sidebar id: `boq-branch-step-5`
- Sidebar path: `/boq-branch/steps/5`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 6

- Sidebar id: `boq-branch-step-6`
- Sidebar path: `/boq-branch/steps/6`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 7

- Sidebar id: `boq-branch-step-7`
- Sidebar path: `/boq-branch/steps/7`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 8

- Sidebar id: `boq-branch-step-8`
- Sidebar path: `/boq-branch/steps/8`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 9

- Sidebar id: `boq-branch-step-9`
- Sidebar path: `/boq-branch/steps/9`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 10

- Sidebar id: `boq-branch-step-10`
- Sidebar path: `/boq-branch/steps/10`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 11

- Sidebar id: `boq-branch-step-11`
- Sidebar path: `/boq-branch/steps/11`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 12

- Sidebar id: `boq-branch-step-12`
- Sidebar path: `/boq-branch/steps/12`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 13

- Sidebar id: `boq-branch-step-13`
- Sidebar path: `/boq-branch/steps/13`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### مرحلة 14

- Sidebar id: `boq-branch-step-14`
- Sidebar path: `/boq-branch/steps/14`
- Section: منظومة الكتائب
- Parent: فرع المقايسات
- Related reachable routes:

### العقود

- Sidebar id: `contracts`
- Sidebar path: `/contracts`
- Section: منظومة الكتائب
- Existing sidebar permissions: `contracts:read`, `contracts:update`, `contracts:delete`
- Related reachable routes:
  - `/contracts` -> Contracts (src/components/pages/Contracts/Contracts.jsx); guard: `requirePermissions={["contracts:read"]}`
  - `/contracts/create` -> AddContract (src/components/pages/Contracts/AddContract.jsx); guard: `requirePermissions={["contracts:create"]}`
  - `/contracts/update/:id` -> UpdateContract (src/components/pages/Contracts/UpdateContract.jsx); guard: `requirePermissions={["contracts:update"]}`
  - `/contracts/read/:id` -> SpecificContract (src/components/pages/Contracts/SpecificContract.jsx); guard: `requirePermissions={["contracts:read"]}`
  - `/contracts/variation/:id` -> VariationOrder (src/components/pages/Contracts/VariationOrder.jsx); guard: `requirePermissions={["contracts:update"]}`
  - `/contracts/consultant-value/:id` -> SpecificContractConsultantValue (src/components/pages/Contracts/SpecificContractConsultantValue.jsx); guard: `requirePermissions={["contracts:read"]}`
- Scanned files: `src/components/pages/Contracts/Contracts.jsx`, `src/components/pages/Contracts/AddContract.jsx`, `src/components/pages/Contracts/ConsultantValueModal.jsx`, `src/components/pages/Contracts/SpecificContract.jsx`, `src/components/pages/Contracts/SpecificContractConsultantValue.jsx`, `src/components/pages/Contracts/UnitModal.jsx`, `src/components/pages/Contracts/UpdateContract.jsx`, `src/components/pages/Contracts/VariationOrder.jsx`, `src/components/pages/Contracts/VariationOrderModal.jsx`
- Tabs detected:
  - رقم العقد
  - اسم العقد
  - اسم الشركة
  - اسم المشروع
  - هل أنت متأكد من حذف العقد؟
  - قيد المراجعة
  - قائد المكتب الفني / قائد الكتيبة
  - مكتب فني اللواء
  - تم الارسال لادارة الاشغال
  - معتمد
  - مرفوض
  - اعتيادي
  - صحي
  - حريق
  - كهرباء
  - تكييف
  - صيانة
  - زراعات
  - شبكات مرافق
  - حمامات سباحة
  - عروض وتحليل اسعار
  - اعتماد الاستشاري
  - ملف الشركة
  - ملف قيمة الاستشاري
  - ملف قيمة الادارة
  - خطاب اعتماد الأسعار
  - نسخة العقد
  - مذكرة التغير
  - مستند العقد
  - الموافقة الأمنية
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | الوحدة الرئيسية | select | AppSelect | {selectedMainUnit} |
  | الوحدة الفرعية | select | AppSelect | {selectedSubUnit} |
  | اسم الشركة | select | AppSelect | {selectedCompany} |
  | اسم المشروع | select | AppSelect | {selectedProject} |
  | اسم العقد | text | Input |  |
  | رقم العقد | text | Input |  |
  | كود الموافقة الأمنية | text | Input |  |
  | قيمة العقد | number | Input |  |
  | الادارة | text | Input |  |
  | قيمة الاستشاري | number | Input |  |
  | consultantPdf | file | FileInput | consultantPdf |
  | (بدون تسمية ظاهرة) | date | input | {approvalDateInput} |
  | (بدون تسمية ظاهرة) | file | input |  |
  | التمام الرئيسي | text | Input | {mainUnit} |
  | التمام الفرعي | text | Input | {subUnit} |
  | الوحدة الرئيسية | select | AppSelect | {selectedMainUnit} |
  | الوحدة الفرعية | select | AppSelect | {selectedSubUnit} |
  | اسم الشركة | select | AppSelect | {selectedCompany} |
  | اسم المشروع | select | AppSelect | {selectedProject} |
  | اسم العقد | text | Input |  |
  | رقم العقد | text | Input |  |
  | رقم اللجنة | text | Input |  |
  | قيمة العقد | number | Input |  |
  | الوحدة الفرعية (نص) | text | Input |  |
  | القيمة الجديدة للعقد | number | Input |  |
  | القيمة الجديدة للعقد | number | Input |  |
  | ملف الاستشاري | label-only/associated control | label |  |
  | تاريخ التصديق | label-only/associated control | label |  |
  | الاخطار | label-only/associated control | label |  |
- Buttons detected:
  - } className="p-2 rounded-md hover:bg-primary/10 text-primary transition-colors" title="مذكرة خفض/رفع" >
  - } className="p-2 rounded-md hover:bg-primary/10 text-primary transition-colors" title="تعديل التمام" >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" >
  - } onClick= disabled= >
  - ×
  - إزالة القيمة
  - } /> ); }; const EmptyState = () => ( onClick=>
  - window.open(getFileUrl(reviewStatus.management.file), "_blank")} icon={} > تحميل ملف الإدارة
  - window.open(getFileUrl(reviewStatus.entity.file), "_blank")} icon={} > تحميل ملف الهيئة
  - window.open(getFileUrl(reviewStatus.priceApprovalLetter), "_blank")} icon={} > تحميل
  - window.open(getFileUrl(doc.extractDocument), "_blank")} icon={} > المستخلص
  - window.open(getFileUrl(doc.materialsCertificate), "_blank")} icon={} > شهادة الخامات
  - window.open(getFileUrl(doc.approvalFile), "_blank")} icon={} > تحميل الإخطار
  - alert(`تفاصيل الخامات: $`)} // Replace with modal >
  - } > رفع الإخطار
  - } className="mt-3" onClick= > تحميل المرفق
  - } onClick=} > رفع المقايسة
  - } onClick=} > استيفاء المقايسة
  - } disabled= onClick=} > رفع العقد
  - } disabled= onClick=} > استيفاء العقد
  - إلغاء
  - } >
  - `}
  - navigate("/contracts")} > إلغاء

### طلبات التدبير

- Sidebar id: `subprocurements`
- Sidebar path: `/subprocurements`
- Section: منظومة الكتائب
- Existing sidebar permissions: `procurements:read`, `procurements:update`, `procurements:delete`
- Related reachable routes:
  - `/subprocurements` -> Subprocurements (src/components/pages/Subprocurements/Procurements.jsx); guard: `requirePermissions={["procurements:read"]}`
  - `/subprocurements/create` -> SubprocurementsForm (src/components/pages/Subprocurements/ProcurementsForm.jsx); guard: `requirePermissions={["procurements:create"]}`
  - `/subprocurements/update/:id` -> SubprocurementUpdate (src/components/pages/Subprocurements/ProcurementUpdate.jsx); guard: `requirePermissions={["procurements:update"]}`
  - `/subprocurements/read/:id` -> SubprocurementDetail (src/components/pages/Subprocurements/ProcurementDetail.jsx); guard: `requirePermissions={["procurements:read"]}`
- Scanned files: `src/components/pages/Subprocurements/Procurements.jsx`, `src/components/pages/Subprocurements/CompositeFieldModal.jsx`, `src/components/pages/Subprocurements/NumberFieldModal.jsx`, `src/components/pages/Subprocurements/ProcurementDetail.jsx`, `src/components/pages/Subprocurements/ProcurementsForm.jsx`, `src/components/pages/Subprocurements/ProcurementUpdate.jsx`, `src/components/pages/Subprocurements/PurchaseOrderNumberModal.jsx`, `src/components/pages/Subprocurements/UnitModal.jsx`, `src/components/pages/Subprocurements/VariationOrderModal.jsx`
- Tabs detected:
  - الاسم
  - نوع التوريد
  - الشركة
  - المشروع
  - هل أنت متأكد من حذف طلب التوريد؟
  - قيد المراجعة
  - قائد المكتب الفني / قائد الكتيبة
  - مكتب فني اللواء
  - تم الارسال لادارة الاشغال
  - معتمد
  - مرفوض
  - ملف اعتماد الكمية
  - لوحة المعلومات
  - المستندات
  - مذكرات التعديل
  - سجل التغيرات
  - حديد
  - اسمنت
  - طوب
  - سيراميك
  - خرسانة
  - اخشاب
  - صحي
  - متنوع
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | number | input | {value} |
  | نوع التوريد | select | AppSelect |  |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | اسم طلب التدبير | text | Input | {field.value \|\| ""} |
  | الفئة | number | Input |  |
  | الكمية | number | Input |  |
  | القيمة | number | Input | {computedValue} |
  | نوع المادة المتنوعة | text | Input | {miscellaneousType} |
  | اعتماد الكميات pdf | file | FileInput | quantityApprovalFile |
  | ملف طلب التدبير pdf | file | FileInput | procurementRequestPdf |
  | ملف طلب التدبير excel | file | FileInput | procurementRequestExcel |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | نوع التوريد | select | AppSelect |  |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | الفئة | number | Input |  |
  | الكمية | number | Input |  |
  | القيمة | number | Input | {computedValue} |
  | نوع المادة المتنوعة | text | Input | {miscellaneousType} |
  | اعتماد الكميات pdf | file | FileInput | quantityApprovalFile |
  | ملف طلب التدبير pdf | file | FileInput | procurementRequestPdf |
  | ملف طلب التدبير excel | file | FileInput | procurementRequestExcel |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | التمام الرئيسي | text | Input |  |
  | التمام الفرعي | text | Input |  |
  | القيمة الجديدة لطلب التوريد | number | Input |  |
  | الوحدة التابعة لها * | label-only/associated control | label |  |
- Buttons detected:
  - عرض
  - navigate(`/subprocurements/update/$`)} className="p-2 rounded-md hover:bg-primary/10 text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent" title="تعديل" disabled= >
  - } className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border" title="إجراءات إضافية" onClick= ) } >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" title="حذف" >
  - } className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-amber-50 focus:outline-none" > رقم أمر التوريد
  - } className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-cyan-50 focus:outline-none" > قيمة الإدارة
  - } className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-teal-50 focus:outline-none" > قيمة الهيئة
  - contractMutation.mutate(, }); onClose(); }} disabled= className=`} > تم التعاقد
  - } disabled= className=`} > تعديل التمام
  - , }); onClose(); }} disabled= className=`} > تم الصرف
  - } className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-purple-50 focus:outline-none" > مذكرة خفض/رفع
  - } onClick= disabled= >
  - navigate("/subprocurements/create")} icon={}> إضافة طلب توريد جديد
  - إلغاء
  - } /> /> )} ); const EmptyState = () => ( onClick=>
  - } className="mt-3" onClick= > تحميل المرفق
  - } disabled= onClick=} > رفع امر التوريد
  - } disabled= onClick=} > استيفاء امر التوريد
  - setActiveTab("basic")} className=`} > البيانات الاساسية
  - setActiveTab("files")} className=`} > الملفات
  - }>
  - إعادة تعيين
  - } className="bg-blue-500 hover:bg-blue-600" > إرسال للمراجعة
  - } className="bg-green-500 hover:bg-green-600" > موافقة
  - } className="bg-red-500 hover:bg-red-600" > رفض
  - } className="bg-purple-500 hover:bg-purple-600" > تنفيذ
  - }> تحديث طلب التوريد
  - onSubmit()} disabled= >

### أوامر التوريد

- Sidebar id: `procurements`
- Sidebar path: `/procurements`
- Section: منظومة الكتائب
- Existing sidebar permissions: `procurements:read`, `procurements:update`, `procurements:delete`
- Related reachable routes:
  - `/procurements` -> Procurements (src/components/pages/Procurements/Procurements.jsx); guard: `requirePermissions={["procurements:read"]}`
  - `/procurements/create` -> ProcurementsForm (src/components/pages/Procurements/ProcurementsForm.jsx); guard: `requirePermissions={["procurements:create"]}`
  - `/procurements/update/:id` -> ProcurementUpdate (src/components/pages/Procurements/ProcurementUpdate.jsx); guard: `requirePermissions={["procurements:update"]}`
  - `/procurements/read/:id` -> ProcurementDetail (src/components/pages/Procurements/ProcurementDetail.jsx); guard: `requirePermissions={["procurements:read"]}`
- Scanned files: `src/components/pages/Procurements/Procurements.jsx`, `src/components/pages/Procurements/ProcurementDetail.jsx`, `src/components/pages/Procurements/ProcurementsForm.jsx`, `src/components/pages/Procurements/ProcurementUpdate.jsx`, `src/components/pages/Procurements/UnitModal.jsx`, `src/components/pages/Procurements/VariationOrderModal.jsx`
- Tabs detected:
  - الاسم
  - نوع التوريد
  - الشركة
  - المشروع
  - هل أنت متأكد من حذف طلب التوريد؟
  - قيد المراجعة
  - قائد المكتب الفني / قائد الكتيبة
  - مكتب فني اللواء
  - تم الارسال لادارة الاشغال
  - معتمد
  - مرفوض
  - ملف اعتماد الكمية
  - لوحة المعلومات
  - موقف الصرف
  - المستندات
  - مذكرات التعديل
  - سجل التغيرات
  - حديد
  - اسمنت
  - طوب
  - سيراميك
  - خرسانة
  - اخشاب
  - صحي
  - متنوع
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | select | select | {disbursementType} |
  | (بدون تسمية ظاهرة) | number | input | {settlementValue} |
  | نوع التوريد | select | AppSelect |  |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | الفئة | number | Input |  |
  | الكمية | number | Input |  |
  | القيمة | number | Input | {computedValue} |
  | نوع المادة المتنوعة | text | Input | {miscellaneousType} |
  | اعتماد الكميات pdf | file | FileInput | quantityApprovalFile |
  | ملف طلب التدبير pdf | file | FileInput | procurementRequestPdf |
  | ملف طلب التدبير excel | file | FileInput | procurementRequestExcel |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | نوع التوريد | select | AppSelect |  |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | الفئة | number | Input |  |
  | الكمية | number | Input |  |
  | القيمة | number | Input | {computedValue} |
  | نوع المادة المتنوعة | text | Input | {miscellaneousType} |
  | اعتماد الكميات pdf | file | FileInput | quantityApprovalFile |
  | ملف طلب التدبير pdf | file | FileInput | procurementRequestPdf |
  | ملف طلب التدبير excel | file | FileInput | procurementRequestExcel |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | التمام الرئيسي | text | Input |  |
  | التمام الفرعي | text | Input |  |
  | القيمة الجديدة لطلب التوريد | number | Input |  |
  | نوع الصرف | label-only/associated control | label |  |
  | قيمة التسوية | label-only/associated control | label |  |
  | الوحدة التابعة لها * | label-only/associated control | label |  |
- Buttons detected:
  - عرض
  - navigate(`/procurements/update/$`)} className="p-2 rounded-md hover:bg-primary/10 text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent" title="تعديل" disabled= >
  - } className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border" title="إجراءات إضافية" onClick= ) } >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" title="حذف" >
  - } disabled= className=`} > تعديل التمام
  - } disabled= className=`} > تم الصرف
  - } className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-purple-50 focus:outline-none" > مذكرة خفض/رفع
  - } onClick= disabled= >
  - navigate("/procurements/create")} icon={}> إضافة طلب توريد جديد
  - إلغاء
  - } /> /> )} ); const EmptyState = () => ( onClick=>
  - } className="mt-3" onClick= > تحميل المرفق
  - } disabled= onClick=} > رفع امر التوريد
  - } disabled= onClick=} > استيفاء امر التوريد
  - setActiveTab("basic")} className=`} > البيانات الاساسية
  - setActiveTab("files")} className=`} > الملفات
  - }>
  - إعادة تعيين
  - } className="bg-blue-500 hover:bg-blue-600" > إرسال للمراجعة
  - } className="bg-green-500 hover:bg-green-600" > موافقة
  - } className="bg-red-500 hover:bg-red-600" > رفض
  - } className="bg-purple-500 hover:bg-purple-600" > تنفيذ
  - }> تحديث طلب التوريد

### المستخلصات

- Sidebar id: `extract-advances`
- Sidebar path: `/extract-advances`
- Section: منظومة الكتائب
- Existing sidebar permissions: `extractAdvances:read`, `extractAdvances:update`, `extractAdvances:delete`
- Related reachable routes:
  - `/extract-advances` -> ExtractAdvancesPage (src/components/pages/ExtractAdvances/ExtractAdvancesPage.jsx); guard: `requirePermissions={["extractAdvances:read"]}`
  - `/extract-advances/:id` -> SpecificExtractAdvance (src/components/pages/ExtractAdvances/SpecificExtractAdvance.jsx); guard: `requirePermissions={["extractAdvances:read"]}`
  - `/extract-advances/edit/:id` -> ExtractAdvanceEdit (src/components/pages/ExtractAdvances/ExtractAdvanceEdit.jsx); guard: `requirePermissions={["extractAdvances:update"]}`
  - `/extract-advances/create` -> ExtractAdvanceForm (src/components/pages/ExtractAdvances/ExtractAdvanceForm.jsx); guard: `requirePermissions={["extractAdvances:create"]}`
- Scanned files: `src/components/pages/ExtractAdvances/ExtractAdvancesPage.jsx`, `src/components/pages/ExtractAdvances/ApprovalChecklist.jsx`, `src/components/pages/ExtractAdvances/ExtractAdvanceDetail.jsx`, `src/components/pages/ExtractAdvances/ExtractAdvanceEdit.jsx`, `src/components/pages/ExtractAdvances/ExtractAdvanceForm.jsx`, `src/components/pages/ExtractAdvances/InitialReceiptCommittee.jsx`, `src/components/pages/ExtractAdvances/SpecificExtractAdvance.jsx`
- Tabs detected:
  - رقم العقد
  - اسم الشركة
  - اسم المشروع
  - نوع المستخلص
  - الحالة
  - نظرة عامة
  - البيانات المالية
  - الخامات
  - المرفقات
  - المتابعة
  - مسجل
  - تحت المراجعة
  - مرسل للكتيبة
  - مكتمل
  - مرسل للإدارة
  - المستخلص
  - شهادة الخامات
  - طلب اللجنة
  - السلفة
  - شهادة التنفيذ
  - جاري
  - ختامي
  - اول ختامي
  - تامين نهائي
  - سلفة
  - البيانات الاساسية
  - الملفات
  - قيد الانتظار
  - مطلوب تشكيلها
  - تم تشكيلها
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | documentsComplete | checkbox | input | documentsComplete |
  | extractAmountCorrect | checkbox | input | extractAmountCorrect |
  | materialsDeductionValid | checkbox | input | materialsDeductionValid |
  | committeeFulfilled | checkbox | input | committeeFulfilled |
  | certificatesValid | checkbox | input | certificatesValid |
  | أضف أي ملاحظات أو تعليقات حول قائمة التحقق... | textarea | textarea |  |
  | العقد (اختر من العقود أو جداول الكميات)* | select | AppSelect | {!!fieldState.error} |
  | المشروع | select | AppSelect | {field.value} |
  | الشركة | select | AppSelect | {field.value} |
  | الوحدة الفرعية | text | Input |  |
  | السابق صرفه | number | Input |  |
  | نوع المستخلص | select | AppSelect | {!!fieldState.error} |
  | رقم الدفعة | text | Input |  |
  | قيمة المستخلص | number | Input |  |
  | نسبة السلفة (%) | number | Input |  |
  | قيمة السلفة | number | Input |  |
  | نسبة التنفيذ | number | Input |  |
  | صافي المستخلص | number | Input | {netExtract.toFixed(2)} |
  | صافي المستخلص بدون خامات | number | Input | {netExtractwithLast.toFixed(2)} |
  | صافي المستخلص بدون خامات بدون استقطاعات | number | Input | {netExtractwithout.toFixed(2)} |
  | صافي قيمة الخامات المتبقية على العقد | number | Input | {netRemainingMaterialsValue.toFixed(2)} |
  | صافي المستخلص التالي بعد خصم الخامات | number | Input | {netNextExtractAfterMaterials.toFixed(2)} |
  | اجمالي الخامات الغير مسكنة علي عقود بالمشروع | number | Input | {unallocatedMaterialsOnProjectValue.toFixed(2)} |
  | اجمالي الخامات المسكنة علي المشروع | number | Input | {totalAllocatedMaterialsOnProject.toFixed(2)} |
  | اجمالي الخامات المسكنة علي العقد | number | Input | {totalAllocatedMaterialsOnContract.toFixed(2)} |
  | (بدون تسمية ظاهرة) | select | select | {selectedMaterialValue} |
  | (بدون تسمية ظاهرة) | select | select | {selectedMaterialValue} |
  | (بدون تسمية ظاهرة) | number | input | {mat.currentDeductionQuantity} |
  | {field.key} | file | FileInput | {field.key} |
  | (بدون تسمية ظاهرة) | select | select |  |
  | (بدون تسمية ظاهرة) | date | input |  |
  | أدخل أسماء أعضاء اللجنة مفصولة بفواصل | textarea | textarea |  |
  | أضف ملاحظاتك حول اللجنة... | textarea | textarea |  |
  | ✓ استكمال المستندات | label-only/associated control | label |  |
  | ✓ صحة قيمة المستخلص | label-only/associated control | label |  |
  | ✓ صحة خصم الخامات | label-only/associated control | label |  |
  | ✓ اكتمال متطلبات اللجنة | label-only/associated control | label |  |
  | ✓ صحة الشهادات والمرفقات | label-only/associated control | label |  |
  | ملاحظات قائمة التحقق | label-only/associated control | label |  |
  | الخامات المخصمة | label-only/associated control | label |  |
  | المرفقات | label-only/associated control | label |  |
  | حالة اللجنة * | label-only/associated control | label |  |
  | تاريخ الاجتماع | label-only/associated control | label |  |
  | أعضاء اللجنة (اسم العضو، ...) | label-only/associated control | label |  |
  | ملاحظات | label-only/associated control | label |  |
- Buttons detected:
  - navigate(`/extract-advances/$`)} className="p-2 rounded-md hover:bg-blue-100 text-blue-600 hover:text-blue-700 transition-colors" title="عرض" >
  - navigate(`/extract-advances/edit/$`)} className="p-2 rounded-md hover:bg-green-100 text-green-600 hover:text-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent" title="تعديل" disabled= >
  - } className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border" title="إجراءات إضافية" onClick= ) } >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-red-100 text-red-600 hover:text-red-700 transition-colors" title="حذف" disabled= >
  - } disabled= className=`} > تعديل التمام
  - , }); onClose(); }} disabled= className=`} > تم الصرف
  - excelMutation.mutate()} disabled= >
  - navigate("/extract-advances/create")} icon={} > إضافة مستخلص/سلفة
  - navigate(-1)}> العودة
  - navigate(`/extract-advances/edit/$`)}>تعديل
  - window.open(getFileUrl(file), "_blank")} icon={}> تحميل
  - setActiveTab(tab.id)} className=`} >
  - setMaterials([ ...materials, , ]) } className="bg-green-500 hover:bg-green-600" > إضافة مادة
  - setMaterials( materials.filter( (_, i) => i !== index, ), ) } className="bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600" > حذف
  - setMaterials( materials.filter((_, i) => i !== index), ) } className="bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600" > حذف
  - حفظ
  - } disabled= onClick=} > رفع المستخلص
  - } disabled= onClick=} > استيفاء المستخلص
  - setActiveTab('details')} className=`} > التفاصيل
  - setActiveTab('documents')} className=`} > المرفقات
  - downloadFile(extractAdvance.attachments[doc.key], doc.label)} className="px-3 py-2 bg-primary-600 text-white rounded text-sm hover:bg-primary-700 transition" > تحميل الملف

### طلبات التصديق

- Sidebar id: `authentication-requests`
- Sidebar path: `/authentication-requests`
- Section: منظومة الكتائب
- Existing sidebar permissions: `authenticationRequests:read`, `authenticationRequests:update`, `authenticationRequests:delete`
- Related reachable routes:
  - `/authentication-requests` -> AuthenticationRequests (src/components/pages/AuthenticationRequests/AuthenticationRequests.jsx); guard: `requirePermissions={["authenticationRequests:read"]}`
  - `/authentication-requests/create` -> AddAuthenticationRequest (src/components/pages/AuthenticationRequests/AddAuthenticationRequest.jsx); guard: `requirePermissions={["authenticationRequests:create"]}`
  - `/authentication-requests/:id` -> SpecificAuthenticationRequest (src/components/pages/AuthenticationRequests/SpecificAuthenticationRequest.jsx); guard: `requirePermissions={["authenticationRequests:read"]}`
  - `/authentication-requests/update/:id` -> UpdateAuthenticationRequest (src/components/pages/AuthenticationRequests/UpdateAuthenticationRequest.jsx); guard: `requirePermissions={["authenticationRequests:update"]}`
- Scanned files: `src/components/pages/AuthenticationRequests/AuthenticationRequests.jsx`, `src/components/pages/AuthenticationRequests/AddAuthenticationRequest.jsx`, `src/components/pages/AuthenticationRequests/SpecificAuthenticationRequest.jsx`, `src/components/pages/AuthenticationRequests/StepAuthenticationRequestForm.jsx`, `src/components/pages/AuthenticationRequests/StepAuthenticationRequestModal.jsx`, `src/components/pages/AuthenticationRequests/UnitModal.jsx`, `src/components/pages/AuthenticationRequests/UpdateAuthenticationRequest.jsx`
- Tabs detected:
  - اسم العنصر
  - الكمية المصدق عليها
  - الكمية المنصرفة
  - كمية الحديد
  - هل انت متاكد من حذف طلب التصديق؟
  - قيد المراجعة
  - قائد المكتب الفني / قائد الكتيبة
  - مكتب فني اللواء
  - تم الارسال لادارة الاشغال
  - معتمد
  - مرفوض
  - الملفات
  - سجل التغيرات
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | المشروع | select | AppSelect |  |
  | اسم العنصر | text | Input |  |
  | الكمية المصدق عليها | number | Input |  |
  | الكمية المنصرفة | number | Input |  |
  | كمية الحديد | number | Input |  |
  | صورة الطلب | file | FileInput | requestImage |
  | مستندات الطلب | file | FileInput | requestDocuments |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | مرفق (اختياري) | file | FileInput | attachment |
  | اكتب الملاحظة هنا... | textarea | textarea |  |
  | التمام الرئيسي | text | Input |  |
  | التمام الفرعي | text | Input |  |
  | المشروع | select | AppSelect | {field.value} |
  | اسم العنصر | text | Input |  |
  | الكمية المصدق عليها | number | Input |  |
  | الكمية المنصرفة | number | Input |  |
  | كمية الحديد | number | Input |  |
  | صورة الطلب | file | FileInput | requestImage |
  | مستندات الطلب | file | FileInput | requestDocuments |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | الوحدة التابعة لها * | label-only/associated control | label |  |
  | ملاحظة | label-only/associated control | label |  |
- Buttons detected:
  - navigate(`/authentication-requests/update/$`)} className="p-2 rounded-md hover:bg-primary/10 text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent" disabled= >
  - } className="p-2 rounded-md hover:bg-orange-500/10 text-orange-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent" title="تعديل التمام الرئيسي والفرعي" disabled= >
  - disbursementMutation.mutate(, }) } className="px-2 py-1 text-xs rounded-md border border-emerald-600 text-emerald-700 hover:bg-emerald-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent" title="تم الصرف" disabled= > تم الصرف
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" >
  - } onClick= disabled= >
  - navigate("/authentication-requests/create")} icon={} > اضافة طلب تصديق جديد
  - setActiveTab("basic")} className=`} > البيانات الاساسية
  - setActiveTab("files")} className=`} > الملفات
  - }>
  - إعادة تعيين
  - } /> /> )} ); const EmptyState = () => ( onClick=>
  - } className="mt-3" onClick= > تحميل المرفق
  - } onClick=} > رفع الطلب
  - } onClick=} > استيفاء الطلب
  - remove(index)} className="px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600" >
  - } onClick=)}> إضافة ملاحظة
  - إلغاء

### التفاويض

- Sidebar id: `authorizations`
- Sidebar path: `/authorizations`
- Section: منظومة الكتائب
- Parent: الخامات
- Existing sidebar permissions: `authorizations:read`, `authorizations:update`, `authorizations:delete`
- Related reachable routes:
  - `/authorizations` -> Authorizations (src/components/pages/Authorization/Authorizations.jsx)
  - `/authorizations/create` -> AuthorizationForm (src/components/pages/Authorization/AuthorizationForm.jsx)
  - `/authorizations/read/:id` -> AuthorizationDetails (src/components/pages/Authorization/AuthorizationDetails.jsx)
  - `/authorizations/update/:id` -> AuthorizationUpdate (src/components/pages/Authorization/AuthorizationUpdate.jsx)
- Scanned files: `src/components/pages/Authorization/Authorizations.jsx`, `src/components/pages/Authorization/AuthorizationDetails.jsx`, `src/components/pages/Authorization/AuthorizationForm.jsx`, `src/components/pages/Authorization/AuthorizationUpdate.jsx`
- Tabs detected:
  - رقم التفويض
  - اسم المصنع
  - نوع الخام
  - الموقف
  - هل أنت متأكد من حذف التفويض؟
  - جارية
  - منتهية
  - ملغاة
  - حديد
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | الوحدة الرئيسية * | select | AppSelect | {!!fieldState.error} |
  | الوحدة الفرعية * | select | AppSelect | {!!fieldState.error} |
  | المشروع * | select | AppSelect |  |
  | رقم أمر التوريد (اختياري) | select | AppSelect |  |
  | رقم التفويض * | text | Input |  |
  | كمية التفويض * | number | Input |  |
  | اسم المصنع * | text | Input |  |
  | شركة النقل (اختياري) | text | Input |  |
  | موقف التفويض * | select | AppSelect | {!!fieldState.error} |
  | اسم الضابط (اختياري) | multi-value/tag | TagInput | {!!fieldState.error} |
  | الوحدة الرئيسية * | select | AppSelect | {!!fieldState.error} |
  | الوحدة الفرعية * | select | AppSelect | {!!fieldState.error} |
  | المشروع * | select | AppSelect |  |
  | رقم أمر التوريد (اختياري) | select | AppSelect |  |
  | رقم التفويض * | text | Input |  |
  | كمية التفويض * | number | Input |  |
  | اسم المصنع * | text | Input |  |
  | شركة النقل (اختياري) | text | Input |  |
  | موقف التفويض * | select | AppSelect | {!!fieldState.error} |
  | اسم الضابط (اختياري) | multi-value/tag | TagInput | {!!fieldState.error} |
- Buttons detected:
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" >
  - } onClick= disabled= >
  - navigate("/authorizations/create")} icon={} > إضافة تفويض
  - navigate("/authorizations")} icon={} > إلغاء
  - } >

### تسكين علي الشركات

- Sidebar id: `assign-to-companies`
- Sidebar path: `/materials/assign-to-companies-page`
- Section: منظومة الكتائب
- Parent: الخامات
- Existing sidebar permissions: `materials:read`, `materials:update`, `materials:delete`
- Related reachable routes:
  - `/materials/assign-to-companies-page` -> AssignToCompaniesPage (src/components/pages/Materials/AssignToCompaniesPage.jsx); guard: `requirePermissions={["materials:read"]}`
- Scanned files: `src/components/pages/Materials/AssignToCompaniesPage.jsx`, `src/components/pages/Materials/AssignToContractsPage.jsx`, `src/components/pages/Materials/ExternalTransferPage.jsx`, `src/components/pages/Materials/InternalTransferPage.jsx`, `src/components/pages/Materials/Materials.jsx`, `src/components/pages/Materials/MaterialsForm.jsx`, `src/components/pages/Materials/MaterialTransactionDetail.jsx`, `src/components/pages/Materials/MaterialTransactionUpdate.jsx`, `src/components/pages/Materials/MaterialUpdate.jsx`, `src/components/pages/Materials/Forms/AddingTransactionForm.jsx`, `src/components/pages/Materials/Forms/AssignToCompaniesForm.jsx`, `src/components/pages/Materials/Forms/AssignToContractsForm.jsx`
- Tabs detected:
  - هل أنت متأكد؟
  - اعتماد المعاملة
  - هل أنت متأكد من اعتماد هذه المعاملة؟
  - هل أنت متأكد من حذف المعاملة؟
  - معلق
  - معتمد
  - مرفوض
  - نوع الخامة
  - اسم الشركة
  - اسم المشروع
  - الحالة
  - تسكين علي الشركات
  - تحويل داخلي
  - تحويل خارجي
  - تسكين علي العقود
  - حديد
  - اسمنت
  - طوب
  - سيراميك
  - خرسانة
  - اخشاب
  - صحي
  - متنوع
  - أحمر
  - أسمنتي
  - رملي
  - داخلي
  - خارجي
  - معبا
  - مسحوق
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | القطر | number | Input |  |
  | نوع الاسمنت | text | Input |  |
  | رتبة الاسمنت | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | نوع المعاملة | select | AppSelect |  |
  | نوع الخامة | select | AppSelect |  |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | نوع التعبئة | select | AppSelect | {field.value} |
  | الكمية | number | Input |  |
  | الوحدة | text | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | القطر | number | Input |  |
  | نوع الاسمنت | text | Input |  |
  | رتبة الاسمنت | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | رقم التفويض | text | Input |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | اسم الضابط المستلم | select | AppSelect |  |
  | اجمالي كمية البوليصة | number | Input |  |
  | اسم المستلم من الشركة | text | Input |  |
  | رقم اذن التحويل الداخلي | text | Input |  |
  | تاريخ التحويل | date | Input |  |
  | اسم المشروع المحول إليه | text | Input |  |
  | اسم المشروع المحول منه / الوحدة | text | Input |  |
  | نوع التحويل | text | Input |  |
  | جواب التحويل | text | Input |  |
  | من الشركة | select | AppSelect |  |
  | إلى الشركة | select | AppSelect |  |
  | سبب التحويل | text | Input |  |
  | اسم الشركة | select | AppSelect |  |
  | الكمية | number | Input | {alloc.quantity} |
  | اسم المستلم | text | Input | {alloc.recipient \|\| ''} |
  | اختر شركات (يمكن اختيار أكثر من شركة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | select | {allocation.contract \|\| ''} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedQuantity} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedValue} |
  | الملفات | file | FileInput |  |
  | الملاحظات | text | Input |  |
  | القطر | number | Input |  |
  | الدرجة | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | نوع المعاملة | select | AppSelect |  |
  | نوع الخامة | select | AppSelect | {field.value} |
  | اسم المشروع | select | AppSelect | {selectedProject} |
  | الوحدة | text | Input |  |
  | اسم الشركة | select | AppSelect | {selectedCompany} |
  | الكمية | number | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | من الشركة | select | AppSelect | {selectedFromCompany} |
  | إلى الشركة | select | AppSelect | {selectedToCompany} |
  | سبب التحويل | text | Input |  |
  | اختر شركات (يمكن اختيار أكثر من شركة) | select | AppSelect | {field.value} |
  | (بدون تسمية ظاهرة) | select | select | {allocation.contract} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedQuantity} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedValue} |
  | الملاحظات | text | Input |  |
  | نوع المعاملة | select | AppSelect | {field.value} |
  | نوع الخامة | select | AppSelect | {field.value} |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | الكمية | number | Input |  |
  | الوحدة | text | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | من الشركة | select | AppSelect |  |
  | إلى الشركة | select | AppSelect |  |
  | سبب التحويل | text | Input |  |
  | الملاحظات | text | Input |  |
  | المشروع | select | AppSelect |  |
  | نوع الخام | select | AppSelect |  |
  | القطر (مم) | select | AppSelect |  |
  | نوع الاسمنت | select | AppSelect |  |
  | رتبة الاسمنت | select | AppSelect |  |
  | رقم التوريد | select | AppSelect |  |
  | الكمية | number | Input |  |
  | القيمة | number | Input |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | اسم الضابط المستلم | select | AppSelect |  |
  | ملف البوليصة (PDF) | file | FileInput |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم التفويض | select | AppSelect | {field.value} |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | الفئة الاسترشادية | number | Input |  |
  | اسم الضابط المستلم | select | AppSelect | {field.value} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | حالة الاسمنت | select | AppSelect | {field.value} |
  | نوع الاسمنت | select | AppSelect | {!!fieldState.error} |
  | رتبة الاسمنت | select | AppSelect | {!!fieldState.error} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
- Buttons detected:
  - handleStatusChange(row.original._id, row.original.status)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 hover:text-green-600 transition-colors" title="اعتماد" >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 hover:text-red-600 transition-colors" title="حذف" >
  - } onClick=>تصدير إكسل
  - navigate("/materials/assign-to-companies")} icon={}>إضافة تسكين جديد
  - عرض
  - handleUpdateStatus(row.original._id, row.original.status)} className="p-2 rounded-md hover:bg-green-100 text-green-600 hover:text-green-700 transition-colors" title="اعتماد" >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-red-100 text-red-600 hover:text-red-700 transition-colors" title="حذف" >
  - navigate("/materials/assign-to-contracts")} icon={}>إضافة تسكين عقود جديد
  - } onClick= > تصدير إكسل
  - navigate("/materials/external-transfer")} icon={} > إضافة تحويل خارجي جديد
  - navigate("/materials/internal-transfer")} icon={} > إضافة تحويل داخلي جديد
  - handleUpdateStatus(row.original._id, row.original.status)} className="px-2 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors" > التالي
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" >
  - } onClick=} > تصدير إكسل
  - navigate(creationPath)} icon={} > إضافة معاملة جديدة
  - setCompanyAllocations(companyAllocations.filter((_,i)=>i!==idx))}>حذف
  - setCompanyAllocations([...companyAllocations, ])}>إضافة شركة
  - ); const allResp = await getAllContracts(); const options = (allResp?.data || []).map(c => ( - $`, data: c })); setFilteredContracts(options); return; } const res = await getContractsByCompanies(selectedCompanyIds); if (res?.data) setFilteredContracts(res.data); }}>عرض عقود الشركات المحددة
  - ); return; } const qty = parseFloat(watch('quantity') || 0); const val = parseFloat(watch('value') || 0); const resp = await getProportionalAllocations(); if (resp?.data) ))); toast.success('تم توزيع الكميات تلقائياً'); } else }}>تسوية تلقائية
  - } > حذف
  - ]); }} > إضافة عقد
  - اضافة
  - navigate("/materials")} icon={} > إلغاء
  - } >
  - } /> ); }; const EmptyState = () => ); return ( onClick=>
  - ); const allResp = await getAllContracts(); const options = (allResp?.data || []).map(c => ( - $`, data: c })); setFilteredContracts(options); return; } const res = await getContractsByCompanies(Array.from(new Set(sels))); if (res?.data) setFilteredContracts(res.data); }}>عرض عقود الشركة
  - navigate("/materials")} > إلغاء
  - navigate("/materials")} className="flex items-center gap-2" > إلغاء
  - setActiveTab(tab.id)} className=`} >
  - ); // حساب المجموع بعد الإضافة setTimeout(calculateTotal, 50); }} variant="outline" size="sm" icon={} > إضافة شركة
  - } variant="danger" size="icon" className="mt-8" >
  - ×
  - onClear(columnKey)} className="text-red-500 hover:text-red-700" >
  - toggleRowSelection(contract._id)}>
  - setCategoryOverrides((prev) => ; delete copy[contract._id]; return copy; }) } title="استعادة القيمة الأصلية" > ↩
  - setCategoryOverrides((prev) => ()) } title="تعديل يدوي" > ✏️
  - )); const qty = parseFloat(watch(`contractAllocations.$.quantity`)) || 0; if (qty > 0) .value`, (qty * opt.value).toFixed(2)); } }} > ()
  - handleNonDeductedClick(contract._id, contract.contractName)} > ج.م
  - } disabled=>
  - } onClick= > تسكين تلقائي حسب نسبة قيمة العقود
  - } onClick= > تسكين تلقائي حسب المبالغ المتبقية
  - إلغاء التحديد
  - تحديث
  - مسح الفلاتر
  - toggleFilter("companyName")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("assignedToCompany")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("currentAllocated")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("remaining")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractName")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("committeeNumber")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractValue")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("category")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractStatus")} className="text-gray-400 hover:text-gray-600" >
  - handleFilterChange("contractStatus", "")} className="text-red-500 hover:text-red-700" >
  - toggleFilter("currentQuantity")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("totalSettlement")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("nonDeducted")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("remainingValue")} className="text-gray-400 hover:text-gray-600" >
  - } onClick= > إلغاء

### تسكين علي العقود

- Sidebar id: `assign-to-contracts`
- Sidebar path: `/materials/assign-to-contracts-page`
- Section: منظومة الكتائب
- Parent: الخامات
- Existing sidebar permissions: `materials:read`, `materials:update`, `materials:delete`
- Related reachable routes:
  - `/materials/assign-to-contracts-page` -> AssignToContractsPage (src/components/pages/Materials/AssignToContractsPage.jsx); guard: `requirePermissions={["materials:read"]}`
- Scanned files: `src/components/pages/Materials/AssignToContractsPage.jsx`, `src/components/pages/Materials/AssignToCompaniesPage.jsx`, `src/components/pages/Materials/ExternalTransferPage.jsx`, `src/components/pages/Materials/InternalTransferPage.jsx`, `src/components/pages/Materials/Materials.jsx`, `src/components/pages/Materials/MaterialsForm.jsx`, `src/components/pages/Materials/MaterialTransactionDetail.jsx`, `src/components/pages/Materials/MaterialTransactionUpdate.jsx`, `src/components/pages/Materials/MaterialUpdate.jsx`, `src/components/pages/Materials/Forms/AddingTransactionForm.jsx`, `src/components/pages/Materials/Forms/AssignToCompaniesForm.jsx`, `src/components/pages/Materials/Forms/AssignToContractsForm.jsx`
- Tabs detected:
  - هل أنت متأكد من اعتماد هذه المعاملة؟
  - هل أنت متأكد من حذف المعاملة؟
  - معلق
  - معتمد
  - مرفوض
  - هل أنت متأكد؟
  - اعتماد المعاملة
  - نوع الخامة
  - اسم الشركة
  - اسم المشروع
  - الحالة
  - تسكين علي الشركات
  - تحويل داخلي
  - تحويل خارجي
  - تسكين علي العقود
  - حديد
  - اسمنت
  - طوب
  - سيراميك
  - خرسانة
  - اخشاب
  - صحي
  - متنوع
  - أحمر
  - أسمنتي
  - رملي
  - داخلي
  - خارجي
  - معبا
  - مسحوق
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | القطر | number | Input |  |
  | نوع الاسمنت | text | Input |  |
  | رتبة الاسمنت | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | نوع المعاملة | select | AppSelect |  |
  | نوع الخامة | select | AppSelect |  |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | نوع التعبئة | select | AppSelect | {field.value} |
  | الكمية | number | Input |  |
  | الوحدة | text | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | القطر | number | Input |  |
  | نوع الاسمنت | text | Input |  |
  | رتبة الاسمنت | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | رقم التفويض | text | Input |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | اسم الضابط المستلم | select | AppSelect |  |
  | اجمالي كمية البوليصة | number | Input |  |
  | اسم المستلم من الشركة | text | Input |  |
  | رقم اذن التحويل الداخلي | text | Input |  |
  | تاريخ التحويل | date | Input |  |
  | اسم المشروع المحول إليه | text | Input |  |
  | اسم المشروع المحول منه / الوحدة | text | Input |  |
  | نوع التحويل | text | Input |  |
  | جواب التحويل | text | Input |  |
  | من الشركة | select | AppSelect |  |
  | إلى الشركة | select | AppSelect |  |
  | سبب التحويل | text | Input |  |
  | اسم الشركة | select | AppSelect |  |
  | الكمية | number | Input | {alloc.quantity} |
  | اسم المستلم | text | Input | {alloc.recipient \|\| ''} |
  | اختر شركات (يمكن اختيار أكثر من شركة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | select | {allocation.contract \|\| ''} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedQuantity} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedValue} |
  | الملفات | file | FileInput |  |
  | الملاحظات | text | Input |  |
  | القطر | number | Input |  |
  | الدرجة | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | نوع المعاملة | select | AppSelect |  |
  | نوع الخامة | select | AppSelect | {field.value} |
  | اسم المشروع | select | AppSelect | {selectedProject} |
  | الوحدة | text | Input |  |
  | اسم الشركة | select | AppSelect | {selectedCompany} |
  | الكمية | number | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | من الشركة | select | AppSelect | {selectedFromCompany} |
  | إلى الشركة | select | AppSelect | {selectedToCompany} |
  | سبب التحويل | text | Input |  |
  | اختر شركات (يمكن اختيار أكثر من شركة) | select | AppSelect | {field.value} |
  | (بدون تسمية ظاهرة) | select | select | {allocation.contract} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedQuantity} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedValue} |
  | الملاحظات | text | Input |  |
  | نوع المعاملة | select | AppSelect | {field.value} |
  | نوع الخامة | select | AppSelect | {field.value} |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | الكمية | number | Input |  |
  | الوحدة | text | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | من الشركة | select | AppSelect |  |
  | إلى الشركة | select | AppSelect |  |
  | سبب التحويل | text | Input |  |
  | الملاحظات | text | Input |  |
  | المشروع | select | AppSelect |  |
  | نوع الخام | select | AppSelect |  |
  | القطر (مم) | select | AppSelect |  |
  | نوع الاسمنت | select | AppSelect |  |
  | رتبة الاسمنت | select | AppSelect |  |
  | رقم التوريد | select | AppSelect |  |
  | الكمية | number | Input |  |
  | القيمة | number | Input |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | اسم الضابط المستلم | select | AppSelect |  |
  | ملف البوليصة (PDF) | file | FileInput |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم التفويض | select | AppSelect | {field.value} |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | الفئة الاسترشادية | number | Input |  |
  | اسم الضابط المستلم | select | AppSelect | {field.value} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | حالة الاسمنت | select | AppSelect | {field.value} |
  | نوع الاسمنت | select | AppSelect | {!!fieldState.error} |
  | رتبة الاسمنت | select | AppSelect | {!!fieldState.error} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
- Buttons detected:
  - عرض
  - handleUpdateStatus(row.original._id, row.original.status)} className="p-2 rounded-md hover:bg-green-100 text-green-600 hover:text-green-700 transition-colors" title="اعتماد" >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-red-100 text-red-600 hover:text-red-700 transition-colors" title="حذف" >
  - } onClick=>تصدير إكسل
  - navigate("/materials/assign-to-contracts")} icon={}>إضافة تسكين عقود جديد
  - handleStatusChange(row.original._id, row.original.status)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 hover:text-green-600 transition-colors" title="اعتماد" >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 hover:text-red-600 transition-colors" title="حذف" >
  - navigate("/materials/assign-to-companies")} icon={}>إضافة تسكين جديد
  - } onClick= > تصدير إكسل
  - navigate("/materials/external-transfer")} icon={} > إضافة تحويل خارجي جديد
  - navigate("/materials/internal-transfer")} icon={} > إضافة تحويل داخلي جديد
  - handleUpdateStatus(row.original._id, row.original.status)} className="px-2 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors" > التالي
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" >
  - } onClick=} > تصدير إكسل
  - navigate(creationPath)} icon={} > إضافة معاملة جديدة
  - setCompanyAllocations(companyAllocations.filter((_,i)=>i!==idx))}>حذف
  - setCompanyAllocations([...companyAllocations, ])}>إضافة شركة
  - ); const allResp = await getAllContracts(); const options = (allResp?.data || []).map(c => ( - $`, data: c })); setFilteredContracts(options); return; } const res = await getContractsByCompanies(selectedCompanyIds); if (res?.data) setFilteredContracts(res.data); }}>عرض عقود الشركات المحددة
  - ); return; } const qty = parseFloat(watch('quantity') || 0); const val = parseFloat(watch('value') || 0); const resp = await getProportionalAllocations(); if (resp?.data) ))); toast.success('تم توزيع الكميات تلقائياً'); } else }}>تسوية تلقائية
  - } > حذف
  - ]); }} > إضافة عقد
  - اضافة
  - navigate("/materials")} icon={} > إلغاء
  - } >
  - } /> ); }; const EmptyState = () => ); return ( onClick=>
  - ); const allResp = await getAllContracts(); const options = (allResp?.data || []).map(c => ( - $`, data: c })); setFilteredContracts(options); return; } const res = await getContractsByCompanies(Array.from(new Set(sels))); if (res?.data) setFilteredContracts(res.data); }}>عرض عقود الشركة
  - navigate("/materials")} > إلغاء
  - navigate("/materials")} className="flex items-center gap-2" > إلغاء
  - setActiveTab(tab.id)} className=`} >
  - ); // حساب المجموع بعد الإضافة setTimeout(calculateTotal, 50); }} variant="outline" size="sm" icon={} > إضافة شركة
  - } variant="danger" size="icon" className="mt-8" >
  - ×
  - onClear(columnKey)} className="text-red-500 hover:text-red-700" >
  - toggleRowSelection(contract._id)}>
  - setCategoryOverrides((prev) => ; delete copy[contract._id]; return copy; }) } title="استعادة القيمة الأصلية" > ↩
  - setCategoryOverrides((prev) => ()) } title="تعديل يدوي" > ✏️
  - )); const qty = parseFloat(watch(`contractAllocations.$.quantity`)) || 0; if (qty > 0) .value`, (qty * opt.value).toFixed(2)); } }} > ()
  - handleNonDeductedClick(contract._id, contract.contractName)} > ج.م
  - } disabled=>
  - } onClick= > تسكين تلقائي حسب نسبة قيمة العقود
  - } onClick= > تسكين تلقائي حسب المبالغ المتبقية
  - إلغاء التحديد
  - تحديث
  - مسح الفلاتر
  - toggleFilter("companyName")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("assignedToCompany")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("currentAllocated")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("remaining")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractName")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("committeeNumber")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractValue")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("category")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractStatus")} className="text-gray-400 hover:text-gray-600" >
  - handleFilterChange("contractStatus", "")} className="text-red-500 hover:text-red-700" >
  - toggleFilter("currentQuantity")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("totalSettlement")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("nonDeducted")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("remainingValue")} className="text-gray-400 hover:text-gray-600" >
  - } onClick= > إلغاء

### تحويل داخلي

- Sidebar id: `internal-transfer`
- Sidebar path: `/materials/internal-transfer-page`
- Section: منظومة الكتائب
- Parent: الخامات
- Existing sidebar permissions: `materials:read`, `materials:update`, `materials:delete`
- Related reachable routes:
  - `/materials/internal-transfer-page` -> InternalTransferPage (src/components/pages/Materials/InternalTransferPage.jsx); guard: `requirePermissions={["materials:read"]}`
- Scanned files: `src/components/pages/Materials/InternalTransferPage.jsx`, `src/components/pages/Materials/AssignToCompaniesPage.jsx`, `src/components/pages/Materials/AssignToContractsPage.jsx`, `src/components/pages/Materials/ExternalTransferPage.jsx`, `src/components/pages/Materials/Materials.jsx`, `src/components/pages/Materials/MaterialsForm.jsx`, `src/components/pages/Materials/MaterialTransactionDetail.jsx`, `src/components/pages/Materials/MaterialTransactionUpdate.jsx`, `src/components/pages/Materials/MaterialUpdate.jsx`, `src/components/pages/Materials/Forms/AddingTransactionForm.jsx`, `src/components/pages/Materials/Forms/AssignToCompaniesForm.jsx`, `src/components/pages/Materials/Forms/AssignToContractsForm.jsx`
- Tabs detected:
  - هل أنت متأكد من حذف المعاملة؟
  - هل أنت متأكد؟
  - اعتماد المعاملة
  - هل أنت متأكد من اعتماد هذه المعاملة؟
  - معلق
  - معتمد
  - مرفوض
  - نوع الخامة
  - اسم الشركة
  - اسم المشروع
  - الحالة
  - تسكين علي الشركات
  - تحويل داخلي
  - تحويل خارجي
  - تسكين علي العقود
  - حديد
  - اسمنت
  - طوب
  - سيراميك
  - خرسانة
  - اخشاب
  - صحي
  - متنوع
  - أحمر
  - أسمنتي
  - رملي
  - داخلي
  - خارجي
  - معبا
  - مسحوق
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | القطر | number | Input |  |
  | نوع الاسمنت | text | Input |  |
  | رتبة الاسمنت | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | نوع المعاملة | select | AppSelect |  |
  | نوع الخامة | select | AppSelect |  |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | نوع التعبئة | select | AppSelect | {field.value} |
  | الكمية | number | Input |  |
  | الوحدة | text | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | القطر | number | Input |  |
  | نوع الاسمنت | text | Input |  |
  | رتبة الاسمنت | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | رقم التفويض | text | Input |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | اسم الضابط المستلم | select | AppSelect |  |
  | اجمالي كمية البوليصة | number | Input |  |
  | اسم المستلم من الشركة | text | Input |  |
  | رقم اذن التحويل الداخلي | text | Input |  |
  | تاريخ التحويل | date | Input |  |
  | اسم المشروع المحول إليه | text | Input |  |
  | اسم المشروع المحول منه / الوحدة | text | Input |  |
  | نوع التحويل | text | Input |  |
  | جواب التحويل | text | Input |  |
  | من الشركة | select | AppSelect |  |
  | إلى الشركة | select | AppSelect |  |
  | سبب التحويل | text | Input |  |
  | اسم الشركة | select | AppSelect |  |
  | الكمية | number | Input | {alloc.quantity} |
  | اسم المستلم | text | Input | {alloc.recipient \|\| ''} |
  | اختر شركات (يمكن اختيار أكثر من شركة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | select | {allocation.contract \|\| ''} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedQuantity} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedValue} |
  | الملفات | file | FileInput |  |
  | الملاحظات | text | Input |  |
  | القطر | number | Input |  |
  | الدرجة | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | نوع المعاملة | select | AppSelect |  |
  | نوع الخامة | select | AppSelect | {field.value} |
  | اسم المشروع | select | AppSelect | {selectedProject} |
  | الوحدة | text | Input |  |
  | اسم الشركة | select | AppSelect | {selectedCompany} |
  | الكمية | number | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | من الشركة | select | AppSelect | {selectedFromCompany} |
  | إلى الشركة | select | AppSelect | {selectedToCompany} |
  | سبب التحويل | text | Input |  |
  | اختر شركات (يمكن اختيار أكثر من شركة) | select | AppSelect | {field.value} |
  | (بدون تسمية ظاهرة) | select | select | {allocation.contract} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedQuantity} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedValue} |
  | الملاحظات | text | Input |  |
  | نوع المعاملة | select | AppSelect | {field.value} |
  | نوع الخامة | select | AppSelect | {field.value} |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | الكمية | number | Input |  |
  | الوحدة | text | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | من الشركة | select | AppSelect |  |
  | إلى الشركة | select | AppSelect |  |
  | سبب التحويل | text | Input |  |
  | الملاحظات | text | Input |  |
  | المشروع | select | AppSelect |  |
  | نوع الخام | select | AppSelect |  |
  | القطر (مم) | select | AppSelect |  |
  | نوع الاسمنت | select | AppSelect |  |
  | رتبة الاسمنت | select | AppSelect |  |
  | رقم التوريد | select | AppSelect |  |
  | الكمية | number | Input |  |
  | القيمة | number | Input |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | اسم الضابط المستلم | select | AppSelect |  |
  | ملف البوليصة (PDF) | file | FileInput |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم التفويض | select | AppSelect | {field.value} |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | الفئة الاسترشادية | number | Input |  |
  | اسم الضابط المستلم | select | AppSelect | {field.value} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | حالة الاسمنت | select | AppSelect | {field.value} |
  | نوع الاسمنت | select | AppSelect | {!!fieldState.error} |
  | رتبة الاسمنت | select | AppSelect | {!!fieldState.error} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
- Buttons detected:
  - } onClick= > تصدير إكسل
  - navigate("/materials/internal-transfer")} icon={} > إضافة تحويل داخلي جديد
  - handleStatusChange(row.original._id, row.original.status)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 hover:text-green-600 transition-colors" title="اعتماد" >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 hover:text-red-600 transition-colors" title="حذف" >
  - } onClick=>تصدير إكسل
  - navigate("/materials/assign-to-companies")} icon={}>إضافة تسكين جديد
  - عرض
  - handleUpdateStatus(row.original._id, row.original.status)} className="p-2 rounded-md hover:bg-green-100 text-green-600 hover:text-green-700 transition-colors" title="اعتماد" >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-red-100 text-red-600 hover:text-red-700 transition-colors" title="حذف" >
  - navigate("/materials/assign-to-contracts")} icon={}>إضافة تسكين عقود جديد
  - navigate("/materials/external-transfer")} icon={} > إضافة تحويل خارجي جديد
  - handleUpdateStatus(row.original._id, row.original.status)} className="px-2 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors" > التالي
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" >
  - } onClick=} > تصدير إكسل
  - navigate(creationPath)} icon={} > إضافة معاملة جديدة
  - setCompanyAllocations(companyAllocations.filter((_,i)=>i!==idx))}>حذف
  - setCompanyAllocations([...companyAllocations, ])}>إضافة شركة
  - ); const allResp = await getAllContracts(); const options = (allResp?.data || []).map(c => ( - $`, data: c })); setFilteredContracts(options); return; } const res = await getContractsByCompanies(selectedCompanyIds); if (res?.data) setFilteredContracts(res.data); }}>عرض عقود الشركات المحددة
  - ); return; } const qty = parseFloat(watch('quantity') || 0); const val = parseFloat(watch('value') || 0); const resp = await getProportionalAllocations(); if (resp?.data) ))); toast.success('تم توزيع الكميات تلقائياً'); } else }}>تسوية تلقائية
  - } > حذف
  - ]); }} > إضافة عقد
  - اضافة
  - navigate("/materials")} icon={} > إلغاء
  - } >
  - } /> ); }; const EmptyState = () => ); return ( onClick=>
  - ); const allResp = await getAllContracts(); const options = (allResp?.data || []).map(c => ( - $`, data: c })); setFilteredContracts(options); return; } const res = await getContractsByCompanies(Array.from(new Set(sels))); if (res?.data) setFilteredContracts(res.data); }}>عرض عقود الشركة
  - navigate("/materials")} > إلغاء
  - navigate("/materials")} className="flex items-center gap-2" > إلغاء
  - setActiveTab(tab.id)} className=`} >
  - ); // حساب المجموع بعد الإضافة setTimeout(calculateTotal, 50); }} variant="outline" size="sm" icon={} > إضافة شركة
  - } variant="danger" size="icon" className="mt-8" >
  - ×
  - onClear(columnKey)} className="text-red-500 hover:text-red-700" >
  - toggleRowSelection(contract._id)}>
  - setCategoryOverrides((prev) => ; delete copy[contract._id]; return copy; }) } title="استعادة القيمة الأصلية" > ↩
  - setCategoryOverrides((prev) => ()) } title="تعديل يدوي" > ✏️
  - )); const qty = parseFloat(watch(`contractAllocations.$.quantity`)) || 0; if (qty > 0) .value`, (qty * opt.value).toFixed(2)); } }} > ()
  - handleNonDeductedClick(contract._id, contract.contractName)} > ج.م
  - } disabled=>
  - } onClick= > تسكين تلقائي حسب نسبة قيمة العقود
  - } onClick= > تسكين تلقائي حسب المبالغ المتبقية
  - إلغاء التحديد
  - تحديث
  - مسح الفلاتر
  - toggleFilter("companyName")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("assignedToCompany")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("currentAllocated")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("remaining")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractName")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("committeeNumber")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractValue")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("category")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractStatus")} className="text-gray-400 hover:text-gray-600" >
  - handleFilterChange("contractStatus", "")} className="text-red-500 hover:text-red-700" >
  - toggleFilter("currentQuantity")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("totalSettlement")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("nonDeducted")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("remainingValue")} className="text-gray-400 hover:text-gray-600" >
  - } onClick= > إلغاء

### تحويل خارجي

- Sidebar id: `external-transfer`
- Sidebar path: `/materials/external-transfer-page`
- Section: منظومة الكتائب
- Parent: الخامات
- Existing sidebar permissions: `materials:read`, `materials:update`, `materials:delete`
- Related reachable routes:
  - `/materials/external-transfer-page` -> ExternalTransferPage (src/components/pages/Materials/ExternalTransferPage.jsx); guard: `requirePermissions={["materials:read"]}`
- Scanned files: `src/components/pages/Materials/ExternalTransferPage.jsx`, `src/components/pages/Materials/AssignToCompaniesPage.jsx`, `src/components/pages/Materials/AssignToContractsPage.jsx`, `src/components/pages/Materials/InternalTransferPage.jsx`, `src/components/pages/Materials/Materials.jsx`, `src/components/pages/Materials/MaterialsForm.jsx`, `src/components/pages/Materials/MaterialTransactionDetail.jsx`, `src/components/pages/Materials/MaterialTransactionUpdate.jsx`, `src/components/pages/Materials/MaterialUpdate.jsx`, `src/components/pages/Materials/Forms/AddingTransactionForm.jsx`, `src/components/pages/Materials/Forms/AssignToCompaniesForm.jsx`, `src/components/pages/Materials/Forms/AssignToContractsForm.jsx`
- Tabs detected:
  - هل أنت متأكد من حذف المعاملة؟
  - هل أنت متأكد؟
  - اعتماد المعاملة
  - هل أنت متأكد من اعتماد هذه المعاملة؟
  - معلق
  - معتمد
  - مرفوض
  - نوع الخامة
  - اسم الشركة
  - اسم المشروع
  - الحالة
  - تسكين علي الشركات
  - تحويل داخلي
  - تحويل خارجي
  - تسكين علي العقود
  - حديد
  - اسمنت
  - طوب
  - سيراميك
  - خرسانة
  - اخشاب
  - صحي
  - متنوع
  - أحمر
  - أسمنتي
  - رملي
  - داخلي
  - خارجي
  - معبا
  - مسحوق
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | القطر | number | Input |  |
  | نوع الاسمنت | text | Input |  |
  | رتبة الاسمنت | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | نوع المعاملة | select | AppSelect |  |
  | نوع الخامة | select | AppSelect |  |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | نوع التعبئة | select | AppSelect | {field.value} |
  | الكمية | number | Input |  |
  | الوحدة | text | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | القطر | number | Input |  |
  | نوع الاسمنت | text | Input |  |
  | رتبة الاسمنت | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | رقم التفويض | text | Input |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | اسم الضابط المستلم | select | AppSelect |  |
  | اجمالي كمية البوليصة | number | Input |  |
  | اسم المستلم من الشركة | text | Input |  |
  | رقم اذن التحويل الداخلي | text | Input |  |
  | تاريخ التحويل | date | Input |  |
  | اسم المشروع المحول إليه | text | Input |  |
  | اسم المشروع المحول منه / الوحدة | text | Input |  |
  | نوع التحويل | text | Input |  |
  | جواب التحويل | text | Input |  |
  | من الشركة | select | AppSelect |  |
  | إلى الشركة | select | AppSelect |  |
  | سبب التحويل | text | Input |  |
  | اسم الشركة | select | AppSelect |  |
  | الكمية | number | Input | {alloc.quantity} |
  | اسم المستلم | text | Input | {alloc.recipient \|\| ''} |
  | اختر شركات (يمكن اختيار أكثر من شركة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | select | {allocation.contract \|\| ''} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedQuantity} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedValue} |
  | الملفات | file | FileInput |  |
  | الملاحظات | text | Input |  |
  | القطر | number | Input |  |
  | الدرجة | text | Input |  |
  | نوع الطوب | select | AppSelect | {field.value} |
  | نوع السيراميك | select | AppSelect | {field.value} |
  | درجة الخرسانة | text | Input |  |
  | نوع الخشب | text | Input |  |
  | نوع الصحي | text | Input |  |
  | نوع متنوع | text | Input |  |
  | نوع المعاملة | select | AppSelect |  |
  | نوع الخامة | select | AppSelect | {field.value} |
  | اسم المشروع | select | AppSelect | {selectedProject} |
  | الوحدة | text | Input |  |
  | اسم الشركة | select | AppSelect | {selectedCompany} |
  | الكمية | number | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | من الشركة | select | AppSelect | {selectedFromCompany} |
  | إلى الشركة | select | AppSelect | {selectedToCompany} |
  | سبب التحويل | text | Input |  |
  | اختر شركات (يمكن اختيار أكثر من شركة) | select | AppSelect | {field.value} |
  | (بدون تسمية ظاهرة) | select | select | {allocation.contract} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedQuantity} |
  | (بدون تسمية ظاهرة) | number | input | {allocation.allocatedValue} |
  | الملاحظات | text | Input |  |
  | نوع المعاملة | select | AppSelect | {field.value} |
  | نوع الخامة | select | AppSelect | {field.value} |
  | المشروع | select | AppSelect |  |
  | الشركة | select | AppSelect |  |
  | الكمية | number | Input |  |
  | الوحدة | text | Input |  |
  | القيمة | number | Input |  |
  | الكمية المعتمدة | number | Input |  |
  | القيمة المعتمدة | number | Input |  |
  | من الشركة | select | AppSelect |  |
  | إلى الشركة | select | AppSelect |  |
  | سبب التحويل | text | Input |  |
  | الملاحظات | text | Input |  |
  | المشروع | select | AppSelect |  |
  | نوع الخام | select | AppSelect |  |
  | القطر (مم) | select | AppSelect |  |
  | نوع الاسمنت | select | AppSelect |  |
  | رتبة الاسمنت | select | AppSelect |  |
  | رقم التوريد | select | AppSelect |  |
  | الكمية | number | Input |  |
  | القيمة | number | Input |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | اسم الضابط المستلم | select | AppSelect |  |
  | ملف البوليصة (PDF) | file | FileInput |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم التفويض | select | AppSelect | {field.value} |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | الفئة الاسترشادية | number | Input |  |
  | اسم الضابط المستلم | select | AppSelect | {field.value} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | حالة الاسمنت | select | AppSelect | {field.value} |
  | نوع الاسمنت | select | AppSelect | {!!fieldState.error} |
  | رتبة الاسمنت | select | AppSelect | {!!fieldState.error} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | رقم البوليصة | text | Input |  |
  | تاريخ البوليصة | date | Input |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
- Buttons detected:
  - } onClick= > تصدير إكسل
  - navigate("/materials/external-transfer")} icon={} > إضافة تحويل خارجي جديد
  - handleStatusChange(row.original._id, row.original.status)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 hover:text-green-600 transition-colors" title="اعتماد" >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 hover:text-red-600 transition-colors" title="حذف" >
  - } onClick=>تصدير إكسل
  - navigate("/materials/assign-to-companies")} icon={}>إضافة تسكين جديد
  - عرض
  - handleUpdateStatus(row.original._id, row.original.status)} className="p-2 rounded-md hover:bg-green-100 text-green-600 hover:text-green-700 transition-colors" title="اعتماد" >
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-red-100 text-red-600 hover:text-red-700 transition-colors" title="حذف" >
  - navigate("/materials/assign-to-contracts")} icon={}>إضافة تسكين عقود جديد
  - navigate("/materials/internal-transfer")} icon={} > إضافة تحويل داخلي جديد
  - handleUpdateStatus(row.original._id, row.original.status)} className="px-2 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors" > التالي
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" >
  - } onClick=} > تصدير إكسل
  - navigate(creationPath)} icon={} > إضافة معاملة جديدة
  - setCompanyAllocations(companyAllocations.filter((_,i)=>i!==idx))}>حذف
  - setCompanyAllocations([...companyAllocations, ])}>إضافة شركة
  - ); const allResp = await getAllContracts(); const options = (allResp?.data || []).map(c => ( - $`, data: c })); setFilteredContracts(options); return; } const res = await getContractsByCompanies(selectedCompanyIds); if (res?.data) setFilteredContracts(res.data); }}>عرض عقود الشركات المحددة
  - ); return; } const qty = parseFloat(watch('quantity') || 0); const val = parseFloat(watch('value') || 0); const resp = await getProportionalAllocations(); if (resp?.data) ))); toast.success('تم توزيع الكميات تلقائياً'); } else }}>تسوية تلقائية
  - } > حذف
  - ]); }} > إضافة عقد
  - اضافة
  - navigate("/materials")} icon={} > إلغاء
  - } >
  - } /> ); }; const EmptyState = () => ); return ( onClick=>
  - ); const allResp = await getAllContracts(); const options = (allResp?.data || []).map(c => ( - $`, data: c })); setFilteredContracts(options); return; } const res = await getContractsByCompanies(Array.from(new Set(sels))); if (res?.data) setFilteredContracts(res.data); }}>عرض عقود الشركة
  - navigate("/materials")} > إلغاء
  - navigate("/materials")} className="flex items-center gap-2" > إلغاء
  - setActiveTab(tab.id)} className=`} >
  - ); // حساب المجموع بعد الإضافة setTimeout(calculateTotal, 50); }} variant="outline" size="sm" icon={} > إضافة شركة
  - } variant="danger" size="icon" className="mt-8" >
  - ×
  - onClear(columnKey)} className="text-red-500 hover:text-red-700" >
  - toggleRowSelection(contract._id)}>
  - setCategoryOverrides((prev) => ; delete copy[contract._id]; return copy; }) } title="استعادة القيمة الأصلية" > ↩
  - setCategoryOverrides((prev) => ()) } title="تعديل يدوي" > ✏️
  - )); const qty = parseFloat(watch(`contractAllocations.$.quantity`)) || 0; if (qty > 0) .value`, (qty * opt.value).toFixed(2)); } }} > ()
  - handleNonDeductedClick(contract._id, contract.contractName)} > ج.م
  - } disabled=>
  - } onClick= > تسكين تلقائي حسب نسبة قيمة العقود
  - } onClick= > تسكين تلقائي حسب المبالغ المتبقية
  - إلغاء التحديد
  - تحديث
  - مسح الفلاتر
  - toggleFilter("companyName")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("assignedToCompany")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("currentAllocated")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("remaining")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractName")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("committeeNumber")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractValue")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("category")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("contractStatus")} className="text-gray-400 hover:text-gray-600" >
  - handleFilterChange("contractStatus", "")} className="text-red-500 hover:text-red-700" >
  - toggleFilter("currentQuantity")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("totalSettlement")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("nonDeducted")} className="text-gray-400 hover:text-gray-600" >
  - toggleFilter("remainingValue")} className="text-gray-400 hover:text-gray-600" >
  - } onClick= > إلغاء

### الخطابات الواردة

- Sidebar id: `incoming-letters`
- Sidebar path: `/incoming-letters`
- Section: منظومة الكتائب
- Parent: الخطابات
- Related reachable routes:
  - `/incoming-letters` -> IncomingLetter (src/components/pages/incomingLetter/incomingLetter.jsx)
  - `/incoming-letters/create` -> IncomingLetterForm (src/components/pages/incomingLetter/IncomingLetterForm.jsx)
  - `/incoming-letters/read/:id` -> IncomingLetterDetails (src/components/pages/incomingLetter/IncomingLetterDetails.jsx)
  - `/incoming-letters/update/:id` -> IncomingLetterUpdate (src/components/pages/incomingLetter/IncomingLetterUpdate.jsx)
- Scanned files: `src/components/pages/incomingLetter/incomingLetter.jsx`, `src/components/pages/incomingLetter/IncomingLetterDetails.jsx`, `src/components/pages/incomingLetter/IncomingLetterForm.jsx`, `src/components/pages/incomingLetter/IncomingLetterUpdate.jsx`
- Tabs detected:
  - رقم القيد
  - نوع المكاتبة
  - الموضوع
  - هل أنت متأكد من حذف الخطاب الوارد؟
  - المرفقات
  - مكتب فني
  - افراد
  - تدريب و عمليات
  - ماليات
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | textarea | textarea |  |
  | رقم القيد | text | Input |  |
  | نوع المكاتبة | select | AppSelect |  |
  | اسم المشروع | select | AppSelect |  |
  | المرفقات | file | FileInput | attachments |
  | (بدون تسمية ظاهرة) | textarea | textarea |  |
  | رقم القيد | text | Input |  |
  | نوع المكاتبة | select | AppSelect |  |
  | اسم المشروع | select | AppSelect |  |
  | المرفقات (إضافة مرفقات جديدة) | file | FileInput | attachments |
- Buttons detected:
  - عرض
  - تعديل
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive" title="حذف">
  - } onClick= disabled=>
  - navigate("/incoming-letters/create")} icon={}>اضافة خطاب وارد
  - } /> ); const EmptyState = () => ( ); // ---------------------------------------------------------------------- // Main Component // ---------------------------------------------------------------------- export default function IncomingLetterDetails() = useParams(); const navigate = useNavigate(); const [activeTab, setActiveTab] = useState("subject"); // "subject" or "attachments" const = useQuery(); if (isLoading) return ; if (isError || !letter) // Format date const formattedDate = letter.createdAt ? new Date(letter.createdAt).toLocaleDateString("ar-EG", ) : "—"; // Tabs definition const tabs = [ , , ]; // Render subject tab const renderSubjectTab = () => ( ); // Render attachments tab const renderAttachmentsTab = () => ( /> ); }) ) : ( )} ); return (
  - إعادة تعيين

### الخطابات الصادرة

- Sidebar id: `outgoing-letters`
- Sidebar path: `/outgoing-letters`
- Section: منظومة الكتائب
- Parent: الخطابات
- Related reachable routes:
  - `/outgoing-letters` -> OutgoingLetter (src/components/pages/outgoingLetter/outgoingLetter.jsx)
  - `/outgoing-letters/create` -> OutgoingLetterForm (src/components/pages/outgoingLetter/OutgoingLetterForm.jsx)
  - `/outgoing-letters/read/:id` -> OutgoingLetterDetails (src/components/pages/outgoingLetter/OutgoingLetterDetails.jsx)
  - `/outgoing-letters/update/:id` -> OutgoingLetterUpdate (src/components/pages/outgoingLetter/OutgoingLetterUpdate.jsx)
- Scanned files: `src/components/pages/outgoingLetter/outgoingLetter.jsx`, `src/components/pages/outgoingLetter/OutgoingLetterDetails.jsx`, `src/components/pages/outgoingLetter/OutgoingLetterForm.jsx`, `src/components/pages/outgoingLetter/OutgoingLetterUpdate.jsx`
- Tabs detected:
  - رقم القيد
  - الموضوع
  - هل أنت متأكد من حذف الخطاب الصادر؟
  - الوصف
  - الملفات
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | textarea | textarea |  |
  | رقم القيد | text | Input |  |
  | اسم المشروع | select | AppSelect |  |
  | ملف Word | file | FileInput | fileWord |
  | ملف PDF | file | FileInput | filePDF |
  | (بدون تسمية ظاهرة) | textarea | textarea |  |
  | رقم القيد | text | Input |  |
  | اسم المشروع | select | AppSelect |  |
  | استبدال ملف Word (اختياري) | file | FileInput | fileWord |
  | استبدال ملف PDF (اختياري) | file | FileInput | filePDF |
  | الملفات الحالية: | label-only/associated control | label |  |
- Buttons detected:
  - عرض
  - تعديل
  - handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive" title="حذف">
  - } onClick= disabled=>
  - navigate("/outgoing-letters/create")} icon={}>اضافة خطاب صادر
  - } /> ); const EmptyState = () => ( ); // ---------------------------------------------------------------------- // Main Component // ---------------------------------------------------------------------- export default function OutgoingLetterDetails() = useParams(); const navigate = useNavigate(); const [activeTab, setActiveTab] = useState("subject"); // "subject" or "files" const = useQuery(); if (isLoading) return ; if (isError || !letter) // Format date const formattedDate = letter.createdAt ? new Date(letter.createdAt).toLocaleDateString("ar-EG", ) : "—"; // Tabs definition const tabs = [ , , ]; // Render subject tab const renderSubjectTab = () => ( ); // Render files tab const renderFilesTab = () => return ( icon= /> )} icon= /> )} ); }; return (
  - إعادة تعيين

### استكمال بيانات المشروع

- Sidebar id: `publishing-office-projects-details`
- Sidebar path: `/publishing-office/projects-details`
- Section: منظومة الإدارة
- Parent: مكتب النشر
- Related reachable routes:
  - `/publishing-office/projects-details` -> ProjectsDetails (src/components/pages/PublishingOffice/ProjectsDetails.jsx)
- Scanned files: `src/components/pages/PublishingOffice/ProjectsDetails.jsx`, `src/components/pages/PublishingOffice/PublishingProjects.jsx`, `src/components/pages/PublishingOffice/SharedSourcePanel.jsx`, `src/components/pages/PublishingOffice/useEntitySearch.js`
- Tabs detected:
  - المشروع
  - شروط المشروع
  - ترشيح الشركات
  - اصناف الشركات
  - طباعة المذكرات
  - عادي
  - استثماري
  - ذاتي
  - خدمي
  - العقد
  - المقايسة
  - المشتريات
  - المستخلصات والسلف
  - بيانات المصدر
  - العقود
  - المقايسات
  - أوامر التوريد
  - طلبات التدبير
  - المشاريع
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المصدر (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedEntityOption} |
  | كود المشروع / المصدر | text | Input |  |
  | كود نوع المشروع | select | AppSelect |  |
  | العام المالي | text | Input |  |
  | اسم المشروع | text | Input |  |
  | تاريخ ورود الكارت | date | Input |  |
  | تاريخ الاصدار | date | Input |  |
  | اسلوب النشر والتعاقد | text | Input |  |
  | تاريخ البداية الفعلي | date | Input |  |
  | تاريخ النهاية الفعلي | date | Input |  |
  | الجهة الطالبة | select | AppSelect | {watch("requestingEntity") ? { value: watch("requestingEntity"), label: watch("requestingEntityName") \|\| (typeof watch("requestingEntity") === "string" ? watch("requestingEntity") : "...")} |
  | التكلفة التقديرية | text | Input |  |
  | نسبة العلاوة | text | Input |  |
  | رقم المذكرة الفرع المالي | text | Input |  |
  | تاريخ النشر | date | Input |  |
  | تاريخ الفتح الفعلي | date | Input |  |
  | تاريخ البت المالي | date | Input |  |
  | الموظف المسؤول | select | AppSelect |  |
  | الجهة المستفيدة | select | AppSelect | {watch("beneficiaryEntity") ? { value: watch("beneficiaryEntity"), label: watch("beneficiaryEntityName") \|\| (typeof watch("beneficiaryEntity") === "string" ? watch("beneficiaryEntity") : "...")} |
  | المشروع الرئيسي | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | text | input | {row.publicationTypeCode \|\| row.conditionTypeCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.conditionTypeMethod \|\| row.conditionTypeName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| row.serialCode \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.conditionDescription \|\| row.conditionDesc \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.valueOrOrder \|\| row.valueOrder \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.publicationTypeCode \|\| row.conditionTypeCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.conditionTypeMethod \|\| row.conditionTypeName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| row.serialCode \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.conditionDescription \|\| row.conditionDesc \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.valueOrOrder \|\| row.valueOrder \|\| ""} |
  | اسم الشركة / رقم السجل / كود الموافقة الأمنية | select | AppSelect | {selectedCompanyOption} |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.itemDescription \|\| row.description \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.code \|\| row.itemCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.unit \|\| row.itemUnit \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input | {row.quantity \|\| 0} |
  | (بدون تسمية ظاهرة) | number | input | {row.value \|\| row.price \|\| 0} |
  | البحث | text | Input | {searchInput} |
  | مشروع رئيسي | select | AppSelect | {selectedMainProject} |
  | العقد | select | AppSelect | {selectedContract} |
  | المقايسة | select | AppSelect | {selectedBoq} |
  | المشتريات | select | AppSelect | {selectedProcurement} |
  | المستخلصات والسلف | select | AppSelect | {selectedExtractAdvance} |
  | جهة الإسناد | select | AppSelect | {selectedOwnerEntity} |
  | ملاحظات | text | Input | {notes} |
- Buttons detected:
  - setActiveTab(tab.id)} >
  - handleDynamicPrint("طباعة تقرير اللجان")} disabled=>
  - حفظ بيانات المشروع
  - pubConditionsInputRef.current?.click()} disabled=>استيراد
  - إضافة شرط
  - handleImportStaticTemplate("publication")} disabled=>إدراج نموذجي
  - onExportConditions("publication")}>تصدير
  - handleDynamicPrint("طباعة العقد")} disabled=>طباعة العقد
  - handleDynamicPrint("طباعة العقد المبدائي \\ بدون")} disabled=>طباعة العقد المبدائي
  - memoConditionsInputRef.current?.click()} disabled=>استيراد
  - handleImportStaticTemplate("memo")} disabled=>إدراج نموذجي
  - onExportConditions("memo")}>تصدير
  - handleDeleteCondition(i)} className=>حذف
  - handleDeleteMemoCondition(i)} className=>حذف
  - handleSaveProject(watch())} variant="primary">حفظ كافة الشروط
  - ]); setSelectedCompanyOption(null); }}>إضافة شركة مرشحة
  - setNominatedCompanies(prev => prev.filter((_, idx) => idx !== i))}>حذف
  - handleSaveProject(watch())} variant="primary">حفظ الشركات المرشحة
  - fileInputRef.current?.click()} disabled=>
  - }>تحميل نموذج الملف
  - إدراج نموذجي
  - إضافة صنف جديد
  - handleDeleteWorkItem(i)} className=>حذف
  - handleSaveProject(watch())} variant="primary">حفظ أصناف الشركات
  - handleDynamicPrint(btn)} disabled= className="min-h-14 justify-start rounded-2xl border border-slate-200 bg-white text-right text-slate-700 shadow-sm hover:border-primary-200 hover:text-primary-700">
  - بحث
  - مسح
  - handleViewDetails(publication.projectCode)} > عرض التفاصيل
  - حفظ بيانات المصدر
  - createOwnerEntityMutation.mutate(`جهة إسناد $`)} disabled=>إضافة جهة إسناد

### بيانات المشروع

- Sidebar id: `publishing-office-projects-data`
- Sidebar path: `/publishing-office/projects-data`
- Section: منظومة الإدارة
- Parent: مكتب النشر
- Related reachable routes:
  - `/publishing-office/projects-data` -> ProjectsData (src/components/pages/PublishingOffice/ProjectsData)
- Scanned files: `src/components/pages/PublishingOffice/ProjectsData`, `src/components/pages/PublishingOffice/ProjectsDetails.jsx`, `src/components/pages/PublishingOffice/PublishingProjects.jsx`, `src/components/pages/PublishingOffice/SharedSourcePanel.jsx`, `src/components/pages/PublishingOffice/useEntitySearch.js`
- Tabs detected:
  - المشروع
  - شروط المشروع
  - ترشيح الشركات
  - اصناف الشركات
  - طباعة المذكرات
  - عادي
  - استثماري
  - ذاتي
  - خدمي
  - العقد
  - المقايسة
  - المشتريات
  - المستخلصات والسلف
  - بيانات المصدر
  - العقود
  - المقايسات
  - أوامر التوريد
  - طلبات التدبير
  - المشاريع
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المصدر (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedEntityOption} |
  | كود المشروع / المصدر | text | Input |  |
  | كود نوع المشروع | select | AppSelect |  |
  | العام المالي | text | Input |  |
  | اسم المشروع | text | Input |  |
  | تاريخ ورود الكارت | date | Input |  |
  | تاريخ الاصدار | date | Input |  |
  | اسلوب النشر والتعاقد | text | Input |  |
  | تاريخ البداية الفعلي | date | Input |  |
  | تاريخ النهاية الفعلي | date | Input |  |
  | الجهة الطالبة | select | AppSelect | {watch("requestingEntity") ? { value: watch("requestingEntity"), label: watch("requestingEntityName") \|\| (typeof watch("requestingEntity") === "string" ? watch("requestingEntity") : "...")} |
  | التكلفة التقديرية | text | Input |  |
  | نسبة العلاوة | text | Input |  |
  | رقم المذكرة الفرع المالي | text | Input |  |
  | تاريخ النشر | date | Input |  |
  | تاريخ الفتح الفعلي | date | Input |  |
  | تاريخ البت المالي | date | Input |  |
  | الموظف المسؤول | select | AppSelect |  |
  | الجهة المستفيدة | select | AppSelect | {watch("beneficiaryEntity") ? { value: watch("beneficiaryEntity"), label: watch("beneficiaryEntityName") \|\| (typeof watch("beneficiaryEntity") === "string" ? watch("beneficiaryEntity") : "...")} |
  | المشروع الرئيسي | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | text | input | {row.publicationTypeCode \|\| row.conditionTypeCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.conditionTypeMethod \|\| row.conditionTypeName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| row.serialCode \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.conditionDescription \|\| row.conditionDesc \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.valueOrOrder \|\| row.valueOrder \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.publicationTypeCode \|\| row.conditionTypeCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.conditionTypeMethod \|\| row.conditionTypeName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| row.serialCode \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.conditionDescription \|\| row.conditionDesc \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.valueOrOrder \|\| row.valueOrder \|\| ""} |
  | اسم الشركة / رقم السجل / كود الموافقة الأمنية | select | AppSelect | {selectedCompanyOption} |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.itemDescription \|\| row.description \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.code \|\| row.itemCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.unit \|\| row.itemUnit \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input | {row.quantity \|\| 0} |
  | (بدون تسمية ظاهرة) | number | input | {row.value \|\| row.price \|\| 0} |
  | البحث | text | Input | {searchInput} |
  | مشروع رئيسي | select | AppSelect | {selectedMainProject} |
  | العقد | select | AppSelect | {selectedContract} |
  | المقايسة | select | AppSelect | {selectedBoq} |
  | المشتريات | select | AppSelect | {selectedProcurement} |
  | المستخلصات والسلف | select | AppSelect | {selectedExtractAdvance} |
  | جهة الإسناد | select | AppSelect | {selectedOwnerEntity} |
  | ملاحظات | text | Input | {notes} |
- Buttons detected:
  - setActiveTab(tab.id)} >
  - handleDynamicPrint("طباعة تقرير اللجان")} disabled=>
  - حفظ بيانات المشروع
  - pubConditionsInputRef.current?.click()} disabled=>استيراد
  - إضافة شرط
  - handleImportStaticTemplate("publication")} disabled=>إدراج نموذجي
  - onExportConditions("publication")}>تصدير
  - handleDynamicPrint("طباعة العقد")} disabled=>طباعة العقد
  - handleDynamicPrint("طباعة العقد المبدائي \\ بدون")} disabled=>طباعة العقد المبدائي
  - memoConditionsInputRef.current?.click()} disabled=>استيراد
  - handleImportStaticTemplate("memo")} disabled=>إدراج نموذجي
  - onExportConditions("memo")}>تصدير
  - handleDeleteCondition(i)} className=>حذف
  - handleDeleteMemoCondition(i)} className=>حذف
  - handleSaveProject(watch())} variant="primary">حفظ كافة الشروط
  - ]); setSelectedCompanyOption(null); }}>إضافة شركة مرشحة
  - setNominatedCompanies(prev => prev.filter((_, idx) => idx !== i))}>حذف
  - handleSaveProject(watch())} variant="primary">حفظ الشركات المرشحة
  - fileInputRef.current?.click()} disabled=>
  - }>تحميل نموذج الملف
  - إدراج نموذجي
  - إضافة صنف جديد
  - handleDeleteWorkItem(i)} className=>حذف
  - handleSaveProject(watch())} variant="primary">حفظ أصناف الشركات
  - handleDynamicPrint(btn)} disabled= className="min-h-14 justify-start rounded-2xl border border-slate-200 bg-white text-right text-slate-700 shadow-sm hover:border-primary-200 hover:text-primary-700">
  - بحث
  - مسح
  - handleViewDetails(publication.projectCode)} > عرض التفاصيل
  - حفظ بيانات المصدر
  - createOwnerEntityMutation.mutate(`جهة إسناد $`)} disabled=>إضافة جهة إسناد

### التحصيلات

- Sidebar id: `publishing-office-collections`
- Sidebar path: `/collections`
- Section: منظومة الإدارة
- Parent: مكتب النشر
- Related reachable routes:
  - `/collections` -> Collections (src/components/pages/Collections/Collections.jsx)
- Scanned files: `src/components/pages/Collections/Collections.jsx`
- Tabs detected:
  - لا توجد تبويبات واضحة في الفحص الثابت.
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المشروع (اسم المشروع / كود المشروع) | select | AppSelect | {selectedEntityOption} |
  | (بدون تسمية ظاهرة) | text | input | {projectInfo.printedCount} |
  | (بدون تسمية ظاهرة) | text | input | {projectInfo.soldCount} |
- Buttons detected:
  - alert("طباعة البيان")} className=> طباعة البيان
  - alert("طباعة الأمر")} className=> طباعة الأمر

### بيع الكراسات و استلام التأمين الابتدائي

- Sidebar id: `publishing-office-booklet-sales`
- Sidebar path: `/booklet-sales`
- Section: منظومة الإدارة
- Parent: مكتب النشر
- Related reachable routes:
  - `/booklet-sales` -> BookletSales (src/components/pages/BookletSales/BookletSales.jsx)
- Scanned files: `src/components/pages/BookletSales/BookletSales.jsx`
- Tabs detected:
  - -- اختر --
  - تحويل بنكي
  - شيك مصرفي
  - خطاب ضمان
  - نقدي
  - الشركات المرشحة
  - تم الشراء
  - طرق دفع مسجلة
  - نسبة الإنجاز
  - رقم المشروع
  - اسم المشروع
  - تكلفة المشروع
  - كود الفرع
  - اسم الفرع المنفذ
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المشروع (اسم المشروع / كود المشروع) | select | AppSelect | {selectedEntityOption} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | select | select | {row.paymentMethod \|\| ""} |
- Buttons detected:
  - حفظ التغييرات
  - alert(`تعديل البيان للشركة: $`)}> تعديل البيان
  - alert(`تعديل البيان للمشروع: $`)}>تعديل البيان
  - حفظ الشركات المرشحة

### طباعة مذكرات النشر

- Sidebar id: `publishing-office-publication-memos`
- Sidebar path: `/publication-memos`
- Section: منظومة الإدارة
- Parent: مكتب النشر
- Related reachable routes:
  - `/publication-memos` -> PublicationMemos (src/components/pages/PublicationMemos/PublicationMemos.jsx)
- Scanned files: `src/components/pages/PublicationMemos/PublicationMemos.jsx`
- Tabs detected:
  - المذكرات
  - نوع المصدر
  - التصنيف
  - الفرع المنفذ
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المشروع (اسم المشروع / كود المشروع) | select | AppSelect | {selectedEntityOption} |
  | (بدون تسمية ظاهرة) | select | select | {row.militaryOrCivil \|\| "مدني"} |
- Buttons detected:
  - handleActionClick(row, action)} className=>
  - حفظ البيانات

### صفحة المدير

- Sidebar id: `publishing-office-manager`
- Sidebar path: `/publishing-office/manager`
- Section: منظومة الإدارة
- Parent: مكتب النشر
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:
  - `/publishing-office/manager` -> SpecificUser (src/components/pages/User/SpecificUser.jsx); guard: `requirePermissions="users:read"`
- Scanned files: `src/components/pages/User/SpecificUser.jsx`, `src/components/pages/User/AddUser.jsx`, `src/components/pages/User/AssignOfficeUsers.jsx`, `src/components/pages/User/PermissionsUser.jsx`, `src/components/pages/User/UpdateUser.jsx`, `src/components/pages/User/User.jsx`
- Tabs detected:
  - مدني
  - عسكري
  - مكتب النشر
  - مكتب العقود
  - مكتب التوريدات
  - مكتب المشتريات
  - مكتب الصيانة
  - مكتب الميزانية
  - مكتب الحسابات
  - موظف
  - مدير
  - اسم المستخدم عربي
  - اسم المستخدم انجليزي
  - التخصص
  - اسم المستخدم
  - الدور
  - الصلاحيات
  - هل انت متاكد من حذف المستخدم؟
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اسم المستخدم عربي | text | Input |  |
  | اسم المستخدم انجليزي | text | Input |  |
  | التخصص | select | Input |  |
  | رقم هاتف | phone | Input |  |
  | اسم المستخدم في تسجيل الدخول | text | Input |  |
  | كلمة المرور | password | Input |  |
  | الوظيفة الأساسية | select | Input |  |
  | المكتب / القسم | select | Input |  |
  | اختر أدوار سير العمل... | select | Select |  |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | بحث بالاسم... | text | input | {search} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | {`scope-${subAction} | radio | input | {`scope-${subAction} |
  | {`scope-${subAction} | radio | input | {`scope-${subAction} |
  | {`scope-${subAction} | radio | input | {`scope-${subAction} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | {`scope-${actionBase} | radio | input | {`scope-${actionBase} |
  | {`scope-${actionBase} | radio | input | {`scope-${actionBase} |
  | {`scope-${actionBase} | radio | input | {`scope-${actionBase} |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | الاسم باللغة العربية | text | Input |  |
  | الاسم باللغة الانجليزية | text | Input |  |
  | اسم المستخدم في تسجيل الدخول | text | Input |  |
  | رقم الهاتف | text | Input |  |
  | الوظيفة الأساسية | select | Input |  |
  | المكتب / القسم | select | Input |  |
  | اختر أدوار سير العمل... | select | Select |  |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | أدوار سير العمل (BOQ) | label-only/associated control | label |  |
  | الوحدة التابع لها | label-only/associated control | label |  |
  | أرقام الهواتف | label-only/associated control | label |  |
- Buttons detected:
  - } iconPosition="end"> العودة للخلف
  - remove(index)} > حذف
  - append()}> اضافة رقم
  - اضافة
  - navigate("/users")} className="p-2 hover:bg-gray-100 rounded-full transition-colors" >
  - handleSave(user)} icon={} > حفظ
  - openUnitsModal(subAction) } className="text-primary-600 hover:underline text-sm" > تعديل الوحدات
  - openUnitsModal(actionBase) } className="text-primary-600 hover:underline text-sm" > تعديل الوحدات
  - حفظ الصلاحيات
  - remove(index)} >
  - append()} > + إضافة رقم
  - تعديل المستخدم
  - handelDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" >
  - } onClick= // ← لازم .mutate() disabled= // ← loading state >
  - navigate("/users/create")} icon={}> اضافة مستخدم

### صفحة الموظف

- Sidebar id: `publishing-office-employee`
- Sidebar path: `/publishing-office/employee`
- Section: منظومة الإدارة
- Parent: مكتب النشر
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### تسجيل خطابات الضمان

- Sidebar id: `guarantee-letters-register`
- Sidebar path: `/guarantee-letters/register`
- Section: منظومة الإدارة
- Parent: مكتب الحسابات
- Related reachable routes:
  - `/guarantee-letters/register` -> RegisterGuaranteeLettersPage (src/components/pages/GuaranteeLetters/RegisterGuaranteeLettersPage.jsx)
- Scanned files: `src/components/pages/GuaranteeLetters/RegisterGuaranteeLettersPage.jsx`, `src/components/pages/GuaranteeLetters/ClaimsTrackingPage.jsx`, `src/components/pages/GuaranteeLetters/GuaranteeLettersHome.jsx`, `src/components/pages/GuaranteeLetters/GuaranteeModuleHeader.jsx`, `src/components/pages/GuaranteeLetters/GuaranteeReportsPage.jsx`
- Tabs detected:
  - خطاب ضمان نهائي
  - خطاب ضمان ابتدائي
  - خطاب ضمان دفعة مقدمة
  - تقارير عامة
  - تقارير المشروع
  - تقارير الشركات والمستخلصات
  - قوالب التقارير
  - مشروعات متاحة
  - شركات مرتبطة
  - عوامل نشطة
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر مصدر البيانات (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input |  |
  | نوع المشروع | text | Input |  |
  | قيمة المشروع | text | Input |  |
  | الشركة | text | Input |  |
  | مدة التنفيذ | text | Input |  |
  | وصف المشروع | text | Input |  |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | input | {newRowData.discountItem} |
  | (بدون تسمية ظاهرة) | text | input | {newRowData.itemDescription} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | رقم خطاب الضمان | text | Input |  |
  | تاريخ خطاب الضمان | date | Input |  |
  | تاريخ انتهاء الخطاب | date | Input |  |
  | تاريخ التجديد | date | Input |  |
  | قيمة خطاب الضمان | number | Input |  |
  | نوع الخطاب | select | AppSelect | {{ label: guaranteeType \|\| "اختر النوع", value: guaranteeType} |
  | البنك | select | AppSelect | {bankName ? { label: bankName, value: bankName} |
  | الجهة المستفيدة | select | AppSelect | {entity ? { label: entity, value: entity} |
  | ملاحظات | text | Input |  |
  | isFinished | checkbox | input | isFinished |
  | فترة التجديد من | date | Input |  |
  | الي | date | Input |  |
  | عدد الخطابات | number | Input |  |
  | اختر مصدر البيانات (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input | {summary.projectCode \|\| ""} |
  | الكود المكون | text | Input | {composedCode} |
  | وصف المشروع | text | Input | {summary.projectDescription \|\| ""} |
  | الشركة | text | Input | {summary.companyName \|\| ""} |
  | القيمة الراسية | text | Input | {summary.projectValue \|\| ""} |
  | مدة المشروع | text | Input | {summary.projectDuration \|\| ""} |
  | تاريخ البث المالي | text | Input | {financialDecisionDate} |
  | الفرع المسئول | text | Input | {summary.branchName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {data.certificateNumber} |
  | (بدون تسمية ظاهرة) | date | input | {data.archiveReceiptDate ? data.archiveReceiptDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | date | input | {data.fulfillmentFollowupDate ? data.fulfillmentFollowupDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | text | input | {data.certificateType} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | text | input | {data.code2} |
  | (بدون تسمية ظاهرة) | date | input | {data.certificateDate ? data.certificateDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | number | input | {data.certificateValue} |
  | (بدون تسمية ظاهرة) | number | input | {data.amountDue} |
  | (بدون تسمية ظاهرة) | date | input | {data.exitDate ? data.exitDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | text | input | {data.fulfillmentNotes} |
  | كود المشروع الرئيسي | select | AppSelect | {selectedProject} |
  | اسم المشروع | text | Input |  |
  | كود الشركة | select | AppSelect | {selectedCompany} |
  | اسم الشركة | text | Input |  |
  | الموظف | select | AppSelect | {selectedEmployee} |
  | تاريخ التقرير | date | Input |  |
  | التاريخ من | date | Input |  |
  | التاريخ إلى | date | Input |  |
- Buttons detected:
  - setIsAdding(true)} variant="primary" size="sm" disabled= > إضافة بند خصم
  - deleteItem(index)} className="rounded-lg border border-red-100 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:border-red-200 hover:bg-red-100" > حذف
  - حفظ
  - } className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50">إلغاء
  - handleActionButtonClick(btn)} >
  - حفظ التعديلات
  - حفظ البيانات الأساسية
  - window.print()} variant="secondary">طباعة التقرير
  - إضافة مستخلص جديد
  - saveRow(index)} className=>حفظ
  - cancelEdit(index)} className=>إلغاء
  - startEditRow(claim, index)} className=>تعديل
  - متابعة دخول وخروج المستخلصات - TR001_CLAIMF
  - التقارير
  - تسجيل خطابات الضمان - TR001GRNT_F
  - فرع التموين
  - تفريغ الحقول
  - إدارة المتابعة
  - handlePrint(title)} className= >

### متابعة خروج و دخول المستخلصات

- Sidebar id: `guarantee-letters-claims-tracking`
- Sidebar path: `/guarantee-letters/claims-tracking`
- Section: منظومة الإدارة
- Parent: مكتب الحسابات
- Related reachable routes:
  - `/guarantee-letters/claims-tracking` -> ClaimsTrackingPage (src/components/pages/GuaranteeLetters/ClaimsTrackingPage.jsx)
- Scanned files: `src/components/pages/GuaranteeLetters/ClaimsTrackingPage.jsx`, `src/components/pages/GuaranteeLetters/GuaranteeLettersHome.jsx`, `src/components/pages/GuaranteeLetters/GuaranteeModuleHeader.jsx`, `src/components/pages/GuaranteeLetters/GuaranteeReportsPage.jsx`, `src/components/pages/GuaranteeLetters/RegisterGuaranteeLettersPage.jsx`
- Tabs detected:
  - تقارير عامة
  - تقارير المشروع
  - تقارير الشركات والمستخلصات
  - قوالب التقارير
  - مشروعات متاحة
  - شركات مرتبطة
  - عوامل نشطة
  - خطاب ضمان نهائي
  - خطاب ضمان ابتدائي
  - خطاب ضمان دفعة مقدمة
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر مصدر البيانات (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input | {summary.projectCode \|\| ""} |
  | الكود المكون | text | Input | {composedCode} |
  | وصف المشروع | text | Input | {summary.projectDescription \|\| ""} |
  | الشركة | text | Input | {summary.companyName \|\| ""} |
  | القيمة الراسية | text | Input | {summary.projectValue \|\| ""} |
  | مدة المشروع | text | Input | {summary.projectDuration \|\| ""} |
  | تاريخ البث المالي | text | Input | {financialDecisionDate} |
  | الفرع المسئول | text | Input | {summary.branchName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {data.certificateNumber} |
  | (بدون تسمية ظاهرة) | date | input | {data.archiveReceiptDate ? data.archiveReceiptDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | date | input | {data.fulfillmentFollowupDate ? data.fulfillmentFollowupDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | text | input | {data.certificateType} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | text | input | {data.code2} |
  | (بدون تسمية ظاهرة) | date | input | {data.certificateDate ? data.certificateDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | number | input | {data.certificateValue} |
  | (بدون تسمية ظاهرة) | number | input | {data.amountDue} |
  | (بدون تسمية ظاهرة) | date | input | {data.exitDate ? data.exitDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | text | input | {data.fulfillmentNotes} |
  | كود المشروع الرئيسي | select | AppSelect | {selectedProject} |
  | اسم المشروع | text | Input |  |
  | كود الشركة | select | AppSelect | {selectedCompany} |
  | اسم الشركة | text | Input |  |
  | الموظف | select | AppSelect | {selectedEmployee} |
  | تاريخ التقرير | date | Input |  |
  | التاريخ من | date | Input |  |
  | التاريخ إلى | date | Input |  |
  | اختر مصدر البيانات (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input |  |
  | نوع المشروع | text | Input |  |
  | قيمة المشروع | text | Input |  |
  | الشركة | text | Input |  |
  | مدة التنفيذ | text | Input |  |
  | وصف المشروع | text | Input |  |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | input | {newRowData.discountItem} |
  | (بدون تسمية ظاهرة) | text | input | {newRowData.itemDescription} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | رقم خطاب الضمان | text | Input |  |
  | تاريخ خطاب الضمان | date | Input |  |
  | تاريخ انتهاء الخطاب | date | Input |  |
  | تاريخ التجديد | date | Input |  |
  | قيمة خطاب الضمان | number | Input |  |
  | نوع الخطاب | select | AppSelect | {{ label: guaranteeType \|\| "اختر النوع", value: guaranteeType} |
  | البنك | select | AppSelect | {bankName ? { label: bankName, value: bankName} |
  | الجهة المستفيدة | select | AppSelect | {entity ? { label: entity, value: entity} |
  | ملاحظات | text | Input |  |
  | isFinished | checkbox | input | isFinished |
  | فترة التجديد من | date | Input |  |
  | الي | date | Input |  |
  | عدد الخطابات | number | Input |  |
- Buttons detected:
  - حفظ البيانات الأساسية
  - window.print()} variant="secondary">طباعة التقرير
  - إضافة مستخلص جديد
  - saveRow(index)} className=>حفظ
  - cancelEdit(index)} className=>إلغاء
  - startEditRow(claim, index)} className=>تعديل
  - متابعة دخول وخروج المستخلصات - TR001_CLAIMF
  - التقارير
  - تسجيل خطابات الضمان - TR001GRNT_F
  - فرع التموين
  - تفريغ الحقول
  - إدارة المتابعة
  - handlePrint(title)} className= >
  - setIsAdding(true)} variant="primary" size="sm" disabled= > إضافة بند خصم
  - deleteItem(index)} className="rounded-lg border border-red-100 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:border-red-200 hover:bg-red-100" > حذف
  - حفظ
  - } className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50">إلغاء
  - handleActionButtonClick(btn)} >
  - حفظ التعديلات

### التقارير

- Sidebar id: `guarantee-letters-reports`
- Sidebar path: `/guarantee-letters/reports`
- Section: منظومة الإدارة
- Parent: مكتب الحسابات
- Related reachable routes:
  - `/guarantee-letters/reports` -> GuaranteeReportsPage (src/components/pages/GuaranteeLetters/GuaranteeReportsPage.jsx)
- Scanned files: `src/components/pages/GuaranteeLetters/GuaranteeReportsPage.jsx`, `src/components/pages/GuaranteeLetters/ClaimsTrackingPage.jsx`, `src/components/pages/GuaranteeLetters/GuaranteeLettersHome.jsx`, `src/components/pages/GuaranteeLetters/GuaranteeModuleHeader.jsx`, `src/components/pages/GuaranteeLetters/RegisterGuaranteeLettersPage.jsx`
- Tabs detected:
  - تقارير عامة
  - تقارير المشروع
  - تقارير الشركات والمستخلصات
  - قوالب التقارير
  - مشروعات متاحة
  - شركات مرتبطة
  - عوامل نشطة
  - خطاب ضمان نهائي
  - خطاب ضمان ابتدائي
  - خطاب ضمان دفعة مقدمة
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | كود المشروع الرئيسي | select | AppSelect | {selectedProject} |
  | اسم المشروع | text | Input |  |
  | كود الشركة | select | AppSelect | {selectedCompany} |
  | اسم الشركة | text | Input |  |
  | الموظف | select | AppSelect | {selectedEmployee} |
  | تاريخ التقرير | date | Input |  |
  | التاريخ من | date | Input |  |
  | التاريخ إلى | date | Input |  |
  | اختر مصدر البيانات (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input | {summary.projectCode \|\| ""} |
  | الكود المكون | text | Input | {composedCode} |
  | وصف المشروع | text | Input | {summary.projectDescription \|\| ""} |
  | الشركة | text | Input | {summary.companyName \|\| ""} |
  | القيمة الراسية | text | Input | {summary.projectValue \|\| ""} |
  | مدة المشروع | text | Input | {summary.projectDuration \|\| ""} |
  | تاريخ البث المالي | text | Input | {financialDecisionDate} |
  | الفرع المسئول | text | Input | {summary.branchName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {data.certificateNumber} |
  | (بدون تسمية ظاهرة) | date | input | {data.archiveReceiptDate ? data.archiveReceiptDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | date | input | {data.fulfillmentFollowupDate ? data.fulfillmentFollowupDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | text | input | {data.certificateType} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | text | input | {data.code2} |
  | (بدون تسمية ظاهرة) | date | input | {data.certificateDate ? data.certificateDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | number | input | {data.certificateValue} |
  | (بدون تسمية ظاهرة) | number | input | {data.amountDue} |
  | (بدون تسمية ظاهرة) | date | input | {data.exitDate ? data.exitDate.split('T')[0] : ""} |
  | (بدون تسمية ظاهرة) | text | input | {data.fulfillmentNotes} |
  | اختر مصدر البيانات (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input |  |
  | نوع المشروع | text | Input |  |
  | قيمة المشروع | text | Input |  |
  | الشركة | text | Input |  |
  | مدة التنفيذ | text | Input |  |
  | وصف المشروع | text | Input |  |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | input | {newRowData.discountItem} |
  | (بدون تسمية ظاهرة) | text | input | {newRowData.itemDescription} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | رقم خطاب الضمان | text | Input |  |
  | تاريخ خطاب الضمان | date | Input |  |
  | تاريخ انتهاء الخطاب | date | Input |  |
  | تاريخ التجديد | date | Input |  |
  | قيمة خطاب الضمان | number | Input |  |
  | نوع الخطاب | select | AppSelect | {{ label: guaranteeType \|\| "اختر النوع", value: guaranteeType} |
  | البنك | select | AppSelect | {bankName ? { label: bankName, value: bankName} |
  | الجهة المستفيدة | select | AppSelect | {entity ? { label: entity, value: entity} |
  | ملاحظات | text | Input |  |
  | isFinished | checkbox | input | isFinished |
  | فترة التجديد من | date | Input |  |
  | الي | date | Input |  |
  | عدد الخطابات | number | Input |  |
- Buttons detected:
  - تفريغ الحقول
  - إدارة المتابعة
  - handlePrint(title)} className= >
  - حفظ البيانات الأساسية
  - window.print()} variant="secondary">طباعة التقرير
  - إضافة مستخلص جديد
  - saveRow(index)} className=>حفظ
  - cancelEdit(index)} className=>إلغاء
  - startEditRow(claim, index)} className=>تعديل
  - متابعة دخول وخروج المستخلصات - TR001_CLAIMF
  - التقارير
  - تسجيل خطابات الضمان - TR001GRNT_F
  - فرع التموين
  - setIsAdding(true)} variant="primary" size="sm" disabled= > إضافة بند خصم
  - deleteItem(index)} className="rounded-lg border border-red-100 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:border-red-200 hover:bg-red-100" > حذف
  - حفظ
  - } className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50">إلغاء
  - handleActionButtonClick(btn)} >
  - حفظ التعديلات

### صفحة المدير

- Sidebar id: `accounting-office-manager`
- Sidebar path: `/accounting-office/manager`
- Section: منظومة الإدارة
- Parent: مكتب الحسابات
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### صفحة الموظف

- Sidebar id: `accounting-office-employee`
- Sidebar path: `/accounting-office/employee`
- Section: منظومة الإدارة
- Parent: مكتب الحسابات
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### بيانات المشروع

- Sidebar id: `procurement-projects-data`
- Sidebar path: `/procurement-office/projects-details`
- Section: منظومة الإدارة
- Parent: مكتب المشتريات
- Related reachable routes:
  - `/procurement-office/projects-details` -> ProjectsDetails (src/components/pages/PublishingOffice/ProjectsDetails.jsx)
- Scanned files: `src/components/pages/PublishingOffice/ProjectsDetails.jsx`, `src/components/pages/PublishingOffice/PublishingProjects.jsx`, `src/components/pages/PublishingOffice/SharedSourcePanel.jsx`, `src/components/pages/PublishingOffice/useEntitySearch.js`
- Tabs detected:
  - المشروع
  - شروط المشروع
  - ترشيح الشركات
  - اصناف الشركات
  - طباعة المذكرات
  - عادي
  - استثماري
  - ذاتي
  - خدمي
  - العقد
  - المقايسة
  - المشتريات
  - المستخلصات والسلف
  - بيانات المصدر
  - العقود
  - المقايسات
  - أوامر التوريد
  - طلبات التدبير
  - المشاريع
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المصدر (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedEntityOption} |
  | كود المشروع / المصدر | text | Input |  |
  | كود نوع المشروع | select | AppSelect |  |
  | العام المالي | text | Input |  |
  | اسم المشروع | text | Input |  |
  | تاريخ ورود الكارت | date | Input |  |
  | تاريخ الاصدار | date | Input |  |
  | اسلوب النشر والتعاقد | text | Input |  |
  | تاريخ البداية الفعلي | date | Input |  |
  | تاريخ النهاية الفعلي | date | Input |  |
  | الجهة الطالبة | select | AppSelect | {watch("requestingEntity") ? { value: watch("requestingEntity"), label: watch("requestingEntityName") \|\| (typeof watch("requestingEntity") === "string" ? watch("requestingEntity") : "...")} |
  | التكلفة التقديرية | text | Input |  |
  | نسبة العلاوة | text | Input |  |
  | رقم المذكرة الفرع المالي | text | Input |  |
  | تاريخ النشر | date | Input |  |
  | تاريخ الفتح الفعلي | date | Input |  |
  | تاريخ البت المالي | date | Input |  |
  | الموظف المسؤول | select | AppSelect |  |
  | الجهة المستفيدة | select | AppSelect | {watch("beneficiaryEntity") ? { value: watch("beneficiaryEntity"), label: watch("beneficiaryEntityName") \|\| (typeof watch("beneficiaryEntity") === "string" ? watch("beneficiaryEntity") : "...")} |
  | المشروع الرئيسي | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | text | input | {row.publicationTypeCode \|\| row.conditionTypeCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.conditionTypeMethod \|\| row.conditionTypeName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| row.serialCode \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.conditionDescription \|\| row.conditionDesc \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.valueOrOrder \|\| row.valueOrder \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.publicationTypeCode \|\| row.conditionTypeCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.conditionTypeMethod \|\| row.conditionTypeName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| row.serialCode \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.conditionDescription \|\| row.conditionDesc \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.valueOrOrder \|\| row.valueOrder \|\| ""} |
  | اسم الشركة / رقم السجل / كود الموافقة الأمنية | select | AppSelect | {selectedCompanyOption} |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.itemDescription \|\| row.description \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.code \|\| row.itemCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.unit \|\| row.itemUnit \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input | {row.quantity \|\| 0} |
  | (بدون تسمية ظاهرة) | number | input | {row.value \|\| row.price \|\| 0} |
  | البحث | text | Input | {searchInput} |
  | مشروع رئيسي | select | AppSelect | {selectedMainProject} |
  | العقد | select | AppSelect | {selectedContract} |
  | المقايسة | select | AppSelect | {selectedBoq} |
  | المشتريات | select | AppSelect | {selectedProcurement} |
  | المستخلصات والسلف | select | AppSelect | {selectedExtractAdvance} |
  | جهة الإسناد | select | AppSelect | {selectedOwnerEntity} |
  | ملاحظات | text | Input | {notes} |
- Buttons detected:
  - setActiveTab(tab.id)} >
  - handleDynamicPrint("طباعة تقرير اللجان")} disabled=>
  - حفظ بيانات المشروع
  - pubConditionsInputRef.current?.click()} disabled=>استيراد
  - إضافة شرط
  - handleImportStaticTemplate("publication")} disabled=>إدراج نموذجي
  - onExportConditions("publication")}>تصدير
  - handleDynamicPrint("طباعة العقد")} disabled=>طباعة العقد
  - handleDynamicPrint("طباعة العقد المبدائي \\ بدون")} disabled=>طباعة العقد المبدائي
  - memoConditionsInputRef.current?.click()} disabled=>استيراد
  - handleImportStaticTemplate("memo")} disabled=>إدراج نموذجي
  - onExportConditions("memo")}>تصدير
  - handleDeleteCondition(i)} className=>حذف
  - handleDeleteMemoCondition(i)} className=>حذف
  - handleSaveProject(watch())} variant="primary">حفظ كافة الشروط
  - ]); setSelectedCompanyOption(null); }}>إضافة شركة مرشحة
  - setNominatedCompanies(prev => prev.filter((_, idx) => idx !== i))}>حذف
  - handleSaveProject(watch())} variant="primary">حفظ الشركات المرشحة
  - fileInputRef.current?.click()} disabled=>
  - }>تحميل نموذج الملف
  - إدراج نموذجي
  - إضافة صنف جديد
  - handleDeleteWorkItem(i)} className=>حذف
  - handleSaveProject(watch())} variant="primary">حفظ أصناف الشركات
  - handleDynamicPrint(btn)} disabled= className="min-h-14 justify-start rounded-2xl border border-slate-200 bg-white text-right text-slate-700 shadow-sm hover:border-primary-200 hover:text-primary-700">
  - بحث
  - مسح
  - handleViewDetails(publication.projectCode)} > عرض التفاصيل
  - حفظ بيانات المصدر
  - createOwnerEntityMutation.mutate(`جهة إسناد $`)} disabled=>إضافة جهة إسناد

### محضر اجراءات الفتح و البت الفني

- Sidebar id: `Purchases-Project-Procedures`
- Sidebar path: `/procurement-office/project-procedures`
- Section: منظومة الإدارة
- Parent: مكتب المشتريات
- Related reachable routes:
  - `/procurement-office/project-procedures` -> PurchasesProjectProcedures (src/components/pages/PurchasesProjectProcedures/PurchasesProjectProcedures.jsx)
- Scanned files: `src/components/pages/PurchasesProjectProcedures/PurchasesProjectProcedures.jsx`
- Tabs detected:
  - عروض الشركات
  - اجراءات الفتح الفني
  - اجراءات البت الفني
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر مصدر البيانات (مشروع مشتريات) | select | AppSelect | {selectedProjectOption} |
  | كود المشروع | text | Input | {selectedProject.projectCode \|\| "-"} |
  | اسم المشروع | text | Input | {selectedProject.projectName \|\| "-"} |
  | الجهة الطالبة | text | Input | {selectedProject.requestingEntityName \|\| "-"} |
  | أسلوب النشر والتعاقد | text | Input | {selectedProject.procurementMethod \|\| "-"} |
  | التكلفة التقديرية | text | Input | {selectedProject.estimatedCost \|\| "-"} |
  | العام المالي | text | Input | {selectedProject.fiscalYear \|\| "-"} |
  | رقم المذكرة الفرع المالي | text | Input | {selectedProject.financialMemorandumNumber \|\| selectedProject.memoNumberFinanceBranch \|\| "-"} |
  | تاريخ النشر | text | Input | {formatMyDate( selectedProject.publicationDate \|\| selectedProject.publishDate, ) \|\| "-"} |
  | تاريخ الفتح الفعلي | text | Input | {formatMyDate(selectedProject.actualOpeningDate) \|\| "-"} |
  | نوع اللجنة | text | Input | {procedures.committeeType \|\| ""} |
  | بيان اللجنة | text | Input | {procedures.committeeData \|\| ""} |
  | اليوم | text | Input | {procedures.day \|\| ""} |
  | التاريخ | date | Input | {procedures.date ? formatMyDate(procedures.date) : ""} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {newOffer.company ? { label: newOffer.company, value: newOffer.companyCode \|\| newOffer.company,} |
  | (بدون تسمية ظاهرة) | text | Input | {newOffer.serialOrder} |
  | (بدون تسمية ظاهرة) | date | Input | {newOffer.offerDate ? new Date(newOffer.offerDate) .toISOString() .slice(0, 10) : ""} |
  | (بدون تسمية ظاهرة) | text | Input | {newOffer.offerNumber} |
  | (بدون تسمية ظاهرة) | text | Input | {newOffer.offerType} |
  | (بدون تسمية ظاهرة) | date | Input | {newOffer.endDate ? new Date(newOffer.endDate) .toISOString() .slice(0, 10) : ""} |
  | (بدون تسمية ظاهرة) | text | Input | {newOffer.additionalConditions} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {offer.company ? { label: offer.company, value: offer.companyCode \|\| offer.company,} |
  | (بدون تسمية ظاهرة) | text | Input | {offer.serialOrder} |
  | (بدون تسمية ظاهرة) | date | Input | {offer.offerDate ? new Date(offer.offerDate) .toISOString() .slice(0, 10) : ""} |
  | (بدون تسمية ظاهرة) | text | Input | {offer.offerNumber} |
  | (بدون تسمية ظاهرة) | text | Input | {offer.offerType} |
  | (بدون تسمية ظاهرة) | date | Input | {offer.endDate ? new Date(offer.endDate) .toISOString() .slice(0, 10) : ""} |
  | (بدون تسمية ظاهرة) | text | Input | {offer.additionalConditions} |
  | (بدون تسمية ظاهرة) | text | Input | {newOfferItem.itemNumber} |
  | (بدون تسمية ظاهرة) | text | Input | {newOfferItem.itemCode} |
  | (بدون تسمية ظاهرة) | text | Input | {newOfferItem.itemName} |
  | (بدون تسمية ظاهرة) | text | Input | {newOfferItem.unit} |
  | (بدون تسمية ظاهرة) | number | Input | {newOfferItem.quantity} |
  | (بدون تسمية ظاهرة) | text | Input | {newOfferItem.specifications} |
  | (بدون تسمية ظاهرة) | text | Input | {item.itemNumber} |
  | (بدون تسمية ظاهرة) | text | Input | {item.itemCode} |
  | (بدون تسمية ظاهرة) | text | Input | {item.itemName} |
  | (بدون تسمية ظاهرة) | text | Input | {item.unit} |
  | (بدون تسمية ظاهرة) | number | Input | {item.quantity} |
  | (بدون تسمية ظاهرة) | text | Input | {item.specifications} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechOpenMember.rank} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechOpenMember.name} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechOpenMember.position} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | Input | {m.rank} |
  | (بدون تسمية ظاهرة) | text | Input | {m.name} |
  | (بدون تسمية ظاهرة) | text | Input | {m.position} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | Input | {newTechOpenOffer.serial} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechOpenOffer.code} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {newTechOpenOffer.company ? { label: newTechOpenOffer.company, value: newTechOpenOffer.code \|\| newTechOpenOffer.company,} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechOpenOffer.offerType} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechOpenOffer.initialInsurance} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechOpenOffer.securityApproval} |
  | (بدون تسمية ظاهرة) | date | Input | {newTechOpenOffer.approvalDate ? formatMyDate( newTechOpenOffer.approvalDate, ) : ""} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechOpenOffer.documentCount} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechOpenOffer.documentType} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | Input | {o.serial} |
  | (بدون تسمية ظاهرة) | text | Input | {o.code} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {o.company ? { label: o.company, value: o.code \|\| o.company,} |
  | (بدون تسمية ظاهرة) | text | Input | {o.offerType} |
  | (بدون تسمية ظاهرة) | text | Input | {o.initialInsurance} |
  | (بدون تسمية ظاهرة) | text | Input | {o.securityApproval} |
  | (بدون تسمية ظاهرة) | date | Input | {o.approvalDate ? formatMyDate(o.approvalDate) : ""} |
  | (بدون تسمية ظاهرة) | text | Input | {o.documentCount} |
  | (بدون تسمية ظاهرة) | text | Input | {o.documentType} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | Input | {newTechDecMember.rank} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechDecMember.name} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechDecMember.position} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | Input | {m.rank} |
  | (بدون تسمية ظاهرة) | text | Input | {m.name} |
  | (بدون تسمية ظاهرة) | text | Input | {m.position} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | Input | {newTechDecCompany.companyCode} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {newTechDecCompany.companyName ? { label: newTechDecCompany.companyName, value: newTechDecCompany.companyCode \|\| newTechDecCompany.companyName,} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechDecCompany.offerType} |
  | (بدون تسمية ظاهرة) | select | select | {newTechDecCompany.committeeDecision} |
  | (بدون تسمية ظاهرة) | date | Input | {newTechDecCompany.decisionDate} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechDecCompany.decisionReason} |
  | (بدون تسمية ظاهرة) | text | Input | {c.companyCode} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {c.companyName ? { label: c.companyName, value: c.companyCode \|\| c.companyName,} |
  | (بدون تسمية ظاهرة) | text | Input | {c.offerType} |
  | (بدون تسمية ظاهرة) | select | select | {c.committeeDecision} |
  | (بدون تسمية ظاهرة) | date | Input | {c.decisionDate ? formatMyDate(c.decisionDate) : ""} |
  | (بدون تسمية ظاهرة) | text | Input | {c.decisionReason \|\| c.decision} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechDecItem.itemName} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechDecItem.companyItemName} |
  | (بدون تسمية ظاهرة) | select | select | {newTechDecItem.committeeDecision} |
  | (بدون تسمية ظاهرة) | text | Input | {newTechDecItem.reason} |
  | (بدون تسمية ظاهرة) | text | Input | {item.itemName} |
  | (بدون تسمية ظاهرة) | text | Input | {item.companyItemName} |
  | (بدون تسمية ظاهرة) | select | select | {item.committeeDecision} |
  | (بدون تسمية ظاهرة) | text | Input | {item.reason} |
- Buttons detected:
  - setActiveTab(t.id)} className=`} >
  - جلب الشركات المرشحة
  - ); }} > + إضافة عرض يدوي
  - )); setIsAddingOffer(false); }} className= > حفظ
  - setIsAddingOffer(false)} className= > إلغاء
  - setEditingOfferIndex(-1)} className= > حفظ
  - setEditingOfferIndex(-1)} className= > إلغاء
  - setEditingOfferIndex(idx)} className= > تعديل
  - handleModalDelete("offer", idx) } className= > حذف
  - alert( "بيان عرض الشركة من الاصناف - جارِ التنفيذ", ) } > بيان عرض الشركة من الاصناف
  - ); }} > + إضافة صنف للعرض
  - ; return ; }); setIsAddingOfferItem(false); }} className= > حفظ
  - setIsAddingOfferItem(false) } className= > إلغاء
  - setEditingOfferItemIndex(-1) } className= > حفظ
  - setEditingOfferItemIndex(-1) } className= > إلغاء
  - alert( "بيان عرض الشركات من الصنف لهذا البند", ) } className= title="بيان عرض الشركات من الصنف" > عرض
  - setEditingOfferItemIndex(iidx) } className= > تعديل
  - handleOfferItemDelete(iidx) } className= > حذف
  - handleDynamicPrint(model)} >
  - ), ), }, })); toast.success( "تم نسخ أعضاء اللجنة من تسجيل بيان المشروع", ); } else }} > نسخ من تسجيل بيان المشروع
  - ); }} > + إضافة عضو للجنة
  - , })); setIsAddingTechOpenMember(false); }} className= > حفظ
  - setIsAddingTechOpenMember(false) } className= > إلغاء
  - setEditingTechOpenMemberIndex( -1, ) } className= > حفظ
  - setEditingTechOpenMemberIndex( -1, ) } className= > إلغاء
  - setEditingTechOpenMemberIndex( idx, ) } className= > تعديل
  - handleModalDelete( "techOpenMember", idx, ) } className= > حذف
  - ); }} > + إضافة تفاصيل عرض
  - , })); setIsAddingTechOpenOffer(false); }} className= > حفظ
  - setIsAddingTechOpenOffer(false) } className= > إلغاء
  - setEditingTechOpenOfferIndex(-1) } className= > حفظ
  - setEditingTechOpenOfferIndex(-1) } className= > إلغاء
  - setEditingTechOpenOfferIndex(idx) } className= > تعديل
  - handleModalDelete( "techOpenOffer", idx, ) } className= > حذف
  - )), }, })); toast.success( "تم نسخ أعضاء اللجنة من تسجيل بيان المشروع", ); } else }} > نسخ من تسجيل بيان المشروع
  - , })); setIsAddingTechDecMember(false); }} className= > حفظ
  - setIsAddingTechDecMember(false) } className= > إلغاء
  - setEditingTechDecMemberIndex(-1) } className= > حفظ
  - setEditingTechDecMemberIndex(-1) } className= > إلغاء
  - setEditingTechDecMemberIndex( idx, ) } className= > تعديل
  - handleModalDelete( "techDecMember", idx, ) } className= > حذف
  - )), }, })); toast.success("تم جلب الشركات المرشحة"); } else }} > جلب الشركات المرشحة للبت
  - ); }} > + إضافة قرار لشركة
  - , })); setIsAddingTechDecCompany(false); }} className= > حفظ
  - setIsAddingTechDecCompany(false) } className= > إلغاء
  - setEditingTechDecCompanyIndex(-1) } className= > حفظ
  - setEditingTechDecCompanyIndex(-1) } className= > إلغاء
  - setEditingTechDecCompanyIndex(idx) } className= > تعديل
  - handleModalDelete( "techDecCompany", idx, ) } className= > حذف
  - ); }} > + إضافة صنف للقرار
  - ; return , }; }); setIsAddingTechDecItem(false); }} className= > حفظ
  - setIsAddingTechDecItem(false) } className= > إلغاء
  - setEditingTechDecItemIndex(-1) } className= > حفظ
  - setEditingTechDecItemIndex(-1) } className= > إلغاء
  - setEditingTechDecItemIndex(iidx) } className= > تعديل
  - handleTechDecItemDelete(iidx) } className= > حذف

### محضر اجراءات الفتح والبت المالي

- Sidebar id: `Purchases-Financial-Procedures`
- Sidebar path: `/procurement-office/financial-procedures`
- Section: منظومة الإدارة
- Parent: مكتب المشتريات
- Related reachable routes:
  - `/procurement-office/financial-procedures` -> PurchasesFinancialProcedures (src/components/pages/PurchasesFinancialProcedures/PurchasesFinancialProcedures.jsx)
- Scanned files: `src/components/pages/PurchasesFinancialProcedures/PurchasesFinancialProcedures.jsx`
- Tabs detected:
  - عروض الشركات
  - اجراءات الفتح المالي
  - اجراءات البت المالي
  - أمر التوريد
  - ملاحظات نموذج 19
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر مصدر البيانات (مشروع مشتريات) | select | AppSelect | {selectedProjectOption} |
  | الجهة الطالبة | select | AppSelect | {selectedProject.requestingEntity ? { value: selectedProject.requestingEntity, label: selectedProject.requestingEntityName \|\| (typeof selectedProject.requestingEntity === "string" ? selectedProject.requestingEntity : "...")} |
  | العام المالي | text | Input | {selectedProject.fiscalYear \|\| ""} |
  | أسلوب النشر والتعاقد | text | Input | {selectedProject.publicationAndContractMethod \|\| ""} |
  | تاريخ النشر | date | Input | {formatMyDate(selectedProject.publicationDate) \|\| ""} |
  | تاريخ الفتح الفعلي | date | Input | {formatMyDate(selectedProject.actualOpeningDate) \|\| ""} |
  | التكلفة التقديرية | text | Input | {selectedProject.estimatedCost?.value \|\| selectedProject.estimatedCost \|\| selectedProject.value \|\| ""} |
  | رقم المذكرة الفرع المالي | text | Input | {selectedProject.memoNumberFinanceBranch \|\| ""} |
  | كود الفرع المنفذ | text | Input | {selectedProject.executingBranchCode \|\| ""} |
  | اسم الفرع المنفذ | text | Input | {selectedProject.executingBranchName \|\| ""} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {newOffer.company ? { label: newOffer.company, value: newOffer.companyCode \|\| newOffer.company} |
  | (بدون تسمية ظاهرة) | text | Input | {newOffer.serialOrder} |
  | (بدون تسمية ظاهرة) | date | Input | {newOffer.offerDate} |
  | (بدون تسمية ظاهرة) | text | Input | {newOffer.offerNumber} |
  | (بدون تسمية ظاهرة) | text | Input | {newOffer.securityApprovalNumber} |
  | (بدون تسمية ظاهرة) | text | Input | {newOffer.offerType} |
  | (بدون تسمية ظاهرة) | date | Input | {newOffer.endDate} |
  | (بدون تسمية ظاهرة) | text | Input | {newOffer.additionalConditions} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {offer.company ? { label: offer.company, value: offer.companyCode \|\| offer.company} |
  | (بدون تسمية ظاهرة) | text | Input | {offer.serialOrder} |
  | (بدون تسمية ظاهرة) | date | Input | {formatMyDate(offer.offerDate)} |
  | (بدون تسمية ظاهرة) | text | Input | {offer.offerNumber} |
  | (بدون تسمية ظاهرة) | text | Input | {offer.securityApprovalNumber} |
  | (بدون تسمية ظاهرة) | text | Input | {offer.offerType} |
  | (بدون تسمية ظاهرة) | date | Input | {formatMyDate(offer.endDate)} |
  | (بدون تسمية ظاهرة) | text | Input | {offer.additionalConditions} |
  | (بدون تسمية ظاهرة) | text | Input | {newOfferItem.itemCode} |
  | (بدون تسمية ظاهرة) | text | Input | {newOfferItem.itemName} |
  | (بدون تسمية ظاهرة) | text | Input | {newOfferItem.unit} |
  | (بدون تسمية ظاهرة) | number | Input | {newOfferItem.quantity} |
  | (بدون تسمية ظاهرة) | number | Input | {newOfferItem.estimatedPrice} |
  | (بدون تسمية ظاهرة) | number | Input | {newOfferItem.unitPrice} |
  | (بدون تسمية ظاهرة) | number | Input | {newOfferItem.discount} |
  | (بدون تسمية ظاهرة) | number | Input | {newOfferItem.total} |
  | (بدون تسمية ظاهرة) | text | Input | {item.itemCode} |
  | (بدون تسمية ظاهرة) | text | Input | {item.itemName} |
  | (بدون تسمية ظاهرة) | text | Input | {item.unit} |
  | (بدون تسمية ظاهرة) | number | Input | {item.quantity} |
  | (بدون تسمية ظاهرة) | number | Input | {item.estimatedPrice} |
  | (بدون تسمية ظاهرة) | number | Input | {item.unitPrice} |
  | (بدون تسمية ظاهرة) | number | Input | {item.discount} |
  | (بدون تسمية ظاهرة) | number | Input | {item.total} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinOpenMember.rank} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinOpenMember.name} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinOpenMember.position} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | Input | {m.rank} |
  | (بدون تسمية ظاهرة) | text | Input | {m.name} |
  | (بدون تسمية ظاهرة) | text | Input | {m.position} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | Input | {newFinOpenExtra.companyCode} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinOpenExtra.serial} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {newFinOpenExtra.company ? { label: newFinOpenExtra.company, value: newFinOpenExtra.companyCode \|\| newFinOpenExtra.company} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinOpenExtra.offerType} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinOpenExtra.financialPapers} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinOpenExtra.initialInsurance} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinOpenExtra.financialOfferValue} |
  | (بدون تسمية ظاهرة) | text | Input | {ext.companyCode} |
  | (بدون تسمية ظاهرة) | text | Input | {ext.serial} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {ext.company ? { label: ext.company, value: ext.companyCode \|\| ext.company} |
  | (بدون تسمية ظاهرة) | text | Input | {ext.offerType} |
  | (بدون تسمية ظاهرة) | text | Input | {ext.financialPapers} |
  | (بدون تسمية ظاهرة) | text | Input | {ext.initialInsurance} |
  | (بدون تسمية ظاهرة) | text | Input | {ext.financialOfferValue} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecMember.rank} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecMember.name} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | Input | {m.rank} |
  | (بدون تسمية ظاهرة) | text | Input | {m.name} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecMain.companyCode} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecMain.serial} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {newFinDecMain.companyName ? { label: newFinDecMain.companyName, value: newFinDecMain.companyCode \|\| newFinDecMain.companyName} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecMain.offerType} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecMain.itemNumbers} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecMain.financialValue} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecMain.financialReview} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecMain.discount} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecMain.valueAfterDiscount} |
  | (بدون تسمية ظاهرة) | select | select | {newFinDecMain.excluded} |
  | (بدون تسمية ظاهرة) | text | Input | {md.companyCode} |
  | (بدون تسمية ظاهرة) | text | Input | {md.serial} |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {md.companyName ? { label: md.companyName, value: md.companyCode \|\| md.companyName} |
  | (بدون تسمية ظاهرة) | text | Input | {md.offerType} |
  | (بدون تسمية ظاهرة) | text | Input | {md.itemNumbers} |
  | (بدون تسمية ظاهرة) | text | Input | {md.financialValue} |
  | (بدون تسمية ظاهرة) | text | Input | {md.financialReview} |
  | (بدون تسمية ظاهرة) | text | Input | {md.discount} |
  | (بدون تسمية ظاهرة) | text | Input | {md.valueAfterDiscount} |
  | (بدون تسمية ظاهرة) | select | select | {md.excluded} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecItem.itemCode} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecItem.itemNumber} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecItem.itemName} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecItem.unit} |
  | (بدون تسمية ظاهرة) | number | Input | {newFinDecItem.quantity} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecItem.estimatedPrice} |
  | (بدون تسمية ظاهرة) | number | Input | {newFinDecItem.companyPrice} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecItem.discount} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecItem.priceAfterDiscount} |
  | (بدون تسمية ظاهرة) | number | Input | {newFinDecItem.total} |
  | (بدون تسمية ظاهرة) | text | Input | {newFinDecItem.decision} |
  | (بدون تسمية ظاهرة) | text | Input | {item.itemCode} |
  | (بدون تسمية ظاهرة) | text | Input | {item.itemNumber} |
  | (بدون تسمية ظاهرة) | text | Input | {item.itemName} |
  | (بدون تسمية ظاهرة) | text | Input | {item.unit} |
  | (بدون تسمية ظاهرة) | number | Input | {item.quantity} |
  | (بدون تسمية ظاهرة) | text | Input | {item.estimatedPrice} |
  | (بدون تسمية ظاهرة) | number | Input | {item.companyPrice} |
  | (بدون تسمية ظاهرة) | text | Input | {item.discount} |
  | (بدون تسمية ظاهرة) | text | Input | {item.priceAfterDiscount} |
  | (بدون تسمية ظاهرة) | text | Input | {item.total} |
  | (بدون تسمية ظاهرة) | text | Input | {item.decision} |
  | ١ | text | Input | {procedures.purchaseOrder?.fields?.orderNumberPart1 \|\| ""} |
  | ٢ | text | Input | {procedures.purchaseOrder?.fields?.orderNumberPart2 \|\| ""} |
  | ٣ | text | Input | {procedures.purchaseOrder?.fields?.orderNumberPart3 \|\| ""} |
  | تاريخ الأمر | date | Input | orderDate |
  | (بدون تسمية ظاهرة) | select | CompanySelect | {procedures.purchaseOrder?.fields?.company ? { label: procedures.purchaseOrder.fields.company, value: procedures.purchaseOrder.fields.companyCode \|\| procedures.purchaseOrder.fields.company} |
  | الموضوع | text | Input | subject |
  | قيمة الأمر | text | Input | orderValue |
  | نسبة الخصم | text | Input | discountPercentage |
- Buttons detected:
  - حفظ جميع الإجراءات
  - setActiveTab(t.id)} className=`} >
  - مزامنة من الشركات المرشحة
  - ); }}> + إضافة عرض مالي
  - )); setIsAddingOffer(false); }} className="text-green-600">حفظ
  - setIsAddingOffer(false)} className="text-red-600">إلغاء
  - setEditingOfferIndex(-1)} className="text-green-600">حفظ
  - setEditingOfferIndex(idx)} className="text-blue-600">تعديل
  - ); if(selectedOfferIndex === idx) setSelectedOfferIndex(-1); } }} className="text-red-600">حذف
  - ); }}> + إضافة صنف مالي
  - ; setProcedures(); setIsAddingOfferItem(false); }} className="text-green-600">حفظ
  - setIsAddingOfferItem(false)} className="text-red-600">إلغاء
  - setEditingOfferItemIndex(-1)} className="text-green-600">حفظ
  - setEditingOfferItemIndex(-1)} className="text-red-600">إلغاء
  - setEditingOfferItemIndex(iidx)} className="text-blue-600">تعديل
  - ); } }} className="text-red-600">حذف
  - handleDynamicPrint(label)} disabled= className="bg-[#005bb7] hover:bg-[#004a96] text-white text-xs py-3 justify-center shadow-md leading-tight" >
  - const newList = regMembers.map(m => ()); setProcedures(prev => ( })); toast.success("تم نسخ الأعضاء من المشروع"); }}> نسخ من تسجيل بيان المشروع
  - ); }}>+ إضافة عضو
  - })); setIsAddingFinOpenMember(false); }} className="text-green-600">حفظ
  - setIsAddingFinOpenMember(false)} className="text-red-600">إلغاء
  - setEditingFinOpenMemberIndex(-1)} className="text-green-600">حفظ
  - setEditingFinOpenMemberIndex(idx)} className="text-blue-600">تعديل
  - }); } }} className="text-red-600">حذف
  - مزامنة الشركات المرشحة
  - ); }}>+ إضافة تفاصيل المالي
  - })); setIsAddingFinOpenExtra(false); }} className="text-green-600">حفظ
  - setIsAddingFinOpenExtra(false)} className="text-red-600">إلغاء
  - setEditingFinOpenExtraIndex(-1)} className="text-green-600">حفظ
  - setEditingFinOpenExtraIndex(idx)} className="text-blue-600">تعديل
  - })); setIsAddingFinDecMember(false); }} className="text-green-600">حفظ
  - setIsAddingFinDecMember(false)} className="text-red-600">إلغاء
  - setEditingFinDecMemberIndex(-1)} className="text-green-600">حفظ
  - setEditingFinDecMemberIndex(idx)} className="text-blue-600">تعديل
  - ); }}>+ إضافة قرار لشركة
  - })); setIsAddingFinDecMain(false); }} className="text-green-600">حفظ
  - setIsAddingFinDecMain(false)} className="text-red-600">إلغاء
  - setEditingFinDecMainIndex(-1)} className="text-green-600">حفظ
  - setEditingFinDecMainIndex(idx)} className="text-blue-600">تعديل
  - ); }}> + إضافة بند مالي للقرار
  - }); setIsAddingFinDecItem(false); }} className="text-green-600">حفظ
  - setIsAddingFinDecItem(false)} className="text-red-600">إلغاء
  - setEditingFinDecItemIndex(-1)} className="text-green-600">حفظ
  - setEditingFinDecItemIndex(iidx)} className="text-blue-600">تعديل
  - ]; setProcedures( }); }}> + إضافة بند للأمر
  - }); }} className="text-red-600">حذف
  - ]; setProcedures( }); }}> + إضافة ارتباط مالي
  - إلغاء
  - onSave(formData)}>حفظ

### صفحة المدير

- Sidebar id: `procurement-office-manager`
- Sidebar path: `/procurement-office/manager`
- Section: منظومة الإدارة
- Parent: مكتب المشتريات
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### صفحة الموظف

- Sidebar id: `procurement-office-employee`
- Sidebar path: `/procurement-office/employee`
- Section: منظومة الإدارة
- Parent: مكتب المشتريات
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### بيانات المشروع

- Sidebar id: `contracts-projects-data`
- Sidebar path: `/contracts-office/projects-data`
- Section: منظومة الإدارة
- Parent: مكتب العقود
- Related reachable routes:
  - `/contracts-office/projects-data` -> ProjectsData (src/components/pages/PublishingOffice/ProjectsData)
- Scanned files: `src/components/pages/PublishingOffice/ProjectsData`, `src/components/pages/PublishingOffice/ProjectsDetails.jsx`, `src/components/pages/PublishingOffice/PublishingProjects.jsx`, `src/components/pages/PublishingOffice/SharedSourcePanel.jsx`, `src/components/pages/PublishingOffice/useEntitySearch.js`
- Tabs detected:
  - المشروع
  - شروط المشروع
  - ترشيح الشركات
  - اصناف الشركات
  - طباعة المذكرات
  - عادي
  - استثماري
  - ذاتي
  - خدمي
  - العقد
  - المقايسة
  - المشتريات
  - المستخلصات والسلف
  - بيانات المصدر
  - العقود
  - المقايسات
  - أوامر التوريد
  - طلبات التدبير
  - المشاريع
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المصدر (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedEntityOption} |
  | كود المشروع / المصدر | text | Input |  |
  | كود نوع المشروع | select | AppSelect |  |
  | العام المالي | text | Input |  |
  | اسم المشروع | text | Input |  |
  | تاريخ ورود الكارت | date | Input |  |
  | تاريخ الاصدار | date | Input |  |
  | اسلوب النشر والتعاقد | text | Input |  |
  | تاريخ البداية الفعلي | date | Input |  |
  | تاريخ النهاية الفعلي | date | Input |  |
  | الجهة الطالبة | select | AppSelect | {watch("requestingEntity") ? { value: watch("requestingEntity"), label: watch("requestingEntityName") \|\| (typeof watch("requestingEntity") === "string" ? watch("requestingEntity") : "...")} |
  | التكلفة التقديرية | text | Input |  |
  | نسبة العلاوة | text | Input |  |
  | رقم المذكرة الفرع المالي | text | Input |  |
  | تاريخ النشر | date | Input |  |
  | تاريخ الفتح الفعلي | date | Input |  |
  | تاريخ البت المالي | date | Input |  |
  | الموظف المسؤول | select | AppSelect |  |
  | الجهة المستفيدة | select | AppSelect | {watch("beneficiaryEntity") ? { value: watch("beneficiaryEntity"), label: watch("beneficiaryEntityName") \|\| (typeof watch("beneficiaryEntity") === "string" ? watch("beneficiaryEntity") : "...")} |
  | المشروع الرئيسي | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | text | input | {row.publicationTypeCode \|\| row.conditionTypeCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.conditionTypeMethod \|\| row.conditionTypeName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| row.serialCode \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.conditionDescription \|\| row.conditionDesc \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.valueOrOrder \|\| row.valueOrder \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.publicationTypeCode \|\| row.conditionTypeCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.conditionTypeMethod \|\| row.conditionTypeName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| row.serialCode \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.conditionDescription \|\| row.conditionDesc \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.valueOrOrder \|\| row.valueOrder \|\| ""} |
  | اسم الشركة / رقم السجل / كود الموافقة الأمنية | select | AppSelect | {selectedCompanyOption} |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.itemDescription \|\| row.description \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.code \|\| row.itemCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.unit \|\| row.itemUnit \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input | {row.quantity \|\| 0} |
  | (بدون تسمية ظاهرة) | number | input | {row.value \|\| row.price \|\| 0} |
  | البحث | text | Input | {searchInput} |
  | مشروع رئيسي | select | AppSelect | {selectedMainProject} |
  | العقد | select | AppSelect | {selectedContract} |
  | المقايسة | select | AppSelect | {selectedBoq} |
  | المشتريات | select | AppSelect | {selectedProcurement} |
  | المستخلصات والسلف | select | AppSelect | {selectedExtractAdvance} |
  | جهة الإسناد | select | AppSelect | {selectedOwnerEntity} |
  | ملاحظات | text | Input | {notes} |
- Buttons detected:
  - setActiveTab(tab.id)} >
  - handleDynamicPrint("طباعة تقرير اللجان")} disabled=>
  - حفظ بيانات المشروع
  - pubConditionsInputRef.current?.click()} disabled=>استيراد
  - إضافة شرط
  - handleImportStaticTemplate("publication")} disabled=>إدراج نموذجي
  - onExportConditions("publication")}>تصدير
  - handleDynamicPrint("طباعة العقد")} disabled=>طباعة العقد
  - handleDynamicPrint("طباعة العقد المبدائي \\ بدون")} disabled=>طباعة العقد المبدائي
  - memoConditionsInputRef.current?.click()} disabled=>استيراد
  - handleImportStaticTemplate("memo")} disabled=>إدراج نموذجي
  - onExportConditions("memo")}>تصدير
  - handleDeleteCondition(i)} className=>حذف
  - handleDeleteMemoCondition(i)} className=>حذف
  - handleSaveProject(watch())} variant="primary">حفظ كافة الشروط
  - ]); setSelectedCompanyOption(null); }}>إضافة شركة مرشحة
  - setNominatedCompanies(prev => prev.filter((_, idx) => idx !== i))}>حذف
  - handleSaveProject(watch())} variant="primary">حفظ الشركات المرشحة
  - fileInputRef.current?.click()} disabled=>
  - }>تحميل نموذج الملف
  - إدراج نموذجي
  - إضافة صنف جديد
  - handleDeleteWorkItem(i)} className=>حذف
  - handleSaveProject(watch())} variant="primary">حفظ أصناف الشركات
  - handleDynamicPrint(btn)} disabled= className="min-h-14 justify-start rounded-2xl border border-slate-200 bg-white text-right text-slate-700 shadow-sm hover:border-primary-200 hover:text-primary-700">
  - بحث
  - مسح
  - handleViewDetails(publication.projectCode)} > عرض التفاصيل
  - حفظ بيانات المصدر
  - createOwnerEntityMutation.mutate(`جهة إسناد $`)} disabled=>إضافة جهة إسناد

### استكمال بيانات المشروع

- Sidebar id: `contracts-projects-details`
- Sidebar path: `/contracts-office/projects-details`
- Section: منظومة الإدارة
- Parent: مكتب العقود
- Related reachable routes:
  - `/contracts-office/projects-details` -> ProjectsDetails (src/components/pages/PublishingOffice/ProjectsDetails.jsx)
- Scanned files: `src/components/pages/PublishingOffice/ProjectsDetails.jsx`, `src/components/pages/PublishingOffice/PublishingProjects.jsx`, `src/components/pages/PublishingOffice/SharedSourcePanel.jsx`, `src/components/pages/PublishingOffice/useEntitySearch.js`
- Tabs detected:
  - المشروع
  - شروط المشروع
  - ترشيح الشركات
  - اصناف الشركات
  - طباعة المذكرات
  - عادي
  - استثماري
  - ذاتي
  - خدمي
  - العقد
  - المقايسة
  - المشتريات
  - المستخلصات والسلف
  - بيانات المصدر
  - العقود
  - المقايسات
  - أوامر التوريد
  - طلبات التدبير
  - المشاريع
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المصدر (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedEntityOption} |
  | كود المشروع / المصدر | text | Input |  |
  | كود نوع المشروع | select | AppSelect |  |
  | العام المالي | text | Input |  |
  | اسم المشروع | text | Input |  |
  | تاريخ ورود الكارت | date | Input |  |
  | تاريخ الاصدار | date | Input |  |
  | اسلوب النشر والتعاقد | text | Input |  |
  | تاريخ البداية الفعلي | date | Input |  |
  | تاريخ النهاية الفعلي | date | Input |  |
  | الجهة الطالبة | select | AppSelect | {watch("requestingEntity") ? { value: watch("requestingEntity"), label: watch("requestingEntityName") \|\| (typeof watch("requestingEntity") === "string" ? watch("requestingEntity") : "...")} |
  | التكلفة التقديرية | text | Input |  |
  | نسبة العلاوة | text | Input |  |
  | رقم المذكرة الفرع المالي | text | Input |  |
  | تاريخ النشر | date | Input |  |
  | تاريخ الفتح الفعلي | date | Input |  |
  | تاريخ البت المالي | date | Input |  |
  | الموظف المسؤول | select | AppSelect |  |
  | الجهة المستفيدة | select | AppSelect | {watch("beneficiaryEntity") ? { value: watch("beneficiaryEntity"), label: watch("beneficiaryEntityName") \|\| (typeof watch("beneficiaryEntity") === "string" ? watch("beneficiaryEntity") : "...")} |
  | المشروع الرئيسي | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | text | input | {row.publicationTypeCode \|\| row.conditionTypeCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.conditionTypeMethod \|\| row.conditionTypeName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| row.serialCode \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.conditionDescription \|\| row.conditionDesc \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.valueOrOrder \|\| row.valueOrder \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.publicationTypeCode \|\| row.conditionTypeCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.conditionTypeMethod \|\| row.conditionTypeName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| row.serialCode \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.conditionDescription \|\| row.conditionDesc \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.valueOrOrder \|\| row.valueOrder \|\| ""} |
  | اسم الشركة / رقم السجل / كود الموافقة الأمنية | select | AppSelect | {selectedCompanyOption} |
  | (بدون تسمية ظاهرة) | file | input |  |
  | (بدون تسمية ظاهرة) | text | input | {row.serial \|\| ""} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {row.itemDescription \|\| row.description \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.code \|\| row.itemCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {row.unit \|\| row.itemUnit \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input | {row.quantity \|\| 0} |
  | (بدون تسمية ظاهرة) | number | input | {row.value \|\| row.price \|\| 0} |
  | البحث | text | Input | {searchInput} |
  | مشروع رئيسي | select | AppSelect | {selectedMainProject} |
  | العقد | select | AppSelect | {selectedContract} |
  | المقايسة | select | AppSelect | {selectedBoq} |
  | المشتريات | select | AppSelect | {selectedProcurement} |
  | المستخلصات والسلف | select | AppSelect | {selectedExtractAdvance} |
  | جهة الإسناد | select | AppSelect | {selectedOwnerEntity} |
  | ملاحظات | text | Input | {notes} |
- Buttons detected:
  - setActiveTab(tab.id)} >
  - handleDynamicPrint("طباعة تقرير اللجان")} disabled=>
  - حفظ بيانات المشروع
  - pubConditionsInputRef.current?.click()} disabled=>استيراد
  - إضافة شرط
  - handleImportStaticTemplate("publication")} disabled=>إدراج نموذجي
  - onExportConditions("publication")}>تصدير
  - handleDynamicPrint("طباعة العقد")} disabled=>طباعة العقد
  - handleDynamicPrint("طباعة العقد المبدائي \\ بدون")} disabled=>طباعة العقد المبدائي
  - memoConditionsInputRef.current?.click()} disabled=>استيراد
  - handleImportStaticTemplate("memo")} disabled=>إدراج نموذجي
  - onExportConditions("memo")}>تصدير
  - handleDeleteCondition(i)} className=>حذف
  - handleDeleteMemoCondition(i)} className=>حذف
  - handleSaveProject(watch())} variant="primary">حفظ كافة الشروط
  - ]); setSelectedCompanyOption(null); }}>إضافة شركة مرشحة
  - setNominatedCompanies(prev => prev.filter((_, idx) => idx !== i))}>حذف
  - handleSaveProject(watch())} variant="primary">حفظ الشركات المرشحة
  - fileInputRef.current?.click()} disabled=>
  - }>تحميل نموذج الملف
  - إدراج نموذجي
  - إضافة صنف جديد
  - handleDeleteWorkItem(i)} className=>حذف
  - handleSaveProject(watch())} variant="primary">حفظ أصناف الشركات
  - handleDynamicPrint(btn)} disabled= className="min-h-14 justify-start rounded-2xl border border-slate-200 bg-white text-right text-slate-700 shadow-sm hover:border-primary-200 hover:text-primary-700">
  - بحث
  - مسح
  - handleViewDetails(publication.projectCode)} > عرض التفاصيل
  - حفظ بيانات المصدر
  - createOwnerEntityMutation.mutate(`جهة إسناد $`)} disabled=>إضافة جهة إسناد

### الاجراءات

- Sidebar id: `contracts-procedures`
- Sidebar path: `/contracts-office/procedures`
- Section: منظومة الإدارة
- Parent: مكتب العقود
- Related reachable routes:
  - `/contracts-office/procedures` -> ProjectProcedures (src/components/pages/ProjectProcedures/ProjectProcedures.jsx)
- Scanned files: `src/components/pages/ProjectProcedures/ProjectProcedures.jsx`
- Tabs detected:
  - عروض الشركات
  - اجراءات الفتح الفني
  - اجراءات البت الفني
  - أعضاء الفتح
  - تفاصيل العروض
  - قرارات البت
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المصدر (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | كود المشروع | text | Input | {selectedProject.projectCode \|\| "-"} |
  | اسم المشروع | text | Input | {selectedProject.projectName \|\| "-"} |
  | الجهة الطالبة | select | AppSelect | {selectedProject.requestingEntity ? { value: selectedProject.requestingEntity?._id \|\| selectedProject.requestingEntity, label: selectedProject.requestingEntityName \|\| selectedProject.ownerEntity?.name \|\| "...",} |
  | التكلفة التقديرية | text | Input | {selectedProject.estimatedCost \|\| "-"} |
  | اسلوب النشر والتعاقد | text | Input | {selectedProject.publicationAndContractMethod \|\| "-"} |
  | نوع اللجنة | text | Input | {procedures.committeeType \|\| ""} |
  | بيان اللجنة | text | Input | {procedures.committeeData \|\| ""} |
  | اليوم | text | Input | {procedures.day \|\| ""} |
  | التاريخ | date | Input | {procedures.date ? formatMyDate(procedures.date) : ""} |
  | اسم الشركة | text | input | {tempOffer.companyName \|\| ""} |
  | الترتيب | text | input | {tempOffer.ranking \|\| ""} |
  | رقم العرض | text | input | {tempOffer.offerNumber \|\| ""} |
  | (بدون تسمية ظاهرة) | select | select | {tempOffer.offerType \|\| ""} |
  | (بدون تسمية ظاهرة) | date | input | {tempOffer.offerDate ? new Date(tempOffer.offerDate) .toISOString() .slice(0, 10) : ""} |
  | (بدون تسمية ظاهرة) | date | input | {tempOffer.offerEndDate ? new Date(tempOffer.offerEndDate) .toISOString() .slice(0, 10) : ""} |
  | الشروط الاضافية | text | input | {tempOffer.additionalConditions \|\| ""} |
  | الجهة الطالبة | select | AppSelect | {selectedProject.requestingEntity ? { value: selectedProject.requestingEntity?._id \|\| selectedProject.requestingEntity, label: selectedProject.requestingEntityName \|\| selectedProject.ownerEntity?.name \|\| "...",} |
  | اسلوب النشر والتعاقد | text | Input | {selectedProject.publicationAndContractMethod \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempTechMember.rank \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempTechMember.name \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempTechMember.position \|\| ""} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | input | {tempTechOffer.serial \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempTechOffer.code \|\| ""} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | select | {tempTechOffer.offerType \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempTechOffer.initialInsurance \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempTechOffer.securityApproval \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempTechOffer.numberOfPapers \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempTechOffer.paperType \|\| ""} |
  | (بدون تسمية ظاهرة) | date | input | {tempTechOffer.offerDate ? new Date(tempTechOffer.offerDate) .toISOString() .slice(0, 10) : ""} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | input | {tempTechDecMember.rank \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempTechDecMember.name \|\| ""} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | select | {tempTechDecCompany.offerType \|\| ""} |
  | (بدون تسمية ظاهرة) | select | select | {tempTechDecCompany.committeeDecision \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempTechDecCompany.decisionReason \|\| ""} |
  | (بدون تسمية ظاهرة) | date | input | {tempTechDecCompany.decisionDate ? new Date( tempTechDecCompany.decisionDate, ) .toISOString() .slice(0, 10) : ""} |
  | الصفة | text | Input | rank |
  | الاسم | text | Input | name |
  | الوظيفة | text | Input | position |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | المسلسل | text | Input | serial |
  | كود العرض | text | Input | code |
  | الشركة | text | Input | company |
  | نوع العرض | text | Input | offerType |
  | التأمين الابتدائي | text | Input | initialInsurance |
  | الموافقة الأمنية | text | Input | securityApproval |
  | عدد المستندات | number | Input | documentCount |
  | نوع المستندات | text | Input | documentType |
  | تاريخ العرض | date | Input | offerDate |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | الشركة | text | Input | companyName |
  | نوع العرض | text | Input | offerType |
  | committeeDecision | select | select | committeeDecision |
  | تاريخ القرار | date | Input | decisionDate |
  | القرار التفصيلي | text | Input | decision |
  | مستوفي الشروط | label-only/associated control | label |  |
  | قرار اللجنة | label-only/associated control | label |  |
- Buttons detected:
  - setActiveTab(t.id)} className=`} >
  - مزامنة الشركات المرشحة
  - + إضافة عرض
  - saveOffer(idx)} className="text-green-600 mx-1 font-bold" > حفظ
  - cancelOfferEdit(idx)} className="text-gray-600 mx-1" > إلغاء
  - startEditOffer(idx, offer)} className="text-blue-600 mx-1" > ✏️
  - handleOfferDelete(idx)} className="text-red-600 mx-1" > 🗑️
  - طباعة نموذج 6/أ
  - طباعة نموذج 6/ب
  - طباعة نموذج 6/ج
  - نموذج 6/ب 182
  - + إضافة عضو
  - saveTechMember(idx)} className="text-green-600 mx-1 font-bold" > حفظ
  - cancelTechMemberEdit(idx) } className="text-gray-600 mx-1" > إلغاء
  - startEditTechMember(idx, m) } className="text-xl hover:scale-110 transition-transform" title="تعديل" > ✏️
  - handleModalDelete( "techOpenMember", idx, ) } className="text-xl hover:scale-110 transition-transform" title="حذف" > 🗑️
  - + إضافة تفاصيل عرض
  - saveTechOffer(idx)} className="text-green-600 mx-1 font-bold" > حفظ
  - cancelTechOfferEdit(idx)} className="text-gray-600 mx-1" > إلغاء
  - startEditTechOffer(idx, o) } className="text-blue-600 mx-1" > ✏️
  - handleModalDelete( "techOpenOffer", idx, ) } className="text-red-600 mx-1" > 🗑️
  - طباعة نموذج 7
  - طباعة نموذج 8
  - طباعة نموذج 10/أ
  - طباعة نموذج 10/ب
  - طباعة نموذج 11/أ
  - saveTechDecMember(idx)} className="text-green-600 mx-1 font-bold" > حفظ
  - cancelTechDecMemberEdit(idx) } className="text-gray-600 mx-1" > إلغاء
  - startEditTechDecMember(idx, m) } className="text-blue-600 mx-1" > ✏️
  - handleModalDelete("techDecMember", idx) } className="text-red-600 mx-1" > 🗑️
  - + إضافة قرار لشركة
  - saveTechDecCompany(idx)} className="text-green-600 mx-1 font-bold" > حفظ
  - cancelTechDecCompanyEdit(idx) } className="text-gray-600 mx-1" > إلغاء
  - startEditTechDecCompany(idx, c) } className="text-blue-600 mx-1" > ✏️
  - handleModalDelete("techDecCompany", idx) } className="text-red-600 mx-1" > 🗑️
  - إلغاء
  - onSave(formData)}> حفظ

### تسجيل بيان المشروع

- Sidebar id: `contracts-financial-registration`
- Sidebar path: `/contracts-office/financial-registration`
- Section: منظومة الإدارة
- Parent: مكتب العقود
- Related reachable routes:
  - `/contracts-office/financial-registration` -> FinancialRegistration (src/components/pages/BillOfQuantities/FinancialRegistration.jsx)
- Scanned files: `src/components/pages/BillOfQuantities/FinancialRegistration.jsx`
- Tabs detected:
  - تطوير البنية التحتية
  - توريد معدات طبية
  - إنشاء محطة معالجة
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | text | input | {committeeEditData.company \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {committeeEditData.registerNumber \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {committeeEditData.registerName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {memberEditData.company \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {memberEditData.registerNumber \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {memberEditData.registerName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {memberEditData.securityCode \|\| ""} |
  | اختر المشروع | select | AppSelect | {selectedProjectOption} |
- Buttons detected:
  - 💾
  - ✖
  - startEditCommittee(row)} className="text-blue-600 mx-1">✏️
  - deleteCommittee(row.id)} className="text-red-600 mx-1">🗑️
  - startEditMember(row)} className="text-blue-600 mx-1">✏️
  - deleteMember(row.id)} className="text-red-600 mx-1">🗑️
  - قسم المشاريع
  - إدارة العقود
  - + إضافة

### شراء كراسات

- Sidebar id: `contracts-booklet-sales`
- Sidebar path: `/contracts-office/booklet-sales`
- Section: منظومة الإدارة
- Parent: مكتب العقود
- Related reachable routes:
  - `/contracts-office/booklet-sales` -> BookletSales (src/components/pages/BookletSales/BookletSales.jsx)
- Scanned files: `src/components/pages/BookletSales/BookletSales.jsx`
- Tabs detected:
  - -- اختر --
  - تحويل بنكي
  - شيك مصرفي
  - خطاب ضمان
  - نقدي
  - الشركات المرشحة
  - تم الشراء
  - طرق دفع مسجلة
  - نسبة الإنجاز
  - رقم المشروع
  - اسم المشروع
  - تكلفة المشروع
  - كود الفرع
  - اسم الفرع المنفذ
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المشروع (اسم المشروع / كود المشروع) | select | AppSelect | {selectedEntityOption} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | select | select | {row.paymentMethod \|\| ""} |
- Buttons detected:
  - حفظ التغييرات
  - alert(`تعديل البيان للشركة: $`)}> تعديل البيان
  - alert(`تعديل البيان للمشروع: $`)}>تعديل البيان
  - حفظ الشركات المرشحة

### الاجرائات المالية

- Sidebar id: `contracts-financial-procedures`
- Sidebar path: `/contracts-office/financial-actions`
- Section: منظومة الإدارة
- Parent: مكتب العقود
- Related reachable routes:
  - `/contracts-office/financial-actions` -> FinancialActions (src/components/pages/FinancialActions/FinancialActions.jsx)
- Scanned files: `src/components/pages/FinancialActions/FinancialActions.jsx`
- Tabs detected:
  - عروض الشركات
  - اجراءات الفتح المالي
  - اجراءات البت المالي
  - -- اختر نوع اللجنة --
  - لجنة فتح المظاريف المالية
  - لجنة البت المالي
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر مصدر البيانات (مشروع / مقايسة) | select | AppSelect | {selectedProjectOption} |
  | العام المالي | text | Input | {selectedProject?.fiscalYear \|\| ""} |
  | كود المشروع | text | Input | {selectedProject?.projectCode \|\| selectedProject?.code \|\| ""} |
  | اسم المشروع | text | Input | {selectedProject?.projectName \|\| selectedProject?.name \|\| ""} |
  | تكلفة المشروع | text | Input | {selectedProject?.estimatedCost ?? ""} |
  | كود الفرع | text | Input | {selectedProject?.branchCode \|\| ""} |
  | اسم الفرع المنفذ | text | Input | {selectedProject?.branchName \|\| ""} |
  | نوع اللجنة | select | Input | {selectedProject?.committeeType \|\| ""} |
  | التاريخ | date | Input | {selectedProject?.committeeDate \|\| ""} |
  | اليوم | text | Input | {selectedProject?.committeeDay \|\| ""} |
  | بيان اللجنة | text | Input | {selectedProject?.committeeStatement \|\| ""} |
  | اسم الشركة | text | input | {tempOffer.companyName \|\| ""} |
  | رقم العرض | text | input | {tempOffer.offerNumber \|\| ""} |
  | (بدون تسمية ظاهرة) | select | select | {tempOffer.offerType \|\| ""} |
  | (بدون تسمية ظاهرة) | date | input | {tempOffer.offerDate ? new Date(tempOffer.offerDate).toISOString().slice(0, 10) : ""} |
  | (بدون تسمية ظاهرة) | date | input | {tempOffer.offerEndDate ? new Date(tempOffer.offerEndDate).toISOString().slice(0, 10) : ""} |
  | الترتيب | text | input | {tempOffer.order \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempOfferItem.itemNumber \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input | {tempOfferItem.unitPrice \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input | {tempOfferItem.quantity \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempOfferItem.unit \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempOfferItem.itemName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempOfferItem.itemCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempOfferItem.itemNumber \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input | {tempOfferItem.unitPrice \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input | {tempOfferItem.quantity \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempOfferItem.unit \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempOfferItem.itemName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempOfferItem.itemCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempFinOpenMember.rank \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempFinOpenMember.name \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempFinOpenMember.position \|\| ""} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | input | {tempFinOpenMember.rank \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempFinOpenMember.name \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempFinOpenMember.position \|\| ""} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | اختر الشركة لإدخال التفاصيل | select | AppSelect |  |
  | كود الشركة | text | Input | {details.commercialRegister \|\| ""} |
  | الشركة | text | Input | {details.companyName \|\| ""} |
  | المسلسل | text | Input | {details.serial \|\| ""} |
  | عدد الاوراق المالية | text | Input | {details.papersCount \|\| ""} |
  | نوع العرض | text | Input | {details.offerType \|\| ""} |
  | التأمين الابتدائي | text | Input | {details.initialInsurance \|\| ""} |
  | قيمة العرض المالي | text | Input | {details.financialOfferValue \|\| ""} |
  | (بدون تسمية ظاهرة) | select | select | {details.percentageType \|\| "خصم"} |
  | النسبة % | text | Input | {details.percentage \|\| ""} |
  | قيمة النسبة | text | Input | {details.percentageValue \|\| ""} |
  | العرض بعد النسبة | text | Input | {details.valueAfterPercentage \|\| ""} |
  | نسبة الدفعة المقدمة % | text | Input | {details.downPaymentPercentage \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempFinDecMember.rank \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempFinDecMember.name \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempFinDecMember.position \|\| ""} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | (بدون تسمية ظاهرة) | text | input | {tempFinDecMember.rank \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempFinDecMember.name \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {tempFinDecMember.position \|\| ""} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | اختر الشركة لإدخال التفاصيل | select | AppSelect |  |
  | كود الشركة | text | Input | {details.commercialRegister \|\| ""} |
  | الشركة | text | Input | {details.companyName \|\| ""} |
  | الترتيب المبدئي | text | Input | {details.initialRanking \|\| ""} |
  | نوع العرض | text | Input | {details.offerType \|\| ""} |
  | نسبة قبل % | text | Input | {details.percentageBefore \|\| ""} |
  | القيمة المالية قبل المراجعة | text | Input | {details.valueBeforeReview \|\| ""} |
  | القيمة المالية بعد المراجعة الحسابية | text | Input | {details.valueAfterReview \|\| ""} |
  | الدفعة المقدمة % | text | Input | {details.downPaymentPercentage \|\| ""} |
  | فائدة البنك % | text | Input | {details.bankInterest \|\| ""} |
  | القيمة النهائية بعد النسبة قبل % | text | Input | {details.offerValueBeforePerc \|\| ""} |
  | قيمة الفائدة للدفعة المقدمة قبل | text | Input | {details.interestValueBefore \|\| ""} |
  | قيمة العطاء قبل | text | Input | {details.offerValueBefore \|\| ""} |
  | نسبة بعد % | text | Input | {details.percentageAfter \|\| ""} |
  | قيمة الفائدة للدفعة المقدمة بعد | text | Input | {details.interestValueAfter \|\| ""} |
  | قيمة العطاء النهائية | text | Input | {details.finalOfferValue \|\| ""} |
  | نوع النسبة | label-only/associated control | label |  |
- Buttons detected:
  - setActiveTab(t.id)} className=`} >
  - مزامنة الشركات المرشحة
  - إضافة عرض
  - saveOffer(idx)} className="text-green-600 mx-1 font-bold">حفظ
  - cancelOfferEdit(idx)} className="text-gray-600 mx-1">إلغاء
  - startEditOffer(idx, offer)} className="text-blue-600 mx-1">تعديل
  - handleOfferDelete(idx)} className="text-red-600 mx-1">حذف
  - + إضافة صنف للعرض
  - saveOfferItem(-1)} className="text-green-600 mx-1 font-bold">حفظ
  - إلغاء
  - saveOfferItem(iidx)} className="text-green-600 mx-1 font-bold">حفظ
  - startEditOfferItem(iidx, item)} className="text-blue-600 mx-1">تعديل
  - handleOfferItemDelete(iidx)} className="text-red-600 mx-1">حذف
  - setSelectedOfferIdx(-1)}>إغلاق البنود
  - toast.success("جاري الطباعة...")}> طباعة نموذج ١٢/أ
  - toast.success("جاري الطباعة...")}> طباعة نموذج ١٢/ب
  - toast.success("جاري المراجعة...")}> المراجعة الحسابية
  - toast.success("جاري الطباعة...")}> نموذج ١٢/ب ١٨٢
  - toast.success("جاري الطباعة...")}> نموذج ١٢/أ ١٨٢
  - إضافة عضو
  - saveFinOpenMember(idx)} className="text-green-600 mx-1 font-bold">حفظ
  - startEditFinOpenMember(idx, m)} className="text-blue-600 mx-1">تعديل
  - handleModalDelete("finOpenMember", idx)} className="text-red-600 mx-1">حذف
  - saveFinOpenMember(-1)} className="text-green-600 mx-1 font-bold">حفظ
  - toast.success("جاري تسجيل العرض المالي...")}> تسجيل العرض المالي
  - toast.success("جاري الطباعة...")}> طباعة نموذج ١٥/أ
  - toast.success("جاري الطباعة...")}> طباعة نموذج ١٣
  - toast.success("جاري الطباعة...")}> طباعة نموذج ١٥/ب
  - toast.success("جاري الطباعة...")}> نموذج ١٤
  - toast.success("جاري الطباعة...")}>٢/١٩
  - toast.success("جاري الطباعة...")}>١/١٩
  - toast.success("جاري الطباعة...")}>اخطار تنفيذ/خصم
  - toast.success("جاري الطباعة...")}>اخطار صيانة/خصم
  - toast.success("جاري الطباعة...")}>اخطار سيادة/بدون خصم
  - toast.success("جاري الطباعة...")}>اخطار تنفيذ/بدون خصم
  - toast.success("جاري الطباعة...")}> نموذج ١٥/ب ١٨٢
  - toast.success("جاري الطباعة...")}>١٨٢ - ١/١٩
  - saveFinDecMember(idx)} className="text-green-600 mx-1 font-bold">حفظ
  - startEditFinDecMember(idx, m)} className="text-blue-600 mx-1">تعديل
  - handleModalDelete("finDecMember", idx)} className="text-red-600 mx-1">حذف
  - saveFinDecMember(-1)} className="text-green-600 mx-1 font-bold">حفظ

### صفحة المدير

- Sidebar id: `contracts-office-manager`
- Sidebar path: `/contracts-office/manager`
- Section: منظومة الإدارة
- Parent: مكتب العقود
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### صفحة الموظف

- Sidebar id: `contracts-office-employee`
- Sidebar path: `/contracts-office/employee`
- Section: منظومة الإدارة
- Parent: مكتب العقود
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### تسجيل المخصص المالي

- Sidebar id: `budget-financial-deductions`
- Sidebar path: `/budget-office/financial-deductions`
- Section: منظومة الإدارة
- Parent: مكتب الميزانية
- Related reachable routes:
  - `/budget-office/financial-deductions` -> FinancialDeductions (src/components/pages/BudgetOffice/FinancialDeductions.jsx)
- Scanned files: `src/components/pages/BudgetOffice/FinancialDeductions.jsx`
- Tabs detected:
  - إنشائي
  - توريدات
  - خدمات
  - المقاول العام
  - شركة الكهرباء
  - جهاز المدينة
  - فرع التموين
  - الميزانية
  - البند الفرعي
  - الحرف
  - كود الموازنة
  - كود البند
  - كود الحرف
  - العام المالي
  - اجمالي الحرف
  - قيمة مخصص الميزانية
  - الجهة المستفيدة
  - الجهة المستفيدة (إضافي)
  - بند الخصم
  - قيمة المخصص
  - محول داخلي
  - محول خارجي
  - المتبقي من المخصص
  - جهة الورود
  - تاريخ ورود الارتباط
  - 2024
  - 2025
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المشروع (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | العام المالي | select | AppSelect | {watch('fiscalYear') ? { value: watch('fiscalYear'), label: watch('fiscalYear')} |
  | الميزانية | text | Input |  |
  | البند الفرعي | text | Input |  |
  | الحرف | text | Input |  |
  | الجهة المستفيدة | select | AppSelect | {watch('entity') ? { value: watch('entity'), label: watch('entityName') \|\| '...'} |
  | كود الموازنة | text | Input |  |
  | كود البند | text | Input |  |
  | كود الحرف | text | Input |  |
  | إجمالي الحرف | text | Input |  |
  | قيمة مخصص الميزانية | number | Input |  |
  | الجهة المستفيدة (إضافي) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | textarea | textarea |  |
  | قيمة المخصص | number | Input |  |
  | محول داخلي | number | Input |  |
  | محول خارجي | number | Input |  |
  | المتبقي من المخصص | number | Input |  |
  | جهة الورود | text | Input |  |
  | تاريخ ورود الارتباط | date | Input |  |
  | بند الخصم | label-only/associated control | label |  |
- Buttons detected:
  - ); reset({}); }} className="rounded-xl">إضافة مخصص جديد

### تسجيل الموقف المالي للمشروعات

- Sidebar id: `budget-financial-registration`
- Sidebar path: `/budget-office/financial-status`
- Section: منظومة الإدارة
- Parent: مكتب الميزانية
- Related reachable routes:
  - `/budget-office/financial-status` -> ProjectFinancialStatus (src/components/pages/ProjectFinancialStatus/ProjectFinancialStatus.jsx)
- Scanned files: `src/components/pages/ProjectFinancialStatus/ProjectFinancialStatus.jsx`
- Tabs detected:
  - البيانات الأساسية
  - رقم المشروع
  - نوع المشروع
  - العام المالي
  - وصف المشروع
  - تاريخ البداية
  - تاريخ النهاية
  - تاريخ ورود الكارت
  - تاريخ البت الفني
  - تاريخ البت المالي
  - الموقف المالي
  - التكلفة التقديرية
  - قيمة الارتباط
  - قيمة الصرف
  - الفرع المسؤول
  - اسم الموظف
  - الجهة المستفيدة
  - بيانات المتابعة
  - اسم الشركة
  - البوابة
  - تاريخ الفتح الفعلي
  - الموظف المسؤول
  - الحرف
  - بند الخصم
  - آخر موقف
  - ملاحظات
  - الكود
  - وصف الحدث
  - تاريخ الحدث
  - الجهة المسؤولة
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المشروع (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | {field.label} | text | Input | {formData[field.key]} |
  | (بدون تسمية ظاهرة) | text | input | {newEvent[field.key]} |
  | (بدون تسمية ظاهرة) | text | input | {field.type === "date" ? formatMyDate(ev[field.key]) : (ev[field.key] \|\| "")} |
- Buttons detected:
  - حفظ الموقف المالي
  - } disabled= > إضافة حدث
  - حفظ
  - setIsAddingEvent(false)} className=>إلغاء
  - setEditingEventIndex(-1)} className=>حفظ
  - setEditingEventIndex(-1)} className=>إلغاء
  - setEditingEventIndex(idx)} className=>تعديل
  - handleEventDelete(idx)} className=>حذف

### نموذج بيان التعاقد/الموازنة/الصرف

- Sidebar id: `contract-budget-statement-form`
- Sidebar path: `/budget-office/contract-budget-statement/form`
- Section: منظومة الإدارة
- Parent: مكتب الميزانية
- Related reachable routes:
  - `/budget-office/contract-budget-statement/form` -> ContractBudgetStatementFormPage (src/components/pages/BudgetOffice/ContractBudgetStatement/ContractBudgetStatementFormPage.jsx)
  - `/budget-office/contract-budget-statement/form/:statementId` -> ContractBudgetStatementFormPage (src/components/pages/BudgetOffice/ContractBudgetStatement/ContractBudgetStatementFormPage.jsx)
- Scanned files: `src/components/pages/BudgetOffice/ContractBudgetStatement/ContractBudgetStatementFormPage.jsx`, `src/components/pages/BudgetOffice/ContractBudgetStatement/index.jsx`, `src/components/pages/BudgetOffice/ContractBudgetStatement/tabs/ContractualDataTab.jsx`, `src/components/pages/BudgetOffice/ContractBudgetStatement/tabs/DisbursementDataTab.jsx`, `src/components/pages/BudgetOffice/ContractBudgetStatement/tabs/MaterialsDisbursementTab.jsx`, `src/components/pages/BudgetOffice/ContractBudgetStatement/tabs/ProjectDataTab.jsx`
- Tabs detected:
  - بيانات المشروع
  - بيانات تعاقدية
  - بيانات الصرف
  - صرف خامات
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | text | input | {disbursementEditData.notificationNumber \|\| ""} |
  | (بدون تسمية ظاهرة) | date | input | {disbursementEditData.disbursementDate \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {disbursementEditData.disbursedAmount \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {disbursementEditData.previousBalance \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {disbursementEditData.currentBalance \|\| ""} |
  | كود الشركة | text | input | {disbursementEditData.companyCode \|\| ""} |
  | اختر الشركة | select | AppSelect | {disbursementEditData.companyId ? { label: disbursementEditData.companyName, value: disbursementEditData.companyId} |
  | (بدون تسمية ظاهرة) | text | input | {disbursementEditData.paymentNumber \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {disbursementEditData.notes \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {materialEditData.code \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {materialEditData.description \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input | {materialEditData.quantity \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {materialEditData.unit \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {materialEditData.unitDesc \|\| ""} |
  | (بدون تسمية ظاهرة) | number | input | {materialEditData.unitPrice \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {materialEditData.total \|\| ""} |
  | اختر المشروع (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input |  |
  | اسم المشروع | text | Input |  |
  | العام المالي | text | Input |  |
  | كود نوع المشروع | text | Input |  |
  | تاريخ بداية المشروع | date | Input |  |
  | تاريخ نهاية المشروع | date | Input |  |
  | الاصناف / العقد | text | Input |  |
  | رقم المذكرة الفرع المالي | text | Input |  |
  | جهة التمويل | select | AppSelect | {watch("requestingEntity") ? { value: watch("requestingEntity"), label: watch("requestingEntityName") \|\| "جاري التحميل..."} |
  | الجهة المستفيدة | text | Input |  |
  | الفرع المسئول | text | Input |  |
  | المشروع الرئيسي | select | AppSelect |  |
  | كود الشركة | text | Input |  |
  | اسم الشركة | text | Input |  |
  | رقم المسلسل | text | Input |  |
  | رقم المشروع | text | Input |  |
  | وصف المشروع | text | Input |  |
  | العام المالي | text | Input |  |
  | الموازنة | text | Input |  |
  | البند | text | Input |  |
  | الصرف | text | Input |  |
  | بند الخصم | text | Input |  |
  | القيمة التعاقدية | text | Input |  |
  | كود الشركة | select | AppSelect | {watch("companyCode") ? { value: watch("companyCode"), label: watch("companyCode")} |
  | اسم الشركة | select | AppSelect | {watch("companyName") ? { value: watch("companyCode"), label: watch("companyName")} |
  | القيمة التقديرية | text | Input |  |
  | القيمة التعاقدية | text | Input |  |
  | السابق صرفة | text | Input |  |
  | المتبقي من الرصيد | text | Input |  |
  | اجمالي المنصرف | text | Input |  |
  | كود المشروع | text | Input | {contractCodeInput} |
  | العام المالي | text | Input | {financialYearInput} |
  | البحث | text | Input | {searchInput} |
  | رقم العقد | text | Input | {contractualData.contractNumber \|\| ""} |
  | تاريخ العقد | date | Input | {contractualData.contractDate ? new Date(contractualData.contractDate).toISOString().split('T')[0] : ""} |
  | اسم المقاول | text | Input | {contractualData.contractorName \|\| ""} |
  | كود المقاول | text | Input | {contractualData.contractorCode \|\| ""} |
  | قيمة العقد | text | Input | {contractualData.contractValue?.toLocaleString('ar-EG') \|\| ""} |
  | مدة العقد (بالأشهر) | text | Input | {contractualData.contractDuration \|\| ""} |
  | نسبة الدفعة المقدمة % | text | Input | {contractualData.advancePaymentPercentage \|\| ""} |
  | قيمة الدفعة المقدمة | text | Input | {contractualData.advancePaymentValue?.toLocaleString('ar-EG') \|\| ""} |
  | نوع الضمان | text | Input | {contractualData.guaranteeType \|\| ""} |
  | قيمة الضمان | text | Input | {contractualData.guaranteeValue?.toLocaleString('ar-EG') \|\| ""} |
  | نسبة الضمان % | text | Input | {contractualData.guaranteePercentage \|\| ""} |
  | شروط الدفع | text | Input | {contractualData.paymentTerms \|\| ""} |
  | بند الغرامة | text | Input | {contractualData.penaltyClause \|\| ""} |
  | ملاحظات | text | Input | {contractualData.notes \|\| ""} |
  | اسم الفرع | text | Input | {projectData.branchName \|\| ""} |
  | كود الفرع | text | Input | {projectData.branchCode \|\| ""} |
  | تكلفة المشروع | text | Input | {projectData.projectCost?.toLocaleString('ar-EG') \|\| ""} |
  | اسم المشروع | text | Input | {projectData.projectName \|\| ""} |
  | رقم المشروع | text | Input | {projectData.projectNumber \|\| ""} |
  | الفرع المنفذ | text | Input | {projectData.executingBranch \|\| ""} |
  | نوع المشروع | text | Input | {projectData.projectType \|\| ""} |
  | طريقة التعاقد | text | Input | {projectData.contractingMethod \|\| ""} |
  | تاريخ البدء | date | Input | {projectData.startDate ? new Date(projectData.startDate).toISOString().split('T')[0] : ""} |
  | تاريخ الانتهاء | date | Input | {projectData.endDate ? new Date(projectData.endDate).toISOString().split('T')[0] : ""} |
- Buttons detected:
  - حفظ
  - إلغاء
  - startEditDisbursement(row)} className="text-primary-700 font-medium mx-1">تعديل
  - deleteDisbursementRow(row.id)} className="text-rose-700 font-medium mx-1">حذف
  - startEditMaterial(row)} className="text-primary-700 font-medium mx-1">تعديل
  - deleteMaterialRow(row.id)} className="text-rose-700 font-medium mx-1">حذف
  - setActiveTab(tab.id)} >
  - handleContractButtonClick(btn)}>
  - طباعة الاخطار اجمالي
  - طباعة الاخطار الحالي
  - إضافة صف جديد
  - حفظ البيان
  - بحث
  - مسح
  - navigate("/budget-office/contract-budget-statement/form")} variant="primary"> + إضافة بيان جديد
  - row.id && navigate(`/budget-office/contract-budget-statement/form/$`)} disabled= > فتح الصفحة

### صفحة المدير

- Sidebar id: `budget-office-manager`
- Sidebar path: `/budget-office/manager`
- Section: منظومة الإدارة
- Parent: مكتب الميزانية
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### صفحة الموظف

- Sidebar id: `budget-office-employee`
- Sidebar path: `/budget-office/employee`
- Section: منظومة الإدارة
- Parent: مكتب الميزانية
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### متابعة التسويات

- Sidebar id: `supplies-settlements`
- Sidebar path: `/project-collection-followup/settlements`
- Section: منظومة الإدارة
- Parent: مكتب التوريدات
- Related reachable routes:
  - `/project-collection-followup/settlements` -> SettlementsFollowupPage (src/components/pages/ProjectCollectionFollowup/SettlementsFollowupPage.jsx)
- Scanned files: `src/components/pages/ProjectCollectionFollowup/SettlementsFollowupPage.jsx`, `src/components/pages/ProjectCollectionFollowup/MaintenanceReports.jsx`, `src/components/pages/ProjectCollectionFollowup/ModuleHeader.jsx`, `src/components/pages/ProjectCollectionFollowup/ProjectCollectionFollowupHome.jsx`, `src/components/pages/ProjectCollectionFollowup/ProjectStatusRegisterPage.jsx`, `src/components/pages/ProjectCollectionFollowup/ReportsPrintPage.jsx`, `src/components/pages/ProjectCollectionFollowup/SalesTaxFormPage.jsx`
- Tabs detected:
  - ٢٠٢٥/٢٠٢٤
  - ٢٠٢٦/٢٠٢٥
  - طباعة التقرير
  - طباعة المتأخرات من التسويات
  - أوامر التوريد لها تسوية
  - أوامر التوريد التي تم خروجها للهيئة
  - قيمة أمر التوريد
  - نسبة الضريبة
  - قيمة الضريبة
  - رقم الأمر/العقد
  - تاريخ الأمر/العقد
  - قيمة التقريب
  - قيمة جزء
  - تاريخ التعاقد
  - نسبة الدفعة المقدمة
  - قيمة الدفعة المقدمة
  - القيمة المحسوبة الإثبات
  - النسبة
  - الأرقام
  - القيمة المحسوبة الصناعة
  - النسبة (الصناعة)
  - الأرقام (الصناعة)
  - الشركة
  - عنوان الشركة
  - اسم المدير المسؤول
  - بيان السلفة
  - قيمة الضريبة (2)
  - رقم التسجيل بضريبة المبيعات
  - المأمورية التابعة لها
  - رقم الملف الضريبي
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المشروع | select | AppSelect | {selectedOrderOption} |
  | كود المشروع | text | Input |  |
  | الوصف | text | Input |  |
  | رقم أمر التوريد | text | Input |  |
  | تاريخ أمر التوريد | date | Input |  |
  | قيمة الأمر | number | Input |  |
  | نسبة الخصم (%) | number | Input |  |
  | قيمة الخصم | number | Input |  |
  | القيمة الفعلية | number | Input |  |
  | كود الشركة | text | Input |  |
  | اسم الشركة | text | Input |  |
  | (بدون تسمية ظاهرة) | date | input | {formatDateForInput(editFormData[f])} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.reviewerName \|\| ""} |
  | (بدون تسمية ظاهرة) | date | input | {formatDateForInput(editFormData.sendToAuthorityDate)} |
  | (بدون تسمية ظاهرة) | number | input | {editFormData.settlementValue \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.notes \|\| ""} |
  | كود المشروع | text | Input | {projectCodeInput} |
  | (بدون تسمية ظاهرة) | select | select | {fiscalYear} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.actionCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.description \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.eventDateTime \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.department \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.departmentCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.userName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.notes \|\| ""} |
  | -- اختر من القائمة -- | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input |  |
  | نوع المشروع | text | Input |  |
  | العام المالي | text | Input |  |
  | وصف المشروع | text | Input |  |
  | تاريخ البداية | date | Input |  |
  | تاريخ النهاية | date | Input |  |
  | تاريخ البت المالي | date | Input |  |
  | قيمة الصرف | text | Input |  |
  | قيمة الارتباط | text | Input |  |
  | التكلفة التقديرية | text | Input |  |
  | الفرع المسؤول | text | Input |  |
  | الجهة المستفيدة | text | Input |  |
  | المجموعة | text | Input |  |
  | مدخل إضافية للمشاريع | text | Input |  |
  | تسجيل جهة الشؤون المالية | text | Input |  |
  | المدقق | text | Input |  |
  | نسبة الحصص | text | Input |  |
  | آخر موقف | text | Input |  |
  | بلد الخصم | text | Input |  |
  | (بدون تسمية ظاهرة) | textarea | textarea |  |
  | كود الشركة / اسم الشركة | select | CompanySelect | {!!fieldState.error} |
  | الجهة المستفيدة | select | AppSelect | {!!fieldState.error} |
  | الموظف | select | AppSelect | {!!fieldState.error} |
  | الفرع | select | AppSelect | {!!fieldState.error} |
  | من تاريخ | date | Input | {watchedValues.fromDate} |
  | إلى تاريخ | date | Input | {watchedValues.toDate} |
  | اختر المشروع (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | (بدون تسمية ظاهرة) | text | input |  |
  | ملاحظات | label-only/associated control | label |  |
- Buttons detected:
  - حفظ التعديلات
  - إضافة سجل جديد
  - حفظ
  - ); }}>إلغاء
  - ); }}>تعديل
  - deleteRecord(record.id || record._id)}>حذف
  - قسم العقود
  - اجراثات التعاقد /قسم العقود
  - بحث
  - مسح
  - تأكيد ورود الامر
  - قسم النشر
  - متابعة التحصيل للمشروعات
  - تصدير البيانات
  - refetch()}>
  - إلغاء
  - startEdit(record)} className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100" title="تعديل">تعديل
  - deleteRecord(record.id)} className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50" title="حذف">حذف
  - handlePrint(button.label)} className= >
  - تفريغ الحقول
  - e.stopPropagation()}>تحميل البيان
  - حفظ البيانات

### متابعة التقارير

- Sidebar id: `supplies-reports`
- Sidebar path: `/project-collection-followup/reports`
- Section: منظومة الإدارة
- Parent: مكتب التوريدات
- Related reachable routes:
  - `/project-collection-followup/reports` -> ReportsPrintPage (src/components/pages/ProjectCollectionFollowup/ReportsPrintPage.jsx)
- Scanned files: `src/components/pages/ProjectCollectionFollowup/ReportsPrintPage.jsx`, `src/components/pages/ProjectCollectionFollowup/MaintenanceReports.jsx`, `src/components/pages/ProjectCollectionFollowup/ModuleHeader.jsx`, `src/components/pages/ProjectCollectionFollowup/ProjectCollectionFollowupHome.jsx`, `src/components/pages/ProjectCollectionFollowup/ProjectStatusRegisterPage.jsx`, `src/components/pages/ProjectCollectionFollowup/SalesTaxFormPage.jsx`, `src/components/pages/ProjectCollectionFollowup/SettlementsFollowupPage.jsx`
- Tabs detected:
  - طباعة التقرير
  - طباعة المتأخرات من التسويات
  - أوامر التوريد لها تسوية
  - أوامر التوريد التي تم خروجها للهيئة
  - ٢٠٢٥/٢٠٢٤
  - ٢٠٢٦/٢٠٢٥
  - قيمة أمر التوريد
  - نسبة الضريبة
  - قيمة الضريبة
  - رقم الأمر/العقد
  - تاريخ الأمر/العقد
  - قيمة التقريب
  - قيمة جزء
  - تاريخ التعاقد
  - نسبة الدفعة المقدمة
  - قيمة الدفعة المقدمة
  - القيمة المحسوبة الإثبات
  - النسبة
  - الأرقام
  - القيمة المحسوبة الصناعة
  - النسبة (الصناعة)
  - الأرقام (الصناعة)
  - الشركة
  - عنوان الشركة
  - اسم المدير المسؤول
  - بيان السلفة
  - قيمة الضريبة (2)
  - رقم التسجيل بضريبة المبيعات
  - المأمورية التابعة لها
  - رقم الملف الضريبي
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | كود الشركة / اسم الشركة | select | CompanySelect | {!!fieldState.error} |
  | الجهة المستفيدة | select | AppSelect | {!!fieldState.error} |
  | الموظف | select | AppSelect | {!!fieldState.error} |
  | الفرع | select | AppSelect | {!!fieldState.error} |
  | من تاريخ | date | Input | {watchedValues.fromDate} |
  | إلى تاريخ | date | Input | {watchedValues.toDate} |
  | كود المشروع | text | Input | {projectCodeInput} |
  | (بدون تسمية ظاهرة) | select | select | {fiscalYear} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.actionCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.description \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.eventDateTime \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.department \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.departmentCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.userName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.notes \|\| ""} |
  | -- اختر من القائمة -- | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input |  |
  | نوع المشروع | text | Input |  |
  | العام المالي | text | Input |  |
  | وصف المشروع | text | Input |  |
  | تاريخ البداية | date | Input |  |
  | تاريخ النهاية | date | Input |  |
  | تاريخ البت المالي | date | Input |  |
  | قيمة الصرف | text | Input |  |
  | قيمة الارتباط | text | Input |  |
  | التكلفة التقديرية | text | Input |  |
  | الفرع المسؤول | text | Input |  |
  | الجهة المستفيدة | text | Input |  |
  | المجموعة | text | Input |  |
  | مدخل إضافية للمشاريع | text | Input |  |
  | تسجيل جهة الشؤون المالية | text | Input |  |
  | المدقق | text | Input |  |
  | نسبة الحصص | text | Input |  |
  | آخر موقف | text | Input |  |
  | بلد الخصم | text | Input |  |
  | (بدون تسمية ظاهرة) | textarea | textarea |  |
  | اختر المشروع (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | (بدون تسمية ظاهرة) | text | input |  |
  | اختر المشروع | select | AppSelect | {selectedOrderOption} |
  | كود المشروع | text | Input |  |
  | الوصف | text | Input |  |
  | رقم أمر التوريد | text | Input |  |
  | تاريخ أمر التوريد | date | Input |  |
  | قيمة الأمر | number | Input |  |
  | نسبة الخصم (%) | number | Input |  |
  | قيمة الخصم | number | Input |  |
  | القيمة الفعلية | number | Input |  |
  | كود الشركة | text | Input |  |
  | اسم الشركة | text | Input |  |
  | (بدون تسمية ظاهرة) | date | input | {formatDateForInput(editFormData[f])} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.reviewerName \|\| ""} |
  | (بدون تسمية ظاهرة) | date | input | {formatDateForInput(editFormData.sendToAuthorityDate)} |
  | (بدون تسمية ظاهرة) | number | input | {editFormData.settlementValue \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.notes \|\| ""} |
  | ملاحظات | label-only/associated control | label |  |
- Buttons detected:
  - handlePrint(button.label)} className= >
  - تفريغ الحقول
  - قسم العقود
  - اجراثات التعاقد /قسم العقود
  - بحث
  - مسح
  - تأكيد ورود الامر
  - قسم النشر
  - متابعة التحصيل للمشروعات
  - تصدير البيانات
  - refetch()}>
  - حفظ
  - إلغاء
  - startEdit(record)} className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100" title="تعديل">تعديل
  - deleteRecord(record.id)} className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50" title="حذف">حذف
  - حفظ التعديلات
  - إضافة سجل جديد
  - e.stopPropagation()}>تحميل البيان
  - حفظ البيانات
  - ); }}>إلغاء
  - ); }}>تعديل
  - deleteRecord(record.id || record._id)}>حذف

### تسجيل الموقف المالي للمشروع

- Sidebar id: `supplies-project-status`
- Sidebar path: `/project-collection-followup/project-status`
- Section: منظومة الإدارة
- Parent: مكتب التوريدات
- Related reachable routes:
  - `/project-collection-followup/project-status` -> ProjectStatusRegisterPage (src/components/pages/ProjectCollectionFollowup/ProjectStatusRegisterPage.jsx)
  - `/project-collection-followup/project-status/:id` -> ProjectStatusRegisterPage (src/components/pages/ProjectCollectionFollowup/ProjectStatusRegisterPage.jsx)
- Scanned files: `src/components/pages/ProjectCollectionFollowup/ProjectStatusRegisterPage.jsx`, `src/components/pages/ProjectCollectionFollowup/MaintenanceReports.jsx`, `src/components/pages/ProjectCollectionFollowup/ModuleHeader.jsx`, `src/components/pages/ProjectCollectionFollowup/ProjectCollectionFollowupHome.jsx`, `src/components/pages/ProjectCollectionFollowup/ReportsPrintPage.jsx`, `src/components/pages/ProjectCollectionFollowup/SalesTaxFormPage.jsx`, `src/components/pages/ProjectCollectionFollowup/SettlementsFollowupPage.jsx`
- Tabs detected:
  - ٢٠٢٥/٢٠٢٤
  - ٢٠٢٦/٢٠٢٥
  - طباعة التقرير
  - طباعة المتأخرات من التسويات
  - أوامر التوريد لها تسوية
  - أوامر التوريد التي تم خروجها للهيئة
  - قيمة أمر التوريد
  - نسبة الضريبة
  - قيمة الضريبة
  - رقم الأمر/العقد
  - تاريخ الأمر/العقد
  - قيمة التقريب
  - قيمة جزء
  - تاريخ التعاقد
  - نسبة الدفعة المقدمة
  - قيمة الدفعة المقدمة
  - القيمة المحسوبة الإثبات
  - النسبة
  - الأرقام
  - القيمة المحسوبة الصناعة
  - النسبة (الصناعة)
  - الأرقام (الصناعة)
  - الشركة
  - عنوان الشركة
  - اسم المدير المسؤول
  - بيان السلفة
  - قيمة الضريبة (2)
  - رقم التسجيل بضريبة المبيعات
  - المأمورية التابعة لها
  - رقم الملف الضريبي
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | text | input | {editFormData.actionCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.description \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.eventDateTime \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.department \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.departmentCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.userName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.notes \|\| ""} |
  | -- اختر من القائمة -- | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input |  |
  | نوع المشروع | text | Input |  |
  | العام المالي | text | Input |  |
  | وصف المشروع | text | Input |  |
  | تاريخ البداية | date | Input |  |
  | تاريخ النهاية | date | Input |  |
  | تاريخ البت المالي | date | Input |  |
  | قيمة الصرف | text | Input |  |
  | قيمة الارتباط | text | Input |  |
  | التكلفة التقديرية | text | Input |  |
  | الفرع المسؤول | text | Input |  |
  | الجهة المستفيدة | text | Input |  |
  | المجموعة | text | Input |  |
  | مدخل إضافية للمشاريع | text | Input |  |
  | تسجيل جهة الشؤون المالية | text | Input |  |
  | المدقق | text | Input |  |
  | نسبة الحصص | text | Input |  |
  | آخر موقف | text | Input |  |
  | بلد الخصم | text | Input |  |
  | (بدون تسمية ظاهرة) | textarea | textarea |  |
  | كود المشروع | text | Input | {projectCodeInput} |
  | (بدون تسمية ظاهرة) | select | select | {fiscalYear} |
  | كود الشركة / اسم الشركة | select | CompanySelect | {!!fieldState.error} |
  | الجهة المستفيدة | select | AppSelect | {!!fieldState.error} |
  | الموظف | select | AppSelect | {!!fieldState.error} |
  | الفرع | select | AppSelect | {!!fieldState.error} |
  | من تاريخ | date | Input | {watchedValues.fromDate} |
  | إلى تاريخ | date | Input | {watchedValues.toDate} |
  | اختر المشروع (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | (بدون تسمية ظاهرة) | text | input |  |
  | اختر المشروع | select | AppSelect | {selectedOrderOption} |
  | كود المشروع | text | Input |  |
  | الوصف | text | Input |  |
  | رقم أمر التوريد | text | Input |  |
  | تاريخ أمر التوريد | date | Input |  |
  | قيمة الأمر | number | Input |  |
  | نسبة الخصم (%) | number | Input |  |
  | قيمة الخصم | number | Input |  |
  | القيمة الفعلية | number | Input |  |
  | كود الشركة | text | Input |  |
  | اسم الشركة | text | Input |  |
  | (بدون تسمية ظاهرة) | date | input | {formatDateForInput(editFormData[f])} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.reviewerName \|\| ""} |
  | (بدون تسمية ظاهرة) | date | input | {formatDateForInput(editFormData.sendToAuthorityDate)} |
  | (بدون تسمية ظاهرة) | number | input | {editFormData.settlementValue \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.notes \|\| ""} |
  | ملاحظات | label-only/associated control | label |  |
- Buttons detected:
  - حفظ
  - إلغاء
  - startEdit(record)} className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100" title="تعديل">تعديل
  - deleteRecord(record.id)} className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50" title="حذف">حذف
  - حفظ التعديلات
  - إضافة سجل جديد
  - قسم العقود
  - اجراثات التعاقد /قسم العقود
  - بحث
  - مسح
  - تأكيد ورود الامر
  - قسم النشر
  - متابعة التحصيل للمشروعات
  - تصدير البيانات
  - refetch()}>
  - handlePrint(button.label)} className= >
  - تفريغ الحقول
  - e.stopPropagation()}>تحميل البيان
  - حفظ البيانات
  - ); }}>إلغاء
  - ); }}>تعديل
  - deleteRecord(record.id || record._id)}>حذف

### بيان بأوامر التوريد المرسلة للفرع المالي

- Sidebar id: `supplies-orders`
- Sidebar path: `/project-collection-followup`
- Section: منظومة الإدارة
- Parent: مكتب التوريدات
- Related reachable routes:
  - `/project-collection-followup` -> ProjectCollectionFollowupHome (src/components/pages/ProjectCollectionFollowup/ProjectCollectionFollowupHome.jsx)
  - `/project-collection-followup/settlements` -> SettlementsFollowupPage (src/components/pages/ProjectCollectionFollowup/SettlementsFollowupPage.jsx)
  - `/project-collection-followup/reports` -> ReportsPrintPage (src/components/pages/ProjectCollectionFollowup/ReportsPrintPage.jsx)
  - `/project-collection-followup/project-status` -> ProjectStatusRegisterPage (src/components/pages/ProjectCollectionFollowup/ProjectStatusRegisterPage.jsx)
  - `/project-collection-followup/sales-tax` -> SalesTaxFormPage (src/components/pages/ProjectCollectionFollowup/SalesTaxFormPage.jsx)
  - `/project-collection-followup/sales-tax/:projectId` -> SalesTaxFormPage (src/components/pages/ProjectCollectionFollowup/SalesTaxFormPage.jsx)
  - `/project-collection-followup/project-status/:id` -> ProjectStatusRegisterPage (src/components/pages/ProjectCollectionFollowup/ProjectStatusRegisterPage.jsx)
- Scanned files: `src/components/pages/ProjectCollectionFollowup/ProjectCollectionFollowupHome.jsx`, `src/components/pages/ProjectCollectionFollowup/MaintenanceReports.jsx`, `src/components/pages/ProjectCollectionFollowup/ModuleHeader.jsx`, `src/components/pages/ProjectCollectionFollowup/ProjectStatusRegisterPage.jsx`, `src/components/pages/ProjectCollectionFollowup/ReportsPrintPage.jsx`, `src/components/pages/ProjectCollectionFollowup/SalesTaxFormPage.jsx`, `src/components/pages/ProjectCollectionFollowup/SettlementsFollowupPage.jsx`
- Tabs detected:
  - ٢٠٢٥/٢٠٢٤
  - ٢٠٢٦/٢٠٢٥
  - طباعة التقرير
  - طباعة المتأخرات من التسويات
  - أوامر التوريد لها تسوية
  - أوامر التوريد التي تم خروجها للهيئة
  - قيمة أمر التوريد
  - نسبة الضريبة
  - قيمة الضريبة
  - رقم الأمر/العقد
  - تاريخ الأمر/العقد
  - قيمة التقريب
  - قيمة جزء
  - تاريخ التعاقد
  - نسبة الدفعة المقدمة
  - قيمة الدفعة المقدمة
  - القيمة المحسوبة الإثبات
  - النسبة
  - الأرقام
  - القيمة المحسوبة الصناعة
  - النسبة (الصناعة)
  - الأرقام (الصناعة)
  - الشركة
  - عنوان الشركة
  - اسم المدير المسؤول
  - بيان السلفة
  - قيمة الضريبة (2)
  - رقم التسجيل بضريبة المبيعات
  - المأمورية التابعة لها
  - رقم الملف الضريبي
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | كود المشروع | text | Input | {projectCodeInput} |
  | (بدون تسمية ظاهرة) | select | select | {fiscalYear} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.actionCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.description \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.eventDateTime \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.department \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.departmentCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.userName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.notes \|\| ""} |
  | -- اختر من القائمة -- | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input |  |
  | نوع المشروع | text | Input |  |
  | العام المالي | text | Input |  |
  | وصف المشروع | text | Input |  |
  | تاريخ البداية | date | Input |  |
  | تاريخ النهاية | date | Input |  |
  | تاريخ البت المالي | date | Input |  |
  | قيمة الصرف | text | Input |  |
  | قيمة الارتباط | text | Input |  |
  | التكلفة التقديرية | text | Input |  |
  | الفرع المسؤول | text | Input |  |
  | الجهة المستفيدة | text | Input |  |
  | المجموعة | text | Input |  |
  | مدخل إضافية للمشاريع | text | Input |  |
  | تسجيل جهة الشؤون المالية | text | Input |  |
  | المدقق | text | Input |  |
  | نسبة الحصص | text | Input |  |
  | آخر موقف | text | Input |  |
  | بلد الخصم | text | Input |  |
  | (بدون تسمية ظاهرة) | textarea | textarea |  |
  | كود الشركة / اسم الشركة | select | CompanySelect | {!!fieldState.error} |
  | الجهة المستفيدة | select | AppSelect | {!!fieldState.error} |
  | الموظف | select | AppSelect | {!!fieldState.error} |
  | الفرع | select | AppSelect | {!!fieldState.error} |
  | من تاريخ | date | Input | {watchedValues.fromDate} |
  | إلى تاريخ | date | Input | {watchedValues.toDate} |
  | اختر المشروع (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | (بدون تسمية ظاهرة) | text | input |  |
  | اختر المشروع | select | AppSelect | {selectedOrderOption} |
  | كود المشروع | text | Input |  |
  | الوصف | text | Input |  |
  | رقم أمر التوريد | text | Input |  |
  | تاريخ أمر التوريد | date | Input |  |
  | قيمة الأمر | number | Input |  |
  | نسبة الخصم (%) | number | Input |  |
  | قيمة الخصم | number | Input |  |
  | القيمة الفعلية | number | Input |  |
  | كود الشركة | text | Input |  |
  | اسم الشركة | text | Input |  |
  | (بدون تسمية ظاهرة) | date | input | {formatDateForInput(editFormData[f])} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.reviewerName \|\| ""} |
  | (بدون تسمية ظاهرة) | date | input | {formatDateForInput(editFormData.sendToAuthorityDate)} |
  | (بدون تسمية ظاهرة) | number | input | {editFormData.settlementValue \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.notes \|\| ""} |
  | ملاحظات | label-only/associated control | label |  |
- Buttons detected:
  - تصدير البيانات
  - refetch()}>
  - قسم العقود
  - اجراثات التعاقد /قسم العقود
  - بحث
  - مسح
  - تأكيد ورود الامر
  - قسم النشر
  - متابعة التحصيل للمشروعات
  - حفظ
  - إلغاء
  - startEdit(record)} className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100" title="تعديل">تعديل
  - deleteRecord(record.id)} className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50" title="حذف">حذف
  - حفظ التعديلات
  - إضافة سجل جديد
  - handlePrint(button.label)} className= >
  - تفريغ الحقول
  - e.stopPropagation()}>تحميل البيان
  - حفظ البيانات
  - ); }}>إلغاء
  - ); }}>تعديل
  - deleteRecord(record.id || record._id)}>حذف

### نموذج ضريبة المبيعات - توريدات

- Sidebar id: `supplies-sales-tax`
- Sidebar path: `/project-collection-followup/sales-tax`
- Section: منظومة الإدارة
- Parent: مكتب التوريدات
- Related reachable routes:
  - `/project-collection-followup/sales-tax` -> SalesTaxFormPage (src/components/pages/ProjectCollectionFollowup/SalesTaxFormPage.jsx)
  - `/project-collection-followup/sales-tax/:projectId` -> SalesTaxFormPage (src/components/pages/ProjectCollectionFollowup/SalesTaxFormPage.jsx)
- Scanned files: `src/components/pages/ProjectCollectionFollowup/SalesTaxFormPage.jsx`, `src/components/pages/ProjectCollectionFollowup/MaintenanceReports.jsx`, `src/components/pages/ProjectCollectionFollowup/ModuleHeader.jsx`, `src/components/pages/ProjectCollectionFollowup/ProjectCollectionFollowupHome.jsx`, `src/components/pages/ProjectCollectionFollowup/ProjectStatusRegisterPage.jsx`, `src/components/pages/ProjectCollectionFollowup/ReportsPrintPage.jsx`, `src/components/pages/ProjectCollectionFollowup/SettlementsFollowupPage.jsx`
- Tabs detected:
  - قيمة أمر التوريد
  - نسبة الضريبة
  - قيمة الضريبة
  - رقم الأمر/العقد
  - تاريخ الأمر/العقد
  - قيمة التقريب
  - قيمة جزء
  - تاريخ التعاقد
  - نسبة الدفعة المقدمة
  - قيمة الدفعة المقدمة
  - القيمة المحسوبة الإثبات
  - النسبة
  - الأرقام
  - القيمة المحسوبة الصناعة
  - النسبة (الصناعة)
  - الأرقام (الصناعة)
  - الشركة
  - عنوان الشركة
  - اسم المدير المسؤول
  - بيان السلفة
  - قيمة الضريبة (2)
  - رقم التسجيل بضريبة المبيعات
  - المأمورية التابعة لها
  - رقم الملف الضريبي
  - رقم البطاقة الضريبية العامة
  - رقم الملف الضريبي (2)
  - رقم السجل التجاري
  - ٢٠٢٥/٢٠٢٤
  - ٢٠٢٦/٢٠٢٥
  - طباعة التقرير
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر المشروع (عقد / مقايسة / مشتريات / مستخلص) | select | AppSelect | {selectedProjectOption} |
  | (بدون تسمية ظاهرة) | text | input |  |
  | كود المشروع | text | Input | {projectCodeInput} |
  | (بدون تسمية ظاهرة) | select | select | {fiscalYear} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.actionCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.description \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.eventDateTime \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.department \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.departmentCode \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.userName \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.notes \|\| ""} |
  | -- اختر من القائمة -- | select | AppSelect | {selectedProjectOption} |
  | رقم المشروع | text | Input |  |
  | نوع المشروع | text | Input |  |
  | العام المالي | text | Input |  |
  | وصف المشروع | text | Input |  |
  | تاريخ البداية | date | Input |  |
  | تاريخ النهاية | date | Input |  |
  | تاريخ البت المالي | date | Input |  |
  | قيمة الصرف | text | Input |  |
  | قيمة الارتباط | text | Input |  |
  | التكلفة التقديرية | text | Input |  |
  | الفرع المسؤول | text | Input |  |
  | الجهة المستفيدة | text | Input |  |
  | المجموعة | text | Input |  |
  | مدخل إضافية للمشاريع | text | Input |  |
  | تسجيل جهة الشؤون المالية | text | Input |  |
  | المدقق | text | Input |  |
  | نسبة الحصص | text | Input |  |
  | آخر موقف | text | Input |  |
  | بلد الخصم | text | Input |  |
  | (بدون تسمية ظاهرة) | textarea | textarea |  |
  | كود الشركة / اسم الشركة | select | CompanySelect | {!!fieldState.error} |
  | الجهة المستفيدة | select | AppSelect | {!!fieldState.error} |
  | الموظف | select | AppSelect | {!!fieldState.error} |
  | الفرع | select | AppSelect | {!!fieldState.error} |
  | من تاريخ | date | Input | {watchedValues.fromDate} |
  | إلى تاريخ | date | Input | {watchedValues.toDate} |
  | اختر المشروع | select | AppSelect | {selectedOrderOption} |
  | كود المشروع | text | Input |  |
  | الوصف | text | Input |  |
  | رقم أمر التوريد | text | Input |  |
  | تاريخ أمر التوريد | date | Input |  |
  | قيمة الأمر | number | Input |  |
  | نسبة الخصم (%) | number | Input |  |
  | قيمة الخصم | number | Input |  |
  | القيمة الفعلية | number | Input |  |
  | كود الشركة | text | Input |  |
  | اسم الشركة | text | Input |  |
  | (بدون تسمية ظاهرة) | date | input | {formatDateForInput(editFormData[f])} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.reviewerName \|\| ""} |
  | (بدون تسمية ظاهرة) | date | input | {formatDateForInput(editFormData.sendToAuthorityDate)} |
  | (بدون تسمية ظاهرة) | number | input | {editFormData.settlementValue \|\| ""} |
  | (بدون تسمية ظاهرة) | text | input | {editFormData.notes \|\| ""} |
  | ملاحظات | label-only/associated control | label |  |
- Buttons detected:
  - e.stopPropagation()}>تحميل البيان
  - حفظ البيانات
  - قسم العقود
  - اجراثات التعاقد /قسم العقود
  - بحث
  - مسح
  - تأكيد ورود الامر
  - قسم النشر
  - متابعة التحصيل للمشروعات
  - تصدير البيانات
  - refetch()}>
  - حفظ
  - إلغاء
  - startEdit(record)} className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100" title="تعديل">تعديل
  - deleteRecord(record.id)} className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50" title="حذف">حذف
  - حفظ التعديلات
  - إضافة سجل جديد
  - handlePrint(button.label)} className= >
  - تفريغ الحقول
  - ); }}>إلغاء
  - ); }}>تعديل
  - deleteRecord(record.id || record._id)}>حذف

### صفحة المدير

- Sidebar id: `supplies-office-manager`
- Sidebar path: `/supplies-office/manager`
- Section: منظومة الإدارة
- Parent: مكتب التوريدات
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### صفحة الموظف

- Sidebar id: `supplies-office-employee`
- Sidebar path: `/supplies-office/employee`
- Section: منظومة الإدارة
- Parent: مكتب التوريدات
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### بيان بالمتوقف تحصيله في قسم الصيانة

- Sidebar id: `maintenance-reports`
- Sidebar path: `/maintenance-reports`
- Section: منظومة الإدارة
- Parent: مكتب الصيانة
- Related reachable routes:
  - `/maintenance-reports` -> MaintenanceReports (src/components/pages/Maintenance/MaintenanceReports.jsx)
  - `/maintenance-reports/create` -> CreateMaintenanceReportForm (src/components/pages/Maintenance/CreateMaintenanceReportForm.jsx)
- Scanned files: `src/components/pages/Maintenance/MaintenanceReports.jsx`, `src/components/pages/Maintenance/CreateMaintenanceReportForm.jsx`, `src/components/pages/Maintenance/createMaintenanceReportValidation.js`
- Tabs detected:
  - لا توجد تبويبات واضحة في الفحص الثابت.
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | المبلغ المنصرف | number | Input |  |
  | من تاريخ | date | Input |  |
  | إلى تاريخ | date | Input |  |
  | اكتب مواقع التنفيذ أو الملاحظات المرتبطة بموقع المشروع | textarea | textarea |  |
  | تاريخ الاستلام في الصالة | date | Input |  |
  | تاريخ الاستلام بالهيئة | date | Input |  |
  | رقم المشروع / بيان الشركة * | label-only/associated control | label |  |
  | اسم الشركة / كود السجل * | label-only/associated control | label |  |
  | أماكن المشاريع | label-only/associated control | label |  |
  | حالة المشروع | label-only/associated control | label |  |
- Buttons detected:
  - إضافة تقرير
  - تصدير Excel
  - setValue("isStopped", !isStopped)} className=`} >
  - navigate("/maintenance-reports")}> إلغاء

### إضافة تقرير صيانة

- Sidebar id: `maintenance-reports-create`
- Sidebar path: `/maintenance-reports/create`
- Section: منظومة الإدارة
- Parent: مكتب الصيانة
- Related reachable routes:
  - `/maintenance-reports/create` -> CreateMaintenanceReportForm (src/components/pages/Maintenance/CreateMaintenanceReportForm.jsx)
- Scanned files: `src/components/pages/Maintenance/CreateMaintenanceReportForm.jsx`, `src/components/pages/Maintenance/createMaintenanceReportValidation.js`, `src/components/pages/Maintenance/MaintenanceReports.jsx`
- Tabs detected:
  - لا توجد تبويبات واضحة في الفحص الثابت.
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | المبلغ المنصرف | number | Input |  |
  | من تاريخ | date | Input |  |
  | إلى تاريخ | date | Input |  |
  | اكتب مواقع التنفيذ أو الملاحظات المرتبطة بموقع المشروع | textarea | textarea |  |
  | تاريخ الاستلام في الصالة | date | Input |  |
  | تاريخ الاستلام بالهيئة | date | Input |  |
  | رقم المشروع / بيان الشركة * | label-only/associated control | label |  |
  | اسم الشركة / كود السجل * | label-only/associated control | label |  |
  | أماكن المشاريع | label-only/associated control | label |  |
  | حالة المشروع | label-only/associated control | label |  |
- Buttons detected:
  - setValue("isStopped", !isStopped)} className=`} >
  - navigate("/maintenance-reports")}> إلغاء
  - إضافة تقرير
  - تصدير Excel

### صفحة المدير

- Sidebar id: `maintenance-office-manager`
- Sidebar path: `/maintenance-office/manager`
- Section: منظومة الإدارة
- Parent: مكتب الصيانة
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### صفحة الموظف

- Sidebar id: `maintenance-office-employee`
- Sidebar path: `/maintenance-office/employee`
- Section: منظومة الإدارة
- Parent: مكتب الصيانة
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`, `Manager`, `Employee`
- Related reachable routes:

### سير العمل

- Sidebar id: `task-workflow`
- Sidebar path: `/task-workflow`
- Section: الإعدادات
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`
- Related reachable routes:
  - `/task-workflow` -> TaskWorkflow (src/components/pages/TaskWorkflow/TaskWorkflow.jsx); guard: `roles={["SUPER_ADMIN", "Admin"]}`
- Scanned files: `src/components/pages/TaskWorkflow/TaskWorkflow.jsx`, `src/components/pages/TaskWorkflow/TaskRouteModal.jsx`
- Tabs detected:
  - عقود
  - مستخلصات
  - مقايسات
  - طلبات تدبير
  - أوامر توريد
  - مكتب النشر
  - مكتب العقود
  - مكتب التوريدات
  - مكتب المشتروات
  - مكتب الصيانة
  - مكتب الميزانية
  - مكتب الحسابات
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | text | Input | {taskTitle} |
  | (بدون تسمية ظاهرة) | textarea | textarea | {description} |
  | (بدون تسمية ظاهرة) | select | select | {relatedDocumentType} |
  | (بدون تسمية ظاهرة) | select | select | {relatedDocumentId} |
  | office-select | select | select | office-select |
  | عنوان المهمة | label-only/associated control | label |  |
  | الوصف (اختياري) | label-only/associated control | label |  |
  | نوع المستند (اختياري) | label-only/associated control | label |  |
  | المستند (اختياري) | label-only/associated control | label |  |
- Buttons detected:
  - setIsModalOpen(true)}>إنشاء سير عمل جديد
  - } > إضافة للمسار
  - handleRemoveOffice(index)} > إزالة
  - إلغاء
  - حفظ سير العمل

### اعدادات المكاتب

- Sidebar id: `office-settings`
- Sidebar path: `/office-settings`
- Section: الإعدادات
- Existing sidebar roles: `SUPER_ADMIN`, `Admin`
- Related reachable routes:
  - `/office-settings` -> OfficeSettings (src/components/pages/OfficeSettings/OfficeSettings.jsx); guard: `roles={["SUPER_ADMIN", "Admin"]}`
  - `/office-settings/:officeKey/sub-completions` -> OfficeSubCompletionTypes (src/components/pages/OfficeSettings/OfficeSubCompletionTypes.jsx); guard: `roles={["SUPER_ADMIN", "Admin"]}`
- Scanned files: `src/components/pages/OfficeSettings/OfficeSettings.jsx`, `src/components/pages/OfficeSettings/OfficeSubCompletionTypes.jsx`
- Tabs detected:
  - لا توجد تبويبات واضحة في الفحص الثابت.
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | text | input | {type.label} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
- Buttons detected:
  - } onClick=/sub-completions`)} > انواع التمام الفرعي
  - navigate("/office-settings")} className="rounded-full p-2 text-gray-600 transition-colors hover:bg-gray-100" >
  - حفظ
  - } onClick= aria-label="حذف" /> ))} } onClick=> إضافة نوع

### إدارة المستخدمين

- Sidebar id: `users`
- Sidebar path: `/users`
- Section: الإعدادات
- Existing sidebar permissions: `users:read`, `users:update`, `users:delete`
- Related reachable routes:
  - `/users` -> User (src/components/pages/User/User.jsx); guard: `requirePermissions="users:read"`
  - `/users/assign-office` -> AssignOfficeUsers (src/components/pages/User/AssignOfficeUsers.jsx); guard: `requirePermissions="users:update"`
  - `/users/create` -> AddUser (src/components/pages/User/AddUser.jsx); guard: `requirePermissions="users:create"`
  - `/users/:id` -> PermissionsUser (src/components/pages/User/PermissionsUser.jsx); guard: `require="users:update:updatePermissions"`
  - `/users/update/:id` -> UpdateUser (src/components/pages/User/UpdateUser.jsx); guard: `requirePermissions="companies:update"`
- Scanned files: `src/components/pages/User/User.jsx`, `src/components/pages/User/AddUser.jsx`, `src/components/pages/User/AssignOfficeUsers.jsx`, `src/components/pages/User/PermissionsUser.jsx`, `src/components/pages/User/SpecificUser.jsx`, `src/components/pages/User/UpdateUser.jsx`
- Tabs detected:
  - اسم المستخدم عربي
  - اسم المستخدم انجليزي
  - التخصص
  - اسم المستخدم
  - الدور
  - الصلاحيات
  - هل انت متاكد من حذف المستخدم؟
  - مدني
  - عسكري
  - مكتب النشر
  - مكتب العقود
  - مكتب التوريدات
  - مكتب المشتريات
  - مكتب الصيانة
  - مكتب الميزانية
  - مكتب الحسابات
  - موظف
  - مدير
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اسم المستخدم عربي | text | Input |  |
  | اسم المستخدم انجليزي | text | Input |  |
  | التخصص | select | Input |  |
  | رقم هاتف | phone | Input |  |
  | اسم المستخدم في تسجيل الدخول | text | Input |  |
  | كلمة المرور | password | Input |  |
  | الوظيفة الأساسية | select | Input |  |
  | المكتب / القسم | select | Input |  |
  | اختر أدوار سير العمل... | select | Select |  |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | بحث بالاسم... | text | input | {search} |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | select | AppSelect |  |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | {`scope-${subAction} | radio | input | {`scope-${subAction} |
  | {`scope-${subAction} | radio | input | {`scope-${subAction} |
  | {`scope-${subAction} | radio | input | {`scope-${subAction} |
  | (بدون تسمية ظاهرة) | checkbox | input |  |
  | {`scope-${actionBase} | radio | input | {`scope-${actionBase} |
  | {`scope-${actionBase} | radio | input | {`scope-${actionBase} |
  | {`scope-${actionBase} | radio | input | {`scope-${actionBase} |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | الاسم باللغة العربية | text | Input |  |
  | الاسم باللغة الانجليزية | text | Input |  |
  | اسم المستخدم في تسجيل الدخول | text | Input |  |
  | رقم الهاتف | text | Input |  |
  | الوظيفة الأساسية | select | Input |  |
  | المكتب / القسم | select | Input |  |
  | اختر أدوار سير العمل... | select | Select |  |
  | (بدون تسمية ظاهرة) | component | OrganizationalTreeModal |  |
  | أدوار سير العمل (BOQ) | label-only/associated control | label |  |
  | الوحدة التابع لها | label-only/associated control | label |  |
  | أرقام الهواتف | label-only/associated control | label |  |
- Buttons detected:
  - handelDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" >
  - } onClick= // ← لازم .mutate() disabled= // ← loading state >
  - navigate("/users/create")} icon={}> اضافة مستخدم
  - remove(index)} > حذف
  - append()}> اضافة رقم
  - اضافة
  - navigate("/users")} className="p-2 hover:bg-gray-100 rounded-full transition-colors" >
  - handleSave(user)} icon={} > حفظ
  - openUnitsModal(subAction) } className="text-primary-600 hover:underline text-sm" > تعديل الوحدات
  - openUnitsModal(actionBase) } className="text-primary-600 hover:underline text-sm" > تعديل الوحدات
  - حفظ الصلاحيات
  - } iconPosition="end"> العودة للخلف
  - remove(index)} >
  - append()} > + إضافة رقم
  - تعديل المستخدم

### استيراد بيانات مجمعة

- Sidebar id: `bulk-import`
- Sidebar path: `/bulk-import`
- Section: الإعدادات
- Parent: الإعدادات
- Related reachable routes:
  - `/bulk-import` -> BulkImportForm (src/components/pages/bulkImport/BulkImportForm.jsx)
- Scanned files: `src/components/pages/bulkImport/BulkImportForm.jsx`
- Tabs detected:
  - المستخدمين
  - الشركات
  - المشاريع
  - العقود
  - الخامات
  - أوامر التوريد
  - اللوحات
  - البروتوكولات
  - المستخرجات
  - الرسائل الواردة
  - الرسائل الصادرة
  - المقايسات
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | اختر النموذج | select | AppSelect |  |
  | excel-upload | file | input | excel-upload |
- Buttons detected:
  - downloadMutation.mutate(selectedModel)}> تحميل النموذج
  - document.getElementById("excel-upload").click()} disabled=> رفع ملف Excel

### الوحدات التنظيمية

- Sidebar id: `organization-units`
- Sidebar path: `/organization-units`
- Section: الإعدادات
- Parent: الإعدادات
- Existing sidebar permissions: `organization-units:read`
- Related reachable routes:
  - `/organization-units` -> OrganizationUnits (src/components/pages/OrganizationUnits/OrganizationUnits.jsx)
  - `/organization-units/new` -> AddOrganizationUnits (src/components/pages/OrganizationUnits/AddOrganizationUnits.jsx)
- Scanned files: `src/components/pages/OrganizationUnits/OrganizationUnits.jsx`, `src/components/pages/OrganizationUnits/AddOrganizationUnits.jsx`
- Tabs detected:
  - إضافة وحدة جديدة
  - تعديل وحدة
  - هل انت متأكد من حذف الوحدة
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | name | text | input | name |
  | type | select | select | type |
  | name | text | input | name |
  | type | select | select | type |
  | اسم الوحدة | label-only/associated control | label |  |
  | نوع الوحدة | label-only/associated control | label |  |
- Buttons detected:
  - handleCreateUnit()}>
  - handleCreateUnit(selectedUnit._id)} > اضافة وحدة تابعة
  - handleUpdateUnit()} > تعديل
  - نقل
  - حذف

### Super Admin Edit Mode

- Sidebar id: `super-admin-edit-mode`
- Sidebar path: `/super-admin-edit-mode`
- Section: الإعدادات
- Parent: الإعدادات
- Existing sidebar roles: `SUPER_ADMIN`
- Related reachable routes:
  - `/super-admin-edit-mode` -> SuperAdminEditMode (src/components/pages/SuperAdminEditMode/SuperAdminEditMode.jsx)
- Scanned files: `src/components/pages/SuperAdminEditMode/SuperAdminEditMode.jsx`, `src/components/pages/SuperAdminEditMode/SuperAdminEditModeArabic.jsx`
- Tabs detected:
  - المشروعات
  - العقود
  - المواد
  - المشتريات
  - التقارير
  - المستخدمون
  - وضع تعديل المشرف العام
  - زر
  - عنوان
  - حقل إدخال
  - قائمة منسدلة
  - جدول
  - خلية جدول
  - بطاقة
  - رابط
  - تقرير
  - أخرى
  - قيمة محسوبة
  - إدخال يدوي
  - بدون
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | Page/Feature (e.g. /projects) | text | input | {form.page} |
  | Element Key (stable id) | text | input | {form.elementKey} |
  | (بدون تسمية ظاهرة) | select | select | {form.elementType} |
  | Label | text | input | {form.label} |
  | Purpose / behavior description | textarea | textarea | {form.purpose} |
  | Data source (API/service/table) | text | input | {form.dataSource} |
  | Data path (e.g. response.data.rows) | text | input | {form.dataPath} |
  | Math operations / transforms (e.g. total = price * qty; round(2)) | textarea | textarea | {form.operations} |
  | (بدون تسمية ظاهرة) | select | select | {form.exportFormat} |
  | Export template editor (layout + placeholders) | textarea | textarea | {form.exportTemplate} |
  | (بدون تسمية ظاهرة) | select | select | {form.page} |
  | (بدون تسمية ظاهرة) | select | select | {form.elementType} |
  | (بدون تسمية ظاهرة) | select | select | {form.elementKey} |
  | اسم العرض باللغة العربية | text | input | {form.label} |
  | وصف الهدف والسلوك المتوقع للحقل | textarea | textarea | {form.purpose} |
  | (بدون تسمية ظاهرة) | select | select | {form.dataSource} |
  | مسار البيانات (مثال: response.data.items) | text | input | {form.dataPath} |
  | عمليات التحويل أو المعادلات | textarea | textarea | {form.operations} |
  | (بدون تسمية ظاهرة) | select | select | {form.exportFormat} |
  | قالب التصدير والنصوص البديلة | textarea | textarea | {form.exportTemplate} |
- Buttons detected:
  - Cancel
  - startEdit(item)} type="button"> Edit
  - removeConfig(item.id)} type="button"> Delete
  - تطبيق اقتراح ذكي
  - إلغاء
  - startEdit(item)} type="button"> تعديل
  - removeConfig(item.id)} type="button"> حذف

### وضع التعديل الذكي (عربي)

- Sidebar id: `super-admin-edit-mode-ar`
- Sidebar path: `/super-admin-edit-mode-ar`
- Section: الإعدادات
- Parent: الإعدادات
- Existing sidebar roles: `SUPER_ADMIN`
- Related reachable routes:
  - `/super-admin-edit-mode-ar` -> SuperAdminEditModeArabic (src/components/pages/SuperAdminEditMode/SuperAdminEditModeArabic.jsx)
- Scanned files: `src/components/pages/SuperAdminEditMode/SuperAdminEditModeArabic.jsx`, `src/components/pages/SuperAdminEditMode/SuperAdminEditMode.jsx`
- Tabs detected:
  - المشروعات
  - العقود
  - المواد
  - المشتريات
  - التقارير
  - المستخدمون
  - وضع تعديل المشرف العام
  - زر
  - عنوان
  - حقل إدخال
  - قائمة منسدلة
  - جدول
  - خلية جدول
  - بطاقة
  - رابط
  - تقرير
  - أخرى
  - قيمة محسوبة
  - إدخال يدوي
  - بدون
- Fields and labels detected:
  | Label | Type | Component | Name/Id |
  |---|---|---|---|
  | (بدون تسمية ظاهرة) | select | select | {form.page} |
  | (بدون تسمية ظاهرة) | select | select | {form.elementType} |
  | (بدون تسمية ظاهرة) | select | select | {form.elementKey} |
  | اسم العرض باللغة العربية | text | input | {form.label} |
  | وصف الهدف والسلوك المتوقع للحقل | textarea | textarea | {form.purpose} |
  | (بدون تسمية ظاهرة) | select | select | {form.dataSource} |
  | مسار البيانات (مثال: response.data.items) | text | input | {form.dataPath} |
  | عمليات التحويل أو المعادلات | textarea | textarea | {form.operations} |
  | (بدون تسمية ظاهرة) | select | select | {form.exportFormat} |
  | قالب التصدير والنصوص البديلة | textarea | textarea | {form.exportTemplate} |
  | Page/Feature (e.g. /projects) | text | input | {form.page} |
  | Element Key (stable id) | text | input | {form.elementKey} |
  | (بدون تسمية ظاهرة) | select | select | {form.elementType} |
  | Label | text | input | {form.label} |
  | Purpose / behavior description | textarea | textarea | {form.purpose} |
  | Data source (API/service/table) | text | input | {form.dataSource} |
  | Data path (e.g. response.data.rows) | text | input | {form.dataPath} |
  | Math operations / transforms (e.g. total = price * qty; round(2)) | textarea | textarea | {form.operations} |
  | (بدون تسمية ظاهرة) | select | select | {form.exportFormat} |
  | Export template editor (layout + placeholders) | textarea | textarea | {form.exportTemplate} |
- Buttons detected:
  - تطبيق اقتراح ذكي
  - إلغاء
  - startEdit(item)} type="button"> تعديل
  - removeConfig(item.id)} type="button"> حذف
  - Cancel
  - startEdit(item)} type="button"> Edit
  - removeConfig(item.id)} type="button"> Delete

## نموذج بيانات الصلاحيات المقترح

```js
{
  userId: "ObjectId",
  version: 1,
  grants: {
    "page:/projects": { view: true, create: false, update: true, delete: false },
    "tab:/publishing-office/projects-data:بيانات المشروع": { view: true, update: true },
    "field:/projects:create:projectName": { view: true, update: false, readonly: true },
    "button:/projects:create:حفظ": { view: true, enable: false }
  }
}
```

يفضل حفظ الصلاحيات كمصفوفة أو كائن مفاتيح في المستخدم أو في collection مستقل مثل `userUiPermissions` حتى لا تتضخم وثيقة المستخدم. يجب أن تكون المفاتيح مستقرة ومبنية من route + component/name/label مع fallback للـ label العربي عند عدم وجود name.

## Prompt جاهز لـ ChatGPT Codex

```text
استخدم ملف USER_PERMISSIONS_SYSTEM_SPEC.md كمرجع كامل لبناء نظام صلاحيات واجهة المستخدم.

المطلوب:
1. أضف صفحة جديدة باسم "صلاحيات المستخدمين" تحت قسم "الإعدادات" في الشريط الجانبي.
2. أضف route محمي للصفحة، ويفضل أن يكون /user-permissions أو /settings/user-permissions، ويظهر فقط لـ SUPER_ADMIN/Admin.
3. في الصفحة أضف قائمة منسدلة لاختيار مستخدم من API المستخدمين الموجودة.
4. بعد اختيار المستخدم اعرض شجرة متداخلة بنفس ترتيب الشريط الجانبي:
   - المنظومة: الصفحة الرئيسية، منظومة الكتائب، منظومة الإدارة، الإعدادات.
   - الصفحة أو المكتب.
   - الصفحات الفرعية والروابط المتعلقة بها.
   - التبويبات داخل الصفحة.
   - الحقول والنصوص والأزرار داخل كل صفحة/تبويب.
5. لكل مستوى أضف checkboxes أو toggles لصلاحيات: view, create, update, delete, print, export, approve, enable, readonly, hide.
6. طبّق توريث الصلاحيات من الأب للابن مع خيار override لكل عنصر.
7. استخدم بيانات هذا الملف كبذرة static config في ملف frontend مثل src/utils/uiPermissionRegistry.js، ثم صمم الكود بحيث يمكن تحديثها لاحقا أو توليدها.
8. اربط الصلاحيات مع ProtectedRoute والـ Sidebar ومع مكونات Can الحالية، ثم أضف helper جديد يسمح بالتحقق من:
   - canViewPage(path)
   - canUseTab(path, tabId)
   - canReadField(path, fieldId)
   - canUpdateField(path, fieldId)
   - canUseButton(path, buttonId)
9. عند منع حقل لا تحذفه من DOM فقط إن كان مطلوبا للحسابات؛ استخدم hidden/disabled/readonly حسب نوع الصلاحية.
10. حافظ على تصميم RTL العربي الحالي، واستخدم مكونات المشروع الحالية مثل Button و AppSelect و Card و TreeNode عند الإمكان.
11. أضف اختبارات أو تحقق يدوي أساسي: مستخدم بلا صلاحيات لا يرى الصفحة، مستخدم بصلاحية view فقط يرى الصفحة ولا يستطيع التعديل، و SUPER_ADMIN يتجاوز القيود.

نفذ التغيير في الواجهة وربطه بالباك اند إن كانت endpoints موجودة، أو أنشئ API adapter واضح مع TODO إن لم تكن موجودة. لا تكسر نظام permissionConfig الحالي؛ وسّعه أو اربطه بالنظام الجديد بشكل تدريجي.
```

## ملاحظات تنفيذية

- الفحص ثابت من الكود، لذلك بعض الحقول التي تظهر ديناميكيا حسب API أو الحالة قد تحتاج مراجعة شاشة بعد التشغيل.
- بعض الصفحات تشترك في نفس المكون مثل `ProjectsDetails` و `ProjectsData` تحت أكثر من مكتب، لذلك يجب أن يكون مفتاح الصلاحية مبنيا على route وليس component فقط.
- توجد صلاحيات قديمة في `src/utils/permissionConfig.js` و `src/utils/permission.utils.js`; لا تستبدلها دفعة واحدة، بل ابن طبقة UI permissions فوقها.
