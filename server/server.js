require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), override: true });

const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase } = require('./db/database');
const analyzeRoutes = require('./routes/analyze');
const historyRoutes = require('./routes/history');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve frontend
app.use(express.static(path.join(__dirname, '..', 'client')));

// API Routes
app.use('/api/analyze', analyzeRoutes);
app.use('/api/history', historyRoutes);

// Serve uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// Initialize
async function start() {
  try {
    initDatabase();
    console.log('📦 Database initialized');

    app.listen(PORT, () => {
      console.log(`\n🛡️  Fake News Detector API running at http://localhost:${PORT}`);
      console.log(`📊 API docs: http://localhost:${PORT}/api/health`);
      console.log(`🌐 Frontend: http://localhost:${PORT}\n`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();

// Trigger nodemon restart

// Trigger nodemon restart 2

// Trigger nodemon restart 3

// Trigger nodemon restart 4

// Trigger nodemon restart 5

// Trigger nodemon restart 6

// Trigger nodemon restart 7

// Trigger nodemon restart 8
