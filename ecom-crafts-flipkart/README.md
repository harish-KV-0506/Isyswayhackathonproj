
Ecom Crafts — Flipkart-like demo (Frontend + Backend)
====================================================

How to run backend:
1. cd backend
2. npm install
3. npm start
4. POST http://localhost:4000/api/seed to create demo users/products (seller@example.com / buyer@example.com with password 'password')

How to run frontend:
1. Serve the frontend folder (recommended) or open frontend/index.html directly
2. The frontend expects backend at http://localhost:4000/api
3. Use the "Login / Register" button to sign in. Sellers can add products via "Sell on EcomCrafts"

Notes:
- Backend APIs are identical to your previous zip; frontend improved in UI/UX with sample images.
- Replace SECRET in server.js before production.
