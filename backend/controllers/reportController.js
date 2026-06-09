const { getPool } = require('../config/db');

const getDetailRows = async (pool, dateCondition, params = []) => {
  const [rows] = await pool.query(
    `SELECT s.sale_date, s.customer_name, i.item_name, i.specification,
            i.unit_measure, i.unit_price, sd.quantity_sold, sd.subtotal_price
     FROM sales_details sd
     JOIN sales s ON sd.sale_id = s.sale_id
     JOIN items i ON sd.item_id = i.item_id
     WHERE ${dateCondition}
     ORDER BY s.sale_date DESC, s.sale_id DESC`,
    params
  );
  return rows;
};

const calcTotals = (rows) => {
  const totalQuantity = rows.reduce((sum, r) => sum + parseInt(r.quantity_sold), 0);
  const totalRevenue = rows.reduce((sum, r) => sum + parseFloat(r.subtotal_price), 0);
  return { totalQuantity, totalRevenue };
};

const getDailyReport = async (req, res) => {
  try {
    const pool = getPool();
    const { date } = req.query;
    const reportDate = date || new Date().toISOString().split('T')[0];

    const rows = await getDetailRows(pool, 's.sale_date = ?', [reportDate]);
    const totals = calcTotals(rows);

    res.json({
      success: true,
      data: {
        title: 'Daily Sales Report',
        period: reportDate,
        rows,
        totals,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getWeeklyReport = async (req, res) => {
  try {
    const pool = getPool();

    const [summary] = await pool.query(`
      SELECT DATE(sale_date) as sale_date, COUNT(DISTINCT sale_id) as sales_count,
             SUM(subtotal_quantity) as total_quantity, SUM(total_amount) as total_revenue
      FROM sales
      WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(sale_date)
      ORDER BY sale_date DESC
    `);

    const totals = summary.reduce(
      (acc, row) => ({
        totalQuantity: acc.totalQuantity + parseInt(row.total_quantity || 0),
        totalRevenue: acc.totalRevenue + parseFloat(row.total_revenue || 0),
      }),
      { totalQuantity: 0, totalRevenue: 0 }
    );

    res.json({
      success: true,
      data: {
        title: 'Weekly Sales Report',
        period: 'Last 7 Days',
        rows: summary,
        totals,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMonthlyReport = async (req, res) => {
  try {
    const pool = getPool();

    const [summary] = await pool.query(`
      SELECT WEEK(sale_date, 1) as week_number, COUNT(DISTINCT sale_id) as sales_count,
             SUM(subtotal_quantity) as total_quantity, SUM(total_amount) as total_revenue
      FROM sales
      WHERE MONTH(sale_date) = MONTH(CURDATE()) AND YEAR(sale_date) = YEAR(CURDATE())
      GROUP BY WEEK(sale_date, 1)
      ORDER BY week_number ASC
    `);

    const totals = summary.reduce(
      (acc, row) => ({
        totalQuantity: acc.totalQuantity + parseInt(row.total_quantity || 0),
        totalRevenue: acc.totalRevenue + parseFloat(row.total_revenue || 0),
      }),
      { totalQuantity: 0, totalRevenue: 0 }
    );

    res.json({
      success: true,
      data: {
        title: 'Monthly Sales Report',
        period: new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
        rows: summary,
        totals,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getYearlyReport = async (req, res) => {
  try {
    const pool = getPool();

    const [summary] = await pool.query(`
      SELECT DATE_FORMAT(sale_date, '%Y-%m') as month, COUNT(DISTINCT sale_id) as sales_count,
             SUM(subtotal_quantity) as total_quantity, SUM(total_amount) as total_revenue
      FROM sales
      WHERE YEAR(sale_date) = YEAR(CURDATE())
      GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
      ORDER BY month ASC
    `);

    const totals = summary.reduce(
      (acc, row) => ({
        totalQuantity: acc.totalQuantity + parseInt(row.total_quantity || 0),
        totalRevenue: acc.totalRevenue + parseFloat(row.total_revenue || 0),
      }),
      { totalQuantity: 0, totalRevenue: 0 }
    );

    res.json({
      success: true,
      data: {
        title: 'Yearly Sales Report',
        period: new Date().getFullYear().toString(),
        rows: summary,
        totals,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getCustomReport = async (req, res) => {
  try {
    const pool = getPool();
    const { from, to } = req.query;

    if (!from || !to) {
      return res.status(400).json({ success: false, message: 'From and To dates are required.' });
    }

    const rows = await getDetailRows(pool, 's.sale_date BETWEEN ? AND ?', [from, to]);
    const totals = calcTotals(rows);

    res.json({
      success: true,
      data: {
        title: 'Custom Date Range Report',
        period: `${from} to ${to}`,
        rows,
        totals,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getDailyReport,
  getWeeklyReport,
  getMonthlyReport,
  getYearlyReport,
  getCustomReport,
};
