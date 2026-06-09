const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');

const getUsers = async (req, res) => {
  try {
    const pool = getPool();
    const { search = '', page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = 'SELECT user_id, username, fullname, role, created_at FROM users WHERE 1=1';
    let countQuery = 'SELECT COUNT(*) as total FROM users WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (username LIKE ? OR fullname LIKE ?)';
      countQuery += ' AND (username LIKE ? OR fullname LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';

    const [users] = await pool.query(query, [...params, parseInt(limit), offset]);
    const [countResult] = await pool.query(countQuery, params);

    res.json({
      success: true,
      data: users,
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

const createUser = async (req, res) => {
  try {
    const { username, password, fullname, role } = req.body;
    const pool = getPool();

    const [existing] = await pool.query('SELECT user_id FROM users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Username already exists.' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, password, fullname, role) VALUES (?, ?, ?, ?)',
      [username, hashed, fullname, role || 'staff']
    );

    res.status(201).json({
      success: true,
      message: 'User created successfully.',
      data: { user_id: result.insertId, username, fullname, role: role || 'staff' },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { username, password, fullname, role } = req.body;
    const pool = getPool();

    const [existing] = await pool.query('SELECT user_id FROM users WHERE user_id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const [dup] = await pool.query(
      'SELECT user_id FROM users WHERE username = ? AND user_id != ?',
      [username, id]
    );
    if (dup.length > 0) {
      return res.status(400).json({ success: false, message: 'Username already exists.' });
    }

    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      await pool.query(
        'UPDATE users SET username = ?, password = ?, fullname = ?, role = ? WHERE user_id = ?',
        [username, hashed, fullname, role, id]
      );
    } else {
      await pool.query(
        'UPDATE users SET username = ?, fullname = ?, role = ? WHERE user_id = ?',
        [username, fullname, role, id]
      );
    }

    res.json({ success: true, message: 'User updated successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const pool = getPool();

    if (parseInt(id) === req.session.user.user_id) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account.' });
    }

    const [sales] = await pool.query('SELECT sale_id FROM sales WHERE user_id = ? LIMIT 1', [id]);
    if (sales.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete user with existing sales records.',
      });
    }

    const [result] = await pool.query('DELETE FROM users WHERE user_id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({ success: true, message: 'User deleted successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getUsers, createUser, updateUser, deleteUser };
