// واجهة تجريبية فقط. اربط الدوال بنقاط API الحقيقية قبل الاستخدام الفعلي.
const $ = (id) => document.getElementById(id);
const demoOrders = [
 {id:"#CP-1048",name:"أحمد محمد",date:"28 نوفمبر 2026",total:420,status:"جديد"},
 {id:"#CP-1047",name:"سارة علي",date:"28 نوفمبر 2026",total:185,status:"قيد التجهيز"},
 {id:"#CP-1046",name:"محمود حسن",date:"27 نوفمبر 2026",total:730,status:"مكتمل"},
 {id:"#CP-1045",name:"منى إبراهيم",date:"27 نوفمبر 2026",total:260,status:"ملغي"},
 {id:"#CP-1044",name:"يوسف خالد",date:"27 نوفمبر 2026",total:315,status:"مكتمل"}
];
let products = [
 {id:1,name:"بانادول كولد آند فلو",category:"الأدوية",price:76,qty:35},
 {id:2,name:"تلفاست 120 مجم",category:"الأدوية",price:116,qty:8},
 {id:3,name:"شامبو نيزابكس",category:"العناية بالشعر",price:68,qty:22},
 {id:4,name:"بانثينول كريم",category:"العناية بالبشرة",price:45,qty:5},
 {id:5,name:"فيتامين C",category:"الفيتامينات",price:95,qty:42}
];
let users = [
 {name:"أحمد محمد",email:"ahmed@example.com",phone:"01012345678",date:"20 نوفمبر 2026"},
 {name:"سارة علي",email:"sara@example.com",phone:"01123456789",date:"18 نوفمبر 2026"},
 {name:"محمود حسن",email:"mahmoud@example.com",phone:"01234567890",date:"15 نوفمبر 2026"}
];
let categories = ["الأدوية","العناية بالشعر","العناية بالبشرة","العناية اليومية","المكياج","المستلزمات الطبية","الفيتامينات"];
let prescriptions = [
 {id:"#RX-205",name:"عميل CARE PLUS",date:"28 نوفمبر 2026",status:"بانتظار المراجعة"},
 {id:"#RX-204",name:"سارة علي",date:"27 نوفمبر 2026",status:"تمت الموافقة"}
];
const money = n => `${Number(n).toLocaleString("en-US")} ج.م`;
const statusClass = s => ["مكتمل","تمت الموافقة"].includes(s)?"s-green":(["ملغي","مرفوض"].includes(s)?"s-red":(["جديد","بانتظار المراجعة"].includes(s)?"s-blue":"s-orange"));
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}
function renderOrders(){
 const row=o=>`<tr><td><b>${o.id}</b></td><td>${o.name}</td><td>${o.date}</td><td>${money(o.total)}</td><td><span class="status ${statusClass(o.status)}">${o.status}</span></td>`;
 $("recentOrders").innerHTML=demoOrders.slice(0,4).map(o=>row(o)+"</tr>").join("");
 const q=($("orderSearch")?.value||"").toLowerCase(), f=$("orderFilter")?.value||"all";
 $("ordersTable").innerHTML=demoOrders.filter(o=>(f==="all"||o.status===f)&&(`${o.id} ${o.name}`).toLowerCase().includes(q)).map(o=>row(o)+`<td><select aria-label="تحديث حالة ${o.id}" onchange="updateOrder('${o.id}',this.value)">${["جديد","قيد التجهيز","مكتمل","ملغي"].map(s=>`<option ${o.status===s?"selected":""}>${s}</option>`).join("")}</select></td></tr>`).join("")||'<tr><td colspan="6">لا توجد نتائج</td></tr>';
}
function updateOrder(id,status){const o=demoOrders.find(x=>x.id===id);if(o){o.status=status;renderOrders();toast("تم تحديث الحالة في البيانات التجريبية")}}
function renderProducts(){
 const q=($("productSearch")?.value||"").toLowerCase(),f=$("stockFilter")?.value||"all";
 $("productsTable").innerHTML=products.filter(p=>p.name.toLowerCase().includes(q)&&(f==="all"||(f==="low"?p.qty<10:p.qty>=10))).map(p=>`<tr><td><b>${p.name}</b></td><td>${p.category}</td><td>${money(p.price)}</td><td>${p.qty}</td><td><span class="status ${p.qty<10?"s-orange":"s-green"}">${p.qty<10?"مخزون منخفض":"متوفر"}</span></td><td><div class="row-actions"><button class="mini-btn" onclick="editProduct(${p.id})">تعديل</button><button class="mini-btn danger" onclick="deleteProduct(${p.id})">حذف</button></div></td></tr>`).join("")||'<tr><td colspan="6">لا توجد منتجات مطابقة</td></tr>';
 $("stockAlerts").innerHTML=products.filter(p=>p.qty<10).map(p=>`<div class="stock-alert">المنتج <b>${p.name}</b> — الكمية المتبقية: <b>${p.qty}</b></div>`).join("")||'<p class="muted">لا توجد تنبيهات مخزون حاليًا.</p>';
}
function editProduct(id){const p=products.find(x=>x.id===id);if(!p)return;$("editProductId").value=p.id;$("pName").value=p.name;$("pCategory").value=p.category;$("pPrice").value=p.price;$("pQty").value=p.qty;$("productDialogTitle").textContent="تعديل منتج";$("productDialog").showModal()}
function deleteProduct(id){if(confirm("هل تريد حذف المنتج من بيانات العرض التجريبية؟")){products=products.filter(p=>p.id!==id);renderProducts();toast("تم الحذف من العرض التجريبي")}}
function renderCategories(){$("categoriesGrid").innerHTML=categories.map((c,i)=>`<article class="category-card"><span class="stat-icon teal">▤</span><strong>${c}</strong><small>قسم ${i+1} · بيانات تجريبية</small></article>`).join("")}
function renderUsers(){const q=($("userSearch")?.value||"").toLowerCase();$("usersTable").innerHTML=users.filter(u=>(u.name+" "+u.email).toLowerCase().includes(q)).map(u=>`<tr><td><b>${u.name}</b></td><td>${u.email}</td><td>${u.phone}</td><td>${u.date}</td><td><span class="status s-green">نشط</span></td></tr>`).join("")}
function renderPrescriptions(){$("prescriptionsTable").innerHTML=prescriptions.map(p=>`<tr><td><b>${p.id}</b></td><td>${p.name}</td><td>${p.date}</td><td><span class="status ${statusClass(p.status)}">${p.status}</span></td><td><button class="mini-btn" onclick="prescriptionAction('${p.id}','تمت الموافقة')">موافقة</button> <button class="mini-btn danger" onclick="prescriptionAction('${p.id}','مرفوض')">رفض</button></td></tr>`).join("")}
function prescriptionAction(id,status){const p=prescriptions.find(x=>x.id===id);if(p){p.status=status;renderPrescriptions();toast("تم تحديث حالة الروشتة التجريبية")}}
const titles={overview:"الرئيسية",products:"إدارة المنتجات",categories:"إدارة الأقسام",orders:"إدارة الطلبات",users:"المستخدمون",prescriptions:"الروشتات الطبية",reports:"التقارير"};
function showPage(name){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${name}`));document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===name));$("pageTitle").textContent=titles[name]||"لوحة التحكم";$("sidebar").classList.remove("open")}
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.go)));
$("loginForm").addEventListener("submit",e=>{e.preventDefault();if(!$("email").value.trim()||!$("password").value){$("loginError").textContent="من فضلك أدخل البريد وكلمة المرور";return}$("loginScreen").classList.add("hidden");$("appShell").classList.remove("hidden");});
$("logoutBtn").addEventListener("click",()=>{$("appShell").classList.add("hidden");$("loginScreen").classList.remove("hidden");$("password").value=""});
$("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("todayDate").textContent=new Intl.DateTimeFormat("ar-EG",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date());
["productSearch","stockFilter"].forEach(id=>$(id).addEventListener("input",renderProducts));
["orderSearch","orderFilter"].forEach(id=>$(id).addEventListener("input",renderOrders));
$("userSearch").addEventListener("input",renderUsers);
$("addProductBtn").addEventListener("click",()=>{$("productForm").reset();$("editProductId").value="";$("productDialogTitle").textContent="إضافة منتج";$("productDialog").showModal()});
$("productForm").addEventListener("submit",e=>{e.preventDefault();const id=Number($("editProductId").value);const p={id:id||Date.now(),name:$("pName").value.trim(),category:$("pCategory").value.trim(),price:Number($("pPrice").value),qty:Number($("pQty").value)};if(id){products=products.map(x=>x.id===id?p:x)}else products.unshift(p);$("productDialog").close();renderProducts();toast("تم الحفظ في بيانات العرض التجريبية")});
$("addCategoryBtn").addEventListener("click",()=>$("categoryDialog").showModal());
$("categoryForm").addEventListener("submit",e=>{e.preventDefault();const n=$("categoryName").value.trim();if(n)categories.push(n);$("categoryDialog").close();$("categoryForm").reset();renderCategories();toast("تمت إضافة القسم للعرض التجريبي")});
renderOrders();renderProducts();renderCategories();renderUsers();renderPrescriptions();