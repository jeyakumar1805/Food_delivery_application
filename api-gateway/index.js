const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'API Gateway is running' });
});

// Restaurant Service
app.use('/api/restaurants', createProxyMiddleware({
  target: process.env.RESTAURANT_SERVICE_URL || 'http://localhost:3001',
  changeOrigin: true,
  pathRewrite: { '^/api/restaurants': '/' },
  onError: (err, req, res) => {
    console.error('Restaurant Service Error:', err);
    res.status(500).json({ error: 'Restaurant Service is unavailable' });
  }
}));

// Order Service
app.use('/api/orders', createProxyMiddleware({
  target: process.env.ORDER_SERVICE_URL || 'http://localhost:3002',
  changeOrigin: true,
  pathRewrite: { '^/api/orders': '/' },
  onError: (err, req, res) => {
    console.error('Order Service Error:', err);
    res.status(500).json({ error: 'Order Service is unavailable' });
  }
}));

// Delivery Service
app.use('/api/delivery', createProxyMiddleware({
  target: process.env.DELIVERY_SERVICE_URL || 'http://localhost:3003',
  changeOrigin: true,
  pathRewrite: { '^/api/delivery': '/' },
  onError: (err, req, res) => {
    console.error('Delivery Service Error:', err);
    res.status(500).json({ error: 'Delivery Service is unavailable' });
  }
}));

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('API Gateway Error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
