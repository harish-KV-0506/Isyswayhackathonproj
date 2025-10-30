
// Frontend for improved UI/UX - communicates with same backend API
const API_BASE = 'http://localhost:4000/api';
const productGrid = document.getElementById('productGrid');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const loginBtn = document.getElementById('loginBtn');
const modal = document.getElementById('modal');
const m_register = document.getElementById('m_register');
const m_login = document.getElementById('m_login');
const m_close = document.getElementById('m_close');
const themeToggle = document.getElementById('themeToggle');
const exploreBtn = document.getElementById('exploreBtn');
const sellBtn = document.getElementById('sellBtn');
let state = { token: localStorage.getItem('token') || null, user: JSON.parse(localStorage.getItem('user') || 'null'), theme: localStorage.getItem('theme') || 'light' };
document.documentElement.setAttribute('data-theme', state.theme);

themeToggle.addEventListener('click', ()=>{
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('theme', state.theme);
});

async function api(path, method='GET', body){ const headers = {'Content-Type':'application/json'}; if(state.token) headers['Authorization']='Bearer '+state.token; const res = await fetch(API_BASE+path,{method,headers,body: body?JSON.stringify(body):undefined}); return res.json(); }

searchBtn.addEventListener('click', async ()=>{ await loadProducts(searchInput.value); });

document.getElementById('categories').addEventListener('click', async (e)=>{ if(e.target && e.target.dataset && e.target.dataset.tag){ searchInput.value = e.target.dataset.tag; await loadProducts(e.target.dataset.tag); } });

document.getElementById('applyFilter').addEventListener('click', async ()=>{
  const min = document.getElementById('priceMin').value; const max = document.getElementById('priceMax').value;
  let products = await loadProducts(searchInput.value);
  products = products.filter(p=> (min? Number(p.price) >= Number(min):true) && (max? Number(p.price) <= Number(max):true) );
  renderProducts(products);
});

loginBtn.addEventListener('click', ()=>{ modal.classList.remove('hidden'); });

m_close.addEventListener('click', ()=>{ modal.classList.add('hidden'); });

m_register.addEventListener('click', async ()=>{
  const name = document.getElementById('m_name').value; const email = document.getElementById('m_email').value; const pass = document.getElementById('m_pass').value; const role = document.getElementById('m_role').value;
  const r = await api('/register','POST',{name,email,password:pass,role}); if(r.error) return alert(r.error); state.token = r.token; state.user = r.user; localStorage.setItem('token',r.token); localStorage.setItem('user',JSON.stringify(r.user)); modal.classList.add('hidden'); alert('Registered and logged in'); await loadProducts(); 
});

m_login.addEventListener('click', async ()=>{
  const email = document.getElementById('m_email').value; const pass = document.getElementById('m_pass').value;
  const r = await api('/login','POST',{email,password:pass}); if(r.error) return alert(r.error); state.token = r.token; state.user = r.user; localStorage.setItem('token',r.token); localStorage.setItem('user',JSON.stringify(r.user)); modal.classList.add('hidden'); alert('Logged in'); await loadProducts();
});

exploreBtn.addEventListener('click', ()=>{ window.scrollTo({top:600,behavior:'smooth'}); });
sellBtn.addEventListener('click', ()=>{ if(!state.user){ alert('Please login as a seller'); modal.classList.remove('hidden'); return; } if(state.user.role !== 'seller'){ alert('Only sellers can add products'); return; } const title = prompt('Product title'); const price = prompt('Price'); const desc = prompt('Short description'); const tags = prompt('tags comma separated'); const image = '/assets/sample1.svg'; api('/products','POST',{title,price,description:desc,tags: tags? tags.split(',').map(s=>s.trim()):[], image}).then(r=>{ if(r.error) return alert(r.error); alert('Product added'); loadProducts(); }); });

async function loadProducts(q){ const url = new URL(API_BASE + '/products'); if(q) url.searchParams.append('q', q); const res = await fetch(url); const data = await res.json(); renderProducts(data); return data; }

function cardHTML(p){
  const img = p.image || 'assets/sample1.svg';
  return `<div class="product-card card">
    <div class="product-image"><img src="${img}" alt="${p.title}"/></div>
    <div class="product-title">${p.title}</div>
    <div class="small">${(p.tags||[]).join(', ')}</div>
    <div class="price-row"><div class="price">₹${p.price}</div><button class="btn" data-id="${p.id}">Buy</button></div>
  </div>`;
}

function renderProducts(products){
  productGrid.innerHTML = products.map(cardHTML).join('');
  // attach buy handlers if needed
  productGrid.querySelectorAll('button[data-id]').forEach(btn=>{
    btn.addEventListener('click', ()=>{ alert('Buying is not implemented in demo. You can contact seller.'); });
  });
}

loadProducts();
