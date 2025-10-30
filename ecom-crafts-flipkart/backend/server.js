// server.js - ESM + lowdb v3+ compatible (unchanged API from your last zip)
import express from 'express';
import cors from 'cors';
import { Low, JSONFile } from 'lowdb';
import { nanoid } from 'nanoid';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import bodyParser from 'body-parser';
import path from 'path';
import { fileURLToPath } from 'url';

const SECRET = 'CHANGE_THIS_SECRET';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(bodyParser.json());

const dbFile = path.join(__dirname, 'db.json');
const adapter = new JSONFile(dbFile);
const db = new Low(adapter);

async function initDB(){
  await db.read();
  db.data = db.data || { users: [], products: [], customRequests: [] };
  await db.write();
}
await initDB();

// --- auth ---
app.post('/api/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  await db.read();
  if(!name || !email || !password) return res.status(400).json({error:'missing fields'});
  const exists = db.data.users.find(u => u.email === email);
  if(exists) return res.status(400).json({error:'email already registered'});
  const hashed = await bcrypt.hash(password, 8);
  const user = { id: nanoid(), name, email, password: hashed, role: role || 'buyer', interests: [] };
  db.data.users.push(user);
  await db.write();
  const token = jwt.sign({id: user.id, role: user.role}, SECRET, {expiresIn: '7d'});
  res.json({token, user: {id: user.id, name: user.name, email: user.email, role: user.role}});
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  await db.read();
  const user = db.data.users.find(u => u.email === email);
  if(!user) return res.status(400).json({error:'invalid credentials'});
  const ok = await bcrypt.compare(password, user.password);
  if(!ok) return res.status(400).json({error:'invalid credentials'});
  const token = jwt.sign({id: user.id, role: user.role}, SECRET, {expiresIn: '7d'});
  res.json({token, user: {id: user.id, name: user.name, email: user.email, role: user.role, interests: user.interests || []}});
});

function authMiddleware(req, res, next){
  const auth = req.headers.authorization;
  if(!auth) return res.status(401).json({error:'missing token'});
  const token = auth.split(' ')[1];
  try{
    const data = jwt.verify(token, SECRET);
    req.user = data;
    next();
  }catch(e){
    return res.status(401).json({error:'invalid token'});
  }
}

// --- products ---
app.get('/api/products', async (req, res) => {
  const q = (req.query.q || '').toLowerCase();
  const interest = (req.query.interest || '').toLowerCase();
  await db.read();
  let products = db.data.products || [];
  if(q){
    products = products.filter(p => (p.title + ' ' + p.description + ' ' + (p.tags||[]).join(' ')).toLowerCase().includes(q));
  }
  if(interest){
    const interestWords = interest.split(',').map(s => s.trim()).filter(Boolean);
    products = products.map(p => {
      const text = (p.title + ' ' + p.description + ' ' + (p.tags||[]).join(' ')).toLowerCase();
      let score = 0;
      for(const w of interestWords){
        if(!w) continue;
        if(text.includes(w)) score += 1;
      }
      return {...p, matchScore: score};
    }).sort((a,b) => b.matchScore - a.matchScore);
  }
  res.json(products);
});

app.post('/api/products', authMiddleware, async (req, res) => {
  await db.read();
  const userId = req.user.id;
  const user = db.data.users.find(u => u.id === userId);
  if(!user || (user.role !== 'seller' && user.role !== 'admin')) return res.status(403).json({error:'only sellers can add products'});
  const { title, description, price, tags = [], image } = req.body;
  if(!title || !price) return res.status(400).json({error:'missing fields'});
  const product = { id: nanoid(), sellerId: userId, title, description, price, tags, image: image || '/assets/sample1.svg', createdAt: Date.now() };
  db.data.products.push(product);
  await db.write();
  res.json(product);
});

app.post('/api/custom-request', authMiddleware, async (req, res) => {
  await db.read();
  const userId = req.user.id;
  const { title, details, preferredTags = [] } = req.body;
  if(!title || !details) return res.status(400).json({error:'missing fields'});
  const reqItem = { id: nanoid(), userId, title, details, preferredTags, createdAt: Date.now() };
  db.data.customRequests.push(reqItem);
  await db.write();
  res.json(reqItem);
});

app.get('/api/custom-requests', authMiddleware, async (req, res) => {
  await db.read();
  res.json(db.data.customRequests || []);
});

app.post('/api/users/interests', authMiddleware, async (req, res) => {
  await db.read();
  const user = db.data.users.find(u => u.id === req.user.id);
  if(!user) return res.status(404).json({error:'user not found'});
  user.interests = req.body.interests || [];
  await db.write();
  res.json({ok:true, interests: user.interests});
});

app.post('/api/seed', async (req, res) => {
  await db.read();
  db.data.users = db.data.users || [];
  db.data.products = db.data.products || [];
  db.data.customRequests = db.data.customRequests || [];
  if(!db.data.users.find(u => u.email === 'seller@example.com')){
    const hashed = await bcrypt.hash('password', 8);
    db.data.users.push({ id: nanoid(), name: 'Seller One', email: 'seller@example.com', password: hashed, role: 'seller', interests: ['origami','paper'] });
  }
  if(!db.data.users.find(u => u.email === 'buyer@example.com')){
    const hashed = await bcrypt.hash('password', 8);
    db.data.users.push({ id: nanoid(), name: 'Buyer One', email: 'buyer@example.com', password: hashed, role: 'buyer', interests: ['origami','crafts'] });
  }
  db.data.products.push({
    id: nanoid(), sellerId: db.data.users[0].id, title: 'Origami Crane Pack', description: 'Handmade origami cranes pack of 5', price: 150, tags: ['origami','paper','crane'], image: '/assets/sample1.svg', createdAt: Date.now()
  });
  db.data.products.push({
    id: nanoid(), sellerId: db.data.users[0].id, title: 'Colorful Paper Flowers', description: 'Set of 10 handmade paper flowers', price: 250, tags: ['paper','flowers','decor'], image: '/assets/sample2.svg', createdAt: Date.now()
  });
  await db.write();
  res.json({ok:true});
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log('Server running on port', PORT));
