const $ = (id) => document.getElementById(id);
const STORE_KEY = "midnight-wishes-2027-cards";
let selectedObject = null;
let objectCounter = 0;
let activeCard = null;

function readCards() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || "{}"); }
  catch { return {}; }
}
function saveCards(cards) { localStorage.setItem(STORE_KEY, JSON.stringify(cards)); }
function escapeHTML(value="") {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function currentLayout() {
  return document.querySelector('input[name="layout"]:checked')?.value || "poster";
}
function updatePreview() {
  $("previewRecipient").textContent = $("recipientName").value.trim() || "To someone special";
  $("previewTitle").textContent = $("cardTitle").value.trim() || "Happy New Year 2027";
  $("previewMessage").textContent = $("message").value || "ขอให้ปีนี้เต็มไปด้วยรอยยิ้ม ความสุข และเรื่องราวดี ๆ นะ ♡";
  $("previewSender").textContent = $("sender").value.trim() ? "With love, " + $("sender").value.trim() : "With love,";
}
["recipientName","cardTitle","message","sender"].forEach(id => $(id).addEventListener("input", updatePreview));

function setLayout() {
  $("cardCanvas").classList.toggle("book", currentLayout() === "book");
  $("cardCanvas").classList.toggle("poster", currentLayout() !== "book");
}
document.querySelectorAll('input[name="layout"]').forEach(el => el.addEventListener("change", setLayout));
$("backgroundColor").addEventListener("input", e => $("cardCanvas").style.background = e.target.value);

function selectItem(el) {
  document.querySelectorAll(".card-object").forEach(node => node.classList.remove("selected"));
  selectedObject = el;
  if (!el) return;
  el.classList.add("selected");
  const isText = el.dataset.kind === "text";
  $("fontSize").disabled = !isText;
  $("textColor").disabled = !isText;
  $("scale").value = Number(el.dataset.scale || 100);
  $("rotate").value = Number(el.dataset.rotate || 0);
  if (isText) {
    $("fontSize").value = Number(el.dataset.fontSize || 24);
    $("textColor").value = el.dataset.color || "#ffffff";
  }
}
function addObject(el) {
  el.classList.add("card-object");
  el.dataset.scale = "100";
  el.dataset.rotate = "0";
  el.style.left = "50%"; el.style.top = "50%";
  $("objectLayer").appendChild(el);
  makeDraggable(el);
  selectItem(el);
}
function makeDraggable(el) {
  let dragging = false, startX=0, startY=0, startLeft=0, startTop=0;
  el.addEventListener("pointerdown", e => {
    e.preventDefault(); selectItem(el); dragging=true;
    const layer = $("objectLayer").getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    startX=e.clientX; startY=e.clientY;
    startLeft=((rect.left+rect.width/2-layer.left)/layer.width)*100;
    startTop=((rect.top+rect.height/2-layer.top)/layer.height)*100;
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener("pointermove", e => {
    if (!dragging) return;
    const layer=$("objectLayer").getBoundingClientRect();
    el.style.left=(startLeft+(e.clientX-startX)/layer.width*100)+"%";
    el.style.top=(startTop+(e.clientY-startY)/layer.height*100)+"%";
  });
  el.addEventListener("pointerup", () => dragging=false);
  el.addEventListener("pointercancel", () => dragging=false);
  el.addEventListener("dblclick", () => {
    if (el.dataset.kind !== "text") return;
    const updated = prompt("แก้ไขข้อความบนการ์ด", el.textContent);
    if (updated !== null) el.textContent = updated;
  });
}
function applyTransform() {
  if (!selectedObject) return;
  const scale=Number($("scale").value), rotate=Number($("rotate").value);
  selectedObject.dataset.scale=scale;
  selectedObject.dataset.rotate=rotate;
  selectedObject.style.transform=`translate(-50%,-50%) rotate(${rotate}deg) scale(${scale/100})`;
}
$("scale").addEventListener("input", applyTransform);
$("rotate").addEventListener("input", applyTransform);
$("fontSize").addEventListener("input", () => {
  if (!selectedObject || selectedObject.dataset.kind !== "text") return;
  selectedObject.dataset.fontSize=$("fontSize").value;
  selectedObject.style.fontSize=$("fontSize").value+"px";
});
$("textColor").addEventListener("input", () => {
  if (!selectedObject || selectedObject.dataset.kind !== "text") return;
  selectedObject.dataset.color=$("textColor").value;
  selectedObject.style.color=$("textColor").value;
});
$("deleteObject").addEventListener("click", () => {
  if (selectedObject) selectedObject.remove();
  selectedObject=null;
  $("fontSize").disabled=true; $("textColor").disabled=true;
});
$("imageUpload").addEventListener("change", async e => {
  for (const file of [...e.target.files]) {
    if (!file.type.startsWith("image/")) continue;
    const dataUrl=await new Promise((resolve,reject)=>{
      const reader=new FileReader(); reader.onload=()=>resolve(reader.result); reader.onerror=reject; reader.readAsDataURL(file);
    });
    const img=document.createElement("img");
    img.src=dataUrl; img.alt=file.name; img.dataset.kind="image";
    img.style.width="130px";
    img.onload=()=>addObject(img);
  }
  e.target.value="";
});
$("addText").addEventListener("click", () => {
  const value=prompt("พิมพ์ข้อความที่อยากวางบนการ์ด");
  if (value===null || !value.trim()) return;
  const node=document.createElement("div");
  node.className="text-object"; node.dataset.kind="text";
  node.dataset.fontSize="24"; node.dataset.color="#ffffff";
  node.textContent=value; node.style.fontSize="24px"; node.style.color="#ffffff";
  addObject(node);
});

async function makeCardImage() {
  if (!window.html2canvas) throw new Error("โหลดตัวช่วยบันทึกรูปไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่");
  document.querySelectorAll(".card-object").forEach(n=>n.classList.remove("selected"));
  const canvas=await html2canvas($("cardCanvas"),{scale:2,useCORS:true,backgroundColor:null});
  if (selectedObject) selectedObject.classList.add("selected");
  return canvas.toDataURL("image/png");
}
$("downloadPreview").addEventListener("click", async () => {
  try {
    const data=await makeCardImage();
    const a=document.createElement("a"); a.href=data; a.download="Midnight-Wishes-2027.png"; a.click();
  } catch(err) { alert(err.message); }
});
$("publish").addEventListener("click", async () => {
  const status=$("publishStatus"); status.textContent="กำลังสร้างการ์ด...";
  try {
    const image=await makeCardImage();
    const token=(crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
    const card={
      token, recipient:$("recipientName").value.trim(), title:$("cardTitle").value.trim(),
      message:$("message").value, sender:$("sender").value.trim(), image,
      createdAt:new Date().toISOString()
    };
    const cards=readCards(); cards[token]=card; saveCards(cards);
    const link=location.href.split("#")[0]+"#wish="+encodeURIComponent(token);
    status.innerHTML=`สร้างลิงก์แล้ว (เปิดได้ในเบราว์เซอร์/อุปกรณ์นี้เท่านั้นในเวอร์ชันนี้)<br><a id="copyLink" href="${escapeHTML(link)}">${escapeHTML(link)}</a>`;
    $("copyLink").addEventListener("click", e=>e.preventDefault());
    const copy=document.createElement("button"); copy.className="small-button"; copy.textContent="คัดลอกลิงก์";
    copy.onclick=async()=>{try{await navigator.clipboard.writeText(link);copy.textContent="คัดลอกแล้ว ✓";}catch{prompt("คัดลอกลิงก์นี้",link);}};
    status.appendChild(document.createElement("br")); status.appendChild(copy);
  } catch(err) { status.textContent=err.message; }
});

function showRecipient(token) {
  const cards=readCards(), card=cards[token];
  $("adminPage").classList.add("hidden");
  $("recipientPage").classList.remove("hidden");
  if (!card) {
    $("giftHeading").textContent="ยังไม่พบการ์ดนี้";
    $("giftSubheading").textContent="การ์ดอาจถูกสร้างจากอุปกรณ์อื่น หรือข้อมูลในเบราว์เซอร์นี้ไม่มีอยู่";
    $("giftBox").classList.add("hidden");
    return;
  }
  activeCard=card;
  $("giftHeading").textContent=`มีคำอวยพรสำหรับ ${card.recipient || "คุณ"} ♡`;
  $("giftSubheading").textContent="แตะกล่องของขวัญเพื่อเปิดดู";
  const openGift=()=>{
    $("giftBox").classList.add("hidden");
    $("giftHeading").textContent=card.title || "Happy New Year 2027";
    $("giftSubheading").textContent=card.message || "";
    $("recipientImage").src=card.image;
    $("recipientResult").classList.remove("hidden");
  };
  $("giftBox").addEventListener("click",openGift,{once:true});
  $("giftBox").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openGift();}},{once:true});
}
$("downloadCard").addEventListener("click",()=>{
  if (!activeCard) return;
  const a=document.createElement("a"); a.href=activeCard.image; a.download="New-Year-Wish-2027.png"; a.click();
});

const wishMatch=location.hash.match(/(?:^#|&)wish=([^&]+)/);
if (wishMatch) showRecipient(decodeURIComponent(wishMatch[1]));
else { $("adminPage").classList.remove("hidden"); $("recipientPage").classList.add("hidden"); updatePreview(); setLayout(); }
