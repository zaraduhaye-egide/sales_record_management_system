import { useState, useEffect, useCallback } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2, FiSearch } from 'react-icons/fi';
import { salesAPI, itemsAPI } from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';

const Sales = () => {
  const [sales, setSales] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null });
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, control, watch, formState: { errors } } = useForm({
    defaultValues: {
      customer_name: '',
      sale_date: new Date().toISOString().split('T')[0],
      items: [{ item_id: '', quantity_sold: 1 }],
    },
  });

  const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
  const watchedItems = watch('items');

  const fetchSales = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await salesAPI.getAll({ search, page, limit: 10, filter });
      setSales(data.data);
      setPagination(data.pagination);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  }, [search, filter]);

  useEffect(() => { fetchSales(); }, [fetchSales]);

  useEffect(() => {
    itemsAPI.getAllItems().then(({ data }) => setAllItems(data.data)).catch(() => {});
  }, []);

  const calcTotals = () => {
    let qty = 0;
    let amount = 0;
    watchedItems?.forEach((wi) => {
      const item = allItems.find((i) => i.item_id === parseInt(wi.item_id));
      if (item && wi.quantity_sold) {
        qty += parseInt(wi.quantity_sold);
        amount += parseFloat(item.unit_price) * parseInt(wi.quantity_sold);
      }
    });
    return { qty, amount };
  };

  const openCreate = () => {
    setEditingSale(null);
    reset({
      customer_name: '',
      sale_date: new Date().toISOString().split('T')[0],
      items: [{ item_id: '', quantity_sold: 1 }],
    });
    setModalOpen(true);
  };

  const openEdit = async (sale) => {
    try {
      const { data } = await salesAPI.getById(sale.sale_id);
      setEditingSale(sale);
      replace(data.data.items.map((i) => ({
        item_id: i.item_id.toString(),
        quantity_sold: i.quantity_sold,
      })));
      reset({
        customer_name: data.data.customer_name,
        sale_date: data.data.sale_date,
        items: data.data.items.map((i) => ({
          item_id: i.item_id.toString(),
          quantity_sold: i.quantity_sold,
        })),
      });
      setModalOpen(true);
    } catch {
      toast.error('Failed to load sale details');
    }
  };

  const onSubmit = async (formData) => {
    setSubmitting(true);
    try {
      const payload = {
        customer_name: formData.customer_name,
        sale_date: formData.sale_date,
        items: formData.items.map((i) => ({
          item_id: parseInt(i.item_id),
          quantity_sold: parseInt(i.quantity_sold),
        })),
      };

      if (editingSale) {
        await salesAPI.update(editingSale.sale_id, payload);
        toast.success('Sale updated successfully');
      } else {
        await salesAPI.create(payload);
        toast.success('Sale created successfully');
      }
      setModalOpen(false);
      fetchSales(pagination.page);
      itemsAPI.getAllItems().then(({ data }) => setAllItems(data.data));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await salesAPI.delete(deleteDialog.id);
      toast.success('Sale deleted and stock restored');
      setDeleteDialog({ open: false, id: null });
      fetchSales(pagination.page);
      itemsAPI.getAllItems().then(({ data }) => setAllItems(data.data));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed');
    } finally {
      setSubmitting(false);
    }
  };

  const totals = calcTotals();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Sales Management</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Record and manage sales transactions</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <FiPlus /> New Sale
        </button>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-sm">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by customer, ID, or date..."
              className="input-field pl-10 py-2 text-sm"
            />
          </div>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input-field py-2 text-sm w-auto">
            <option value="">All Time</option>
            <option value="daily">Today</option>
            <option value="weekly">This Week</option>
            <option value="monthly">This Month</option>
            <option value="yearly">This Year</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner className="py-10" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    <th className="table-header">Sale ID</th>
                    <th className="table-header">Customer</th>
                    <th className="table-header">Date</th>
                    <th className="table-header">Qty</th>
                    <th className="table-header">Amount</th>
                    <th className="table-header">Recorded By</th>
                    <th className="table-header">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {sales.map((sale) => (
                    <tr key={sale.sale_id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="table-cell font-medium">#{sale.sale_id}</td>
                      <td className="table-cell">{sale.customer_name}</td>
                      <td className="table-cell">{formatDate(sale.sale_date)}</td>
                      <td className="table-cell">{sale.subtotal_quantity}</td>
                      <td className="table-cell font-medium text-accent-600">{formatCurrency(sale.total_amount)}</td>
                      <td className="table-cell">{sale.recorded_by}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <button onClick={() => openEdit(sale)} className="p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg">
                            <FiEdit2 size={16} />
                          </button>
                          <button onClick={() => setDeleteDialog({ open: true, id: sale.sale_id })} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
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
              onPageChange={fetchSales}
            />
          </>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingSale ? 'Edit Sale' : 'New Sale'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Customer Name</label>
              <input {...register('customer_name', { required: 'Required' })} className="input-field" />
              {errors.customer_name && <p className="text-red-500 text-xs mt-1">{errors.customer_name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Sale Date</label>
              <input {...register('sale_date', { required: 'Required' })} type="date" className="input-field" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">Items</label>
              <button type="button" onClick={() => append({ item_id: '', quantity_sold: 1 })} className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
                <FiPlus size={14} /> Add Item
              </button>
            </div>
            {fields.map((field, index) => {
              const selectedItem = allItems.find((i) => i.item_id === parseInt(watchedItems?.[index]?.item_id));
              return (
                <div key={field.id} className="flex gap-3 items-start mb-3 p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                  <div className="flex-1">
                    <select
                      {...register(`items.${index}.item_id`, { required: 'Select item' })}
                      className="input-field text-sm"
                    >
                      <option value="">Select Item</option>
                      {allItems.map((item) => (
                        <option key={item.item_id} value={item.item_id}>
                          {item.item_name} (Stock: {item.quantity}) - {formatCurrency(item.unit_price)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-24">
                    <input
                      {...register(`items.${index}.quantity_sold`, { required: true, min: 1 })}
                      type="number"
                      min="1"
                      className="input-field text-sm"
                      placeholder="Qty"
                    />
                  </div>
                  <div className="w-28 text-sm pt-2 text-right">
                    {selectedItem && watchedItems?.[index]?.quantity_sold
                      ? formatCurrency(selectedItem.unit_price * watchedItems[index].quantity_sold)
                      : '-'}
                  </div>
                  {fields.length > 1 && (
                    <button type="button" onClick={() => remove(index)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                      <FiTrash2 size={16} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bg-primary-50 dark:bg-primary-900/20 p-4 rounded-lg flex justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Quantity</p>
              <p className="text-lg font-bold">{totals.qty}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Amount</p>
              <p className="text-lg font-bold text-accent-600">{formatCurrency(totals.amount)}</p>
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : editingSale ? 'Update Sale' : 'Create Sale'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, id: null })}
        onConfirm={handleDelete}
        title="Delete Sale"
        message="Are you sure? Stock will be restored automatically."
        loading={submitting}
      />
    </div>
  );
};

export default Sales;
