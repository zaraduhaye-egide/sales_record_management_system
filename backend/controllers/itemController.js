const { getPool } = require('../config/db');

const getItems = async (req, res) => {
  try {
    const pool = getPool();
    const { search = '', page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = 'SELECT * FROM items WHERE 1=1';
    let countQuery = 'SELECT COUNT(*) as total FROM items WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (item_name LIKE ? OR specification LIKE ?)';
      countQuery += ' AND (item_name LIKE ? OR specification LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';

    const [items] = await pool.query(query, [...params, parseInt(limit), offset]);
    const [countResult] = await pool.query(countQuery, params);

    res.json({
      success: true,
      data: items,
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

const getAllItems = async (req, res) => {
  try {
    const pool = getPool();
    const [items] = await pool.query('SELECT * FROM items ORDER BY item_name ASC');
    res.json({ success: true, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createItem = async (req, res) => {
  try {
    const { item_name, specification, unit_measure, quantity, unit_price } = req.body;
    const pool = getPool();
    const total_quantity = parseInt(quantity);

    const [result] = await pool.query(
      'INSERT INTO items (item_name, specification, unit_measure, quantity, unit_price, total_quantity) VALUES (?, ?, ?, ?, ?, ?)',
      [item_name, specification || '', unit_measure, quantity, unit_price, total_quantity]
    );

    res.status(201).json({
      success: true,
      message: 'Item created successfully.',
      data: { item_id: result.insertId },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { item_name, specification, unit_measure, quantity, unit_price } = req.body;
    const pool = getPool();

    const [existing] = await pool.query('SELECT * FROM items WHERE item_id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    const oldItem = existing[0];
    const qtyDiff = parseInt(quantity) - parseInt(oldItem.quantity);
    const newTotalQty = parseInt(oldItem.total_quantity) + qtyDiff;

    await pool.query(
      'UPDATE items SET item_name = ?, specification = ?, unit_measure = ?, quantity = ?, unit_price = ?, total_quantity = ? WHERE item_id = ?',
      [item_name, specification || '', unit_measure, quantity, unit_price, newTotalQty, id]
    );

    res.json({ success: true, message: 'Item updated successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    const pool = getPool();

    const [used] = await pool.query(
      'SELECT sdetail_id FROM sales_details WHERE item_id = ? LIMIT 1',
      [id]
    );
    if (used.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete item used in sales records.',
      });
    }

    const [result] = await pool.query('DELETE FROM items WHERE item_id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    res.json({ success: true, message: 'Item deleted successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getItems, getAllItems, createItem, updateItem, deleteItem };
