import { useState, useEffect } from 'react';
import {
  FiUsers, FiPackage, FiShoppingCart, FiDollarSign,
  FiTrendingUp, FiCalendar, FiAlertTriangle,
} from 'react-icons/fi';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { dashboardAPI } from '../services/api';
import { formatCurrency } from '../utils/formatters';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: res } = await dashboardAPI.getStats();
        setData(res.data);
      } catch {
        /* handled by interceptor */
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingSpinner size="lg" className="py-20" />;
  if (!data) return null;

  const { cards, charts, lowStock } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Overview of your sales operations</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <StatCard title="Total Users" value={cards.totalUsers} icon={FiUsers} color="primary" />
        <StatCard title="Total Items" value={cards.totalItems} icon={FiPackage} color="accent" />
        <StatCard title="Total Sales" value={cards.totalSales} icon={FiShoppingCart} color="orange" />
        <StatCard title="Total Revenue" value={formatCurrency(cards.totalRevenue)} icon={FiDollarSign} color="purple" />
        <StatCard title="Quantity Sold" value={cards.totalQuantitySold} icon={FiTrendingUp} color="primary" />
        <StatCard title="Today's Sales" value={cards.todaySales} icon={FiCalendar} color="accent" subtitle={formatCurrency(cards.todayRevenue)} />
        <StatCard title="Weekly Sales" value={cards.weeklySales} icon={FiCalendar} color="orange" subtitle={formatCurrency(cards.weeklyRevenue)} />
        <StatCard title="Monthly Sales" value={cards.monthlySales} icon={FiCalendar} color="purple" subtitle={formatCurrency(cards.monthlyRevenue)} />
      </div>

      {lowStock?.length > 0 && (
        <div className="card border-l-4 border-l-red-500">
          <div className="flex items-center gap-2 mb-3">
            <FiAlertTriangle className="text-red-500" />
            <h3 className="font-semibold text-red-600">Low Stock Alert</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {lowStock.map((item) => (
              <div key={item.item_id} className="flex justify-between items-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <span className="text-sm font-medium">{item.item_name}</span>
                <span className="text-sm text-red-600 font-bold">{item.quantity} left</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Daily Sales (30 Days)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={charts.daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="revenue" fill="#3b82f6" name="Revenue" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Revenue Trend (60 Days)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={charts.revenueTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Weekly Sales</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={charts.weekly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="week" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="sales_count" fill="#3b82f6" name="Sales Count" radius={[4, 4, 0, 0]} />
              <Bar dataKey="revenue" fill="#10b981" name="Revenue" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Top Selling Items</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={charts.topItems} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" tick={{ fontSize: 10 }} />
              <YAxis dataKey="item_name" type="category" tick={{ fontSize: 10 }} width={100} />
              <Tooltip />
              <Bar dataKey="total_sold" fill="#8b5cf6" name="Qty Sold" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
