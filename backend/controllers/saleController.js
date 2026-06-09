const { getPool } = require('../config/db');

const getSales = async (req, res) => {
  try {
    const pool = getPool();
    const { search = '', page = 1, limit = 10, filter = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = `
      SELECT s.*, u.fullname as recorded_by
      FROM sales s
      JOIN users u ON s.user_id = u.user_id
      WHERE 1=1
    `;
    let countQuery = 'SELECT COUNT(*) as total FROM sales s WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (s.customer_name LIKE ? OR s.sale_id LIKE ? OR s.sale_date LIKE ?)';
      countQuery += ' AND (s.customer_name LIKE ? OR s.sale_id LIKE ? OR s.sale_date LIKE ?)';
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

    query += ' ORDER BY s.sale_date DESC, s.sale_id DESC LIMIT ? OFFSET ?';

    const [sales] = await pool.query(query, [...params, parseInt(limit), offset]);
    const [countResult] = await pool.query(countQuery, params);

    res.json({
      success: true,
      data: sales,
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

const createSale = async (req, res) => {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    const { customer_name, sale_date, items } = req.body;
    const user_id = req.session.user.user_id;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one item is required.' });
    }

    await connection.beginTransaction();

    let subtotalQty = 0;
    let totalAmount = 0;
    const validatedItems = [];

    for (const item of items) {
      const [itemRows] = await connection.query('SELECT * FROM items WHERE item_id = ?', [item.item_id]);
      if (itemRows.length === 0) {
        await connection.rollback();
        return res.status(404).json({ success: false, message: `Item ID ${item.item_id} not found.` });
      }

      const dbItem = itemRows[0];
      if (item.quantity_sold > dbItem.quantity) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${dbItem.item_name}. Available: ${dbItem.quantity}`,
        });
      }

      const subtotal = parseFloat(dbItem.unit_price) * parseInt(item.quantity_sold);
      subtotalQty += parseInt(item.quantity_sold);
      totalAmount += subtotal;

      validatedItems.push({
        item_id: item.item_id,
        quantity_sold: item.quantity_sold,
        subtotal_price: subtotal,
        unit_price: dbItem.unit_price,
      });
    }

    const [saleResult] = await connection.query(
      'INSERT INTO sales (customer_name, sale_date, subtotal_quantity, total_amount, user_id) VALUES (?, ?, ?, ?, ?)',
      [customer_name, sale_date, subtotalQty, totalAmount, user_id]
    );

    const saleId = saleResult.insertId;

    for (const vi of validatedItems) {
      await connection.query(
        'INSERT INTO sales_details (sale_id, item_id, quantity_sold, subtotal_price) VALUES (?, ?, ?, ?)',
        [saleId, vi.item_id, vi.quantity_sold, vi.subtotal_price]
      );
      await connection.query(
        'UPDATE items SET quantity = quantity - ?, total_quantity = total_quantity - ? WHERE item_id = ?',
        [vi.quantity_sold, vi.quantity_sold, vi.item_id]
      );
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Sale created successfully.',
      data: { sale_id: saleId },
    });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ success: false, message: error.message });
  } finally {
    connection.release();
  }
};

const updateSale = async (req, res) => {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    const { id } = req.params;
    const { customer_name, sale_date, items } = req.body;

    const [existingSale] = await connection.query('SELECT * FROM sales WHERE sale_id = ?', [id]);
    if (existingSale.length === 0) {
      return res.status(404).json({ success: false, message: 'Sale not found.' });
    }

    await connection.beginTransaction();

    const [oldDetails] = await connection.query(
      'SELECT * FROM sales_details WHERE sale_id = ?',
      [id]
    );

    for (const detail of oldDetails) {
      await connection.query(
        'UPDATE items SET quantity = quantity + ?, total_quantity = total_quantity + ? WHERE item_id = ?',
        [detail.quantity_sold, detail.quantity_sold, detail.item_id]
      );
    }

    await connection.query('DELETE FROM sales_details WHERE sale_id = ?', [id]);

    let subtotalQty = 0;
    let totalAmount = 0;

    for (const item of items) {
      const [itemRows] = await connection.query('SELECT * FROM items WHERE item_id = ?', [item.item_id]);
      if (itemRows.length === 0) {
        await connection.rollback();
        return res.status(404).json({ success: false, message: `Item ID ${item.item_id} not found.` });
      }

      const dbItem = itemRows[0];
      if (item.quantity_sold > dbItem.quantity) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${dbItem.item_name}. Available: ${dbItem.quantity}`,
        });
      }

      const subtotal = parseFloat(dbItem.unit_price) * parseInt(item.quantity_sold);
      subtotalQty += parseInt(item.quantity_sold);
      totalAmount += subtotal;

      await connection.query(
        'INSERT INTO sales_details (sale_id, item_id, quantity_sold, subtotal_price) VALUES (?, ?, ?, ?)',
        [id, item.item_id, item.quantity_sold, subtotal]
      );
      await connection.query(
        'UPDATE items SET quantity = quantity - ?, total_quantity = total_quantity - ? WHERE item_id = ?',
        [item.quantity_sold, item.quantity_sold, item.item_id]
      );
    }

    await connection.query(
      'UPDATE sales SET customer_name = ?, sale_date = ?, subtotal_quantity = ?, total_amount = ? WHERE sale_id = ?',
      [customer_name, sale_date, subtotalQty, totalAmount, id]
    );

    await connection.commit();

    res.json({ success: true, message: 'Sale updated successfully.' });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ success: false, message: error.message });
  } finally {
    connection.release();
  }
};

const deleteSale = async (req, res) => {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    const { id } = req.params;

    const [existingSale] = await connection.query('SELECT * FROM sales WHERE sale_id = ?', [id]);
    if (existingSale.length === 0) {
      return res.status(404).json({ success: false, message: 'Sale not found.' });
    }

    await connection.beginTransaction();

    const [details] = await connection.query(
      'SELECT * FROM sales_details WHERE sale_id = ?',
      [id]
    );

    for (const detail of details) {
      await connection.query(
        'UPDATE items SET quantity = quantity + ?, total_quantity = total_quantity + ? WHERE item_id = ?',
        [detail.quantity_sold, detail.quantity_sold, detail.item_id]
      );
    }

    await connection.query('DELETE FROM sales_details WHERE sale_id = ?', [id]);
    await connection.query('DELETE FROM sales WHERE sale_id = ?', [id]);

    await connection.commit();

    res.json({ success: true, message: 'Sale deleted and stock restored.' });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ success: false, message: error.message });
  } finally {
    connection.release();
  }
};

const getSaleById = async (req, res) => {
  try {
    const { id } = req.params;
    const pool = getPool();

    const [sales] = await pool.query(
      `SELECT s.*, u.fullname as recorded_by
       FROM sales s JOIN users u ON s.user_id = u.user_id
       WHERE s.sale_id = ?`,
      [id]
    );

    if (sales.length === 0) {
      return res.status(404).json({ success: false, message: 'Sale not found.' });
    }

    const [details] = await pool.query(
      `SELECT sd.*, i.item_name, i.specification, i.unit_measure, i.unit_price
       FROM sales_details sd
       JOIN items i ON sd.item_id = i.item_id
       WHERE sd.sale_id = ?`,
      [id]
    );

    res.json({
      success: true,
      data: { ...sales[0], items: details },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getSales, createSale, updateSale, deleteSale, getSaleById };
