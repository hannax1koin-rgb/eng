import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Card from "../../ui/Card/Card";
import DataTable from "../../common/DataTabel/DataTable";
import Button from "../../ui/Button/Button";
import SearchBar from "../../ui/SearchBar/SearchBar";
import { fetchPermissionGroups, deletePermissionGroup } from "../../../api/permissionGroupsAPI";
import PermissionGroupModal from "./PermissionGroupModal";
import { toast } from "react-hot-toast";
import { FiEdit2, FiTrash2, FiPlus } from "react-icons/fi";
import Swal from "sweetalert2";

export default function PermissionGroups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);

  // Use refs to always have the latest values inside loadGroups
  // without making it a dep that changes every render
  const pageIndexRef = useRef(pageIndex);
  const pageSizeRef = useRef(pageSize);
  const searchRef = useRef(search);
  pageIndexRef.current = pageIndex;
  pageSizeRef.current = pageSize;
  searchRef.current = search;

  const loadGroups = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPermissionGroups({
        page: pageIndexRef.current + 1,
        limit: pageSizeRef.current,
        search: searchRef.current,
      });
      setGroups(data.data || []);
      setTotalPages(data.totalPages ?? 1);
      setTotal(data.total ?? 0);
    } catch {
      toast.error("حدث خطأ أثناء جلب مجموعات الصلاحيات");
    } finally {
      setLoading(false);
    }
  }, []); // stable — reads from refs

  useEffect(() => {
    loadGroups();
  }, [pageIndex, pageSize, search, loadGroups]);

  // Stable: only recreated when loadGroups changes (never)
  const handleSearch = useCallback((val) => {
    setSearch(val);
    setPageIndex(0);
  }, []);

  const handleCreate = useCallback(() => {
    setSelectedGroup(null);
    setIsModalOpen(true);
  }, []);

  const handleEdit = useCallback((group) => {
    setSelectedGroup(group);
    setIsModalOpen(true);
  }, []);

  const handleDelete = useCallback(async (id) => {
    const result = await Swal.fire({
      title: "هل أنت متأكد؟",
      text: "لن تتمكن من التراجع عن هذا!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "نعم، احذف!",
      cancelButtonText: "إلغاء",
    });

    if (result.isConfirmed) {
      try {
        await deletePermissionGroup(id);
        toast.success("تم الحذف بنجاح");
        loadGroups();
      } catch {
        toast.error("حدث خطأ أثناء الحذف");
      }
    }
  }, [loadGroups]);

  const handleCloseModal = useCallback(() => setIsModalOpen(false), []);

  const handlePageChange = useCallback((idx) => setPageIndex(idx), []);
  const handlePageSizeChange = useCallback((size) => {
    setPageSize(size);
    setPageIndex(0);
  }, []);

  // Stable: only recreated when handlers change (never after mount)
  const columns = useMemo(() => [
    {
      header: "اسم المجموعة",
      accessorKey: "name",
      cell: ({ row }) => row.original.name,
    },
    {
      header: "الوصف",
      accessorKey: "description",
      cell: ({ row }) => row.original.description,
    },
    {
      id: "createdAt",
      header: "تاريخ الإنشاء",
      accessorKey: "createdAt",
      cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString("ar-EG"),
    },
    {
      id: "createdBy",
      header: "بواسطة",
      accessorKey: "createdBy",
      cell: ({ row }) => row.original.createdBy?.fullNameArabic || "-",
    },
    {
      id: "actions",
      header: "الإجراءات",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            className="p-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
            onClick={() => handleEdit(row.original)}
            title="تعديل"
          >
            <FiEdit2 size={16} className="pointer-events-none" />
          </button>
          <button
            type="button"
            className="p-2 bg-red-100 text-red-600 rounded hover:bg-red-200 transition-colors"
            onClick={() => handleDelete(row.original._id)}
            title="حذف"
          >
            <FiTrash2 size={16} className="pointer-events-none" />
          </button>
        </div>
      ),
    },
  ], [handleEdit, handleDelete]);

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <PageTitle title="صلاحيات المستخدمين" subtitle="إدارة مجموعات الصلاحيات" />
        <Button variant="primary" onClick={handleCreate} icon={<FiPlus />}>
          إضافة مجموعة
        </Button>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <SearchBar
            placeholder="ابحث عن مجموعة..."
            onSearch={handleSearch}
          />
        </div>

        <div className="p-4">
          <DataTable
            data={groups}
            columns={columns}
            loading={loading}
            pageCount={totalPages}
            totalRecords={total}
            pageIndex={pageIndex}
            pageSize={pageSize}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            showTableToolbar={false}
          />
        </div>
      </Card>

      {isModalOpen && (
        <PermissionGroupModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          groupToEdit={selectedGroup}
          onSuccess={loadGroups}
        />
      )}
    </div>
  );
}
