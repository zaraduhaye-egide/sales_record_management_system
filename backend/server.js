const express = require('express');
const session = require('express-session');
const cors = require('cors');
require('dotenv').config({ override: true });

const { initializeDatabase } = require('./database/init');
const { initPool } = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const itemRoutes = require('./routes/itemRoutes');
const saleRoutes = require('./routes/saleRoutes');
const salesDetailRoutes = require('./routes/salesDetailRoutes');
const reportRoutes = require('./routes/reportRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const searchRoutes = require('./routes/searchRoutes');

const app = express();
const PORT = process.env.PORT || 7000;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'srms_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/sales-details', salesDetailRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/search', searchRoutes);

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'SRMS API is running.' });
});

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'SRMS Backend API',
    baseUrl: `http://localhost:${PORT}`,
    healthCheck: `http://localhost:${PORT}/api/health`,
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      items: '/api/items',
      sales: '/api/sales',
      reports: '/api/reports',
      dashboard: '/api/dashboard',
      search: '/api/search',
    },
  });
});

const startServer = async () => {
  try {
    await initializeDatabase();
    await initPool();

    const server = app.listen(PORT, () => {
      console.log('✓ Server Running');
      console.log(`  → API base URL: http://localhost:${PORT}`);
      console.log(`  → Health check: http://localhost:${PORT}/api/health`);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`\n✗ Port ${PORT} is already in use.`);
        console.error(`  Stop the other process or change PORT in backend/.env`);
        console.error(`  Windows: netstat -ano | findstr :${PORT}`);
        process.exit(1);
      }
      throw error;
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
