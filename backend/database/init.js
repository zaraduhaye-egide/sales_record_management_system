const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const DB_NAME = process.env.DB_NAME || 'SRMS';

const createTables = async (connection) => {
  await connection.query(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(50) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      fullname VARCHAR(100) NOT NULL,
      role ENUM('admin', 'staff') NOT NULL DEFAULT 'staff',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_username (username),
      INDEX idx_fullname (fullname)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS items (
      item_id INT AUTO_INCREMENT PRIMARY KEY,
      item_name VARCHAR(100) NOT NULL,
      specification VARCHAR(255) DEFAULT '',
      unit_measure VARCHAR(50) NOT NULL,
      quantity INT NOT NULL DEFAULT 0,
      unit_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      total_quantity INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_item_name (item_name),
      INDEX idx_specification (specification)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS sales (
      sale_id INT AUTO_INCREMENT PRIMARY KEY,
      customer_name VARCHAR(100) NOT NULL,
      sale_date DATE NOT NULL,
      subtotal_quantity INT NOT NULL DEFAULT 0,
      total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      user_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
      INDEX idx_customer_name (customer_name),
      INDEX idx_sale_date (sale_date),
      INDEX idx_user_id (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS sales_details (
      sdetail_id INT AUTO_INCREMENT PRIMARY KEY,
      sale_id INT NOT NULL,
      item_id INT NOT NULL,
      quantity_sold INT NOT NULL DEFAULT 0,
      subtotal_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sale_id) REFERENCES sales(sale_id) ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY (item_id) REFERENCES items(item_id) ON DELETE RESTRICT ON UPDATE CASCADE,
      INDEX idx_sale_id (sale_id),
      INDEX idx_item_id (item_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
};

const seedAdmin = async (connection) => {
  const [existing] = await connection.query(
    'SELECT user_id FROM users WHERE username = ?',
    ['chaban']
  );

  if (existing.length === 0) {
    const hashedPassword = await bcrypt.hash('mama@20066', 10);
    await connection.query(
      'INSERT INTO users (username, password, fullname, role) VALUES (?, ?, ?, ?)',
      ['chaban', hashedPassword, 'Chaban Admin', 'admin']
    );
    console.log('✓ Admin Account Ready');
  } else {
    console.log('✓ Admin Account Ready');
  }
};

const seedSampleData = async (connection) => {
  const [users] = await connection.query('SELECT COUNT(*) as count FROM users');
  const [items] = await connection.query('SELECT COUNT(*) as count FROM items');

  if (parseInt(users[0].count) <= 1 && parseInt(items[0].count) === 0) {
    const hashedPassword = await bcrypt.hash('staff123', 10);
    await connection.query(
      'INSERT INTO users (username, password, fullname, role) VALUES (?, ?, ?, ?)',
      ['jean', hashedPassword, 'Jean Mukamana', 'staff']
    );

    const sampleItems = [
      ['Cement Bag 50kg', 'Portland cement grade 42.5', 'Bag', 500, 12500, 500],
      ['Steel Bar 12mm', 'High tensile reinforcement bar', 'Piece', 200, 8500, 200],
      ['Hammer', 'Claw hammer 500g', 'Piece', 150, 3500, 150],
      ['Nails 3 inch', 'Galvanized steel nails', 'Kg', 300, 1200, 300],
      ['Paint Bucket 20L', 'White emulsion interior paint', 'Bucket', 80, 45000, 80],
      ['Wheelbarrow', 'Heavy duty construction wheelbarrow', 'Piece', 45, 65000, 45],
      ['PVC Pipe 4 inch', 'Pressure rated PVC pipe', 'Meter', 250, 3200, 250],
      ['Safety Helmet', 'Industrial safety helmet yellow', 'Piece', 120, 5500, 120],
    ];

    for (const item of sampleItems) {
      await connection.query(
        'INSERT INTO items (item_name, specification, unit_measure, quantity, unit_price, total_quantity) VALUES (?, ?, ?, ?, ?, ?)',
        item
      );
    }

    const [adminUser] = await connection.query('SELECT user_id FROM users WHERE username = ?', ['chaban']);
    const adminId = adminUser[0].user_id;

    const today = new Date();
    const formatDate = (d) => d.toISOString().split('T')[0];

    const salesData = [
      { customer: 'Kigali Construction Ltd', daysAgo: 0, items: [{ itemId: 1, qty: 10 }, { itemId: 3, qty: 5 }] },
      { customer: 'Rwanda Builders Co', daysAgo: 1, items: [{ itemId: 2, qty: 20 }] },
      { customer: 'East Africa Supplies', daysAgo: 3, items: [{ itemId: 4, qty: 50 }, { itemId: 5, qty: 2 }] },
      { customer: 'Musanze Hardware', daysAgo: 7, items: [{ itemId: 6, qty: 3 }] },
      { customer: 'Huye Contractors', daysAgo: 15, items: [{ itemId: 7, qty: 30 }, { itemId: 8, qty: 10 }] },
      { customer: 'Gisenyi Materials', daysAgo: 30, items: [{ itemId: 1, qty: 25 }] },
      { customer: 'Kigali Construction Ltd', daysAgo: 45, items: [{ itemId: 5, qty: 5 }, { itemId: 2, qty: 15 }] },
    ];

    for (const sale of salesData) {
      const saleDate = new Date(today);
      saleDate.setDate(saleDate.getDate() - sale.daysAgo);

      let subtotalQty = 0;
      let totalAmount = 0;
      const detailRows = [];

      for (const si of sale.items) {
        const [itemRows] = await connection.query('SELECT * FROM items WHERE item_id = ?', [si.itemId]);
        if (itemRows.length === 0) continue;
        const item = itemRows[0];
        const subtotal = parseFloat(item.unit_price) * si.qty;
        subtotalQty += si.qty;
        totalAmount += subtotal;
        detailRows.push({ itemId: si.itemId, qty: si.qty, subtotal, unitPrice: item.unit_price });
      }

      const [saleResult] = await connection.query(
        'INSERT INTO sales (customer_name, sale_date, subtotal_quantity, total_amount, user_id) VALUES (?, ?, ?, ?, ?)',
        [sale.customer, formatDate(saleDate), subtotalQty, totalAmount, adminId]
      );

      const saleId = saleResult.insertId;

      for (const detail of detailRows) {
        await connection.query(
          'INSERT INTO sales_details (sale_id, item_id, quantity_sold, subtotal_price) VALUES (?, ?, ?, ?)',
          [saleId, detail.itemId, detail.qty, detail.subtotal]
        );
        await connection.query(
          'UPDATE items SET quantity = quantity - ?, total_quantity = total_quantity - ? WHERE item_id = ?',
          [detail.qty, detail.qty, detail.itemId]
        );
      }
    }

    console.log('✓ Sample Data Seeded');
  }
};

const initializeDatabase = async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  });

  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
    console.log('✓ Database Connected');

    await connection.query(`USE \`${DB_NAME}\``);
    console.log('✓ Database Verified');

    await createTables(connection);
    console.log('✓ Tables Created');

    await seedAdmin(connection);
    await seedSampleData(connection);
  } finally {
    await connection.end();
  }
};

module.exports = { initializeDatabase };
