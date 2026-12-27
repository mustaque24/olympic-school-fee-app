const $ = id => document.getElementById(id);
let supabaseClient = null;
let currentUser = null;
let searchTimer = null;
const CACHE_KEY = "olympic_fee_cache_v1";

function msg(id, text, error=false){ const el=$(id); el.textContent=text; el.style.color=error?"#b42318":""; }
function money(v){ const n=Number(v||0); return "₹"+n.toLocaleString("en-IN",{maximumFractionDigits:2}); }
function esc(v){ return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function cacheRead(){ try{return JSON.parse(localStorage.getItem(CACHE_KEY)||'{"students":[],"payments":[]}')}catch{return {students:[],payments:[]}} }
function cacheWrite(data){ localStorage.setItem(CACHE_KEY,JSON.stringify(data)); }
function showApp(user){currentUser=user;$("loginPanel").classList.add("hidden");$("appPanel").classList.remove("hidden");$("signedInAs").textContent=user.email||"Signed in";}

async function init(){
  if(!window.APP_CONFIG || !window.APP_CONFIG.SUPABASE_URL.startsWith("https://") || window.APP_CONFIG.SUPABASE_PUBLISHABLE_KEY.includes("YOUR_")){
    msg("loginMsg","Please fill in config.js with your Supabase Project URL and Publishable key.",true); return;
  }
  supabaseClient=window.supabase.createClient(window.APP_CONFIG.SUPABASE_URL,window.APP_CONFIG.SUPABASE_PUBLISHABLE_KEY);
  const {data:{session}}=await supabaseClient.auth.getSession();
  if(session) showApp(session.user);
  supabaseClient.auth.onAuthStateChange((_event,session)=>{if(session)showApp(session.user);else{$("appPanel").classList.add("hidden");$("loginPanel").classList.remove("hidden");}});
}
$("loginBtn").onclick=async()=>{
  msg("loginMsg","Signing in...");
  const {data,error}=await supabaseClient.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
  if(error){msg("loginMsg",error.message,true);return;}
  showApp(data.user);msg("loginMsg","");
};
$("logoutBtn").onclick=async()=>{await supabaseClient.auth.signOut();$("studentPanel").classList.add("hidden");};
$("searchBox").addEventListener("input",()=>{
  clearTimeout(searchTimer); const q=$("searchBox").value.trim();
  if(!q){$("searchResults").innerHTML="";msg("searchMsg","Search by student ID or name.");return;}
  searchTimer=setTimeout(()=>searchStudents(q),350);
});
async function searchStudents(q){
  msg("searchMsg","Searching...");
  try{
    const {data,error}=await supabaseClient.from("students").select("student_id,student_name,class_name,roll_no").or(`student_id.ilike.%${q.replace(/[%,()]/g," ")}%,student_name.ilike.%${q.replace(/[%,()]/g," ")}%`).order("student_name").limit(30);
    if(error) throw error;
    if(!data.length){$("searchResults").innerHTML="";msg("searchMsg","No matching student found.");return;}
    $("searchResults").innerHTML=data.map(s=>`<div class="student" data-id="${esc(s.student_id)}"><strong>${esc(s.student_name)}</strong><span class="muted">ID: ${esc(s.student_id)} · Class: ${esc(s.class_name||"-")} · Roll: ${esc(s.roll_no||"-")}</span></div>`).join("");
    [...$("searchResults").querySelectorAll(".student")].forEach(el=>el.onclick=()=>showStudent(el.dataset.id));
    msg("searchMsg",`${data.length} matching student(s). Select a student.`);
  }catch(e){
    const c=cacheRead(); const matches=c.students.filter(s=>(s.student_id||"").toLowerCase().includes(q.toLowerCase())||(s.student_name||"").toLowerCase().includes(q.toLowerCase())).slice(0,30);
    if(matches.length){$("searchResults").innerHTML=matches.map(s=>`<div class="student" data-id="${esc(s.student_id)}"><strong>${esc(s.student_name)}</strong><span class="muted">ID: ${esc(s.student_id)} · Class: ${esc(s.class_name||"-")} · Roll: ${esc(s.roll_no||"-")}</span></div>`).join("");[...$("searchResults").querySelectorAll(".student")].forEach(el=>el.onclick=()=>showStudent(el.dataset.id));msg("searchMsg","Showing saved offline records. Connect to refresh.");}
    else msg("searchMsg","Could not search online and no matching saved record was found.",true);
  }
}
async function showStudent(id){
  let student=null, payments=[];
  try{
    const a=await supabaseClient.from("students").select("student_id,student_name,class_name,roll_no").eq("student_id",id).single();
    if(a.error) throw a.error; student=a.data;
    const b=await supabaseClient.from("fee_payments").select("receipt_no,payment_date,student_id,student_name,class_name,roll_no,previous_balance,total_due,amount_paid,balance,months_paid,payment_month").eq("student_id",id).order("payment_date",{ascending:false});
    if(b.error) throw b.error; payments=b.data||[];
  }catch(e){
    const c=cacheRead(); student=c.students.find(s=>s.student_id===id)||null; payments=c.payments.filter(p=>p.student_id===id);
    if(!student){msg("searchMsg","Unable to load this student. Check connection or refresh records.",true);return;}
  }
  renderStudent(student,payments);
}
function renderStudent(s,payments){
  const latest=payments[0]||{};
  const balance=latest.balance;
  $("studentPanel").classList.remove("hidden");
  $("studentPanel").innerHTML=`<h2>${esc(s.student_name)}</h2>
    <div class="muted">Student ID: ${esc(s.student_id)} · Class: ${esc(s.class_name||"-")} · Roll: ${esc(s.roll_no||"-")}</div>
    <div class="stats">
      <div class="stat"><span class="muted">Latest receipt</span><b>${esc(latest.receipt_no||"-")}</b></div>
      <div class="stat"><span class="muted">Latest recorded balance</span><b>${balance===null||balance===undefined?"—":money(balance)}</b></div>
    </div>
    <h3>Payment history (${payments.length})</h3>
    ${payments.length?`<div class="tablewrap"><table><thead><tr><th>Date</th><th>Receipt</th><th>Paid</th><th>Balance</th><th>Months</th></tr></thead><tbody>${payments.map(p=>`<tr><td>${esc(p.payment_date||"-")}</td><td>${esc(p.receipt_no||"-")}</td><td>${money(p.amount_paid)}</td><td>${p.balance===null||p.balance===undefined?"—":money(p.balance)}</td><td>${(p.months_paid||[]).map(m=>`<span class="tag">${esc(m)}</span>`).join("")||esc(p.payment_month||"-")}</td></tr>`).join("")}</tbody></table></div>`:"<p class='msg'>No payment rows found for this student ID.</p>"}`;
}
$("refreshBtn").onclick=async()=>{
  if(!navigator.onLine){msg("searchMsg","Connect to the internet before refreshing.",true);return;}
  $("refreshBtn").disabled=true;$("refreshBtn").textContent="Refreshing...";
  try{
    const students=[];let from=0,step=500;
    while(true){const {data,error}=await supabaseClient.from("students").select("student_id,student_name,class_name,roll_no").order("student_id").range(from,from+step-1);if(error)throw error;students.push(...data);if(data.length<step)break;from+=step;}
    const payments=[];from=0;
    while(true){const {data,error}=await supabaseClient.from("fee_payments").select("receipt_no,payment_date,student_id,student_name,class_name,roll_no,previous_balance,total_due,amount_paid,balance,months_paid,payment_month").order("payment_date").range(from,from+step-1);if(error)throw error;payments.push(...data);if(data.length<step)break;from+=step;}
    cacheWrite({students,payments,refreshedAt:new Date().toISOString()});
    msg("searchMsg",`Refresh complete: ${students.length} students and ${payments.length} payment rows saved for offline search.`);
  }catch(e){msg("searchMsg","Refresh failed: "+e.message,true);}
  finally{$("refreshBtn").disabled=false;$("refreshBtn").textContent="Refresh records";}
};
window.addEventListener("online",()=>msg("searchMsg","Internet connection restored."));
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
init();
