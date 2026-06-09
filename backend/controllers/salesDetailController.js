const { getPool } = require('../config/db');

const getSalesDetails = async (req, res) => {
  try {
    const pool = getPool();
    const { search = '', page = 1, limit = 10, filter = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = `
      SELECT sd.sdetail_id, sd.sale_id, sd.quantity_sold, sd.subtotal_price,
             i.item_name, i.specification, i.unit_measure, i.unit_price,
             s.sale_date, s.customer_name
      FROM sales_details sd
      JOIN items i ON sd.item_id = i.item_id
      JOIN sales s ON sd.sale_id = s.sale_id
      WHERE 1=1
    `;
    let countQuery = `
      SELECT COUNT(*) as total
      FROM sales_details sd
      JOIN items i ON sd.item_id = i.item_id
      JOIN sales s ON sd.sale_id = s.sale_id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ' AND (i.item_name LIKE ? OR s.customer_name LIKE ? OR sd.sale_id LIKE ?)';
      countQuery += ' AND (i.item_name LIKE ? OR s.customer_name LIKE ? OR sd.sale_id LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    if (filter === 'daily') {
      query += ' AND s.sale_date = CURDATE()';
      countQuery += ' AND s.sale_date = CURDATE()';
    } else if (filter === 'weekly') {
      query += ' AND s.sale_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)';
      countQuery += ' AND s.sale_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)';
    } else if (filter === 'monthly') {
      query += ' AND MONTH(s.sale_date) = MONTH(CURDATE()) AND YEAR(s.sale_date) = YEAR(CURDATE())';
      countQuery += ' AND MONTH(s.sale_date) = MONTH(CURDATE()) AND YEAR(s.sale_date) = YEAR(CURDATE())';
    } else if (filter === 'yearly') {
      query += ' AND YEAR(s.sale_date) = YEAR(CURDATE())';
      countQuery += ' AND YEAR(s.sale_date) = YEAR(CURDATE())';
    }

    query += ' ORDER BY s.sale_date DESC, sd.sdetail_id DESC LIMIT ? OFFSET ?';

    const [details] = await pool.query(query, [...params, parseInt(limit), offset]);
    const [countResult] = await pool.query(countQuery, params);

    res.json({
      success: true,
      data: details,
      pagination: {
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getSalesDetailById = async (req, res) => {
  try {
    const { id } = req.params;
    const pool = getPool();

    const [details] = await pool.query(
      `SELECT sd.*, i.item_name, i.specification, i.unit_measure, i.unit_price,
              s.sale_date, s.customer_name
       FROM sales_details sd
       JOIN items i ON sd.item_id = i.item_id
       JOIN sales s ON sd.sale_id = s.sale_id
       WHERE sd.sdetail_id = ?`,
      [id]
    );

    if (details.length === 0) {
      return res.status(404).json({ success: false, message: 'Sales detail not found.' });
    }

    res.json({ success: true, data: details[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getSalesDetails, getSalesDetailById };
