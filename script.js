/* ===================================================
   TrustChain Local – Single script for:
   - Landing modal (Get Started / Sign In)
   - Demo dashboard auto login
   - App pages + mini modal
=================================================== */

const DB = {
  user: "tc_user",
  customers: "tc_customers",
  credits: "tc_credits",
  sales: "tc_sales"
};

const $ = (id) => document.getElementById(id);

/* ---------- Utils ---------- */
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
function uid() { return (crypto?.randomUUID ? crypto.randomUUID() : `id_${Date.now()}_${Math.random()}`); }
function today() { return new Date().toISOString().slice(0, 10); }
function money(v) { return "₹" + Number(v || 0).toLocaleString("en-IN"); }
function pageName() { return (window.location.pathname.split("/").pop() || "index.html").toLowerCase(); }
function isIndex() { return pageName() === "index.html" || pageName() === ""; }
function isAppPage() {
  return ["dashboard.html", "customers.html", "ledger.html", "trustscore.html", "loan.html"].includes(pageName());
}

/* ---------- Auth ---------- */
function getUser() { return read(DB.user, null); }

function protect() {
  if (isAppPage() && !getUser()) window.location.href = "index.html";
}

function logout() {
  localStorage.removeItem(DB.user);
  window.location.href = "index.html";
}

/* ---------- Seed demo data ---------- */
function seed() {
  if (!localStorage.getItem(DB.customers)) {
    write(DB.customers, [
      { id: uid(), name: "Amit", phone: "9876543210", notes: "Regular" },
      { id: uid(), name: "Sana", phone: "9123456789", notes: "Wholesale" }
    ]);
  }

  if (!localStorage.getItem(DB.credits)) {
    const c = read(DB.customers, []);
    write(DB.credits, [
      { id: uid(), customerId: c[0]?.id, amount: 1200, due: today(), status: "pending" },
      { id: uid(), customerId: c[1]?.id, amount: 800, due: today(), status: "paid" }
    ]);
  }

  if (!localStorage.getItem(DB.sales)) {
    write(DB.sales, [
      { id: uid(), date: today(), mode: "cash", amount: 2200 },
      { id: uid(), date: today(), mode: "upi", amount: 1800 }
    ]);
  }
}

/* ---------- Demo login (for Open Demo Dashboard) ---------- */
function ensureDemoUser() {
  let user = getUser();
  if (!user) {
    user = {
      ownerName: "Demo Vendor",
      mobile: "9999999999",
      businessType: "Kirana / Grocery",
      city: "Vellore",
      upi: "demo@upi",
      dailySales: 5000,
      udhaar: "yes",
      pendingUdhaar: 12000,
      createdAt: today(),
      _password: "demo123"
    };
    write(DB.user, user);
  }
  seed();
  return user;
}

/* ===================================================
   LANDING MODAL (index.html)
=================================================== */
function wireLandingModal() {
  const overlay = $("modalOverlay");
  if (!overlay) return;

  const openBtns = [
    $("openModalBtn"),
    $("openModalBtn2"),
    $("openModalBtn3"),
    $("openSignInBtn"),
    $("openSignInBtn2")
  ].filter(Boolean);

  const closeBtn = $("closeModalBtn");

  function openModal(tab = "signup") {
    overlay.classList.add("show");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    switchTab(tab);
  }

  function closeModal() {
    overlay.classList.remove("show");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "auto";
  }

  function switchTab(tab) {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));

    const btn = document.querySelector(`.tab-btn[data-tab="${tab}"]`);
    const content = document.querySelector(`.tab-content[data-content="${tab}"]`);
    if (btn) btn.classList.add("active");
    if (content) content.classList.add("active");
  }

  openBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const isSignIn = btn.id.toLowerCase().includes("signin");
      openModal(isSignIn ? "signin" : "signup");
    });
  });

  if (closeBtn) closeBtn.addEventListener("click", closeModal);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // ✅ Make "Open Demo Dashboard" always work
  const goDash = $("goDashboardBtn");
  if (goDash) {
    goDash.addEventListener("click", (e) => {
      e.preventDefault();
      ensureDemoUser();              // auto create demo user if not exist
      window.location.href = "dashboard.html";
    });
  }

  // Signup form
  const signupForm = $("signupForm");
  const signupMsg = $("signupMessage");

  if (signupForm) {
    signupForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(signupForm);

      const ownerName = (fd.get("ownerName") || "").toString().trim();
      const mobile = (fd.get("mobile") || "").toString().trim();
      const businessType = (fd.get("businessType") || "").toString().trim();
      const city = (fd.get("city") || "").toString().trim();
      const upi = (fd.get("upi") || "").toString().trim();
      const dailySales = Number(fd.get("dailySales") || 0);
      const udhaar = (fd.get("udhaar") || "").toString().trim();
      const pendingUdhaar = Number(fd.get("pendingUdhaar") || 0);
      const password = (fd.get("password") || "").toString();

      signupMsg.className = "form-message";

      if (!ownerName || !mobile || !businessType || !city || !udhaar || !password) {
        signupMsg.textContent = "Please fill all required fields (*)";
        signupMsg.classList.add("error");
        return;
      }
      if (!/^[6-9]\d{9}$/.test(mobile)) {
        signupMsg.textContent = "Enter a valid 10-digit Indian mobile number.";
        signupMsg.classList.add("error");
        return;
      }
      if (password.length < 6) {
        signupMsg.textContent = "Password must be at least 6 characters.";
        signupMsg.classList.add("error");
        return;
      }

      write(DB.user, {
        ownerName, mobile, businessType, city, upi,
        dailySales, udhaar, pendingUdhaar,
        createdAt: today(),
        _password: password
      });

      seed();

      signupMsg.textContent = "✅ Account created! Opening Dashboard...";
      signupMsg.classList.add("success");

      setTimeout(() => {
        closeModal();
        window.location.href = "dashboard.html";
      }, 600);
    });
  }

  // Signin form
  const signinForm = $("signinForm");
  const signinMsg = $("signinMessage");

  if (signinForm) {
    signinForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(signinForm);

      const login = (fd.get("login") || "").toString().trim();
      const pass = (fd.get("loginPassword") || "").toString();

      signinMsg.className = "form-message";

      const user = getUser();
      if (!user) {
        signinMsg.textContent = "No account found. Please create an account first.";
        signinMsg.classList.add("error");
        return;
      }

      if (login && user.mobile && login !== user.mobile) {
        signinMsg.textContent = "Mobile doesn't match the saved account.";
        signinMsg.classList.add("error");
        return;
      }
      if (user._password && pass !== user._password) {
        signinMsg.textContent = "Wrong password (demo).";
        signinMsg.classList.add("error");
        return;
      }

      seed();

      signinMsg.textContent = "✅ Signed in! Opening Dashboard...";
      signinMsg.classList.add("success");

      setTimeout(() => {
        closeModal();
        window.location.href = "dashboard.html";
      }, 450);
    });
  }
}

/* ===================================================
   TRUST SCORE
=================================================== */
function computeTrust() {
  const credits = read(DB.credits, []);
  const sales = read(DB.sales, []);

  const totalCredits = credits.length || 1;
  const paid = credits.filter(c => c.status === "paid").length;

  const pending = credits
    .filter(c => c.status !== "paid")
    .reduce((s, c) => s + Number(c.amount || 0), 0);

  const repayRate = Math.round((paid / totalCredits) * 100);
  const lastSales = sales.slice(-10);
  const revenueStability = Math.min(95, 40 + lastSales.length * 5);
  const debtRatio = Math.min(100, Math.round(pending / 100));

  let score = Math.round(
    repayRate * 0.5 +
    revenueStability * 0.3 +
    (100 - debtRatio) * 0.2
  );
  score = Math.max(1, Math.min(100, score));

  let tag = "Risky";
  if (score >= 80) tag = "Excellent";
  else if (score >= 65) tag = "Good";
  else if (score >= 45) tag = "Average";

  return { score, tag, repayRate, revenueStability, debtRatio };
}

/* ===================================================
   APP PAGES (same as before)
=================================================== */
function renderDashboard() {
  if (!$("kpiSales")) return;

  seed();

  const credits = read(DB.credits, []);
  const sales = read(DB.sales, []);
  const trust = computeTrust();

  $("kpiSales").textContent = money(
    sales.filter(s => s.date === today()).reduce((sum, x) => sum + Number(x.amount || 0), 0)
  );

  $("kpiPending").textContent = money(
    credits.filter(c => c.status !== "paid").reduce((sum, c) => sum + Number(c.amount || 0), 0)
  );

  $("kpiRecovered").textContent = money(
    credits.filter(c => c.status === "paid").reduce((sum, c) => sum + Number(c.amount || 0), 0)
  );

  $("kpiScore").textContent = trust.score + "%";
  $("kpiScoreMeta").textContent = trust.tag;

  const customers = read(DB.customers, []);

  $("recentCredits").innerHTML = credits.slice(-5).reverse().map(c => {
    const cust = customers.find(x => x.id === c.customerId);
    return `<tr>
      <td>${cust?.name || "Unknown"}</td>
      <td>${money(c.amount)}</td>
      <td>${c.due || "-"}</td>
      <td>${c.status}</td>
    </tr>`;
  }).join("") || `<tr><td colspan="4">No credits yet</td></tr>`;

  $("recentSales").innerHTML = sales.slice(-5).reverse().map(s => `
    <tr>
      <td>${s.date}</td>
      <td>${s.mode}</td>
      <td>${money(s.amount)}</td>
    </tr>
  `).join("") || `<tr><td colspan="3">No sales yet</td></tr>`;

  if ($("vendorChip")) {
    const u = getUser();
    $("vendorChip").textContent = u?.ownerName ? u.ownerName : "Vendor";
  }

  if ($("qaAddCustomer")) $("qaAddCustomer").onclick = showAddCustomer;
  if ($("qaAddCredit")) $("qaAddCredit").onclick = showAddCredit;
  if ($("qaAddSale")) $("qaAddSale").onclick = showAddSale;
  if ($("qaRecompute")) $("qaRecompute").onclick = () => { alert("Trust Score Updated!"); renderDashboard(); };
}

function renderCustomers(){ if(!$("customerTable")) return; seed();
  const customers=read(DB.customers,[]);
  $("customerTable").innerHTML=customers.map(c=>`
    <tr><td>${c.name}</td><td>${c.phone||"-"}</td><td>${c.notes||"-"}</td>
    <td><button class="mini-btn danger" data-del="${c.id}">Delete</button></td></tr>`).join("") || `<tr><td colspan="4">No customers</td></tr>`;
  document.querySelectorAll("[data-del]").forEach(btn=>{
    btn.addEventListener("click",()=>{
      const id=btn.getAttribute("data-del");
      write(DB.customers,customers.filter(c=>c.id!==id));
      write(DB.credits,read(DB.credits,[]).filter(cr=>cr.customerId!==id));
      renderCustomers();
    });
  });
  if($("openAddCustomer")) $("openAddCustomer").onclick=showAddCustomer;
}

function renderLedger(){ if(!$("creditTable")) return; seed();
  const customers=read(DB.customers,[]);
  const credits=read(DB.credits,[]);
  const sales=read(DB.sales,[]);
  $("creditTable").innerHTML=credits.slice().reverse().map(c=>{
    const cust=customers.find(x=>x.id===c.customerId);
    return `<tr><td>${cust?.name||"Unknown"}</td><td>${money(c.amount)}</td><td>${c.due||"-"}</td>
      <td>${c.status}</td><td>${c.status!=="paid"?`<button class="mini-btn" data-paid="${c.id}">Mark Paid</button>`:`<span class="muted">--</span>`}</td></tr>`;
  }).join("") || `<tr><td colspan="5">No udhaar yet</td></tr>`;
  document.querySelectorAll("[data-paid]").forEach(btn=>{
    btn.addEventListener("click",()=>{
      const id=btn.getAttribute("data-paid");
      write(DB.credits,credits.map(c=>c.id===id?{...c,status:"paid"}:c));
      renderLedger();
    });
  });
  $("salesTable").innerHTML=sales.slice().reverse().map(s=>`
    <tr><td>${s.date}</td><td>${s.mode}</td><td>${money(s.amount)}</td></tr>
  `).join("") || `<tr><td colspan="3">No sales yet</td></tr>`;
  if($("openAddCredit")) $("openAddCredit").onclick=showAddCredit;
  if($("openAddSale")) $("openAddSale").onclick=showAddSale;
}

function renderTrustScore(){ if(!$("scoreBig")) return;
  const t=computeTrust();
  $("scoreBig").textContent=t.score+"%";
  $("scoreTag").textContent=t.tag;
  $("brRepay").textContent=t.repayRate+"%";
  $("brStability").textContent=t.revenueStability+"%";
  $("brDebt").textContent=t.debtRatio+"%";
  if($("recomputeScore")) $("recomputeScore").onclick=()=>{alert("Updated!");renderTrustScore();};
}

function renderLoan(){ if(!$("loanScore")) return; seed();
  const user=getUser(); const t=computeTrust();
  const credits=read(DB.credits,[]); const sales=read(DB.sales,[]);
  if($("loanVendor")) $("loanVendor").textContent=user?.ownerName?`${user.ownerName} (${user.businessType||"Business"})`:"Vendor";
  $("loanScore").textContent=t.score+"%";
  const monthlyRevenue=sales.reduce((s,x)=>s+Number(x.amount||0),0)*2;
  if($("loanRevenue")) $("loanRevenue").textContent=money(monthlyRevenue);
  const pending=credits.filter(c=>c.status!=="paid").reduce((s,c)=>s+Number(c.amount||0),0);
  if($("loanPending")) $("loanPending").textContent=money(pending);
  if($("loanReco")) $("loanReco").textContent=(t.score>=80)?"✅ Eligible for instant micro-loan (low risk).":(t.score>=60)?"✅ Eligible with verification.":"⚠ Improve repayment consistency to unlock loans.";
}

/* ===================================================
   MINI MODAL (app pages)
=================================================== */
function openMiniModal(title, html){
  if(!$("miniModal")) return;
  $("miniTitle").textContent=title;
  $("miniBody").innerHTML=html;
  $("miniModal").classList.add("show");
}
function closeMiniModal(){ if($("miniModal")) $("miniModal").classList.remove("show"); }

function showAddCustomer(){
  openMiniModal("Add Customer",`
    <form id="addCustomerForm" class="mini-form">
      <div class="form-row"><label>Name *</label><input name="name" required /></div>
      <div class="form-row"><label>Phone</label><input name="phone" /></div>
      <div class="form-row"><label>Notes</label><input name="notes" /></div>
      <button class="primary-btn" type="submit">Save</button>
      <div class="form-message" id="miniMsg"></div>
    </form>
  `);
  const form=document.getElementById("addCustomerForm");
  const msg=document.getElementById("miniMsg");
  form.onsubmit=(e)=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(form).entries());
    const list=read(DB.customers,[]);
    list.push({id:uid(),name:(data.name||"").trim(),phone:(data.phone||"").trim(),notes:(data.notes||"").trim()});
    write(DB.customers,list);
    msg.textContent="✅ Saved!";
    msg.className="form-message success";
    setTimeout(()=>{closeMiniModal();renderCustomers();renderDashboard();},300);
  };
}

function showAddCredit(){
  const customers=read(DB.customers,[]);
  if(customers.length===0){alert("Add a customer first!");return;}
  openMiniModal("Add Udhaar",`
    <form id="addCreditForm" class="mini-form">
      <div class="form-row"><label>Customer *</label>
        <select name="customerId">${customers.map(c=>`<option value="${c.id}">${c.name}</option>`).join("")}</select>
      </div>
      <div class="form-row"><label>Amount (₹) *</label><input type="number" name="amount" min="1" required/></div>
      <div class="form-row"><label>Due Date</label><input type="date" name="due" value="${today()}"/></div>
      <button class="primary-btn" type="submit">Add</button>
      <div class="form-message" id="miniMsg"></div>
    </form>
  `);
  const form=document.getElementById("addCreditForm");
  const msg=document.getElementById("miniMsg");
  form.onsubmit=(e)=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(form).entries());
    const list=read(DB.credits,[]);
    list.push({id:uid(),customerId:data.customerId,amount:Number(data.amount),due:data.due||today(),status:"pending"});
    write(DB.credits,list);
    msg.textContent="✅ Udhaar added!";
    msg.className="form-message success";
    setTimeout(()=>{closeMiniModal();renderLedger();renderDashboard();},300);
  };
}

function showAddSale(){
  openMiniModal("Add Sale",`
    <form id="addSaleForm" class="mini-form">
      <div class="form-row"><label>Date</label><input type="date" name="date" value="${today()}"/></div>
      <div class="form-row"><label>Mode *</label>
        <select name="mode"><option value="cash">cash</option><option value="upi">upi</option></select>
      </div>
      <div class="form-row"><label>Amount (₹) *</label><input type="number" name="amount" min="1" required/></div>
      <button class="primary-btn" type="submit">Add</button>
      <div class="form-message" id="miniMsg"></div>
    </form>
  `);
  const form=document.getElementById("addSaleForm");
  const msg=document.getElementById("miniMsg");
  form.onsubmit=(e)=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(form).entries());
    const list=read(DB.sales,[]);
    list.push({id:uid(),date:data.date||today(),mode:data.mode,amount:Number(data.amount)});
    write(DB.sales,list);
    msg.textContent="✅ Sale added!";
    msg.className="form-message success";
    setTimeout(()=>{closeMiniModal();renderLedger();renderDashboard();},300);
  };
}

/* ---------- Init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  if (isIndex()) wireLandingModal();
  protect();

  if ($("logoutBtn")) $("logoutBtn").onclick = logout;

  if ($("miniClose")) $("miniClose").onclick = closeMiniModal;
  if ($("miniModal")) $("miniModal").addEventListener("click", (e) => { if (e.target === $("miniModal")) closeMiniModal(); });

  renderDashboard();
  renderCustomers();
  renderLedger();
  renderTrustScore();
  renderLoan();
});