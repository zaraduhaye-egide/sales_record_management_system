const { getPool } = require('../config/db');

const getDashboardStats = async (req, res) => {
  try {
    const pool = getPool();

    const [totalUsers] = await pool.query('SELECT COUNT(*) as count FROM users');
    const [totalItems] = await pool.query('SELECT COUNT(*) as count FROM items');
    const [totalSales] = await pool.query('SELECT COUNT(*) as count FROM sales');
    const [totalRevenue] = await pool.query('SELECT COALESCE(SUM(total_amount), 0) as total FROM sales');
    const [totalQtySold] = await pool.query('SELECT COALESCE(SUM(subtotal_quantity), 0) as total FROM sales');

    const [todaySales] = await pool.query(
      'SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as revenue FROM sales WHERE sale_date = CURDATE()'
    );
    const [weeklySales] = await pool.query(
      'SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as revenue FROM sales WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)'
    );
    const [monthlySales] = await pool.query(
      'SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as revenue FROM sales WHERE MONTH(sale_date) = MONTH(CURDATE()) AND YEAR(sale_date) = YEAR(CURDATE())'
    );
    const [yearlySales] = await pool.query(
      'SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as revenue FROM sales WHERE YEAR(sale_date) = YEAR(CURDATE())'
    );

    const [dailyChart] = await pool.query(`
      SELECT DATE(sale_date) as date, COUNT(*) as sales_count, COALESCE(SUM(total_amount), 0) as revenue
      FROM sales
      WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      GROUP BY DATE(sale_date)
      ORDER BY date ASC
    `);

    const [weeklyChart] = await pool.query(`
      SELECT YEARWEEK(sale_date, 1) as week, COUNT(*) as sales_count, COALESCE(SUM(total_amount), 0) as revenue
      FROM sales
      WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 12 WEEK)
      GROUP BY YEARWEEK(sale_date, 1)
      ORDER BY week ASC
    `);

    const [monthlyChart] = await pool.query(`
      SELECT DATE_FORMAT(sale_date, '%Y-%m') as month, COUNT(*) as sales_count, COALESCE(SUM(total_amount), 0) as revenue
      FROM sales
      WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
      GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
      ORDER BY month ASC
    `);

    const [revenueTrend] = await pool.query(`
      SELECT DATE(sale_date) as date, COALESCE(SUM(total_amount), 0) as revenue
      FROM sales
      WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 60 DAY)
      GROUP BY DATE(sale_date)
      ORDER BY date ASC
    `);

    const [topItems] = await pool.query(`
      SELECT i.item_name, SUM(sd.quantity_sold) as total_sold, SUM(sd.subtotal_price) as total_revenue
      FROM sales_details sd
      JOIN items i ON sd.item_id = i.item_id
      GROUP BY i.item_id, i.item_name
      ORDER BY total_sold DESC
      LIMIT 10
    `);

    const [lowStock] = await pool.query(
      'SELECT * FROM items WHERE quantity <= 20 ORDER BY quantity ASC LIMIT 5'
    );

    res.json({
      success: true,
      data: {
        cards: {
          totalUsers: totalUsers[0].count,
          totalItems: totalItems[0].count,
          totalSales: totalSales[0].count,
          totalRevenue: parseFloat(totalRevenue[0].total),
          totalQuantitySold: totalQtySold[0].total,
          todaySales: todaySales[0].count,
          todayRevenue: parseFloat(todaySales[0].revenue),
          weeklySales: weeklySales[0].count,
          weeklyRevenue: parseFloat(weeklySales[0].revenue),
          monthlySales: monthlySales[0].count,
          monthlyRevenue: parseFloat(monthlySales[0].revenue),
          yearlySales: yearlySales[0].count,
          yearlyRevenue: parseFloat(yearlySales[0].revenue),
        },
        charts: {
          daily: dailyChart,
          weekly: weeklyChart,
          monthly: monthlyChart,
          revenueTrend,
          topItems,
        },
        lowStock,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getDashboardStats };
