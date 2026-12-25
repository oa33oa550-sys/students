import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithPopup,GoogleAuthProvider,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,doc,getDoc,setDoc,updateDoc,deleteDoc,addDoc,collection,getDocs,query,where,serverTimestamp,writeBatch,deleteField,onSnapshot,orderBy,limit,getCountFromServer,Bytes} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig={
  apiKey:"AIzaSyAQ3Y5o6SfoyvE2YD_g8qyCuSirHtU75dY",
  authDomain:"khidma-app-93281.firebaseapp.com",
  projectId:"khidma-app-93281",
  storageBucket:"khidma-app-93281.firebasestorage.app",
  messagingSenderId:"693705095203",
  appId:"1:693705095203:web:c37cc9d559a4ee43929996"
};
const SUPER_ADMIN="oa33oa550@gmail.com";
const VIP_EMAIL="sh08662681@gmail.com";
const fb=initializeApp(firebaseConfig),auth=getAuth(fb),db=getFirestore(fb);
const $=s=>document.querySelector(s),app=$("#app"),W=window;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const HALLS=[1,2,3,6];
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
const setTheme=th=>{document.documentElement.dataset.theme=th;try{localStorage.setItem("theme",th)}catch(e){}$("#themeBtn").textContent=th==="dark"?"☀️":"🌙";document.querySelector('meta[name=theme-color]').content=th==="dark"?"#12112a":"#4f46e5"};
$("#themeBtn").onclick=()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");
setTheme(document.documentElement.dataset.theme);

const T={announcement:"📢 إعلان",assignment:"📝 تكليف",research:"🔬 بحث",lecture:"🎓 محاضرة",info:"ℹ️ معلومات الدكتور",final:"🎯 فينل"};
const M={pdf:"📄 فتح ملف PDF",audio:"🎧 استماع للشرح",video:"🎬 مشاهدة الفيديو",link:"🔗 فتح الرابط"};

let pendT,polls=[],myVotes={},pollRes={},pollBusy={},pendNames={},presetType=null,unsubMe,myStat={},pendAtts=[],relPendAtts=[],dmUsers=[],dmIdx={},vwOpen=false,vwClean=null,rItems=[],rDone={},unsubMen=[],unsubPin,unsubLock,unsubFinal,chatLocked=false,finalOpen=true,unsubPosts,unsubChat,newCnt=0,chatNewCnt=0,chatRoom=null,U=null,P=null,subjects=[],posts=[],tab="home",curSub=null,curType="all";
let searchQ="",showSavedOnly=false,allStudentsCache=[],questionsList=[],unsubQs=null;

const isSuper=()=>U&&((U.email||"").toLowerCase()===SUPER_ADMIN.toLowerCase());
const isAdmin=()=>!!(P&&isSuper());
const isMgr=()=>P&&(isAdmin()||P.role==="leader");
const allowedHalls=()=>{
  if(!P)return [];
  if(isSuper())return HALLS.slice();
  if(isAdmin()){
    const ah=P.adminHalls;
    if(!ah||!ah.length||ah.includes(0))return HALLS.slice();
    return ah;
  }
  if(P.role==="leader"){const lh=P.adminHalls;if(lh&&lh.length)return lh.includes(0)?HALLS.slice():lh}
  return [P.hall];
};
const isAllHallsAdmin=()=>isSuper()||(isAdmin()&&(!P.adminHalls||!P.adminHalls.length||P.adminHalls.includes(0)));

const isAllLeader=()=>!!P&&P.role==="leader"&&(P.adminHalls||[]).includes(0);
const PERMS=[["post","نشر المنشورات والمواد",true],["attach","إضافة مرفقات (PDF / صور / روابط)",true],["approve","قبول ورفض الطلاب",true],["pin","تثبيت الإعلانات والرسائل",true],["delPost","حذف المنشورات",true],["delMsg","حذف رسائل الدردشة",true],["dm","مراسلة الطلاب",true],["mention","منشن @الكل",true],["lockChat","قفل وفتح الدردشة",false],["chatLocked","الكتابة أثناء قفل الدردشة",false],["poll","إنشاء استطلاعات الرأي",true],["relig","إدارة الركن الديني",false]];
const can=k=>{if(!P)return false;if(isAdmin())return true;if(P.role!=="leader")return false;const v=(P.perms||{})[k];return v===undefined?!!(PERMS.find(x=>x[0]===k)||[])[2]:v===true};
const todayStr=()=>new Date().toLocaleDateString("sv-SE");
const err=e=>alert("تعذر تنفيذ العملية: "+(e.code||e.message));
const subName=id=>subjects.find(s=>s.id===id)?.name||"";
const dt=p=>p.createdAt?.seconds?new Date(p.createdAt.seconds*1000).toLocaleDateString("ar-EG"):"";
const okUrl=u=>/^https?:\/\//i.test(u||"");
const sortNew=a=>a.sort((x,y)=>(y.createdAt?.seconds||0)-(x.createdAt?.seconds||0));

/* ---------- الشكل الخاص (لمن يضيفهم المدير فقط) ---------- */
let unsubVip=null,vipUrl="",unsubMember=null,vipMember=false;
const isVip=()=>!!(U&&U.emailVerified&&((U.email||"").toLowerCase()===VIP_EMAIL||vipMember)&&P&&P.approved);
function watchMember(){
  if(unsubMember)unsubMember();
  unsubMember=null;vipMember=false;
  if(!U.emailVerified)return;
  unsubMember=onSnapshot(doc(db,"vipMembers",(U.email||"").toLowerCase()),s=>{
    vipMember=s.exists();applyVip();
    if(!mpage)render();
  },()=>{});
}
let unsubVipMsg=null,vipMsgs=[],vipMi=0,vipFirstT,vipT;
const vipNudge=()=>{if(isVip()&&vipMsgs.length&&!document.hidden&&!isNudgeMuted())toast(esc(vipMsgs[vipMi++%vipMsgs.length]))};
function watchVipMsgs(){
  if(unsubVipMsg)return;
  let first=true;
  unsubVipMsg=onSnapshot(doc(db,"vip","msgs"),s=>{
    vipMsgs=s.exists()?(s.data().list||[]):[];vipMi=0;
    if(first){first=false;vipFirstT=setTimeout(vipNudge,4000);vipT=setInterval(vipNudge,300000)}
  },()=>{unsubVipMsg=null});
}
function clearVip(){
  if(unsubVip){unsubVip();unsubVip=null}
  if(unsubVipMsg){unsubVipMsg();unsubVipMsg=null}
  clearTimeout(vipFirstT);clearInterval(vipT);vipMsgs=[];
  document.body.classList.remove("vip");
  document.body.style.removeProperty("--vipimg");
  if(vipUrl){URL.revokeObjectURL(vipUrl);vipUrl=""}
}
function applyVip(){
  if(!isVip())return clearVip();
  watchVipMsgs();
  if(unsubVip)return;
  unsubVip=onSnapshot(doc(db,"vip","banner"),s=>{
    if(!s.exists()){document.body.classList.remove("vip");return}
    if(vipUrl)URL.revokeObjectURL(vipUrl);
    vipUrl=URL.createObjectURL(new Blob([s.data().b.toUint8Array()],{type:"image/jpeg"}));
    document.body.style.setProperty("--vipimg",`url("${vipUrl}")`);
    document.body.classList.add("vip");
  },()=>{unsubVip=null;document.body.classList.remove("vip")});
}
const vipCard=()=>`<h2>✨ الشكل الخاص</h2><div class="card">
  <p class="sub">يظهر فقط للحسابات التي تضيفها هنا.</p>
  <label>إضافة شخص (بريده في التطبيق)</label><input id="vip_email" type="email" placeholder="name@gmail.com" dir="ltr">
  <button class="btn" onclick="addVip()">➕ إضافة</button><div id="vip_list"></div>
  <label>صورة الخلفية (يفضل صورة بالعرض)</label><input type="file" accept="image/*" onchange="pickVipImg(this)">
  <label>رسائل خاصة تظهر لهم من وقت لآخر (كل رسالة في سطر)</label><textarea id="vip_msgs" placeholder="اكتب رسائلك هنا..."></textarea>
  <button class="btn" onclick="saveVipMsgs()">💾 حفظ الرسائل</button></div>`;
async function loadVipList(){
  const el=$("#vip_list");if(!el)return;
  try{
    const extra=(await getDocs(collection(db,"vipMembers"))).docs.map(d=>d.id).filter(e=>e!==VIP_EMAIL);
    el.innerHTML=[VIP_EMAIL,...extra].map(e=>`<div class="logrow"><span dir="ltr">${esc(e)}</span> ${e===VIP_EMAIL?'<span class="sub">(أساسي)</span>':`<button class="btn red sm" data-e="${esc(e)}" onclick="removeVip(this.dataset.e)">إزالة</button>`}</div>`).join("");
  }catch(x){el.innerHTML='<p class="empty">تعذر تحميل القائمة. راجع قواعد Firestore.</p>'}
}
W.addVip=async()=>{
  if(!isAdmin())return;
  const e=$("#vip_email").value.trim().toLowerCase();
  if(!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(e))return alert("اكتب بريد إلكتروني صحيح");
  try{await setDoc(doc(db,"vipMembers",e),{addedAt:serverTimestamp()});logAct("منح الشكل الخاص",e);$("#vip_email").value="";toast("✨ تمت الإضافة");loadVipList()}catch(x){err(x)}
};
W.removeVip=async e=>{
  if(!isAdmin()||!confirm("إزالة الشكل الخاص من "+e+"؟"))return;
  try{await deleteDoc(doc(db,"vipMembers",e));logAct("سحب الشكل الخاص",e);loadVipList()}catch(x){err(x)}
};
async function loadVipMsgs(){
  try{const s=await getDoc(doc(db,"vip","msgs")),el=$("#vip_msgs");if(el&&s.exists())el.value=(s.data().list||[]).join("\n")}catch(e){}
}
W.saveVipMsgs=async()=>{
  if(!isAdmin())return;
  const list=$("#vip_msgs").value.split("\n").map(x=>x.trim()).filter(Boolean).slice(0,30);
  try{await setDoc(doc(db,"vip","msgs"),{list,updatedAt:serverTimestamp()});logAct("تعديل رسائل الشكل الخاص","");toast("✅ تم حفظ الرسائل")}catch(e){err(e)}
};
W.pickVipImg=async el=>{
  const f=el.files[0];if(!f||!isAdmin())return;
  try{
    const blob=await compressImg(f);
    if(blob.size>900000)throw new Error("الصورة كبيرة، اختر صورة أصغر");
    await setDoc(doc(db,"vip","banner"),{b:Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer())),updatedAt:serverTimestamp()});
    logAct("تغيير صورة الشكل الخاص","");
    toast("✅ تم حفظ الصورة");
  }catch(e){alert("تعذر رفع الصورة: "+(e.code||e.message))}
  el.value="";
};

/* ---------- المحفوظات (Bookmarks) ---------- */
let bmSet=new Set();
const localBm=()=>{try{return JSON.parse(localStorage.getItem("bm_posts")||"[]")}catch(e){return []}};
const getBookmarks=()=>bmSet;
const saveBm=()=>setDoc(doc(db,"bookmarks",U.uid),{ids:[...bmSet].slice(-500)});
async function loadBm(){
  bmSet=new Set(localBm());
  try{
    const x=await getDoc(doc(db,"bookmarks",U.uid)),old=localBm();
    bmSet=new Set([...(x.exists()?x.data().ids||[]:[]),...old]);
    if(old.length){await saveBm();localStorage.removeItem("bm_posts")}
  }catch(e){}
}
W.toggleBm=async id=>{
  if(bmSet.has(id))bmSet.delete(id);else bmSet.add(id);
  toast(bmSet.has(id)?"⭐ تم حفظ المنشور في محفوظاتك":"تمت الإزالة من المحفوظات");
  render();
  try{await saveBm()}catch(e){try{localStorage.setItem("bm_posts",JSON.stringify([...bmSet]))}catch(x){}}
};

/* ---------- نسخ/مشاركة منسقة ---------- */
W.sharePost=id=>{
  const p=posts.find(x=>x.id===id);if(!p)return;
  const sn=subName(p.subjectId);
  const txt=`${T[p.type]||""}${sn?" - "+sn:""}\n📌 ${p.title}\n${p.body?p.body+"\n":""}${p.due?"⏰ آخر موعد: "+p.due+"\n":""}${p.url?"🔗 "+p.url+"\n":""}— تطبيق الخدمة الاجتماعية (الفرقة الأولى)`;
  if(navigator.share){navigator.share({title:p.title,text:txt}).catch(()=>{})}
  else if(navigator.clipboard){navigator.clipboard.writeText(txt).then(()=>toast("📋 تم نسخ المنشور جاهزاً للمشاركة")).catch(()=>prompt("انسخ النص:",txt))}
  else prompt("انسخ النص:",txt);
};

const ic=d=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const IC={bell:"M6 10a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 004 0",clock:"M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",search:"M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",home:"M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z",book:"M4 5a2 2 0 012-2h13v15H6a2 2 0 00-2 2zM4 20a2 2 0 002 1h13",chat:"M4 5h16v11H9l-5 4z",moon:"M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z",user:"M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4.5 4-6 8-6s7 1.5 8 6",plus:"M12 5v14M5 12h14",users:"M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c1-4 3.5-6 7-6s6 2 7 6M17 4a4 4 0 010 7M18 15c2 .7 3.5 2.7 4 6",key:"M14 10a4 4 0 10-3.5 4L4 20.5V21h3v-2h2v-2h2l1.5-3",gear:"M12 15a3 3 0 100-6 3 3 0 000 6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"};
let mpage=null,subSeg="subjects",stuTab="req",rSeg="dhikr",curTask=null,folId=null,folData=null,folAll=false,msgSel=null,replyTo=null,msgCache={},repaintMsgs=null;
const menuBtn=(i,t,s,on,c="#8b85ff")=>`<button class="card menu" onclick="${on}"><i class="tile" style="color:${c};background:${c}22">${ic(IC[i])}</i><div class="grow"><b>${t}</b><span>${s}</span></div></button>`;
let stuId=null,subForm=null,addLead=null,openLead=null,presetSub=null;

/* ---------- تسجيل الدخول ---------- */
function loginView(){
  app.innerHTML=`<div class="login"><div class="photo" role="img" aria-label="كلية الخدمة الاجتماعية"></div><div class="sheet">
  <h1>مرحباً بك أيها الأخصائي المميز</h1><p class="sub">تطبيق الفرقة الأولى - الخدمة الاجتماعية</p>
  <button class="big" onclick="doGoogle()">الدخول بحساب جوجل</button>
  <details><summary>الدخول بالبريد وكلمة المرور</summary>
  <input id="em" type="email" placeholder="البريد الإلكتروني" dir="ltr" autocomplete="email">
  <input id="pw" type="password" placeholder="كلمة المرور (6 أحرف على الأقل)" dir="ltr" autocomplete="current-password">
  <button class="btn" onclick="doLogin()">دخول</button> <button class="btn alt" onclick="doSignup()">إنشاء حساب جديد</button> <button class="chip" onclick="doReset()">نسيت كلمة المرور</button></details></div></div>`;
}
W.doLogin=()=>signInWithEmailAndPassword(auth,$("#em").value.trim(),$("#pw").value).catch(err);
W.doSignup=()=>createUserWithEmailAndPassword(auth,$("#em").value.trim(),$("#pw").value).catch(err);
W.doGoogle=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(err);
W.doReset=()=>{const e=$("#em").value.trim();if(!e)return alert("اكتب بريدك الإلكتروني أولاً");sendPasswordResetEmail(auth,e).then(()=>alert("تم إرسال رابط إعادة كلمة المرور على بريدك")).catch(err)};
W.logout=()=>signOut(auth);

function regView(){
  app.innerHTML=`<div class="center"><h1>👋 كمّل بياناتك</h1><p class="sub">خطوة واحدة وتبدأ</p><div class="card" style="margin-top:16px">
  <input id="rn" placeholder="الاسم الثلاثي"><input id="rp" type="tel" placeholder="رقم الموبايل" dir="ltr">
  <select id="rh"><option value="">اختر المدرج</option>${HALLS.map(n=>`<option value="${n}">مدرج ${n}</option>`).join("")}</select>
  <input id="rc" placeholder="الكود السري للمدرج (من المقرر)" dir="ltr">
  <button class="btn" onclick="doReg()">تسجيل</button> <button class="btn ghost" onclick="logout()">خروج</button></div></div>`;
}
W.doReg=async()=>{
  const name=$("#rn").value.trim(),phone=$("#rp").value.trim(),hall=+$("#rh").value,code=$("#rc").value.trim();
  if(!name||!phone||!hall||!code)return alert("اكتب كل البيانات");
  const d={name,phone,email:(U.email||"").toLowerCase(),hall,code,role:"student",approved:false,createdAt:serverTimestamp()};
  try{await setDoc(doc(db,"users",U.uid),d);P=d;pendingView()}catch(e){alert("الكود السري غير صحيح أو حدث خطأ. راجع الكود مع المقرر.")}
};
function pendingView(){
  app.innerHTML=`<div class="center"><h1>⏳ بانتظار الموافقة</h1><p class="sub">تم تسجيلك. المقرر هيراجع بياناتك ويفعّل حسابك.</p>
  <p><button class="btn" onclick="location.reload()">تحديث</button> <button class="btn ghost" onclick="logout()">خروج</button></p></div>`;
  clearInterval(pendT);
  pendT=setInterval(async()=>{try{const s=await getDoc(doc(db,"users",U.uid));if(s.exists()&&s.data().approved){clearInterval(pendT);P=s.data();await load();tab="home";render();watchPosts();beat()}}catch(e){}},8000);
}

/* ---------- تحميل البيانات ---------- */
async function load(){
  await loadBm();
  const sAll=(await getDocs(collection(db,"subjects"))).docs.map(d=>({id:d.id,...d.data()}));
  const ah=allowedHalls();
  subjects=isAllHallsAdmin()?sAll:sAll.filter(s=>(s.halls||[]).some(h=>ah.includes(h)));
  try{myStat={};(await getDocs(query(collection(db,"pstat"),where("uid","==",U.uid)))).docs.forEach(d=>{const x=d.data();myStat[x.post]=x.status})}catch(e){}
  try{
    const pq=isAllHallsAdmin()?collection(db,"polls"):query(collection(db,"polls"),where("hall","in",[...ah,0]));
    polls=sortNew((await getDocs(pq)).docs.map(d=>({id:d.id,...d.data()})));
    myVotes={};
    (await getDocs(query(collection(db,"pvotes"),where("uid","==",U.uid)))).docs.forEach(d=>{const x=d.data();myVotes[x.poll]=x.choice});
  }catch(e){}
}

/* ---------- بطاقة المنشور ---------- */
const TI={announcement:["bell","#f59e0b","إعلان"],assignment:["clock","#ff6b6b","تكليف"],research:["search","#2dd4bf","بحث"],lecture:["book","#8b85ff","محاضرة"],info:["user","#60a5fa","الدكتور"],final:["book","#f472b6","فينل"]};
const tile=(i,c)=>`<i class="tile" style="color:${c};background:${c}22">${ic(IC[i])}</i>`;
const tag=(t,c)=>`<span class="tag" style="color:${c};background:${c}26">${t}</span>`;
const when=p=>[dt(p),p.hall?"مدرج "+p.hall:"كل المدرجات"].filter(Boolean).join(" • ");
function card(p){
  const [i,c,n]=TI[p.type]||TI.lecture,bm=getBookmarks().has(p.id);
  const canEdit=can("post")&&(isAllHallsAdmin()||isAllLeader()||allowedHalls().includes(p.hall));
  const isDone=myStat[p.id]==="submitted"||myStat[p.id]==="ready";
  const adm=[canEdit&&`<button onclick="openEditPost('${p.id}')">تعديل</button>`,can("pin")&&`<button onclick="pinPost('${p.id}',${!p.pinned})">${p.pinned?"إلغاء التثبيت":"تثبيت"}</button>`,can("delPost")&&`<button class="red" onclick="delPost('${p.id}')">حذف</button>`].filter(Boolean);
  return `<div class="card post ${p.task&&isDone?"done":""}">
    <div class="line">${tile(i,c)}<div class="grow"><h3>${p.pinned?"📌 ":""}${esc(p.title)}</h3><span class="sub">${p.due?"آخر موعد "+esc(p.due):when(p)}</span></div>${tag(n,c)}</div>
    ${p.body?`<p>${esc(p.body)}</p>`:""}
    ${okUrl(p.url)?`<button class="btn wide" onclick="openAtt('${p.id}',-1)">${M[p.mediaType]||M.link}</button>`:""}
    ${attHtml(p)}
    ${taskHtml(p)}
    ${isMgr()&&p.task?`<button class="btn line-teal wide" onclick="viewStats('${p.id}')">متابعة الطلاب</button>`:""}
    <div class="acts"><button onclick="toggleBm('${p.id}')">${bm?"محفوظ ⭐":"حفظ"}</button><button onclick="sharePost('${p.id}')">مشاركة</button><button onclick="openAsk('${p.id}')">اسأل</button></div>
    ${adm.length?`<div class="acts">${adm.join("")}</div>`:""}
    <small>${[p.due?when(p):"",esc(p.authorName||"")].filter(Boolean).join(" • ")}${p.editedAt?" (معدّل)":""}</small>
  </div>`;
}
let openId=null;
W.openItem=id=>{openId=openId===id?null:id;render()};
function row(p){
  if(openId===p.id)return `<button class="closeitem" onclick="openItem('${p.id}')">إغلاق ▲</button>${card(p)}`;
  const [i,c]=TI[p.type]||TI.lecture,task=p.task&&P.role==="student";
  return `<button class="card menu" onclick="${task?`openTask('${p.id}')`:`openItem('${p.id}')`}">${tile(i,c)}<div class="grow"><b>${p.pinned?"📌 ":""}${esc(p.title)}</b><span>${p.due?"آخر موعد "+esc(p.due):[esc(subName(p.subjectId)),when(p)].filter(Boolean).join(" • ")}</span></div>${task?(myStat[p.id]?tag({inprogress:"شغال",ready:"جاهز",submitted:"سلّمت"}[myStat[p.id]],"#2dd4bf"):tag("لم يتم","#ff6b6b")):""}</button>`;
}

W.pinPost=async(id,v)=>{try{await updateDoc(doc(db,"posts",id),{pinned:v});logAct(v?"تثبيت منشور":"إلغاء تثبيت منشور",posts.find(p=>p.id===id)?.title||id)}catch(e){err(e)}};

/* حذف المنشور مع تنظيف ملفاته من Firestore */
W.delPost=async id=>{
  if(!confirm("حذف هذا المنشور ومرفقاته؟"))return;
  try{
    const pt=posts.find(p=>p.id===id);
    if(pt&&Array.isArray(pt.attach)){
      for(const a of pt.attach){
        if(a.k==="file"&&a.id){
          try{
            const cs=await getDocs(collection(db,"files",a.id,"c"));
            await Promise.all(cs.docs.map(d=>deleteDoc(d.ref)));
            await deleteDoc(doc(db,"files",a.id));
          }catch(e){}
        }
      }
    }
    await deleteDoc(doc(db,"posts",id));
    logAct("حذف منشور",pt?.title||id);
    posts=posts.filter(p=>p.id!==id);
    render();
  }catch(e){err(e)}
};

/* ---------- تعديل المنشور بعد النشر ---------- */
W.openEditPost=id=>{
  const p=posts.find(x=>x.id===id);if(!p)return;
  const ah=allowedHalls();
  const hallOpts=((isAllHallsAdmin()||isAllLeader())?`<option value="0" ${p.hall===0?"selected":""}>كل المدرجات</option>`:"")+ah.map(n=>`<option value="${n}" ${p.hall===n?"selected":""}>مدرج ${n}</option>`).join("");
  const subOpts=`<option value="">بدون مادة (إعلان عام)</option>`+subjects.map(s=>`<option value="${s.id}" ${p.subjectId===s.id?"selected":""}>${esc(s.name)}</option>`).join("");
  const m=document.createElement("div");m.id="editModal";m.className="modal-bg";
  m.innerHTML=`<div class="modal">
    <h3>✏️ تعديل المنشور</h3>
    <label>المادة</label><select id="ep_sub">${subOpts}</select>
    <label>النوع</label><select id="ep_type">${Object.entries(T).map(([k,v])=>`<option value="${k}" ${p.type===k?"selected":""}>${v}</option>`).join("")}</select>
    <label>المدرج</label><select id="ep_hall">${hallOpts}</select>
    <label>العنوان</label><input id="ep_title" value="${esc(p.title)}">
    <label>التفاصيل</label><textarea id="ep_body">${esc(p.body||"")}</textarea>
    <label>نوع الرابط</label><select id="ep_media">${Object.entries(M).map(([k,v])=>`<option value="${k}" ${p.mediaType===k?"selected":""}>${v}</option>`).join("")}</select>
    <label>رابط خارجي</label><input id="ep_url" value="${esc(p.url||"")}" dir="ltr">
    <label>آخر موعد</label><input id="ep_due" type="date" value="${esc(p.due||"")}">
    <label class="chk" style="margin-top:8px"><input type="checkbox" id="ep_task" ${p.task?"checked":""}>✅ مهمة على الطلاب (دائرة تم + حالات)</label>
    <div class="row" style="margin-top:12px">
      <button class="btn" onclick="saveEditPost('${p.id}')">💾 حفظ التعديلات</button>
      <button class="btn ghost" onclick="document.getElementById('editModal').remove()">إلغاء</button>
    </div>
  </div>`;
  document.body.appendChild(m);
};
W.saveEditPost=async id=>{
  const title=$("#ep_title").value.trim();if(!title)return alert("العنوان مطلوب");
  const url=$("#ep_url").value.trim();if(url&&!okUrl(url))return alert("الرابط لازم يبدأ بـ https://");
  const upd={
    subjectId:$("#ep_sub").value,
    type:$("#ep_type").value,
    hall:+$("#ep_hall").value,
    title,
    body:$("#ep_body").value.trim(),
    mediaType:$("#ep_media").value,
    url,
    due:$("#ep_due").value,
    task:$("#ep_task").checked,
    editedAt:serverTimestamp()
  };
  try{
    await updateDoc(doc(db,"posts",id),upd);
    const idx=posts.findIndex(x=>x.id===id);
    if(idx>-1)posts[idx]={...posts[idx],...upd,editedAt:{seconds:Date.now()/1000}};
    logAct("تعديل منشور",title);
    $("#editModal")?.remove();
    toast("✅ تم حفظ تعديلات المنشور");
    render();
  }catch(e){err(e)}
};

/* ---------- الهيكل العام والشاشات ---------- */
const BACK="M9 5l7 7-7 7";
function roleName(){return isSuper()?"المدير العام":isAdmin()?"أدمن":P.role==="leader"?"مقرر "+(isAllLeader()?"كل المدرجات":"مدرج "+allowedHalls().join("، ")):"مدرج "+P.hall}
function shell(inner,h){
  const tabs=[["home","home","الرئيسية"],["subjects","book","المواد"],["chat","chat","الدردشة"],["relig","moon","الركن"],["me","user","حسابي"]];
  const d={home:["أهلاً بيك","الخدمة الاجتماعية"],subjects:["الفرقة الأولى","المواد"],chat:["الفرقة الأولى","الدردشة"],relig:["يومك","الركن"],me:[roleName(),"حسابي"]}[tab];
  h=h||{s:d[0],t:d[1]};
  if(isVip()&&!h.back)h.s="💎 العضوية الخاصة";
  document.body.classList.toggle("inner",!!h.back);
  app.innerHTML=`<header><div><span>${esc(h.s||"")}</span><b>${esc(h.t)}</b></div>${h.back?`<button class="hbtn" aria-label="رجوع" onclick="${h.back}">${ic(BACK)}</button>`:""}</header><main>${inner}</main>
  <nav>${tabs.map(t=>`<button data-tab="${t[0]}" class="${tab===t[0]?"on":""}" onclick="go('${t[0]}')"><i>${ic(IC[t[1]])}</i>${t[2]}</button>`).join("")}</nav>`;
  paintDot();
}
W.go=t=>{
  if(t==="home"){pollRes={};newCnt=0}
  if(t==="chat")chatNewCnt=0;
  if(t!=="chat"){if(unsubChat){unsubChat();unsubChat=null}if(unsubPin){unsubPin();unsubPin=null}}
  tab=t;pmT=null;if(unsubPm){unsubPm();unsubPm=null}stuId=null;subForm=null;openId=null;addLead=null;curSub=null;curType="all";mpage=null;subSeg="subjects";curTask=null;folId=null;replyTo=null;msgSel=null;render();
};
function render(){if(pmT)return pmView();if(folId)return folView();if(stuId)return stuView();if(curTask)return taskView();({home,subjects:subjectsView,chat:chatView,relig:religView,me})[tab]()}

function searchBarHtml(){
  return `<div class="search-box">
    <input id="sq" placeholder="🔎 ابحث في المنشورات أو المواد أو الدكاترة..." value="${esc(searchQ)}" oninput="setSearch(this.value)">
    <button class="chip ${showSavedOnly?"on":""}" onclick="toggleSavedFilter()" title="المحفوظات">⭐</button>
  </div>`;
}
W.setSearch=v=>{searchQ=v;const el=$("#homeList");if(el)el.innerHTML=renderHomeList();else render()};
W.toggleSavedFilter=()=>{showSavedOnly=!showSavedOnly;render()};

function filterPosts(list){
  let r=list;
  if(showSavedOnly){const bm=getBookmarks();r=r.filter(p=>bm.has(p.id))}
  const q=searchQ.trim().toLowerCase();
  if(q)r=r.filter(p=>((p.title||"")+" "+(p.body||"")+" "+subName(p.subjectId)).toLowerCase().includes(q));
  return r;
}

function renderHomeList(){
  const today=todayStr();
  const src=filterPosts(searchQ.trim()||showSavedOnly?posts:posts.filter(p=>p.type!=="final"));
  if(searchQ.trim()||showSavedOnly)return `<h2>${showSavedOnly?"محفوظاتك":"نتائج البحث"} (${src.length})</h2>${src.map(row).join("")||'<p class="empty">لا توجد نتائج مطابقة</p>'}`;
  const pin=src.filter(p=>p.pinned);
  const ann=src.filter(p=>p.type==="announcement"&&!p.pinned).slice(0,8);
  const soon=src.filter(p=>p.type!=="announcement"&&p.due&&p.due>=today).sort((a,b)=>a.due>b.due?1:-1);
  const n=soon[0],left=n?daysLeft(n.due):0;
  return `${n?`<button class="due-hero" onclick="${n.task&&P.role==="student"?`openTask('${n.id}')`:`openItem('${n.id}')`}"><span>أقرب موعد تسليم</span><b>${esc(n.title)}</b><span>${left>1?"باقي "+left+" أيام":left===1?"باقي يوم واحد":"النهارده"}</span></button>`:""}
  ${pin.length?`<h2>مثبّت</h2>${pin.map(row).join("")}`:""}${pollsHtml()}${finalBanner()}<h2>آخر الإعلانات</h2>${ann.map(row).join("")||'<p class="empty">مفيش إعلانات حالياً</p>'}
  <h2>مواعيد قادمة</h2>${soon.map(row).join("")||'<p class="empty">مفيش مواعيد قريبة</p>'}`;
}

function home(){
  shell(`${searchBarHtml()}<div id="homeList">${renderHomeList()}</div>`);
}

const SC=["#8b85ff","#2dd4bf","#f59e0b","#ff6b6b","#60a5fa","#f472b6"];
function subjectsView(){
  if(!curSub){
    const seg=`<div class="seg"><button class="${subSeg==="subjects"?"on":""}" onclick="setSubSeg('subjects')">المواد</button><button class="${subSeg==="final"?"on":""}" onclick="setSubSeg('final')">الفينل</button></div>`;
    if(subSeg==="final")return shell(seg+finalHtml());
    return shell(seg+(subjects.map((x,k)=>`<button class="card menu" onclick="openSub('${x.id}')">${tile("book",SC[k%SC.length])}<div class="grow"><b>${esc(x.name)}</b><span>${posts.filter(p=>p.subjectId===x.id&&p.type!=="final").length} منشور</span></div></button>`).join("")||'<p class="empty">لسه المواد ما اتضافتش</p>'));
  }
  const list=posts.filter(p=>p.subjectId===curSub&&p.type!=="final"&&(curType==="all"||p.type===curType)).sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0));
  const chips=[["all","الكل"],["lecture","محاضرات"],["assignment","تكليفات"],["research","أبحاث"],["info","الدكتور"]];
  const sub=subjects.find(x=>x.id===curSub);
  shell(`<div class="opts">${chips.map(c=>`<button class="${curType===c[0]?"on":""}" onclick="setType('${c[0]}')">${c[1]}</button>`).join("")}</div>
  ${can("post")?`<button class="btn wide big" onclick="pubHere()">＋ نشر في المادة دي</button>`:""}
  ${list.map(card).join("")||'<p class="empty">مفيش منشورات هنا لسه</p>'}`,{s:sub?.doctor||"المواد",t:sub?.name||"",back:"openSub(null)"});
}
W.pubHere=()=>{presetSub=curSub;tab="me";mpage="materials";render();scrollTo(0,0)};
W.setSubSeg=s=>{subSeg=s;render()};
W.openSub=id=>{curSub=id;curType="all";render()};
W.setType=t=>{curType=t;render()};

/* ---------- حسابي + كتم التنبيهات ---------- */
const isNudgeMuted=()=>localStorage.getItem("mute_nudge")==="1";
W.toggleMuteNudge=cb=>{try{localStorage.setItem("mute_nudge",cb.checked?"1":"0")}catch(e){}};
function me(){
  if(mpage&&mpage!=="profile"&&isMgr())return manage();
  if(mpage!=="profile"){
    const adm=isAdmin();
    const items=[
      can("post")&&["plus","#2dd4bf","نشر جديد","إعلان، تكليف، بحث، استطلاع","post"],
      !can("post")&&can("poll")&&["plus","#2dd4bf","استطلاع رأي","إنشاء استطلاع","post"],
      can("post")&&["book","#8b85ff","نشر المواد","محاضرات وفينل","materials"],
      adm&&["book","#f59e0b","المواد","إضافة وتعديل","subjects"],
      adm&&["key","#f472b6","أكواد المدرجات","نسخ وتغيير","codes"],
      can("approve")&&["users","#60a5fa","الطلاب",adm?"الطلبات والقايمة والأسئلة":"الطلبات وقايمة طلابك","students"],
      adm&&["user","#2dd4bf","المقررين والصلاحيات","إضافة وتحكم","leaders"],
      adm&&["gear","#ff6b6b","الإعدادات","للمدير العام فقط","settings"]].filter(Boolean);
    shell(`${menuBtn("user","بياناتي","الاسم ورقم الموبايل","openPage('profile')")}
      ${menuBtn("book","محفوظاتي","المنشورات اللي حفظتها","openSaved()")}
      ${isMgr()?`<h2>الإدارة</h2>${statsCard()}${items.map(x=>menuBtn(x[0],x[2],x[3],`openPage('${x[4]}')`,x[1])).join("")}`:""}
      <button class="btn ghost wide" onclick="logout()">تسجيل الخروج</button>`);
    if(isMgr())loadStats();
    return;
  }
  shell(`<div class="card"><label>الاسم</label><input id="mn" value="${esc(P.name)}"><label>رقم الموبايل</label><input id="mp" value="${esc(P.phone)}" dir="ltr">
  <p class="sub">${esc(U.email||"")}</p><button class="btn wide" onclick="saveMe()">حفظ</button></div>${P.role==="student"?hallCard():""}
  <div class="card"><label class="sw"><input type="checkbox" ${isNudgeMuted()?"checked":""} onchange="toggleMuteNudge(this)"><i></i><span>كتم الرسائل التذكيرية في الرئيسية</span></label></div>
  ${notifCard()}`,{s:"حسابي",t:"بياناتي",back:"openPage(null)"});
}

const hallCard=()=>P.hallChanged?`<div class="card"><b>المدرج: ${P.hall}</b><p class="sub">غيّرت مدرجك قبل كده. لو محتاج تغيير تاني كلّم الإدارة.</p></div>`:`<div class="card"><b>تغيير المدرج</b><p class="sub">مسموح مرة واحدة بس. مدرجك الحالي: ${P.hall}</p>
  <label>المدرج الجديد</label>${pick("nh",HALLS.filter(n=>n!==P.hall).map(n=>[n,n]),"")}<label>كود المدرج الجديد (من المقرر)</label><input id="nc" dir="ltr"><button class="btn wide" onclick="changeMyHall()">تغيير المدرج</button></div>`;
W.changeMyHall=async()=>{
  const hall=+$("#nh").value,code=$("#nc").value.trim();
  if(!hall||!code)return alert("اختار المدرج واكتب الكود");
  if(!confirm("هتنتقل لمدرج "+hall+" ومش هتقدر تغيّر تاني. متأكد؟"))return;
  try{await updateDoc(doc(db,"users",U.uid),{hall,code,hallChanged:true});alert("تم تغيير المدرج");location.reload()}catch(e){alert("الكود غير صحيح أو حدث خطأ.")}
};
W.openPage=p=>{mpage=p;stuTab="req";subForm=null;addLead=null;openLead=null;stuId=null;render();scrollTo(0,0)};
W.openSaved=()=>{showSavedOnly=true;searchQ="";tab="home";render()};
W.saveMe=async()=>{try{const d={name:$("#mn").value.trim(),phone:$("#mp").value.trim()};await updateDoc(doc(db,"users",U.uid),d);Object.assign(P,d);alert("تم الحفظ");render()}catch(e){err(e)}};

/* ---------- الإدارة ---------- */
/* اختيار بالأزرار بدل القوائم المنسدلة */
const pick=(id,list,val,fn)=>`<div class="opts" data-for="${id}">${list.map(([v,l])=>`<button type="button" data-v="${v}" class="${String(v)===String(val)?"on":""}" onclick="pickv('${id}',this.dataset.v${fn?","+fn:""})">${l}</button>`).join("")}</div><input type="hidden" id="${id}" value="${val}">`;
W.pickv=(id,v,fn)=>{$("#"+id).value=v;document.querySelectorAll(`[data-for="${id}"] button`).forEach(b=>b.classList.toggle("on",b.dataset.v===v));if(fn)fn(v)};
const multi=(cls,sel)=>`<div class="opts">${HALLS.map(n=>`<label class="mchk"><input type="checkbox" class="${cls}" value="${n}" ${sel.includes(n)?"checked":""}><span>${n}</span></label>`).join("")}</div>`;
const av=n=>`<i class="av">${esc((n||"؟").trim()[0]||"؟")}</i>`;
const PT={announcement:"الإعلان",assignment:"التكليف",research:"البحث",lecture:"المحاضرة",info:"المعلومة"};
W.setPType=v=>{$("#dueBox").hidden=v==="announcement";$("#f_task").checked=v==="assignment"||v==="research";$("#pubBtn").textContent="نشر "+PT[v];$("#pollBox")&&($("#pollBox").hidden=true,$("#postBox").hidden=false)};
W.setPoll=()=>{$("#pollBox").hidden=false;$("#postBox").hidden=true;document.querySelectorAll(".ptabs button").forEach(b=>b.classList.toggle("on",b.dataset.v==="poll"))};
W.ptab=v=>{if(v==="poll")return W.setPoll();document.querySelectorAll(".ptabs button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));$("#f_type").value=v;W.setPType(v)};
async function manage(){
  const adm=isAdmin(),ah=allowedHalls();
  const pg=mpage,need={post:can("post")||can("poll"),materials:can("post"),students:can("approve")}[pg]??adm;
  if(!need){mpage=null;return render()}
  const hallList=[...((isAllHallsAdmin()||isAllLeader())?[[0,"الكل"]]:[]),...ah.map(n=>[n,n])];
  const subOpts=sel=>subjects.map(x=>`<option value="${x.id}" ${x.id===sel?"selected":""}>${esc(x.name)}</option>`).join("");
  let h="",head={s:"الإدارة",t:"",back:"openPage(null)"};

  if(pg==="post"||pg==="materials"){
    const mat=pg==="materials";
    head.t=mat?"نشر المواد":"نشر جديد";
    const types=[...(can("post")?[["announcement","إعلان"],["assignment","تكليف"],["research","بحث"]]:[]),...(can("poll")?[["poll","استطلاع"]]:[])];
    const first=mat?"lecture":"announcement";
    if(!mat)h+=`<label>عايز تنشر إيه؟</label><div class="opts ptabs">${types.map((t,k)=>`<button type="button" data-v="${t[0]}" class="${k?"":"on"}" onclick="ptab('${t[0]}')">${t[1]}</button>`).join("")}</div>`;
    if(can("post"))h+=`<div id="postBox">
    <label>المادة</label><select id="f_sub">${mat?"":'<option value="">بدون مادة (إعلان عام)</option>'}${subOpts(presetSub)}</select>
    ${mat?`<label>انشر في</label>${pick("f_dest",[["normal","المادة العادية"],["final","الفينل"]],presetType==="final"?"final":"normal","setDest")}
    <div id="finalKindBox" ${presetType==="final"?"":"hidden"}><label>نوع ملف الفينل</label>${pick("f_fkind",FK.map(k=>[k,k]),FK[0])}</div>
    <div id="typeBox" ${presetType==="final"?"hidden":""}><label>النوع</label>${pick("f_type",[["lecture","محاضرة"],["info","معلومات الدكتور"]],"lecture")}</div>`:`<input type="hidden" id="f_type" value="announcement">`}
    <label>المدرج</label>${pick("f_hall",hallList,hallList[0][0])}
    <label>العنوان</label><input id="f_title" placeholder="${mat?"مثال: المحاضرة الخامسة":"اكتب العنوان"}">
    <label>التفاصيل</label><textarea id="f_body" placeholder="اختياري"></textarea>
    <div id="dueBox" ${mat||first==="announcement"?"hidden":""}><label>آخر موعد</label><input id="f_due" type="date">
    <div class="card"><label class="sw"><input type="checkbox" id="f_task"><i></i><span>متابعة إنجاز الطلاب</span></label></div></div>
    <div class="drop">${can("attach")?attForm():""}<details><summary>رابط رئيسي للملف (اختياري)</summary><input id="f_url" placeholder="https://" dir="ltr">
    <select id="f_media">${Object.entries(M).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></details></div>
    <button id="pubBtn" class="btn wide big" onclick="pub()">${presetType==="final"?"نشر في الفينل":mat?"نشر":"نشر الإعلان"}</button></div>`;
    if(!mat&&can("poll"))h+=`<div id="pollBox" ${can("post")?"hidden":""}><label>السؤال</label><input id="po_q"><label>الخيارات (كل خيار في سطر، من 2 إلى 6)</label><textarea id="po_o"></textarea><label>المدرج</label>${pick("po_h",hallList,hallList[0][0])}<button class="btn wide big" onclick="addPoll()">نشر الاستطلاع</button></div>`;
    presetType=null;presetSub=null;
  }
  if(pg==="students"){
    head.t="الطلاب";
    h+=`<div class="seg">${[["req","الطلبات"],["all",adm?"كل الطلاب":"طلابي"],...(adm?[["q","الأسئلة"]]:[])].map(x=>`<button class="${stuTab===x[0]?"on":""}" onclick="setStuTab('${x[0]}')">${x[1]}</button>`).join("")}</div>`;
    if(stuTab==="req")h+=`${autoCard()}<div id="pend"><p class="empty">جاري التحميل...</p></div>`;
    else if(stuTab==="all")h+=`<input id="stu_q" placeholder="🔎 الاسم أو الموبايل أو الإيميل" oninput="paintStudentsTable()">
      ${pick("stu_h",[["all","الكل"],...ah.map(n=>[n,n])],"all","paintStudentsTable")}
      <div id="stuTblBox"><p class="empty">جاري التحميل...</p></div>`;
    else if(adm)h+=`<div id="adminQs"><p class="empty">جاري التحميل...</p></div>`;
  }
  if(pg==="leaders"){
    if(addLead){
      head={s:"المقررين",t:"إضافة مقرر جديد",back:"closeLead()"};
      h+=`<div class="search-box"><input id="s_any" placeholder="ابحث بالاسم أو الموبايل أو البريد" dir="auto" oninput="findUser()"></div><div id="s_res"></div>
      <label>المدرجات اللي هيكون مسؤول عنها</label>${multi("new_h",[])}<p class="sub">هياخد الصلاحيات الأساسية، وتقدر تعدلها بعد الإضافة.</p>
      <button class="btn wide big" onclick="makeLead()">تعيين مقرر</button>`;
    }else{
      head.t="المقررين والصلاحيات";
      h+=`<button class="btn wide big" onclick="newLead()">＋ إضافة مقرر جديد</button><div id="adminsList"><p class="empty">جاري تحميل المقررين...</p></div>`;
    }
  }
  if(pg==="subjects"){
    if(subForm!==null){
      const x=subjects.find(a=>a.id===subForm)||{};
      head={s:"المواد",t:x.id?"تعديل المادة":"إضافة مادة جديدة",back:"editSub(null)"};
      h+=`<label>اسم المادة</label><input id="n_sub" value="${esc(x.name||"")}" placeholder="مثال: علم النفس"><label>دكتور المادة</label><input id="n_doc" value="${esc(x.doctor||"")}" placeholder="اسم الدكتور">
      <label>المدرجات</label>${multi("n_h",x.halls||[])}
      <button class="btn wide big" onclick="${x.id?`saveSub('${x.id}')`:"addSub()"}">${x.id?"حفظ التعديلات":"إضافة المادة"}</button><button class="btn ghost wide" onclick="editSub(null)">إلغاء</button>`;
    }else{
      head.t="المواد";
      h+=`<button class="btn wide big" onclick="editSub('')">＋ إضافة مادة جديدة</button><h2>المواد الحالية (${subjects.length})</h2>
      ${subjects.map((x,k)=>`<div class="card"><div class="line">${tile("book",SC[k%SC.length])}<div class="grow"><h3>${esc(x.name)}</h3><span class="sub">${x.doctor?esc(x.doctor)+" • ":""}مدرج ${(x.halls||[]).join("، ")}</span></div></div><div class="acts"><button onclick="editSub('${x.id}')">تعديل</button><button class="red" onclick="delSub('${x.id}')">حذف</button></div></div>`).join("")}`;
    }
  }
  if(pg==="codes"){head.t="أكواد المدرجات";h+=`<p class="sub">الطالب بيكتب كود مدرجه وهو بيسجل.</p><div id="codes"><p class="empty">جاري التحميل...</p></div>`}
  if(pg==="settings"){
    head.t="الإعدادات";
    h+=`<h2>الأقسام</h2>
    <div class="card"><label class="sw between"><span><b>قسم الفينل</b><br><span class="sub" id="finalLbl">${finalOpen?"قسم الفينل مفتوح للطلاب":"قسم الفينل مغلق لحين وقت الفينل"}</span></span><input type="checkbox" ${finalOpen?"checked":""} onchange="toggleFinalOpen(this)"><i></i></label></div>
    <div class="card"><label class="sw between"><span><b>الدردشة</b><br><span class="sub">${chatLocked?"مقفولة":"مفتوحة"}</span></span><input type="checkbox" ${chatLocked?"":"checked"} onchange="toggleLock()"><i></i></label></div>
    <h2>المظهر</h2>${menuBtn("user","الشكل الخاص","الصورة والرسائل والأشخاص","openPage('vip')","#f472b6")}
    <h2>البيانات</h2>${menuBtn("book","نسخة احتياطية","تحميل ملف بكل المحتوى","exportBackup()","#f59e0b")}${menuBtn("clock","سجل النشاط","آخر 100 عملية","openPage('log')")}`;
  }
  if(pg==="vip"){head={s:"الإعدادات",t:"الشكل الخاص",back:"openPage('settings')"};h+=vipCard()}
  if(pg==="log"){head={s:"الإعدادات",t:"سجل النشاط",back:"openPage('settings')"};h+=`<div class="card" id="logs"></div>`}

  shell(h,head);

  if($("#pend"))try{
    const q=isAllHallsAdmin()?query(collection(db,"users"),where("approved","==",false)):query(collection(db,"users"),where("hall","in",ah),where("approved","==",false));
    const us=(await getDocs(q)).docs.slice(0,50);
    if(!$("#pend"))return;
    $("#pend").innerHTML=us.map(d=>{const u=d.data();pendNames[d.id]=u.name;return `<div class="card"><div class="line">${av(u.name)}<div class="grow"><h3>${esc(u.name)}</h3><span class="sub">مدرج ${u.hall} • <span dir="ltr">${esc(u.phone)}</span></span><br><span class="sub" dir="ltr">${esc(u.email)}</span></div></div>
    <div class="row two"><button class="btn alt" onclick="approve('${d.id}')">قبول</button><button class="btn line-red" onclick="rejectU('${d.id}')">رفض</button></div></div>`}).join("")||'<p class="empty">مفيش طلبات جديدة</p>';
  }catch(e){if($("#pend"))$("#pend").innerHTML='<p class="empty">تعذر تحميل الطلبات</p>'}

  if($("#stuTblBox"))loadAllStudents(false);
  if(adm){
    if($("#adminsList"))loadAdminsAndLeaders();
    loadAdminQuestions();
    if(pg==="vip"){loadVipMsgs();loadVipList()}
    if($("#logs"))loadLogs();
    if($("#s_any"))findUser();
  }
  if(adm&&$("#codes"))paintCodes();
  autoRun();
}
async function paintCodes(){
  try{
    const cs=await Promise.all(HALLS.map(n=>getDoc(doc(db,"halls",String(n))))),box=$("#codes");if(!box)return;
    box.innerHTML=cs.map((c,i)=>{const v=c.exists()?c.data().code||"":"";return `<div class="card"><h3>مدرج ${HALLS[i]}</h3><div class="code" dir="ltr">${esc(v)||"—"}</div><div class="row two"><button class="btn ghost" data-c="${esc(v)}" onclick="copyCode(this.dataset.c)">نسخ</button><button class="btn ghost" onclick="changeCode(${HALLS[i]})">تغيير الكود</button></div></div>`}).join("");
  }catch(e){if($("#codes"))$("#codes").innerHTML='<p class="empty">تعذر تحميل الأكواد</p>'}
}
W.copyCode=c=>{if(!c)return;navigator.clipboard?.writeText(c).then(()=>toast("📋 تم نسخ الكود")).catch(()=>prompt("انسخ الكود:",c))};
W.changeCode=async n=>{
  if(!isAdmin())return;
  const v=prompt("الكود الجديد لمدرج "+n+":");if(!v||!v.trim())return;
  try{await setDoc(doc(db,"halls",String(n)),{code:v.trim()});logAct("تغيير كود مدرج",String(n));toast("✅ تم تغيير الكود");paintCodes()}catch(e){err(e)}
};
W.editSub=id=>{subForm=id;render();scrollTo(0,0)};
W.saveSub=async id=>{
  const name=$("#n_sub").value.trim(),halls=[...document.querySelectorAll(".n_h:checked")].map(x=>+x.value);
  if(!name||!halls.length)return alert("اكتب اسم المادة واختر مدرج واحد على الأقل");
  try{await updateDoc(doc(db,"subjects",id),{name,halls,doctor:$("#n_doc").value.trim()});logAct("تعديل مادة",name);subForm=null;await load();render()}catch(e){err(e)}
};
const FK=["ملزمة","ملخص","اختبار"];
W.setStuTab=t=>{stuTab=t;render()};
W.setDest=v=>{$("#finalKindBox").hidden=v!=="final";$("#typeBox").hidden=v==="final";$("#pubBtn").textContent=v==="final"?"نشر في الفينل":"نشر"};
/* ---------- قفل/فتح الفينل ---------- */
function watchFinal(){
  if(unsubFinal)unsubFinal();
  unsubFinal=onSnapshot(doc(db,"settings","final"),s=>{
    finalOpen=s.exists()?s.data().open!==false:true;
    const lbl=$("#finalLbl");if(lbl)lbl.textContent=finalOpen?"قسم الفينل مفتوح للطلاب":"قسم الفينل مغلق لحين وقت الفينل";
    if((tab==="subjects"&&!curSub)||tab==="home")render();
  },()=>{});
}
W.toggleFinalOpen=async cb=>{
  if(!isAdmin())return;
  const v=cb.checked;
  try{
    await setDoc(doc(db,"settings","final"),{open:v,updatedAt:serverTimestamp(),by:P.name},{merge:true});
    finalOpen=v;
    logAct(v?"فتح قسم الفينل":"قفل قسم الفينل","");
    toast(v?"✅ تم فتح قسم الفينل للطلاب":"🔒 تم قفل قسم الفينل لحين موعد الامتحانات");
  }catch(e){err(e)}
};

/* ---------- قائمة الطلاب الكاملة للمدير ---------- */
W.loadAllStudents=async force=>{
  const box=$("#stuTblBox");if(!box)return;
  if(!force&&allStudentsCache.length)return paintStudentsTable();
  box.innerHTML='<p class="empty">جاري تحميل الطلاب...</p>';
  try{
    const snap=await getDocs(isAllHallsAdmin()||isAllLeader()?collection(db,"users"):query(collection(db,"users"),where("hall","in",allowedHalls())));
    allStudentsCache=snap.docs.map(d=>({id:d.id,...d.data()})).filter(u=>isAdmin()||(u.role==="student"&&u.approved)).sort((a,b)=>(a.name||"").localeCompare(b.name||"","ar"));
    paintStudentsTable();
  }catch(e){box.innerHTML='<p class="empty">تعذر تحميل قائمة الطلاب</p>'}
};
W.paintStudentsTable=()=>{
  const box=$("#stuTblBox");if(!box)return;
  const q=($("#stu_q")?.value||"").trim().toLowerCase();
  const hf=$("#stu_h")?.value||"all";
  const rows=allStudentsCache.filter(u=>{
    if(hf!=="all"&&String(u.hall)!==hf)return false;
    if(!q)return true;
    return ((u.name||"")+" "+(u.phone||"")+" "+(u.email||"")).toLowerCase().includes(q);
  });
  box.innerHTML=`<h2>الإجمالي: ${rows.length}</h2>${rows.length>100?'<p class="sub">ظاهر أول 100، استخدم البحث.</p>':""}${rows.slice(0,100).map(u=>`<button class="card menu" onclick="openStu('${u.id}')">${av(u.name)}<div class="grow"><b>${esc(u.name||"—")}</b><span>مدرج ${u.hall||"—"} • <span dir="ltr">${esc(u.phone||"")}</span></span></div>${tag(roleTxt(u),!u.approved?"#f59e0b":u.role==="leader"?"#2dd4bf":"#8b85ff")}</button>`).join("")}`;
};

const roleTxt=u=>!u.approved?"انتظار":u.role==="leader"?"مقرر":u.role==="admin"?"أدمن":"طالب";
W.openStu=id=>{stuId=id;render();scrollTo(0,0)};
W.closeStu=()=>{stuId=null;render()};
function stuView(){
  const u=allStudentsCache.find(x=>x.id===stuId);
  if(!u){stuId=null;return render()}
  const seen=u.lastSeen?.seconds?new Date(u.lastSeen.seconds*1000).toLocaleString("ar-EG"):"—";
  shell(`<div class="who">${av(u.name)}<b>${esc(u.name||"—")}</b><span class="sub">مدرج ${u.hall||"—"} • ${roleTxt(u)}</span></div>
  ${can("dm")&&u.id!==U.uid?`<button class="btn wide big" onclick="msgStu('${u.id}')">إرسال رسالة</button>`:""}
  <div class="card">${[["الموبايل",u.phone],["البريد",u.email],["الحالة",u.approved?"مقبول":"انتظار"],["آخر ظهور",seen]].map(x=>`<div class="kv"><span class="sub">${x[0]}</span><span dir="auto">${esc(x[1]||"—")}</span></div>`).join("")}</div>
  ${isAdmin()?`<label>تغيير المدرج</label><div class="opts">${HALLS.map(n=>`<button class="${u.hall===n?"on":""}" onclick="setHall('${u.id}',${n})">${n}</button>`).join("")}</div>`:""}`,{s:isAdmin()?"كل الطلاب":"طلابي",t:"ملف الطالب",back:"closeStu()"});
}
W.setHall=async(id,n)=>{
  const u=allStudentsCache.find(x=>x.id===id);
  if(!isAdmin()||!u||u.hall===n||!confirm("نقل "+(u.name||"")+" إلى مدرج "+n+"؟"))return;
  try{await updateDoc(doc(db,"users",id),{hall:n});u.hall=n;logAct("تغيير مدرج طالب",(u.name||id)+" إلى "+n);toast("✅ تم تغيير المدرج");render()}catch(e){err(e)}
};
const goDm=(id,name,hall)=>{dmIdx[id]={...(dmIdx[id]||{}),name,hall};markSeen(id);chatRoom="dm_"+id;tab="chat";mpage=null;replyTo=null;msgSel=null;chatView()};
W.msgStu=id=>{const u=allStudentsCache.find(x=>x.id===id);stuId=null;if(!u)return;isAdmin()?goDm(id,u.name,u.hall):openPm({id:U.uid+"_"+id,staff:U.uid,student:id,staffName:P.name,studentName:u.name,studentHall:u.hall},true)};

/* ---------- المقررين ---------- */
W.newLead=()=>{addLead={sel:null};render();scrollTo(0,0)};
W.closeLead=()=>{addLead=null;render()};
async function allUsers(){
  if(!allStudentsCache.length)allStudentsCache=(await getDocs(collection(db,"users"))).docs.map(d=>({id:d.id,...d.data()}));
  return allStudentsCache;
}
W.findUser=async()=>{
  const q=($("#s_any")?.value||"").trim().toLowerCase(),box=$("#s_res");if(!box||!addLead)return;
  if(!q){box.innerHTML="";return}
  try{
    const found=(await allUsers()).filter(u=>u.id!==U.uid&&(u.email||"").toLowerCase()!==SUPER_ADMIN.toLowerCase()&&((u.email||"")+" "+(u.name||"")+" "+(u.phone||"")).toLowerCase().includes(q)).slice(0,8);
    box.innerHTML=found.map(u=>`<button class="card menu ${addLead.sel===u.id?"sel":""}" onclick="selLead('${u.id}')">${av(u.name)}<div class="grow"><b>${esc(u.name)}</b><span>مدرج ${u.hall} • <span dir="ltr">${esc(u.phone||"")}</span></span></div>${addLead.sel===u.id?"✓":""}</button>`).join("")||'<p class="empty">لم يتم العثور على أحد</p>';
  }catch(x){err(x)}
};
W.selLead=id=>{addLead.sel=id;W.findUser()};
async function setLead(u,ah){
  const adminHalls=ah.length?ah:[u.hall];
  await updateDoc(doc(db,"users",u.id),{role:"leader",hall:u.hall,adminHalls,approved:true});
  Object.assign(u,{role:"leader",adminHalls,approved:true});
}
W.makeLead=async()=>{
  const u=allStudentsCache.find(x=>x.id===addLead?.sel);
  if(!isAdmin()||!u)return alert("ابحث واختار الشخص أولاً");
  let ah=[...document.querySelectorAll(".new_h:checked")].map(x=>+x.value);
  if(ah.length===HALLS.length)ah=[0];
  try{await setLead(u,ah);logAct("تعيين مقرر",u.name);toast("✅ تم تعيين المقرر");addLead=null;render()}catch(e){err(e)}
};
let leaders=[];
async function loadAdminsAndLeaders(){
  const el=$("#adminsList");if(!el)return;
  try{
    leaders=(await getDocs(query(collection(db,"users"),where("role","==","leader")))).docs.map(d=>({id:d.id,...d.data()}));
    paintLeaders();
  }catch(e){el.innerHTML='<p class="empty">تعذر تحميل القائمة</p>'}
}
const scopeOf=u=>(u.adminHalls&&u.adminHalls.length)?u.adminHalls:[u.hall];
function paintLeaders(){
  const el=$("#adminsList");if(!el)return;
  el.innerHTML=`<h2>المقررين الحاليين (${leaders.length})</h2>`+(leaders.map(u=>{
    const sc=scopeOf(u),open=openLead===u.id;
    return `<div class="card"><button class="menu bare" onclick="toggleLead('${u.id}')">${av(u.name)}<div class="grow"><b>${esc(u.name)}</b><span>${sc.includes(0)?"كل المدرجات":"مدرج "+sc.join("، ")}</span></div>${open?"▲":"▼"}</button>
    ${open?`<label>المدرجات المسؤول عنها</label><div class="opts">${[0,...HALLS].map(n=>`<button class="${sc.includes(n)?"on":""}" onclick="leadHall('${u.id}',${n})">${n||"الكل"}</button>`).join("")}</div>
    <label>الصلاحيات</label>${PERMS.map(([k,l,d])=>`<label class="sw between perm"><span>${l}</span><input type="checkbox" ${((u.perms||{})[k]??d)?"checked":""} onchange="setPerm('${u.id}','${k}',this.checked)"><i></i></label>`).join("")}
    <button class="btn line-red wide" onclick="demoteUser('${u.id}')">إزالة من المقررين</button>`:""}</div>`;
  }).join("")||'<p class="empty">لا يوجد مقررين بعد</p>');
}
W.toggleLead=id=>{openLead=openLead===id?null:id;paintLeaders()};
W.leadHall=async(id,n)=>{
  const u=leaders.find(x=>x.id===id);if(!isAdmin()||!u)return;
  let sc=scopeOf(u);
  if(n===0)sc=[0];else{sc=sc.filter(x=>x!==0);sc=sc.includes(n)?sc.filter(x=>x!==n):[...sc,n].sort()}
  if(!sc.length)return alert("لازم مدرج واحد على الأقل");
  try{await updateDoc(doc(db,"users",id),{adminHalls:sc});u.adminHalls=sc;logAct("تغيير نطاق مقرر",(u.name||"")+": "+sc.join(","));paintLeaders()}catch(e){err(e)}
};
W.demoteUser=async id=>{
  if(!confirm("إزالة هذا الشخص من المقررين وإرجاعه كطالب؟"))return;
  try{
    await updateDoc(doc(db,"users",id),{role:"student"});
    logAct("إزالة مقرر",leaders.find(x=>x.id===id)?.name||id);
    allStudentsCache=[];openLead=null;toast("تمت الإزالة");loadAdminsAndLeaders();
  }catch(e){err(e)}
};

/* ---------- نشر منشور جديد ---------- */
W.pub=async()=>{
  const title=$("#f_title").value.trim();if(!title)return alert("اكتب العنوان");
  const url=$("#f_url").value.trim();if(url&&!okUrl(url))return alert("الرابط لازم يبدأ بـ https://");
  const fin=$("#f_dest")?.value==="final";
  if($("#f_dest")&&!$("#f_sub").value)return alert("اختر المادة");
  const d={...(fin?{finalKind:$("#f_fkind").value}:{}),subjectId:$("#f_sub").value,type:fin?"final":$("#f_type").value,hall:+$("#f_hall").value,title,body:$("#f_body").value.trim(),url,mediaType:$("#f_media").value,due:$("#f_due").value,task:$("#f_task").checked,attach:pendAtts.slice(),authorName:P.name,createdAt:serverTimestamp()};
  try{const r=await addDoc(collection(db,"posts"),d);posts.unshift({id:r.id,...d,createdAt:{seconds:Date.now()/1000}});logAct("نشر "+(T[d.type]||""),title);pendAtts=[];alert("تم النشر");tab="home";render()}catch(e){err(e)}
};
W.approve=async id=>{try{await updateDoc(doc(db,"users",id),{approved:true});logAct("قبول طالب",pendNames[id]||id);manage()}catch(e){err(e)}};
W.rejectU=async id=>{if(!confirm("رفض وحذف هذا الطلب؟"))return;try{await deleteDoc(doc(db,"users",id));logAct("رفض طالب",pendNames[id]||id);manage()}catch(e){err(e)}};
W.addSub=async()=>{
  const name=$("#n_sub").value.trim(),halls=[...document.querySelectorAll(".n_h:checked")].map(x=>+x.value);
  if(!name||!halls.length)return alert("اكتب اسم المادة واختر مدرج واحد على الأقل");
  try{await addDoc(collection(db,"subjects"),{name,halls,doctor:$("#n_doc").value.trim()});logAct("إضافة مادة",name);subForm=null;await load();manage()}catch(e){err(e)}
};
const subDoctor=id=>{const d=subjects.find(s=>s.id===id)?.doctor;return d?`<p class="sub">👨‍🏫 ${esc(d)}</p>`:""};
W.editDoctor=async id=>{
  const s=subjects.find(x=>x.id===id),v=prompt("اسم دكتور المادة:",s?.doctor||"");
  if(v===null)return;
  try{await updateDoc(doc(db,"subjects",id),{doctor:v.trim()});logAct("تعديل دكتور مادة",subName(id)+": "+v.trim());await load();manage()}catch(e){err(e)}
};
W.delSub=async id=>{
  const sn=subName(id),ps=posts.filter(p=>p.subjectId===id);
  if(!confirm("حذف مادة «"+sn+"»"+(ps.length?" مع "+ps.length+" منشور تابع لها":"")+"؟ لا يمكن التراجع."))return;
  try{
    await Promise.all(ps.map(p=>deleteDoc(doc(db,"posts",p.id))));
    await deleteDoc(doc(db,"subjects",id));
    logAct("حذف مادة",sn+(ps.length?" مع "+ps.length+" منشور":""));
    await load();manage();
  }catch(e){err(e)}
};
W.saveCodes=async()=>{try{await Promise.all([...document.querySelectorAll(".hc")].map(x=>setDoc(doc(db,"halls",x.dataset.h),{code:x.value.trim()})));logAct("تعديل أكواد المدرجات","");alert("تم حفظ الأكواد")}catch(e){err(e)}};

/* ---------- نسخة احتياطية JSON ---------- */
W.exportBackup=async()=>{
  try{
    const data={exportedAt:new Date().toISOString(),subjects,posts,polls,religious:rItems};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="khidma-backup-"+todayStr()+".json";a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1500);
    toast("✅ تم تحميل النسخة الاحتياطية");
  }catch(e){err(e)}
};

/* ---------- أسئلة الطلاب والرد عليها ---------- */
W.openAsk=async pid=>{
  const p=posts.find(x=>x.id===pid);if(!p)return;
  const m=document.createElement("div");m.id="askModal";m.className="modal-bg";
  m.innerHTML=`<div class="modal">
    <h3>❓ أسئلة الطلاب: ${esc(p.title)}</h3>
    <textarea id="aq_text" placeholder="اكتب سؤالك هنا..."></textarea>
    <div class="row"><button class="btn" onclick="sendAsk('${pid}')">إرسال السؤال</button><button class="btn ghost" onclick="document.getElementById('askModal').remove()">إغلاق</button></div>
    <div id="aq_list" style="margin-top:10px"><p class="empty">جاري التحميل...</p></div>
  </div>`;
  document.body.appendChild(m);
  loadPostQuestions(pid);
};
W.sendAsk=async pid=>{
  const text=$("#aq_text").value.trim();if(!text)return alert("اكتب السؤال أولاً");
  try{
    const p=posts.find(x=>x.id===pid),ref=doc(collection(db,"questions")),b=writeBatch(db);
    b.set(ref,{postId:pid,postTitle:p?.title||"",text,reply:"",createdAt:serverTimestamp()});
    b.set(doc(db,"qmeta",ref.id),{uid:U.uid,name:P.name,hall:P.hall});
    await b.commit();
    $("#aq_text").value="";
    toast("✅ تم إرسال سؤالك للأدمن");
    loadPostQuestions(pid);
  }catch(e){err(e)}
};
async function loadPostQuestions(pid){
  const el=$("#aq_list");if(!el)return;
  try{
    const qs=(await getDocs(query(collection(db,"questions"),where("postId","==",pid)))).docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
    el.innerHTML=qs.map(q=>`<div class="qbox"><b>طالب</b>${isAdmin()?` <span class="sub" data-who="${q.id}"></span>`:""}<p>${esc(q.text)}</p>${q.reply?`<div class="qans"><b>👑 رد الإدارة:</b> ${esc(q.reply)}</div>`:""}${isAdmin()?`<button class="btn sm ghost" onclick="replyQ('${q.id}','${pid}')">${q.reply?"تعديل الرد":"رد"}</button>`:""}</div>`).join("")||'<p class="empty">لا توجد أسئلة بعد</p>';
    fillAskers(qs);
  }catch(e){el.innerHTML='<p class="empty">تعذر تحميل الأسئلة</p>'}
}
function fillAskers(qs){
  if(!isAdmin())return;
  qs.forEach(async q=>{
    try{const m=await getDoc(doc(db,"qmeta",q.id)),x=m.exists()?m.data():q;
      document.querySelectorAll(`[data-who="${q.id}"]`).forEach(e=>e.textContent=(x.name||"طالب")+(x.hall?" — مدرج "+x.hall:""))}catch(e){}
  });
}
/* نقل أسماء الأسئلة القديمة لمكان لا يقرأه الطلاب */
async function hideOldAskers(){
  if(!isAdmin())return;
  try{
    for(const d of (await getDocs(collection(db,"questions"))).docs){
      const q=d.data();if(q.name===undefined&&q.uid===undefined)continue;
      const b=writeBatch(db);
      b.set(doc(db,"qmeta",d.id),{uid:q.uid||"",name:q.name||"",hall:q.hall||0});
      b.update(d.ref,{uid:deleteField(),name:deleteField(),hall:deleteField()});
      await b.commit();
    }
  }catch(e){}
}
async function loadAdminQuestions(){
  const el=$("#adminQs");if(!el)return;
  try{
    const qs=(await getDocs(query(collection(db,"questions"),orderBy("createdAt","desc"),limit(50)))).docs.map(d=>({id:d.id,...d.data()}));
    el.innerHTML=qs.map(q=>`<div class="card"><b data-who="${q.id}">طالب</b> <span class="sub">${esc(q.postTitle||"")}</span><p>${esc(q.text)}</p>${q.reply?`<div class="qans"><b>👑 الرد:</b> ${esc(q.reply)}</div>`:""}<button class="btn sm" onclick="replyQ('${q.id}','')">${q.reply?"تعديل الرد":"✍️ رد على الطالب"}</button></div>`).join("")||'<p class="empty">لا توجد أسئلة حالياً</p>';
    fillAskers(qs);
  }catch(e){el.innerHTML='<p class="empty">تعذر تحميل الأسئلة</p>'}
}
W.replyQ=async(qid,pid)=>{
  const r=prompt("اكتب رد الإدارة على السؤال:");if(r===null||!r.trim())return;
  try{
    await updateDoc(doc(db,"questions",qid),{reply:r.trim(),repliedBy:P.name,repliedAt:serverTimestamp()});
    toast("✅ تم حفظ الرد");
    if(pid)loadPostQuestions(pid);
    if(mpage==="students")loadAdminQuestions();
  }catch(e){err(e)}
};

/* ---------- القبول التلقائي ---------- */
const autoOn=()=>isMgr()&&can("approve")&&(P.autoApprove??(localStorage.getItem("auto")==="1"));
const autoTxt=on=>on?"مفعّل: يتم قبول الطلاب الجدد تلقائياً":"متوقف: القبول يدوي";
const autoCard=()=>`<div class="card"><label class="sw between"><span><b>القبول التلقائي</b><br><span class="sub" id="autoLbl">${autoTxt(autoOn())}</span></span><input type="checkbox" ${autoOn()?"checked":""} onchange="toggleAuto(this)"><i></i></label><small>يعمل طالما التطبيق مفتوح عندك.</small></div>`;
W.toggleAuto=async cb=>{
  const v=cb.checked;P.autoApprove=v;$("#autoLbl").textContent=autoTxt(v);
  try{localStorage.setItem("auto",v?"1":"0")}catch(e){}
  try{await updateDoc(doc(db,"users",U.uid),{autoApprove:v})}catch(e){}
  if(v)autoRun();
};
async function autoRun(){
  if(!autoOn())return;
  try{
    const ah=allowedHalls();
    const q=isAllHallsAdmin()?query(collection(db,"users"),where("approved","==",false)):query(collection(db,"users"),where("hall","in",ah),where("approved","==",false));
    const us=(await getDocs(q)).docs.slice(0,50);
    if(!us.length)return;
    await Promise.all(us.map(d=>updateDoc(doc(db,"users",d.id),{approved:true})));logAct("قبول تلقائي",us.length+" طالب");
    if(tab==="me"&&mpage==="students")render();
  }catch(e){}
}
setInterval(()=>{if(!document.hidden)autoRun()},20000);

/* ---------- رسائل منبثقة (أسفل الشاشة فوق الشريط، كل 5 دقائق) ---------- */
const MSGS=["🤲 هل صليت على النبي ﷺ اليوم؟","🌿 اللهم صلِّ وسلِّم وبارك على سيدنا محمد ﷺ","📚 خصص وقتاً للمذاكرة النهارده","⏰ راجع مواعيد التسليم القادمة"];
let mi=0,toastT;
function toast(m){
  let el=$("#toast");
  if(!el){el=document.createElement("div");el.id="toast";el.className="toast";el.setAttribute("role","status");document.body.appendChild(el)}
  el.innerHTML=`<span>${m}</span><button type="button" aria-label="إغلاق" onclick="this.parentNode.classList.remove('show')">✕</button>`;
  requestAnimationFrame(()=>el.classList.add("show"));
  clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove("show"),5000);
}
const nudge=()=>{if(P&&P.approved&&tab==="home"&&!document.hidden&&!isNudgeMuted())toast(MSGS[mi++%MSGS.length])};
setTimeout(nudge,12000);setInterval(nudge,300000);

/* ---------- منشورات جديدة (لحظياً) ---------- */
let firstSnap=true;
function paintDot(){
  const hb=document.querySelector('nav button[data-tab="home"]');
  if(hb){let e=hb.querySelector(".dot");if(newCnt){if(!e){e=document.createElement("em");e.className="dot";hb.appendChild(e)}e.textContent=newCnt}else if(e)e.remove()}
  const cb=document.querySelector('nav button[data-tab="chat"]');
  if(cb){let e=cb.querySelector(".dot");if(chatNewCnt){if(!e){e=document.createElement("em");e.className="dot";cb.appendChild(e)}e.textContent=chatNewCnt}else if(e)e.remove()}
}
function watchPosts(){
  applyVip();watchPm();hideOldAskers();watchMember();watchLock();watchFinal();watchMentions();watchRelig();watchPolls();watchMe();
  if(unsubPosts)unsubPosts();
  firstSnap=true;
  const ah=allowedHalls();
  const q=isAllHallsAdmin()?collection(db,"posts"):query(collection(db,"posts"),where("hall","in",[...ah,0]));
  unsubPosts=onSnapshot(q,snap=>{
    const fresh=snap.docChanges().filter(c=>c.type==="added"&&!c.doc.metadata.hasPendingWrites);
    posts=sortNew(snap.docs.map(d=>({id:d.id,...d.data({serverTimestamps:"estimate"})})));
    if(!firstSnap&&fresh.length){
      const np=fresh[0].doc.data();
      alertNew(fresh.length>1?"تمت إضافة "+fresh.length+" منشورات جديدة":postNote(np),"📢 "+((T[np.type]||"جديد").replace(/^\S+\s/,"")));
      if(tab!=="home"){newCnt+=fresh.length;paintDot()}
    }
    firstSnap=false;
    if(tab==="home"||tab==="subjects")render();
  },()=>{});
}

/* ---------- قفل الدردشة ---------- */
function watchLock(){
  if(unsubLock)unsubLock();
  unsubLock=onSnapshot(doc(db,"settings","chat"),s=>{chatLocked=!!(s.exists()&&s.data().locked);paintLock()},()=>{});
}
const isDm=r=>(r||"").startsWith("dm_");
const chatOff=()=>chatLocked&&!can("chatLocked")&&!isDm(chatRoom);
function paintLock(){
  const b=$("#lockBar"),i=$("#cin"),s=$("#sendBtn");
  if(!b||!i||!s)return;
  const off=chatOff(),pubRoom=!isDm(chatRoom);
  b.innerHTML=(pubRoom&&chatLocked?'<p class="empty">🔒 الدردشة مقفولة حالياً</p>':"")+(pubRoom&&can("lockChat")?`<button class="btn ${chatLocked?"alt":"red"}" onclick="toggleLock()">${chatLocked?"🔓 فتح الدردشة":"🔒 قفل الدردشة"}</button>`:"");
  i.disabled=off;s.disabled=off;i.placeholder=off?"الدردشة مقفولة":"اكتب رسالة...";
}
W.toggleLock=async()=>{if(!can("lockChat"))return;try{const nv=!chatLocked;await setDoc(doc(db,"settings","chat"),{locked:nv});logAct(nv?"قفل الدردشة":"فتح الدردشة","")}catch(e){err(e)}};
function watchMe(){
  if(unsubMe)unsubMe();
  unsubMe=onSnapshot(doc(db,"users",U.uid),s=>{
    if(!s.exists())return;
    const d=s.data();
    if(JSON.stringify(d.perms||null)!==JSON.stringify(P.perms||null)||d.role!==P.role||JSON.stringify(d.adminHalls||null)!==JSON.stringify(P.adminHalls||null)){
      P.perms=d.perms;P.role=d.role;P.adminHalls=d.adminHalls;
      if(["home","subjects","chat","relig","me"].includes(tab))render();
    }
  },()=>{});
}

/* ---------- إشعارات النظام ---------- */
function sysNotify(title,body){
  try{
    if(!("Notification" in window)||Notification.permission!=="granted")return;
    navigator.serviceWorker.getRegistration().then(r=>{if(r)r.showNotification(title,{body,dir:"rtl",lang:"ar",vibrate:[150,80,150]})});
  }catch(e){}
}
function alertNew(msg,title){
  toast(esc(msg));
  if(navigator.vibrate)navigator.vibrate([150,80,150]);
  if(document.hidden)sysNotify(title||"🎓 الخدمة الاجتماعية",msg);
}
const postNote=p=>{const s=subName(p.subjectId);return "تمت إضافة "+(T[p.type]||"منشور").replace(/^\S+\s/,"")+" جديد"+(s?" لمادة "+s:"")+": "+(p.title||"")};
const notifCard=()=>"Notification" in window?`<div class="card"><b>🔔 إشعارات الهاتف</b><p class="sub">تصلك إشعارات المنشورات والرسائل الجديدة أثناء فتح التطبيق أو تشغيله في الخلفية.</p><button class="btn" onclick="askNotif()">${Notification.permission==="granted"?"✅ مفعّلة":"تفعيل الإشعارات"}</button></div>`:"";
W.askNotif=async()=>{try{const r=await Notification.requestPermission();alert(r==="granted"?"تم تفعيل الإشعارات":"لم يتم السماح بالإشعارات. فعّلها من إعدادات المتصفح للموقع.");render()}catch(e){}};

/* ---------- منشن للجميع + رسائل خاصة ---------- */
const isMention=m=>m.all===true;
const hl=m=>isMention(m)?esc(m.text).replace(/@الكل|@all/gi,'<mark class="mn">$&</mark>'):esc(m.text);
const dmName=id=>dmUsers.find(u=>u.id===id)?.name||dmIdx[id]?.name||"طالب";
const markSeen=id=>{try{const s=JSON.parse(localStorage.getItem("dmSeen")||"{}");s[id]=Math.floor(Date.now()/1000);localStorage.setItem("dmSeen",JSON.stringify(s))}catch(e){}};
function watchMentions(){
  unsubMen.forEach(f=>f());unsubMen=[];
  const adm=isAdmin();
  (adm?[]:["all",...allowedHalls().map(n=>"h"+n),"dm_"+U.uid]).forEach(r=>{
    let first=true;
    unsubMen.push(onSnapshot(query(collection(db,"chats",r,"msgs"),orderBy("createdAt","desc"),limit(1)),snap=>{
      if(!first)snap.docChanges().forEach(c=>{
        if(c.type!=="added"||c.doc.metadata.hasPendingWrites)return;
        const m=c.doc.data();
        if(m.uid===U.uid)return;
        if(isDm(r)){alertNew("✉️ رسالة من "+(m.name||"المدير")+": "+(m.text||"").slice(0,80),"✉️ رسالة خاصة");if(tab!=="chat"){chatNewCnt++;paintDot()}}
        else if(isMention(m)){alertNew("📣 "+(m.name||"")+": "+(m.text||"").slice(0,80),"📣 منشن للجميع");if(tab!=="chat"){chatNewCnt++;paintDot()}}
      });
      first=false;
    },()=>{}));
  });
  if(adm){
    let first=true;
    unsubMen.push(onSnapshot(query(collection(db,"dmIndex"),orderBy("lastAt","desc"),limit(1)),snap=>{
      if(!first)snap.docChanges().forEach(c=>{
        if(c.doc.metadata.hasPendingWrites)return;
        const m=c.doc.data();
        if(m.from==="student"&&!(tab==="chat"&&chatRoom==="dm_"+m.uid)){
          alertNew("✉️ رسالة خاصة من "+(m.name||"طالب")+": "+(m.last||""),"✉️ رسالة خاصة");
          if(tab!=="chat"){chatNewCnt++;paintDot()}
        }
      });
      first=false;
    },()=>{}));
  }
}
W.addAll=()=>{const i=$("#cin");if(!i)return;if(!/^@الكل/.test(i.value))i.value="@الكل "+i.value;i.focus()};

/* ---------- رسائل المقرر والطالب ---------- */
const NOTE='<p class="note">رسائل التطبيق قد تراجعها الإدارة</p>';
let pmT=null,pmList=[],unsubPm=null,unsubPmList=null,watchList=null;
const tsec=x=>x.lastAt?.seconds||0;
const pmRow=(t,title,label,fn)=>`<button class="card menu" onclick="${fn}"><i class="av">${esc((title||"؟")[0])}</i><div class="grow"><b>${esc(title)} <em class="tag">${esc(label)}</em></b><span>${esc(t.last||"")}</span></div></button>`;
function watchPm(){
  if(unsubPmList){unsubPmList();unsubPmList=null}
  pmList=[];if(isAdmin())return;
  let first=true;
  unsubPmList=onSnapshot(query(collection(db,"pm"),where(P.role==="leader"?"staff":"student","==",U.uid)),snap=>{
    if(!first)snap.docChanges().forEach(c=>{
      const t=c.doc.data();
      if(c.doc.metadata.hasPendingWrites||t.lastFrom===U.uid||!t.last||pmT?.id===c.doc.id)return;
      alertNew("✉️ رسالة من "+(P.role==="leader"?t.studentName:"المقرر "+t.staffName)+": "+t.last,"✉️ رسالة خاصة");
      if(tab!=="chat"){chatNewCnt++;paintDot()}
    });
    first=false;
    pmList=snap.docs.map(d=>({id:d.id,...d.data({serverTimestamps:"estimate"})})).sort((a,b)=>tsec(b)-tsec(a));
    if(tab==="chat"&&chatRoom==="mine"&&!pmT&&!folId&&!stuId&&!curTask)render();
  },()=>{});
}
function myHub(chips){
  const lead=P.role==="leader";
  shell(`${chips}<p class="sub">رسائلي الخاصة</p>
  ${pmRow({last:"رسائلك مع المدير"},"المدير العام","المدير",`setRoom('dm_${U.uid}')`)}
  ${pmList.map(t=>pmRow(t,lead?t.studentName:t.staffName,lead?"مدرج "+t.studentHall:"مقرر",`openPmId('${t.id}')`)).join("")}
  ${lead&&can("dm")?'<p class="sub">عشان تبدأ رسالة جديدة: حسابي ← الطلاب ← طلابي، واختار الطالب.</p>':""}${NOTE}`);
}
W.openPmId=id=>{const t=pmList.find(x=>x.id===id)||(watchList||[]).find(x=>x.id===id);if(t)openPm(t)};
W.openPm=(t,isNew)=>{tab="chat";mpage=null;stuId=null;chatRoom=isAdmin()?"dms":"mine";pmT={...t,isNew};render();scrollTo(0,0)};
W.openWatch=async()=>{
  if(!isAdmin())return;
  watchList=[];tab="chat";pmT={watch:true};render();
  try{watchList=(await getDocs(collection(db,"pm"))).docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>tsec(b)-tsec(a))}catch(e){watchList=false}
  if(pmT?.watch)render();
};
W.closePm=()=>{const w=isAdmin()&&pmT&&!pmT.watch;if(unsubPm){unsubPm();unsubPm=null}pmT=null;if(w)return openWatch();render()};
function pmView(){
  if(unsubPm){unsubPm();unsubPm=null}
  if(pmT.watch)return shell((watchList===false?'<p class="empty">تعذر التحميل</p>':watchList.map(t=>pmRow(t,t.staffName+" ← "+t.studentName,"مدرج "+t.studentHall,`openPmId('${t.id}')`)).join("")||'<p class="empty">مفيش رسائل</p>'),{s:"للقراءة فقط",t:"رسائل المقررين",back:"closePm()"});
  const t=pmT,mine=t.staff===U.uid||t.student===U.uid,id=t.id;
  const head={s:!mine?"المقرر "+t.staffName:t.staff===U.uid?"مدرج "+t.studentHall:"مقرر",t:t.staff===U.uid||!mine?t.studentName:t.staffName,back:"closePm()"};
  shell(`${NOTE}<div id="pmsgs" class="msgs"><p class="empty">ابدأ أول رسالة 👋</p></div>
  ${mine?`<div class="row" style="margin-top:8px"><input id="pin_" maxlength="500" placeholder="اكتب رسالة..." style="flex:4" onkeydown="if(event.key==='Enter')sendPm()"><button class="btn" style="margin:5px 0" onclick="sendPm()">إرسال</button></div>`:'<p class="empty">للقراءة فقط، لا يمكن الإرسال هنا</p>'}`,head);
  if(t.isNew&&!pmList.some(x=>x.id===id))return;
  listenPm(id);
}
function listenPm(id){
  if(unsubPm)unsubPm();
  unsubPm=onSnapshot(query(collection(db,"pm",id,"msgs"),orderBy("createdAt","desc"),limit(60)),snap=>{
    const el=$("#pmsgs");if(!el||pmT?.id!==id)return;
    el.innerHTML=snap.docs.map(d=>d.data({serverTimestamps:"estimate"})).reverse().map(m=>`<div class="msg ${m.uid===(pmT.student===U.uid?U.uid:pmT.staff)?"me":""}"><b>${esc(m.uid===pmT.staff?"المقرر "+pmT.staffName:pmT.studentName)}</b>${esc(m.text)}<small>${tm(m)}</small></div>`).join("")||'<p class="empty">ابدأ أول رسالة 👋</p>';
    el.scrollTop=el.scrollHeight;
  },()=>{const el=$("#pmsgs");if(el)el.innerHTML='<p class="empty">تعذر تحميل الرسائل</p>'});
}
let pmBusy=false;
W.sendPm=async()=>{
  const i=$("#pin_"),text=i?.value.trim(),t=pmT;if(!text||!t||pmBusy)return;
  pmBusy=true;
  const ref=doc(db,"pm",t.id),up={last:text.slice(0,80),lastFrom:U.uid,lastAt:serverTimestamp()};
  try{
    if(t.staff===U.uid)await setDoc(ref,{...up,staff:t.staff,student:t.student,staffName:P.name,studentName:t.studentName,studentHall:t.studentHall},{merge:true});
    else await updateDoc(ref,up);
    await addDoc(collection(db,"pm",t.id,"msgs"),{uid:U.uid,text,createdAt:serverTimestamp()});
    i.value="";t.isNew=false;listenPm(t.id);
  }catch(e){err(e)}
  pmBusy=false;
};

/* ---------- الدردشة ---------- */
const roomName=r=>r==="all"?"💬 الكل":r==="dms"||r==="mine"?"✉️ الخاص":isDm(r)?"✉️ المدير":"💬 مدرج "+r.slice(1);
const chatRooms=()=>["all",...allowedHalls().map(n=>"h"+n),isAdmin()?"dms":"mine"];
const tm=m=>m.createdAt?.seconds?new Date(m.createdAt.seconds*1000).toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"}):"";
W.setRoom=r=>{replyTo=null;msgSel=null;if(isAdmin()&&isDm(chatRoom))markSeen(chatRoom.slice(3));chatRoom=r;chatView()};
function chatView(){
  const rooms=chatRooms(),adm=isAdmin();
  if(!rooms.includes(chatRoom)&&!isDm(chatRoom))chatRoom=adm?"all":"h"+P.hall;
  if(unsubPin){unsubPin();unsubPin=null}
  const chips=`<div class="chips">${rooms.map(r=>`<button class="chip ${r===chatRoom||((r==="dms"||r==="mine")&&isDm(chatRoom))?"on":""}" onclick="setRoom('${r}')">${roomName(r)}</button>`).join("")}</div>`;
  if(chatRoom==="mine"){if(unsubChat){unsubChat();unsubChat=null}return myHub(chips)}
  if(chatRoom==="dms"){if(unsubChat){unsubChat();unsubChat=null}return dmHub(chips)}
  const adminDm=adm&&isDm(chatRoom);
  shell(`<h2>${adminDm?"✉️ "+esc(dmName(chatRoom.slice(3))):"💬 الدردشة"}</h2>${chips}${adminDm?`<button class="chip" onclick="setRoom('dms')">⬅️ رجوع لقائمة الطلاب</button>`:""}
  <div id="pinBar"></div>${isDm(chatRoom)?NOTE:""}
  <div id="msgs" class="msgs"><p class="empty">جاري التحميل...</p></div>
  <div id="lockBar"></div><div id="replyBar"></div>
  <div class="row" style="margin-top:8px"><input id="cin" maxlength="500" placeholder="اكتب رسالة..." style="flex:4" onkeydown="if(event.key==='Enter')sendMsg()">${can("mention")&&!isDm(chatRoom)?`<button class="btn ghost" style="margin:5px 0" aria-label="منشن للجميع" onclick="addAll()">📣</button>`:""}<button id="sendBtn" class="btn" style="margin:5px 0" onclick="sendMsg()">إرسال</button></div>`);
  paintLock();
  unsubPin=onSnapshot(query(collection(db,"chats",chatRoom,"msgs"),where("pinned","==",true),limit(5)),snap=>{
    const el=$("#pinBar");if(!el)return;
    const ps=snap.docs.map(d=>({id:d.id,...d.data({serverTimestamps:"estimate"})})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)).slice(0,3);
    el.innerHTML=ps.map(m=>`<div class="pin"><b>📌 ${esc(m.name)}</b>${hl(m)}${can("pin")?`<button class="mdel" aria-label="إلغاء التثبيت" onclick="pinMsg('${m.id}',false)">✕</button>`:""}</div>`).join("");
  },()=>{});
  if(unsubChat)unsubChat();
  unsubChat=onSnapshot(query(collection(db,"chats",chatRoom,"msgs"),orderBy("createdAt","desc"),limit(60)),snap=>{
    const el=$("#msgs");if(!el)return;
    const ms=snap.docs.map(d=>({id:d.id,...d.data({serverTimestamps:"estimate"})})).reverse();
    const stick=!el.dataset.init||el.scrollHeight-el.scrollTop-el.clientHeight<80;
    const paint=()=>{msgCache={};ms.forEach(m=>msgCache[m.id]=m);
    el.innerHTML=ms.map(m=>`<div class="msg ${m.uid===U.uid?"me":""} ${isMention(m)?"ment":""}" onclick="selMsg('${m.id}')"><b>${m.pinned?"📌 ":""}${esc(m.name)}${m.role==="admin"?" 👑":m.role==="leader"?" ⭐":""}</b>${m.replyTo?`<div class="quote">${esc(m.replyTo.name)}: ${esc(m.replyTo.text)}</div>`:""}${hl(m)}<small>${tm(m)}</small>${msgSel===m.id?`<div class="macts"><button onclick="event.stopPropagation();replyMsg('${m.id}')">رد هنا</button>${adm&&m.uid!==U.uid&&!isDm(chatRoom)&&m.role!=="admin"?`<button onclick="event.stopPropagation();replyPrivate('${m.id}')">رد خاص</button>`:""}${can("pin")?`<button onclick="event.stopPropagation();pinMsg('${m.id}',${!m.pinned})">${m.pinned?"إلغاء التثبيت":"تثبيت"}</button>`:""}${can("delMsg")?`<button onclick="event.stopPropagation();delMsg('${m.id}')">حذف</button>`:""}</div>`:""}</div>`).join("")||'<p class="empty">ابدأ أول رسالة 👋</p>';};
    repaintMsgs=paint;paint();
    el.dataset.init="1";
    if(stick)el.scrollTop=el.scrollHeight;
    if(adm&&isDm(chatRoom))markSeen(chatRoom.slice(3));
  },()=>{const el=$("#msgs");if(el)el.innerHTML='<p class="empty">تعذر تحميل الدردشة. راجع قواعد Firestore.</p>'});
}
async function dmHub(chips){
  shell(`<h2>✉️ الرسائل الخاصة</h2>${chips}<button class="chip" onclick="openWatch()">متابعة رسائل المقررين</button> <button class="chip" onclick="dmUsers=[];chatView()">🔄 تحديث القائمة</button><input id="dmq" placeholder="ابحث باسم الطالب أو رقمه" oninput="paintDm()"><div id="dmlist"><p class="empty">جاري التحميل...</p></div>`);
  try{
    if(!dmUsers.length)dmUsers=(await getDocs(query(collection(db,"users"),where("role","==","student")))).docs.map(d=>({id:d.id,...d.data()}));
    dmIdx={};
    (await getDocs(query(collection(db,"dmIndex"),orderBy("lastAt","desc"),limit(200)))).docs.forEach(d=>{dmIdx[d.id]=d.data()});
    W.paintDm();
  }catch(e){const el=$("#dmlist");if(el)el.innerHTML='<p class="empty">تعذر تحميل القائمة. راجع قواعد Firestore.</p>'}
}
W.paintDm=()=>{
  const el=$("#dmlist");if(!el)return;
  const q=($("#dmq")?.value||"").trim().toLowerCase();
  let seen={};try{seen=JSON.parse(localStorage.getItem("dmSeen")||"{}")}catch(e){}
  const rows=dmUsers.filter(u=>!q||(u.name||"").toLowerCase().includes(q)||(u.phone||"").includes(q))
    .map(u=>({u,ix:dmIdx[u.id]}))
    .sort((a,b)=>(b.ix?.lastAt?.seconds||0)-(a.ix?.lastAt?.seconds||0)||(a.u.name||"").localeCompare(b.u.name||"","ar"));
  el.innerHTML=`<p class="sub">${rows.length} طالب</p>`+(rows.map(({u,ix})=>{
    const unseen=ix&&ix.from==="student"&&(ix.lastAt?.seconds||0)>(seen[u.id]||0);
    return `<div class="card" onclick="openDm('${u.id}')" style="cursor:pointer"><b>${esc(u.name)}</b> ${unseen?'<span class="b announcement">جديد</span>':""}<small>مدرج ${u.hall} ${u.approved?"":"- بانتظار القبول"}${ix?" - "+esc(ix.last||""):""}</small></div>`;
  }).join("")||'<p class="empty">لا يوجد طلاب</p>');
};
W.openDm=id=>{markSeen(id);chatRoom="dm_"+id;chatView()};
W.selMsg=id=>{msgSel=msgSel===id?null:id;repaintMsgs&&repaintMsgs()};
const paintReply=()=>{const b=$("#replyBar");if(b)b.innerHTML=replyTo?`<div class="pin">رد على ${esc(replyTo.name)}: ${esc(replyTo.text)}<button class="mdel" onclick="cancelReply()">✕</button></div>`:""};
W.replyMsg=id=>{const m=msgCache[id];if(!m)return;replyTo={name:m.name||"",text:(m.text||"").slice(0,80)};msgSel=null;repaintMsgs();paintReply();$("#cin")?.focus()};
W.cancelReply=()=>{replyTo=null;paintReply()};
W.replyPrivate=id=>{const m=msgCache[id];if(!m||!isAdmin())return;goDm(m.uid,m.name,0)};
W.sendMsg=async()=>{
  if(chatOff())return;
  const el=$("#cin"),text=el.value.trim();if(!text)return;
  const all=!isDm(chatRoom)&&can("mention")&&/@(الكل|all)/i.test(text);
  el.value="";const rt=replyTo;replyTo=null;paintReply();
  try{
    await addDoc(collection(db,"chats",chatRoom,"msgs"),{text,uid:U.uid,name:P.name,role:P.role,...(all?{all:true}:{}),...(rt?{replyTo:rt}:{}),createdAt:serverTimestamp()});
    if(isDm(chatRoom)){
      const sid=chatRoom.slice(3),stu=!isAdmin();
      await setDoc(doc(db,"dmIndex",sid),{uid:sid,name:stu?P.name:dmName(sid),hall:stu?P.hall:(dmUsers.find(u=>u.id===sid)?.hall||0),last:text.slice(0,60),lastAt:serverTimestamp(),from:stu?"student":"admin"},{merge:true});
    }
  }catch(e){el.value=text;err(e)}
};
W.pinMsg=async(id,v)=>{try{await updateDoc(doc(db,"chats",chatRoom,"msgs",id),{pinned:v})}catch(e){err(e)}};
W.delMsg=async id=>{if(!confirm("حذف الرسالة؟"))return;try{await deleteDoc(doc(db,"chats",chatRoom,"msgs",id));logAct("حذف رسالة دردشة",roomName(chatRoom))}catch(e){err(e)}};

/* ---------- المتصلين والإحصائيات ---------- */
async function beat(){
  if(!P||!P.approved||document.hidden)return;
  try{await updateDoc(doc(db,"users",U.uid),{lastSeen:serverTimestamp()})}catch(e){}
}
setInterval(beat,300000);
const statsCard=()=>`<div class="row two"><button class="card stat" onclick="loadStats()"><b id="stTot">…</b><span class="sub">مسجّلين</span></button><button class="card stat" onclick="loadStats()"><b id="stOn">…</b><span class="sub">متصلين الآن</span></button></div>`;
W.loadStats=async()=>{
  try{
    const cutoff=Date.now()-420000;let tot,on;
    if(isAllHallsAdmin()){
      tot=(await getCountFromServer(query(collection(db,"users"),where("approved","==",true)))).data().count;
      try{on=(await getDocs(query(collection(db,"users"),where("lastSeen",">",new Date(cutoff))))).size}catch(e){on=null}
    }else{
      const ah=allowedHalls();
      const ds=(await getDocs(query(collection(db,"users"),where("hall","in",ah)))).docs.map(d=>d.data()).filter(u=>u.approved);
      tot=ds.length;on=ds.filter(u=>u.lastSeen?.seconds*1000>cutoff).length;
    }
    if($("#stTot")){$("#stTot").textContent=tot;$("#stOn").textContent=on??"—"}
  }catch(e){if($("#stTot")){$("#stTot").textContent="—";$("#stOn").textContent="—"}}
};

W.setPerm=async(id,k,v)=>{try{await updateDoc(doc(db,"users",id),{["perms."+k]:v});logAct("تعديل صلاحية مقرر",k+" = "+(v?"مفعّلة":"موقوفة"))}catch(e){err(e);loadAdminsAndLeaders()}};

/* ---------- حالة المهام (دائرة تم + حالات) ---------- */
const ST={inprogress:"🛠️ جاري العمل",ready:"✅ تم تجهيزه",submitted:"📤 تم تسليمه"};
const STB=[["inprogress","شغال"],["ready","جهّزته"],["submitted","سلّمته"]];
const statBtns=p=>`<div class="opts stat3">${STB.map(x=>`<button class="${myStat[p.id]===x[0]?"on":""}" onclick="pickStat('${p.id}','${x[0]}')">${x[1]}</button>`).join("")}</div>`;
const taskHtml=p=>{
  if(!p.task||P.role!=="student")return "";
  return `${statBtns(p)}<button class="btn ghost wide" onclick="openTask('${p.id}')">تفاصيل التكليف</button>`;
};
const daysLeft=d=>Math.round((Date.parse(d)-Date.parse(todayStr()))/864e5);
function taskView(){
  const p=posts.find(x=>x.id===curTask);
  if(!p){curTask=null;return render()}
  const n=p.due?daysLeft(p.due):null,saved=getBookmarks().has(p.id);
  shell(`${p.due?`<div class="card urgent"><div class="line">${tile("clock","#ff6b6b")}<div class="grow"><h3>آخر موعد: ${esc(p.due)}</h3><span class="sub">${n>1?"باقي "+n+" أيام":n===1?"باقي يوم واحد":n===0?"النهارده":"انتهى الموعد"}</span></div></div></div>`:""}
  <h2>المطلوب</h2><div class="card"><p>${esc(p.body||"لا توجد تفاصيل")}</p>${okUrl(p.url)?`<button class="btn wide" onclick="openAtt('${p.id}',-1)">${M[p.mediaType]||M.link}</button>`:""}${attHtml(p)}</div>
  <h2>وصلت لفين؟</h2>${statBtns(p)}
  <button class="btn wide big" onclick="openAsk('${p.id}')">اسأل عن التكليف</button>
  <div class="row two"><button class="btn ghost" onclick="toggleBm('${p.id}')">${saved?"محفوظ ⭐":"حفظ"}</button><button class="btn ghost" onclick="sharePost('${p.id}')">مشاركة</button></div>`,{s:[subName(p.subjectId),(TI[p.type]||TI.assignment)[2]].filter(Boolean).join(" • "),t:p.title,back:"openTask(null)"});
}
W.openTask=id=>{curTask=id;render();scrollTo(0,0)};
W.pickStat=(id,k)=>{if(myStat[id]!==k)W.setStat(id,k)};
W.clearStat=id=>{if(myStat[id])W.setStat(id,myStat[id])};
W.toggleTaskDone=async id=>{
  const isDone=myStat[id]==="submitted"||myStat[id]==="ready";
  await W.setStat(id,isDone?"submitted":"submitted");
};
W.setStat=async(id,k)=>{
  const ref=doc(db,"pstat",id+"_"+U.uid);
  try{
    if(myStat[id]===k){await deleteDoc(ref);delete myStat[id]}
    else{await setDoc(ref,{post:id,uid:U.uid,status:k,name:P.name,hall:P.hall,at:serverTimestamp()});myStat[id]=k}
    render();
  }catch(e){err(e)}
};
W.viewStats=async id=>{
  folId=id;folData=null;folAll=false;render();scrollTo(0,0);
  try{
    const ah=allowedHalls(),p=posts.find(x=>x.id===id),sh=subjects.find(x=>x.id===p?.subjectId)?.halls;
    const sq=isAllHallsAdmin()?query(collection(db,"pstat"),where("post","==",id)):query(collection(db,"pstat"),where("post","==",id),where("hall","in",ah));
    const uq=isAllHallsAdmin()?query(collection(db,"users"),where("role","==","student")):query(collection(db,"users"),where("hall","in",ah));
    const [sd,ud]=await Promise.all([getDocs(sq),getDocs(uq)]);
    const st={};sd.docs.forEach(d=>{const x=d.data();st[x.uid]=x.status});
    const us=ud.docs.map(d=>({id:d.id,...d.data()})).filter(u=>u.role==="student"&&u.approved&&(p.hall?u.hall===p.hall:(!sh||sh.includes(u.hall))));
    if(folId!==id)return;
    folData=us.map(u=>({name:u.name,hall:u.hall,s:st[u.id]||""})).sort((a,b)=>(a.name||"").localeCompare(b.name||"","ar"));
  }catch(e){folData=false}
  if(folId===id)render();
};
function folView(){
  const p=posts.find(x=>x.id===folId),head={s:[p?.title,p?.due].filter(Boolean).join(" • "),t:"متابعة الطلاب",back:"closeFol()"};
  if(!folData)return shell(`<p class="empty">${folData===false?"تعذر التحميل":"جاري التحميل..."}</p>`,head);
  const c=k=>folData.filter(x=>x.s===k).length,sub=c("submitted"),tot=folData.length;
  const list=folData.filter(x=>folAll||!x.s);
  shell(`<div class="card"><h3>سلّم ${sub} من ${tot}</h3><div class="bar"><i style="width:${tot?Math.round(sub*100/tot):0}%"></i></div></div>
  <div class="boxes">${[[sub,"سلّم","#2dd4bf"],[c("ready"),"جهّزه","#8b85ff"],[c("inprogress"),"شغال","#f59e0b"],[c(""),"لم يبدأ","#ff6b6b"]].map(x=>`<div class="card"><b style="color:${x[2]}">${x[0]}</b><span class="sub">${x[1]}</span></div>`).join("")}</div>
  <div class="seg"><button class="${folAll?"":"on"}" onclick="setFol(false)">لم يبدأ (${c("")})</button><button class="${folAll?"on":""}" onclick="setFol(true)">الكل</button></div>
  ${list.map(x=>`<div class="card"><div class="line">${av(x.name)}<div class="grow"><h3>${esc(x.name)}</h3><span class="sub">مدرج ${x.hall}</span></div>${tag({inprogress:"شغال",ready:"جهّزه",submitted:"سلّم"}[x.s]||"لم يبدأ",x.s?"#2dd4bf":"#ff6b6b")}</div></div>`).join("")||'<p class="empty">مفيش أسماء هنا</p>'}`,head);
}
W.setFol=v=>{folAll=v;render()};
W.closeFol=()=>{folId=null;folData=null;render()};

/* ---------- الركن الديني + مرفق صور الورد اليومي ---------- */
const RK={dhikr:"🌅 الأذكار",wird:"📖 الورد اليومي"};
W.setRSeg=k=>{rSeg=k;paintRelig()};
async function religView(){
  shell(`<h2>🕌 الركن الديني</h2><div id="rbox"><p class="empty">جاري التحميل...</p></div>`);
  await loadRelig();paintRelig();
}
async function loadRelig(){
  try{
    rItems=(await getDocs(query(collection(db,"religious"),orderBy("createdAt","desc"),limit(100)))).docs.map(d=>({id:d.id,...d.data()}));
    rDone={};
    (await getDocs(query(collection(db,"rdone"),where("uid","==",U.uid),where("day","==",todayStr())))).docs.forEach(d=>{rDone[d.data().item]=true});
  }catch(e){rItems=[];rDone={}}
  try{const s=await getDoc(doc(db,"rstats",U.uid));rStats=s.exists()?s.data():{}}catch(e){rStats={}}
}
const rCard=x=>{
  const imgs=(x.attach||[]).map((a,i)=>`<button class="btn ghost sm" onclick="openRelAtt('${x.id}',${i})">${attIcon(a)} ${esc(a.name||"صورة الورد")}</button>`).join(" ");
  return `<div class="card ${rDone[x.id]?"done":""}">
    <h3>${esc(x.title)}</h3>
    ${x.text?`<p>${esc(x.text)}</p>`:""}
    ${imgs?`<div class="atts">${imgs}</div>`:""}
    <button class="btn ${rDone[x.id]?"alt":""}" onclick="rTick('${x.id}')">${rDone[x.id]?"✅ تم (اضغط للتراجع)":"تم ✅"}</button>
    ${can("relig")?`<small id="rc_${x.id}"></small>`:""}
  </div>`;
};
W.openRelAtt=async(rid,i)=>{
  const x=rItems.find(item=>item.id===rid);if(!x)return;
  const a=(x.attach||[])[i];if(!a)return;
  if(a.k==="link")return openLink(a);
  openVw(a.name||"صورة الورد",async box=>{
    const blob=await getFileBlob(a),url=URL.createObjectURL(blob),prev=vwClean;
    vwClean=()=>{URL.revokeObjectURL(url);if(prev)prev()};
    const dl=$("#vwdl");if(dl){dl.href=url;dl.download=a.name||"wird.jpg";dl.style.display=""}
    if(/pdf/.test(a.mime))await showPdf(blob,box);
    else box.innerHTML=`<img src="${url}" alt="" style="max-width:100%;display:block;margin:auto;border-radius:10px">`;
  });
};
const relAttList=()=>relPendAtts.map((a,i)=>`<span class="chip">${attIcon(a)} ${esc(a.name)} <b onclick="rmRelAtt(${i})" style="cursor:pointer">✕</b></span>`).join(" ");
W.rmRelAtt=i=>{relPendAtts.splice(i,1);const b=$("#relAtts");if(b)b.innerHTML=relAttList()};
W.pickRelFile=async el=>{
  const f=el.files[0];if(!f)return;
  const box=$("#relAtts");
  try{
    const a=await uploadFile(f,(i,n)=>{if(box)box.innerHTML=`<p class="sub">جاري رفع الصورة... ${i}/${n}</p>`});
    relPendAtts.push(a);logAct("رفع صورة للركن الديني",a.name);
  }catch(e){alert("تعذر رفع الملف: "+(e.message||e.code))}
  el.value="";if(box)box.innerHTML=relAttList();
};
const relForm=()=>`<h2>➕ إضافة للركن الديني</h2><div class="card">
  <select id="r_kind">${Object.entries(RK).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select>
  <input id="r_title" placeholder="العنوان (مثال: ورد اليوم أو أذكار الصباح)">
  <textarea id="r_text" placeholder="النص (الذكر أو الورد أو المهمة)"></textarea>
  <label>إرفاق صور للورد اليومي (أو PDF)</label>
  <div id="relAtts">${relAttList()}</div>
  <input id="r_file" type="file" accept="image/*,application/pdf" onchange="pickRelFile(this)">
  <label class="chk"><input type="checkbox" id="r_daily" checked>يتكرر كل يوم</label>
  <button class="btn" onclick="addRel()">نشر</button>
</div>`;
const relList=()=>rItems.length?`<h2>🗂️ ما تم نشره</h2>`+rItems.map(x=>`<div class="card"><b>${RK[x.kind]||""} ${esc(x.title)}</b> <small>${x.daily?"يومي":esc(x.date||"")}${(x.attach||[]).length?" — "+x.attach.length+" مرفق":""}</small><button class="del" onclick="delRel('${x.id}')">حذف</button></div>`).join(""):"";
function paintRelig(){
  const box=$("#rbox");if(!box)return;
  const td=todayStr(),list=rItems.filter(x=>(x.daily||x.date===td)&&x.kind!=="task");
  const done=list.filter(x=>rDone[x.id]).length,pct=list.length?Math.round(done*100/list.length):0;
  const shown=list.filter(x=>x.kind===rSeg&&!(rSeg==="dhikr"&&rDone[x.id]));
  const seg=`<div class="seg">${Object.entries(RK).map(([k,v])=>`<button class="${rSeg===k?"on":""}" onclick="setRSeg('${k}')">${v}</button>`).join("")}</div>`;
  box.innerHTML=seg+(shown.map(rCard).join("")||`<p class="empty">${rSeg==="dhikr"&&list.some(x=>x.kind==="dhikr")?"خلصت أذكار النهارده، تقبل الله 🤍":"لا يوجد شيء لليوم بعد 🌙"}</p>`)+(list.length?`<div class="card"><b>إنجاز اليوم: ${done} من ${list.length}</b><div class="bar"><i style="width:${pct}%"></i></div></div>`:"")+statsHtml()+(can("relig")?relForm()+relList():"");
  if(can("relig"))list.forEach(async x=>{try{const n=(await getCountFromServer(query(collection(db,"rdone"),where("item","==",x.id),where("day","==",td)))).data().count;const e=$("#rc_"+x.id);if(e)e.textContent="أنجزه اليوم: "+n+" طالب"}catch(e){}});
}
W.rTick=async id=>{
  const day=todayStr(),ref=doc(db,"rdone",id+"_"+U.uid+"_"+day);
  try{
    const before=bdgSet(rStats);
    if(rDone[id]){await deleteDoc(ref);delete rDone[id];rStats={...rStats,total:Math.max(0,(rStats.total||0)-1)}}
    else{
      await setDoc(ref,{item:id,uid:U.uid,day,name:P.name,hall:P.hall});rDone[id]=true;
      const y=yesterdayStr();let streak=rStats.streak||0,last=rStats.lastDay||"";
      if(last!==day){streak=last===y?streak+1:1;last=day}
      rStats={streak,best:Math.max(rStats.best||0,streak),lastDay:last,total:(rStats.total||0)+1};
    }
    try{await setDoc(doc(db,"rstats",U.uid),{streak:rStats.streak||0,best:rStats.best||0,lastDay:rStats.lastDay||"",total:rStats.total||0})}catch(e){}
    const gained=[...bdgSet(rStats)].filter(x=>!before.has(x));
    if(gained.length)toast("🏅 حصلت على شارة جديدة: "+esc(BADGES.find(b=>b[0]===gained[0])[2]));
    paintRelig();
  }catch(e){err(e)}
};
W.addRel=async()=>{
  if(!can("relig"))return;
  const title=$("#r_title").value.trim();if(!title)return alert("اكتب العنوان");
  try{
    await addDoc(collection(db,"religious"),{kind:$("#r_kind").value,title,text:$("#r_text").value.trim(),attach:relPendAtts.slice(),daily:$("#r_daily").checked,date:todayStr(),authorName:P.name,createdAt:serverTimestamp()});
    logAct("إضافة للركن الديني",title);
    relPendAtts=[];
    await loadRelig();paintRelig();
  }catch(e){err(e)}
};
W.delRel=async id=>{if(!confirm("حذف العنصر؟"))return;try{await deleteDoc(doc(db,"religious",id));await loadRelig();paintRelig()}catch(e){err(e)}};
function watchRelig(){
  let first=true;
  unsubMen.push(onSnapshot(query(collection(db,"religious"),orderBy("createdAt","desc"),limit(1)),snap=>{
    if(!first)snap.docChanges().forEach(c=>{
      if(c.type!=="added"||c.doc.metadata.hasPendingWrites)return;
      alertNew("🕌 جديد في الركن الديني: "+(c.doc.data().title||""),"🕌 الركن الديني");
      if(tab==="relig")loadRelig().then(paintRelig);
    });
    first=false;
  },()=>{}));
}

/* ---------- المرفقات (PDF / صور / روابط / HTML الآمن) ---------- */
const attIcon=a=>a.k==="file"?(/pdf/.test(a.mime||"")?"📄":/html/.test(a.mime||"")?"📝":"🖼️"):"🔗";
const attHtml=p=>(p.attach||[]).length?`<div class="atts">${p.attach.map((a,i)=>`<button class="btn ghost sm" onclick="openAtt('${p.id}',${i})">${attIcon(a)} ${esc(a.name||"مرفق")}</button>`).join(" ")}</div>`:"";
const attList=()=>pendAtts.map((a,i)=>`<span class="chip">${attIcon(a)} ${esc(a.name)} <b onclick="rmAtt(${i})" style="cursor:pointer">✕</b></span>`).join(" ");
const repaintAtts=()=>{const b=$("#atts");if(b)b.innerHTML=attList()};
const attForm=()=>`<label>مرفقات (PDF / صور / روابط)</label><div id="atts">${attList()}</div><input id="f_file" type="file" accept="${isAdmin()?"application/pdf,image/*,text/html,.html":"application/pdf,image/*"}" onchange="pickFile(this)"><div class="row"><input id="f_alink" placeholder="رابط (درايف / يوتيوب / موقع)" dir="ltr"><button class="btn ghost" style="margin:5px 0" onclick="addLink()">إضافة رابط</button></div><small>الحد الأقصى للملف 10 ميجا.${isAdmin()?" يمكنك رفع اختبارات HTML أيضاً.":""}</small>`;
W.rmAtt=i=>{pendAtts.splice(i,1);repaintAtts()};
W.addLink=()=>{
  const el=$("#f_alink"),u=el.value.trim();
  if(!okUrl(u))return alert("الرابط لازم يبدأ بـ https://");
  let n="رابط";try{n=new URL(u).hostname.replace(/^www\./,"")}catch(e){}
  pendAtts.push({k:"link",url:u,name:n});el.value="";repaintAtts();
};
async function compressImg(file){
  const bmp=await createImageBitmap(file);
  const sc=Math.min(1,1600/Math.max(bmp.width,bmp.height));
  const c=document.createElement("canvas");c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);
  c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
  return await new Promise(r=>c.toBlob(r,"image/jpeg",0.8));
}
async function uploadFile(file,onp){
  let blob=file,mime=file.type||"application/octet-stream",name=file.name||"ملف";
  if(mime==="text/html"||/\.html?$/i.test(name)){if(!isAdmin())throw new Error("رفع الاختبارات (HTML) للأدمن فقط");mime="text/html"}
  else if(mime.startsWith("image/")){blob=await compressImg(file);mime="image/jpeg"}
  else if(mime!=="application/pdf")throw new Error("الملفات المسموحة: PDF أو صور أو اختبار HTML");
  if(blob.size>10*1024*1024)throw new Error("الملف أكبر من 10 ميجا");
  const buf=new Uint8Array(await blob.arrayBuffer()),CH=700000,n=Math.max(1,Math.ceil(buf.length/CH));
  const ref=doc(collection(db,"files"));
  await setDoc(ref,{name,mime,size:buf.length,chunks:n,uid:U.uid,createdAt:serverTimestamp()});
  for(let i=0;i<n;i++){
    await setDoc(doc(db,"files",ref.id,"c",String(i).padStart(3,"0")),{i,b:Bytes.fromUint8Array(buf.slice(i*CH,(i+1)*CH))});
    if(onp)onp(i+1,n);
  }
  return {k:"file",id:ref.id,name,mime,size:buf.length};
}
W.pickFile=async el=>{
  const f=el.files[0];if(!f)return;
  const box=$("#atts");
  try{
    const a=await uploadFile(f,(i,n)=>{if(box)box.innerHTML=`<p class="sub">جاري الرفع... ${i}/${n}</p>`});
    pendAtts.push(a);logAct("رفع مرفق",a.name);
  }catch(e){alert("تعذر رفع الملف: "+(e.message||e.code))}
  el.value="";repaintAtts();
};
const fileCache=new Map();
async function getFileBlob(a){
  if(fileCache.has(a.id))return fileCache.get(a.id);
  const s=await getDocs(query(collection(db,"files",a.id,"c"),orderBy("i")));
  const blob=new Blob(s.docs.map(d=>d.data().b.toUint8Array()),{type:a.mime});
  fileCache.set(a.id,blob);return blob;
}
async function loadPdfJs(){
  if(window.pdfjsLib)return;
  await new Promise((res,rej)=>{const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";s.onload=res;s.onerror=rej;document.head.appendChild(s)});
  window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}
async function showPdf(blob,box){
  await loadPdfJs();
  const pdf=await window.pdfjsLib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise;
  box.innerHTML="";
  const first=await pdf.getPage(1),v0=first.getViewport({scale:1}),scale=Math.max(0.5,(box.clientWidth-16)/v0.width);
  const io=new IntersectionObserver(es=>es.forEach(async e=>{
    if(!e.isIntersecting||e.target.dataset.done)return;
    e.target.dataset.done="1";
    const pg=await pdf.getPage(+e.target.dataset.n),vp=pg.getViewport({scale:scale*Math.min(window.devicePixelRatio||1,2)});
    const c=document.createElement("canvas");c.width=vp.width;c.height=vp.height;c.style.width="100%";
    await pg.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;
    e.target.innerHTML="";e.target.style.aspectRatio="auto";e.target.appendChild(c);
  }),{root:box,rootMargin:"600px"});
  for(let n=1;n<=pdf.numPages;n++){
    const d=document.createElement("div");d.className="pg";d.dataset.n=n;d.style.aspectRatio=v0.width+"/"+v0.height;d.textContent="صفحة "+n;
    box.appendChild(d);io.observe(d);
  }
  const prev=vwClean;vwClean=()=>{io.disconnect();pdf.destroy();if(prev)prev()};
}
async function openVw(title,fill){
  W.closeVw(true);
  const d=document.createElement("div");d.id="vw";d.className="vw";
  d.innerHTML=`<div class="vwh"><b>${esc(title)}</b><span><a id="vwdl" class="btn ghost" style="display:none">⬇️ تحميل</a> <button class="btn red" onclick="closeVw()">✕ إغلاق</button></span></div><div id="vwb" class="vwb"><p class="empty">جاري التحميل...</p></div>`;
  document.body.appendChild(d);document.body.style.overflow="hidden";
  vwOpen=true;history.pushState({vw:1},"");
  try{await fill($("#vwb"))}catch(e){const b=$("#vwb");if(b)b.innerHTML='<p class="empty">تعذر فتح الملف. تأكد من الاتصال بالإنترنت وحاول مرة أخرى.</p>'}
}
W.closeVw=fromPop=>{
  if(vwClean){try{vwClean()}catch(e){}vwClean=null}
  const d=$("#vw");if(d)d.remove();
  document.body.style.overflow="";
  const was=vwOpen;vwOpen=false;
  if(was&&fromPop!==true&&history.state&&history.state.vw)history.back();
};
addEventListener("popstate",()=>{if(vwOpen)W.closeVw(true)});
function openLink(a){
  const u=a.url;
  let m=u.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if(m)return openVw(a.name||"ملف",box=>{box.innerHTML=`<iframe src="https://drive.google.com/file/d/${m[1]}/preview" allow="autoplay" class="vwf"></iframe>`});
  m=u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  if(m)return openVw(a.name||"فيديو",box=>{box.innerHTML=`<iframe src="https://www.youtube.com/embed/${m[1]}" allowfullscreen class="vwf"></iframe>`});
  if(/\.(png|jpe?g|gif|webp)(\?|$)/i.test(u))return openVw(a.name||"صورة",box=>{box.innerHTML=`<img src="${esc(u)}" alt="" style="max-width:100%;display:block;margin:auto">`});
  if(/\.pdf(\?|$)/i.test(u))return openVw(a.name||"PDF",async box=>{
    let blob=null;try{blob=await (await fetch(u)).blob()}catch(e){}
    if(blob&&blob.size)await showPdf(blob,box);
    else box.innerHTML=`<iframe src="https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(u)}" class="vwf"></iframe>`;
  });
  window.open(u,"_blank","noopener");
}
W.openAtt=async(pid,i)=>{
  const p=posts.find(x=>x.id===pid);if(!p)return;
  const a=i<0?{k:"link",url:p.url,name:p.title}:(p.attach||[])[i];if(!a)return;
  if(a.k==="link")return openLink(a);
  openVw(a.name,async box=>{
    const blob=await getFileBlob(a),url=URL.createObjectURL(blob),prev=vwClean;
    vwClean=()=>{URL.revokeObjectURL(url);if(prev)prev()};
    const dl=$("#vwdl");if(dl){dl.href=url;dl.download=a.name;dl.style.display=""}
    if(/pdf/.test(a.mime))await showPdf(blob,box);
    else if(/html/.test(a.mime)){
      /* Sandbox without allow-same-origin for security */
      const fr=document.createElement("iframe");
      fr.className="vwf";
      fr.setAttribute("sandbox","allow-scripts allow-forms allow-modals");
      fr.srcdoc=await blob.text();
      box.innerHTML="";box.style.padding="0";box.appendChild(fr);
    }
    else box.innerHTML=`<img src="${url}" alt="" style="max-width:100%;display:block;margin:auto">`;
  });
};

/* ---------- سجل النشاط ---------- */
function logAct(action,detail){
  try{if(U&&P&&isMgr())addDoc(collection(db,"logs"),{uid:U.uid,name:P.name,role:P.role,action,detail:String(detail||"").slice(0,120),at:serverTimestamp()}).catch(()=>{})}catch(e){}
}
W.loadLogs=async()=>{
  const el=$("#logs");if(!el)return;
  el.innerHTML='<p class="empty">جاري التحميل...</p>';
  try{
    const ds=(await getDocs(query(collection(db,"logs"),orderBy("at","desc"),limit(100)))).docs.map(d=>d.data());
    el.innerHTML=`<button class="btn ghost" onclick="loadLogs()">🔄 تحديث</button>`+(ds.map(x=>`<div class="logrow"><b>${esc(x.name)}</b> ${x.role==="admin"?"👑":"⭐"} - ${esc(x.action)}${x.detail?": "+esc(x.detail):""}<small>${x.at?.seconds?new Date(x.at.seconds*1000).toLocaleString("ar-EG"):""}</small></div>`).join("")||'<p class="empty">لا يوجد نشاط مسجل بعد</p>');
  }catch(e){el.innerHTML='<p class="empty">تعذر تحميل السجل. راجع قواعد Firestore.</p>'}
};

/* ---------- وقت الفينل ---------- */
const finalBanner=()=>{
  if(!finalOpen&&!isAdmin())return "";
  const n=posts.filter(p=>p.type==="final").length;
  return n?`<div class="card" onclick="goFinal()" style="cursor:pointer;border:2px solid var(--cor)"><b>🎯 وقت الفينل${!finalOpen?" (مغلق للطلاب)":""}</b><p>${n} ملف ومراجعة متاحة. اضغط لفتح الصفحة</p></div>`:"";
};
function finalHtml(){
  if(!finalOpen&&!isAdmin())return `<div class="card" style="text-align:center;padding:28px 16px"><div style="font-size:46px">🔒</div><h3>قسم الفينل مغلق حالياً</h3><p class="sub">سيتم فتحه من الإدارة عند اقتراب وقت الامتحانات النهائية.</p></div>`;
  const list=posts.filter(p=>p.type==="final"),by={};
  list.forEach(p=>{(by[p.subjectId||""]=by[p.subjectId||""]||[]).push(p)});
  return `${!finalOpen?'<span class="b assignment">مغلق للطلاب</span>':""}${can("post")?`<button class="btn" onclick="goFinalPub()">نشر في الفينل</button>`:""}${Object.keys(by).map(k=>`<h2>${esc(subName(k)||"عام")}</h2>${FK.concat("").map(kind=>{const a=by[k].filter(p=>(FK.includes(p.finalKind)?p.finalKind:"")===kind);return a.length?`${kind?`<p class="sub">${kind}</p>`:""}${a.map(card).join("")}`:""}).join("")}`).join("")||'<p class="empty">لسه مفيش مواد فينل</p>'}`;
}
W.goFinal=()=>{tab="subjects";curSub=null;subSeg="final";render()};
W.goFinalPub=()=>{presetType="final";tab="me";mpage="materials";render()};

/* ---------- استطلاعات الرأي ---------- */
const pollsHtml=()=>{
  const ps=[...polls.filter(p=>!p.closed),...polls.filter(p=>p.closed).slice(0,3)];
  return ps.length?`<h2>📊 استطلاعات الرأي</h2>${ps.map(pollCard).join("")}`:"";
};
function pollCard(p){
  const voted=myVotes[p.id]!==undefined,show=voted||p.closed||isMgr(),res=pollRes[p.id];
  if(show&&!res)loadPollRes(p);
  const tot=res?res.reduce((a,b)=>a+b,0):0;
  return `<div class="card"><span class="b announcement">📊 استطلاع</span><span class="sub">${p.hall?"مدرج "+p.hall:"كل المدرجات"}${p.closed?" - مغلق":""}</span><h3>${esc(p.q)}</h3>
  ${(p.options||[]).map((o,i)=>show?`<button class="pbar ${myVotes[p.id]===i?"mine":""}" ${p.closed?"disabled":""} onclick="vote('${p.id}',${i})"><i style="width:${tot&&res?Math.round(res[i]*100/tot):0}%"></i><span>${esc(o)}</span><b>${res?res[i]+(tot?" ("+Math.round(res[i]*100/tot)+"%)":""):"…"}</b></button>`:`<button class="pbar" onclick="vote('${p.id}',${i})"><span>${esc(o)}</span></button>`).join("")}
  <small>${show&&res?tot+" صوت":"اختر إجابتك لتشاهد النتيجة"}${voted&&!p.closed?" - تقدر تغيّر صوتك":""}</small>
  ${can("poll")?`<button class="pinb" onclick="togglePoll('${p.id}',${!p.closed})">${p.closed?"فتح":"إغلاق"}</button><button class="del" onclick="delPoll('${p.id}')">حذف</button>`:""}</div>`;
}
async function loadPollRes(p){
  if(pollBusy[p.id])return;pollBusy[p.id]=1;
  try{
    pollRes[p.id]=await Promise.all((p.options||[]).map((_,i)=>getCountFromServer(query(collection(db,"pvotes"),where("poll","==",p.id),where("choice","==",i))).then(s=>s.data().count)));
    if(tab==="home")render();
  }catch(e){}
  delete pollBusy[p.id];
}
W.vote=async(id,i)=>{
  const p=polls.find(x=>x.id===id);if(!p||p.closed)return;
  try{await setDoc(doc(db,"pvotes",id+"_"+U.uid),{poll:id,uid:U.uid,choice:i,hall:P.hall});myVotes[id]=i;delete pollRes[id];render()}catch(e){err(e)}
};
W.addPoll=async()=>{
  const q=$("#po_q").value.trim(),options=$("#po_o").value.split("\n").map(x=>x.trim()).filter(Boolean).slice(0,6);
  if(!q||options.length<2)return alert("اكتب السؤال وخيارين على الأقل (كل خيار في سطر)");
  try{await addDoc(collection(db,"polls"),{q,options,hall:+$("#po_h").value,closed:false,authorName:P.name,createdAt:serverTimestamp()});logAct("إنشاء استطلاع",q);alert("تم نشر الاستطلاع");$("#po_q").value="";$("#po_o").value=""}catch(e){err(e)}
};
W.togglePoll=async(id,v)=>{try{await updateDoc(doc(db,"polls",id),{closed:v});const p=polls.find(x=>x.id===id);if(p)p.closed=v;logAct(v?"إغلاق استطلاع":"فتح استطلاع",p?.q||id);render()}catch(e){err(e)}};
W.delPoll=async id=>{if(!confirm("حذف الاستطلاع؟"))return;try{const p=polls.find(x=>x.id===id);await deleteDoc(doc(db,"polls",id));polls=polls.filter(x=>x.id!==id);logAct("حذف استطلاع",p?.q||id);render()}catch(e){err(e)}};
function watchPolls(){
  let first=true;
  const ah=allowedHalls();
  const q=isAllHallsAdmin()?collection(db,"polls"):query(collection(db,"polls"),where("hall","in",[...ah,0]));
  unsubMen.push(onSnapshot(q,snap=>{
    const fresh=snap.docChanges().filter(c=>c.type==="added"&&!c.doc.metadata.hasPendingWrites);
    polls=sortNew(snap.docs.map(d=>({id:d.id,...d.data({serverTimestamps:"estimate"})})));
    if(!first&&fresh.length)alertNew("📊 استطلاع جديد: "+(fresh[0].doc.data().q||""),"📊 استطلاع جديد");
    first=false;
    if(tab==="home")render();
  },()=>{}));
}

/* ---------- سلسلة الأيام والشارات ---------- */
let rStats={};
const yesterdayStr=()=>new Date(Date.now()-864e5).toLocaleDateString("sv-SE");
const BADGES=[
  ["first","🌱","أول خطوة",s=>(s.total||0)>=1,"أنجز أول عنصر"],
  ["s3","🔥","3 أيام متتالية",s=>(s.best||0)>=3,"3 أيام متتالية"],
  ["s7","🌟","أسبوع كامل",s=>(s.best||0)>=7,"7 أيام متتالية"],
  ["s14","🏅","أسبوعان",s=>(s.best||0)>=14,"14 يوم متتالي"],
  ["s30","👑","شهر كامل",s=>(s.best||0)>=30,"30 يوم متتالي"],
  ["t50","📿","50 إنجاز",s=>(s.total||0)>=50,"50 إنجاز"],
  ["t100","🕌","100 إنجاز",s=>(s.total||0)>=100,"100 إنجاز"],
  ["t300","💎","300 إنجاز",s=>(s.total||0)>=300,"300 إنجاز"]
];
const bdgSet=s=>new Set(BADGES.filter(b=>b[3](s)).map(b=>b[0]));
const curStreak=()=>{const l=rStats.lastDay;return l===todayStr()||l===yesterdayStr()?(rStats.streak||0):0};
const statsHtml=()=>`<div class="card"><div class="row"><div class="stat"><b>${curStreak()}</b><br><span class="sub">🔥 أيام متتالية</span></div><div class="stat"><b>${rStats.best||0}</b><br><span class="sub">🏆 أفضل سلسلة</span></div><div class="stat"><b>${rStats.total||0}</b><br><span class="sub">✅ إجمالي الإنجازات</span></div></div><h3 style="margin-top:10px">🎖️ شاراتك</h3><div class="badges">${BADGES.map(b=>`<div class="bdg ${b[3](rStats)?"":"off"}" title="${esc(b[4])}"><i>${b[1]}</i>${b[2]}</div>`).join("")}</div><small>تزيد السلسلة كل يوم تنجز فيه عنصراً واحداً على الأقل.</small></div>`;

/* ---------- البداية ---------- */
onAuthStateChanged(auth,async u=>{
  U=u;P=null;clearInterval(pendT);allStudentsCache=[];bmSet=new Set();pmT=null;watchList=null;if(unsubPm){unsubPm();unsubPm=null}if(unsubPmList){unsubPmList();unsubPmList=null}clearVip();if(unsubMember){unsubMember();unsubMember=null}vipMember=false;
  if(unsubPosts){unsubPosts();unsubPosts=null}
  if(unsubLock){unsubLock();unsubLock=null}
  if(unsubFinal){unsubFinal();unsubFinal=null}
  if(unsubMe){unsubMe();unsubMe=null}
  if(unsubPin){unsubPin();unsubPin=null}
  unsubMen.forEach(f=>f());unsubMen=[];
  if(unsubChat){unsubChat();unsubChat=null}
  if(!u)return loginView();
  try{
    const s=await getDoc(doc(db,"users",u.uid));
    if(s.exists())P=s.data();
    else if(u.email===SUPER_ADMIN&&u.emailVerified){
      P={name:u.displayName||"الأدمن",phone:"",email:u.email,hall:1,adminHalls:[0],code:"",role:"admin",approved:true,createdAt:serverTimestamp()};
      await setDoc(doc(db,"users",u.uid),P);
    }else return regView();
    if(!P.approved)return pendingView();
    await load();tab="home";render();autoRun();watchPosts();beat();
  }catch(e){err(e);loginView()}
});
