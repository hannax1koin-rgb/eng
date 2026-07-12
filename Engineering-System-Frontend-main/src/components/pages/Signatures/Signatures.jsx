import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import Select from 'react-select';
import { BiPlus, BiEdit, BiTrash, BiImport } from 'react-icons/bi';
import Button from '../../ui/Button/Button';
import { getUnitsTree } from '../../../api/organizationUnitsAPI';
import { flattenOrgUnits } from '../../../utils/resolveUserOrgUnits';
import {
  getSignatures,
  createSignature,
  updateSignature,
  deleteSignature,
  insertSignatureIntoDocument,
} from '../../../api/signaturesAPI';

// ─── تنسيق react-select (للوحدة فقط) ───
const selectStyles = {
  control: (base, state) => ({
    ...base,
    borderColor: state.isFocused ? 'var(--color-primary-500, #3b82f6)' : '#d1d5db',
    boxShadow: state.isFocused ? '0 0 0 2px rgba(59,130,246,0.3)' : 'none',
    borderRadius: '0.5rem',
    minHeight: '42px',
    '&:hover': { borderColor: '#9ca3af' },
  }),
  placeholder: (base) => ({ ...base, color: '#9ca3af' }),
  menu: (base) => ({ ...base, zIndex: 60, borderRadius: '0.5rem' }),
  option: (base, state) => ({
    ...base,
    backgroundColor: state.isSelected
      ? 'var(--color-primary-500, #3b82f6)'
      : state.isFocused
        ? '#f3f4f6'
        : 'white',
    color: state.isSelected ? 'white' : '#374151',
    textAlign: 'right',
  }),
  singleValue: (base) => ({ ...base, textAlign: 'right' }),
  input: (base) => ({ ...base, textAlign: 'right' }),
};

export default function Signatures() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentSignature, setCurrentSignature] = useState(null);

  const [formData, setFormData] = useState({
    jobTitle: '',
    unit: null,
    rank: '',
    name: '',
    designation: '',
  });

  const { data: signaturesRes, isLoading: listLoading } = useQuery({
    queryKey: ['signatures'],
    queryFn: () => getSignatures({ limit: 200 }),
  });

  const { data: orgUnitsRes, isLoading: unitsLoading } = useQuery({
    queryKey: ['organizationalUnits'],
    queryFn: () => getUnitsTree(),
  });

  const signatures = signaturesRes?.data || [];

  const unitOptions = useMemo(() => {
    const units = orgUnitsRes?.data || [];
    const flat = flattenOrgUnits(Array.isArray(units) ? units : []);
    return flat.map((u) => ({
      value: u.value,
      label: u.label,
      type: u.type,
    }));
  }, [orgUnitsRes]);

  const createMutation = useMutation({
    mutationFn: (data) => createSignature(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['signatures'] });
      toast.success('تم إضافة التوقيع بنجاح');
      handleCloseModal();
    },
    onError: () => toast.error('فشل إضافة التوقيع'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateSignature(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['signatures'] });
      toast.success('تم تحديث التوقيع بنجاح');
      handleCloseModal();
    },
    onError: () => toast.error('فشل تحديث التوقيع'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteSignature(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['signatures'] });
      toast.success('تم حذف التوقيع بنجاح');
    },
    onError: () => toast.error('فشل حذف التوقيع'),
  });

  const [insertModal, setInsertModal] = useState({ open: false, signature: null });
  const [insertForm, setInsertForm] = useState({
    documentType: 'BillOfQuantitie',
    documentId: '',
    targetField: 'workflow.signatures',
  });

  const insertMutation = useMutation({
    mutationFn: (payload) => insertSignatureIntoDocument(payload),
    onSuccess: () => {
      toast.success('تم إدراج التوقيع في المستند');
      setInsertModal({ open: false, signature: null });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'فشل إدراج التوقيع'),
  });

  const handleOpenModal = (signature = null) => {
    if (signature) {
      setCurrentSignature(signature);
      setFormData({
        jobTitle: signature.jobTitle || '',
        unit: signature.unit?._id
          ? { value: signature.unit._id, label: signature.unit.name, type: signature.unit.type }
          : null,
        rank: signature.rank || '',
        name: signature.name || '',
        designation: signature.designation || '',
      });
    } else {
      setCurrentSignature(null);
      setFormData({ jobTitle: '', unit: null, rank: '', name: '', designation: '' });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCurrentSignature(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.jobTitle || !formData.unit) return;

    const payload = {
      jobTitle: formData.jobTitle.trim(),
      unit: formData.unit.value,
      rank: formData.rank,
      name: formData.name,
      designation: formData.designation,
    };

    if (currentSignature) {
      updateMutation.mutate({ id: currentSignature._id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذا التوقيع؟')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="p-6 bg-white rounded-xl shadow-sm border border-primary-100 min-h-[80vh]">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">التوقيعات</h1>
          <p className="text-gray-500 text-sm mt-1">إدارة أسماء ومناصب العاملين في النظام</p>
        </div>
        <Button onClick={() => handleOpenModal()} className="flex items-center gap-2">
          <BiPlus className="size-5" />
          <span>إضافة توقيع جديد</span>
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="w-full text-right text-sm">
          <thead className="bg-gray-50 text-gray-700 font-semibold border-b border-gray-200">
            <tr>
              <th className="px-4 py-3">الوظيفة</th>
              <th className="px-4 py-3">الوحدة</th>
              <th className="px-4 py-3">الرتبة</th>
              <th className="px-4 py-3">الاسم</th>
              <th className="px-4 py-3">المسمى الوظيفي</th>
              <th className="px-4 py-3 text-center">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {listLoading ? (
              <tr>
                <td colSpan="6" className="px-4 py-8 text-center text-gray-500">
                  جاري التحميل...
                </td>
              </tr>
            ) : signatures.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-4 py-8 text-center text-gray-500">
                  لا توجد توقيعات مسجلة حالياً
                </td>
              </tr>
            ) : (
              signatures.map((sig) => (
                <tr key={sig._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-gray-800">{sig.jobTitle}</td>
                  <td className="px-4 py-3 text-gray-800">{sig.unit?.name || sig.unit?.label || ''}</td>
                  <td className="px-4 py-3 text-gray-800">{sig.rank}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{sig.name}</td>
                  <td className="px-4 py-3 text-gray-800">{sig.designation}</td>
                  <td className="px-4 py-3 flex justify-center gap-2">
                    <button
                      onClick={() => handleOpenModal(sig)}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="تعديل"
                    >
                      <BiEdit className="size-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(sig._id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="حذف"
                    >
                      <BiTrash className="size-5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Insert Modal */}
      {insertModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50/50">
              <h2 className="text-xl font-bold text-gray-800">إدراج توقيع في مستند</h2>
              <button onClick={() => setInsertModal({ open: false, signature: null })} className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors">✕</button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-gray-600">
                إدراج: <strong>{insertModal.signature?.name}</strong> - {insertModal.signature?.rank} - {insertModal.signature?.jobTitle}
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نوع المستند</label>
                <select
                  value={insertForm.documentType}
                  onChange={(e) => setInsertForm((p) => ({ ...p, documentType: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="BillOfQuantitie">مقايسة</option>
                  <option value="Contract">عقد</option>
                  <option value="ExtractAdvance">مستخلص</option>
                  <option value="Procurement">أمر توريد</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">رقم المستند (ID)</label>
                <input
                  type="text"
                  value={insertForm.documentId}
                  onChange={(e) => setInsertForm((p) => ({ ...p, documentId: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="أدخل ID المستند"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الحقل المستهدف</label>
                <select
                  value={insertForm.targetField}
                  onChange={(e) => setInsertForm((p) => ({ ...p, targetField: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="workflow.signatures">التوقيعات (سير العمل)</option>
                  <option value="workflow.notifications">إشعارات (سير العمل)</option>
                </select>
              </div>
              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <Button variant="outline" onClick={() => setInsertModal({ open: false, signature: null })} className="px-6">إلغاء</Button>
                <Button
                  onClick={() => {
                    if (!insertForm.documentId) { toast.error('يرجى إدخال رقم المستند'); return; }
                    insertMutation.mutate({
                      signatureId: insertModal.signature._id,
                      documentType: insertForm.documentType,
                      documentId: insertForm.documentId,
                      targetField: insertForm.targetField,
                    });
                  }}
                  disabled={insertMutation.isPending}
                  className="px-6 flex items-center gap-2"
                >
                  <BiImport className="size-4" /> {insertMutation.isPending ? 'جاري الإدراج...' : 'إدراج'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden animate-fade-in-up">
            <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50/50">
              <h2 className="text-xl font-bold text-gray-800">
                {currentSignature ? 'تعديل توقيع' : 'إضافة توقيع جديد'}
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {/* الوظيفة */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الوظيفة</label>
                <input
                  type="text"
                  name="jobTitle"
                  value={formData.jobTitle}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="مثال: رئيس قسم"
                  required
                />
              </div>

              {/* الوحدة - Dropdown من الوحدات التنظيمية */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الوحدة</label>
                <Select
                  options={unitOptions}
                  value={formData.unit}
                  onChange={(selected) => setFormData((prev) => ({ ...prev, unit: selected }))}
                  placeholder={unitsLoading ? 'جاري التحميل...' : 'اختر الوحدة...'}
                  isSearchable
                  isClearable
                  isLoading={unitsLoading}
                  styles={selectStyles}
                  noOptionsMessage={() => 'لا توجد وحدات'}
                  formatOptionLabel={(option) => (
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${
                          option.type === 'MAIN_UNIT'
                            ? 'bg-blue-500'
                            : option.type === 'SUB_UNIT'
                              ? 'bg-green-500'
                              : 'bg-amber-500'
                        }`}
                      />
                      <span>{option.label}</span>
                      <span className="text-xs text-gray-400 mr-auto">
                        {option.type === 'MAIN_UNIT'
                          ? 'رئيسية'
                          : option.type === 'SUB_UNIT'
                            ? 'فرعية'
                            : 'قسم'}
                      </span>
                    </div>
                  )}
                  isRtl
                />
              </div>

              {/* الرتبة */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الرتبة</label>
                <input
                  type="text"
                  name="rank"
                  value={formData.rank}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="مثال: نقيب"
                  required
                />
              </div>

              {/* الاسم */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الاسم</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="الاسم كامل"
                  required
                />
              </div>

              {/* المسمى الوظيفي */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">المسمى الوظيفي</label>
                <input
                  type="text"
                  name="designation"
                  value={formData.designation}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="مثال: رئيس أركان"
                  required
                />
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseModal}
                  className="px-6"
                >
                  إلغاء
                </Button>
                <Button type="submit" className="px-6">
                  {currentSignature ? 'حفظ التعديلات' : 'إضافة'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
