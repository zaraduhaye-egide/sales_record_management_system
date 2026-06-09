const { getPool } = require('../config/db');

const globalSearch = async (req, res) => {
  try {
    const pool = getPool();
    const { q = '' } = req.query;

    if (!q.trim()) {
      return res.json({
        success: true,
        data: { users: [], items: [], sales: [], salesDetails: [] },
      });
    }

    const searchParam = `%${q}%`;

    const [users] = await pool.query(
      'SELECT user_id, username, fullname, role FROM users WHERE username LIKE ? OR fullname LIKE ? LIMIT 10',
      [searchParam, searchParam]
    );

    const [items] = await pool.query(
      'SELECT item_id, item_name, specification, quantity, unit_price FROM items WHERE item_name LIKE ? OR specification LIKE ? LIMIT 10',
      [searchParam, searchParam]
    );

    const [sales] = await pool.query(
      'SELECT sale_id, customer_name, sale_date, total_amount FROM sales WHERE customer_name LIKE ? OR sale_id LIKE ? LIMIT 10',
      [searchParam, searchParam]
    );

    const [salesDetails] = await pool.query(
      `SELECT sd.sdetail_id, sd.sale_id, i.item_name, s.customer_name, sd.quantity_sold, sd.subtotal_price
       FROM sales_details sd
       JOIN items i ON sd.item_id = i.item_id
       JOIN sales s ON sd.sale_id = s.sale_id
       WHERE i.item_name LIKE ? OR s.customer_name LIKE ? OR sd.sale_id LIKE ?
       LIMIT 10`,
      [searchParam, searchParam, searchParam]
    );

    res.json({
      success: true,
      data: { users, items, sales, salesDetails },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { globalSearch };
