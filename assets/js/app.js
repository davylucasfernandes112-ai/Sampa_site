const pageNames = {inicio:"Meu Painel",tickets:"Central de Tickets",auditoria:"Auditoria",rankings:"Rankings",comunicados:"Comunicados",avaliacoes:"Avaliações",sugestoes:"Sugestões para o bot"};

function openPage(page){
  document.querySelectorAll(".page").forEach(el=>el.classList.toggle("active",el.id===`page-${page}`));
  document.querySelectorAll(".nav-link").forEach(el=>el.classList.toggle("active",el.dataset.page===page));
  document.getElementById("breadcrumbCurrent").textContent=pageNames[page]||"Central da Staff";
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("visible");
  history.replaceState(null,"",page==="inicio"?"#inicio":`#${page}`);
}
document.querySelectorAll(".nav-link").forEach(button=>button.addEventListener("click",()=>openPage(button.dataset.page)));

const menuToggle=document.getElementById("menuToggle");
const sidebar=document.getElementById("sidebar");
const overlay=document.getElementById("sidebarOverlay");
menuToggle.addEventListener("click",()=>{sidebar.classList.toggle("open");overlay.classList.toggle("visible")});
overlay.addEventListener("click",()=>{sidebar.classList.remove("open");overlay.classList.remove("visible")});

const daily={labels:["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"],values:[12,18,9,24,17,29,21]};
const weekly={labels:["Sem 1","Sem 2","Sem 3","Sem 4","Sem 5"],values:[62,85,71,104,92]};
function drawLineChart(data){
  const left=48,right=660,top=25,bottom=190,max=Math.max(...data.values)*1.2;
  const points=data.values.map((value,index)=>({x:left+(right-left)*(index/(data.values.length-1)),y:bottom-(value/max)*(bottom-top),value,label:data.labels[index]}));
  const line=points.map((p,i)=>`${i?"L":"M"} ${p.x} ${p.y}`).join(" ");
  document.getElementById("chartLine").setAttribute("d",line);
  document.getElementById("chartArea").setAttribute("d",`${line} L ${right} ${bottom} L ${left} ${bottom} Z`);
  document.getElementById("chartPoints").innerHTML=points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="4" fill="#ed3348" stroke="#191a1d" stroke-width="2"><title>${p.label}: ${p.value} tickets (exemplo)</title></circle>`).join("");
  document.getElementById("chartLabels").innerHTML=points.map(p=>`<text x="${p.x}" y="218" fill="#858892" text-anchor="middle" font-size="11">${p.label}</text>`).join("");
}
document.querySelectorAll(".period-button").forEach(button=>button.addEventListener("click",()=>{
  document.querySelectorAll(".period-button").forEach(item=>item.classList.toggle("active",item===button));
  drawLineChart(button.dataset.period==="daily"?daily:weekly);
}));
drawLineChart(daily);

const date=new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"2-digit",month:"long",year:"numeric"}).format(new Date());
document.getElementById("todayDate").textContent=date.charAt(0).toUpperCase()+date.slice(1);

const initial=location.hash.replace("#","");
if(pageNames[initial])openPage(initial);