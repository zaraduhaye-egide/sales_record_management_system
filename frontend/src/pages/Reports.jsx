import { useState } from 'react';
import { FiPrinter, FiDownload, FiCalendar } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { reportsAPI } from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';
import { exportToPDF, printReport } from '../utils/pdfExport';
import ReportTemplate from '../components/ReportTemplate';
import LoadingSpinner from '../components/LoadingSpinner';

const TABS = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
  { id: 'custom', label: 'Custom Date' },
];

const detailColumns = [
  { key: 'sale_date', label: 'Sale Date', format: formatDate },
  { key: 'customer_name', label: 'Customer' },
  { key: 'item_name', label: 'Item' },
  { key: 'specification', label: 'Specification' },
  { key: 'unit_measure', label: 'Unit' },
  { key: 'unit_price', label: 'Unit Price', format: formatCurrency },
  { key: 'quantity_sold', label: 'Qty Sold' },
  { key: 'subtotal_price', label: 'Subtotal', format: formatCurrency },
];

const weeklyColumns = [
  { key: 'sale_date', label: 'Date', format: formatDate },
  { key: 'sales_count', label: 'Sales Count' },
  { key: 'total_quantity', label: 'Total Quantity' },
  { key: 'total_revenue', label: 'Revenue', format: formatCurrency },
];

const monthlyColumns = [
  { key: 'week_number', label: 'Week' },
  { key: 'sales_count', label: 'Sales Count' },
  { key: 'total_quantity', label: 'Total Quantity' },
  { key: 'total_revenue', label: 'Revenue', format: formatCurrency },
];

const yearlyColumns = [
  { key: 'month', label: 'Month' },
  { key: 'sales_count', label: 'Sales Count' },
  { key: 'total_quantity', label: 'Total Quantity' },
  { key: 'total_revenue', label: 'Revenue', format: formatCurrency },
];

const Reports = () => {
  const [activeTab, setActiveTab] = useState('daily');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dailyDate, setDailyDate] = useState(new Date().toISOString().split('T')[0]);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const generateReport = async () => {
    setLoading(true);
    try {
      let response;
      switch (activeTab) {
        case 'daily':
          response = await reportsAPI.daily({ date: dailyDate });
          break;
        case 'weekly':
          response = await reportsAPI.weekly();
          break;
        case 'monthly':
          response = await reportsAPI.monthly();
          break;
        case 'yearly':
          response = await reportsAPI.yearly();
          break;
        case 'custom':
          if (!customFrom || !customTo) {
            toast.error('Please select both From and To dates');
            setLoading(false);
            return;
          }
          response = await reportsAPI.custom({ from: customFrom, to: customTo });
          break;
        default:
          break;
      }
      setReportData(response.data.data);
      toast.success('Report generated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const getColumns = () => {
    if (activeTab === 'daily' || activeTab === 'custom') return detailColumns;
    if (activeTab === 'weekly') return weeklyColumns;
    if (activeTab === 'monthly') return monthlyColumns;
    return yearlyColumns;
  };

  const handleExportPDF = async () => {
    if (!reportData) return;
    await exportToPDF('report-content', `${activeTab}-report.pdf`);
    toast.success('PDF exported');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reports Center</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Generate and export sales reports</p>
      </div>

      <div className="card no-print">
        <div className="flex flex-wrap gap-2 mb-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setReportData(null); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 mb-6">
          {activeTab === 'daily' && (
            <div>
              <label className="block text-sm font-medium mb-1">Report Date</label>
              <input
                type="date"
                value={dailyDate}
                onChange={(e) => setDailyDate(e.target.value)}
                className="input-field py-2 text-sm"
              />
            </div>
          )}
          {activeTab === 'custom' && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">From Date</label>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="input-field py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">To Date</label>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="input-field py-2 text-sm"
                />
              </div>
            </>
          )}
          <button onClick={generateReport} disabled={loading} className="btn-primary flex items-center gap-2">
            <FiCalendar />
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
        </div>

        {reportData && (
          <div className="flex gap-3">
            <button onClick={printReport} className="btn-secondary flex items-center gap-2">
              <FiPrinter /> Print
            </button>
            <button onClick={handleExportPDF} className="btn-accent flex items-center gap-2">
              <FiDownload /> Export PDF
            </button>
          </div>
        )}
      </div>

      {loading && <LoadingSpinner className="py-10" />}

      {reportData && !loading && (
        <div className="card overflow-hidden">
          <ReportTemplate
            id="report-content"
            title={reportData.title}
            period={reportData.period}
            rows={reportData.rows}
            totals={reportData.totals}
            columns={getColumns()}
          />
        </div>
      )}
    </div>
  );
};

export default Reports;
