import { useState, useEffect, useCallback } from 'react';
import { FiSearch } from 'react-icons/fi';
import { salesDetailsAPI } from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import Pagination from '../components/Pagination';

const SalesDetails = () => {
  const [details, setDetails] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchDetails = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await salesDetailsAPI.getAll({ search, page, limit: 10, filter });
      setDetails(data.data);
      setPagination(data.pagination);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  }, [search, filter]);

  useEffect(() => { fetchDetails(); }, [fetchDetails]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Sales Details</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">View detailed breakdown of all sales</p>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-sm">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by item, customer, or sale ID..."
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
                    <th className="table-header">Item</th>
                    <th className="table-header">Specification</th>
                    <th className="table-header">Unit</th>
                    <th className="table-header">Unit Price</th>
                    <th className="table-header">Qty Sold</th>
                    <th className="table-header">Subtotal</th>
                    <th className="table-header">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {details.map((d) => (
                    <tr key={d.sdetail_id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="table-cell font-medium">#{d.sale_id}</td>
                      <td className="table-cell">{d.customer_name}</td>
                      <td className="table-cell">{d.item_name}</td>
                      <td className="table-cell">{d.specification}</td>
                      <td className="table-cell">{d.unit_measure}</td>
                      <td className="table-cell">{formatCurrency(d.unit_price)}</td>
                      <td className="table-cell">{d.quantity_sold}</td>
                      <td className="table-cell font-medium text-accent-600">{formatCurrency(d.subtotal_price)}</td>
                      <td className="table-cell">{formatDate(d.sale_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={fetchDetails}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default SalesDetails;
