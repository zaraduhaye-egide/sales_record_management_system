import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2, FiSearch, FiAlertTriangle } from 'react-icons/fi';
import { itemsAPI } from '../services/api';
import { formatCurrency } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';

const Items = () => {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null });
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const fetchItems = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await itemsAPI.getAll({ search, page, limit: 10 });
      setItems(data.data);
      setPagination(data.pagination);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const openCreate = () => {
    setEditingItem(null);
    reset({ item_name: '', specification: '', unit_measure: '', quantity: 0, unit_price: 0 });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    reset({
      item_name: item.item_name,
      specification: item.specification,
      unit_measure: item.unit_measure,
      quantity: item.quantity,
      unit_price: item.unit_price,
    });
    setModalOpen(true);
  };

  const onSubmit = async (formData) => {
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        quantity: parseInt(formData.quantity),
        unit_price: parseFloat(formData.unit_price),
      };
      if (editingItem) {
        await itemsAPI.update(editingItem.item_id, payload);
        toast.success('Item updated successfully');
      } else {
        await itemsAPI.create(payload);
        toast.success('Item created successfully');
      }
      setModalOpen(false);
      fetchItems(pagination.page);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await itemsAPI.delete(deleteDialog.id);
      toast.success('Item deleted successfully');
      setDeleteDialog({ open: false, id: null });
      fetchItems(pagination.page);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Items Management</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Manage inventory and stock levels</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <FiPlus /> Add Item
        </button>
      </div>

      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-sm">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or specification..."
              className="input-field pl-10 py-2 text-sm"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner className="py-10" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    <th className="table-header">ID</th>
                    <th className="table-header">Item Name</th>
                    <th className="table-header">Specification</th>
                    <th className="table-header">Unit</th>
                    <th className="table-header">Qty</th>
                    <th className="table-header">Unit Price</th>
                    <th className="table-header">Total Qty</th>
                    <th className="table-header">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {items.map((item) => (
                    <tr key={item.item_id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="table-cell">{item.item_id}</td>
                      <td className="table-cell font-medium">{item.item_name}</td>
                      <td className="table-cell">{item.specification}</td>
                      <td className="table-cell">{item.unit_measure}</td>
                      <td className="table-cell">
                        <span className={`flex items-center gap-1 ${item.quantity <= 20 ? 'text-red-600 font-semibold' : ''}`}>
                          {item.quantity <= 20 && <FiAlertTriangle size={14} />}
                          {item.quantity}
                        </span>
                      </td>
                      <td className="table-cell">{formatCurrency(item.unit_price)}</td>
                      <td className="table-cell">{item.total_quantity}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <button onClick={() => openEdit(item)} className="p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg">
                            <FiEdit2 size={16} />
                          </button>
                          <button onClick={() => setDeleteDialog({ open: true, id: item.item_id })} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                            <FiTrash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={fetchItems}
            />
          </>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingItem ? 'Edit Item' : 'Add Item'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Item Name</label>
            <input {...register('item_name', { required: 'Required' })} className="input-field" />
            {errors.item_name && <p className="text-red-500 text-xs mt-1">{errors.item_name.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Specification</label>
            <input {...register('specification')} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Unit Measure</label>
              <input {...register('unit_measure', { required: 'Required' })} className="input-field" placeholder="e.g. Bag, Piece, Kg" />
              {errors.unit_measure && <p className="text-red-500 text-xs mt-1">{errors.unit_measure.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Quantity</label>
              <input
                {...register('quantity', { required: 'Required', min: { value: 0, message: 'Cannot be negative' } })}
                type="number"
                className="input-field"
              />
              {errors.quantity && <p className="text-red-500 text-xs mt-1">{errors.quantity.message}</p>}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Unit Price (RWF)</label>
            <input
              {...register('unit_price', { required: 'Required', min: { value: 0, message: 'Cannot be negative' } })}
              type="number"
              step="0.01"
              className="input-field"
            />
            {errors.unit_price && <p className="text-red-500 text-xs mt-1">{errors.unit_price.message}</p>}
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : editingItem ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, id: null })}
        onConfirm={handleDelete}
        title="Delete Item"
        message="Are you sure you want to delete this item?"
        loading={submitting}
      />
    </div>
  );
};

export default Items;
