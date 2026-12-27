const pageNames = {
  inicio:"Meu Painel",tickets:"Central de Tickets",auditoria:"Auditoria",
  rankings:"Rankings",equipe:"Equipe",comunicados:"Comunicados",
  avaliacoes:"Avaliações",sugestoes:"Sugestões para o bot"
};

function closeMobileMenu(){
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("visible");
  document.getElementById("menuToggle").setAttribute("aria-expanded","false");
}

function openPage(page){
  if(!pageNames[page]) page="inicio";
  document.querySelectorAll(".page").forEach(el=>el.classList.toggle("active",el.id===\`page-\${page}\`));
  document.querySelectorAll(".nav-link").forEach(el=>{
    const active=el.dataset.page===page;
    el.classList.toggle("active",active);
    if(active) el.setAttribute("aria-current","page");
    else el.removeAttribute("aria-current");
  });
  document.getElementById("breadcrumbCurrent").textContent=pageNames[page];
  closeMobileMenu();
  document.getElementById("notificationPopover").hidden=true;
  document.getElementById("notificationToggle").setAttribute("aria-expanded","false");
  const nextHash=page==="inicio"?"#inicio":\`#\${page}\`;
  if(location.hash!==nextHash) history.replaceState(null,"",nextHash);
}

document.querySelectorAll(".nav-link").forEach(button=>{
  button.addEventListener("click",()=>openPage(button.dataset.page));
});

const menuToggle=document.getElementById("menuToggle");
const sidebar=document.getElementById("sidebar");
const overlay=document.getElementById("sidebarOverlay");
menuToggle.addEventListener("click",()=>{
  const isOpen=sidebar.classList.toggle("open");
  overlay.classList.toggle("visible",isOpen);
  menuToggle.setAttribute("aria-expanded",String(isOpen));
});
overlay.addEventListener("click",closeMobileMenu);
window.addEventListener("hashchange",()=>openPage(location.hash.slice(1)));

const notificationToggle=document.getElementById("notificationToggle");
const notificationPopover=document.getElementById("notificationPopover");
notificationToggle.addEventListener("click",()=>{
  const willOpen=notificationPopover.hidden;
  notificationPopover.hidden=!willOpen;
  notificationToggle.setAttribute("aria-expanded",String(willOpen));
});
document.addEventListener("click",event=>{
  if(!event.target.closest(".notification-wrap")){
    notificationPopover.hidden=true;
    notificationToggle.setAttribute("aria-expanded","false");
  }
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"){
    notificationPopover.hidden=true;
    notificationToggle.setAttribute("aria-expanded","false");
    closeMobileMenu();
  }
});

const lineData={
  daily:{labels:["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"],values:[12,18,9,24,17,29,21]},
  weekly:{labels:["Sem 1","Sem 2","Sem 3","Sem 4","Sem 5"],values:[62,85,71,104,92]}
};

function drawLineChart(period){
  const data=lineData[period];
  const left=48,right=660,top=25,bottom=190;
  const max=Math.max(...data.values)*1.2;
  const points=data.values.map((value,index)=>({
    x:left+(right-left)*(index/(data.values.length-1)),
    y:bottom-(value/max)*(bottom-top),value,label:data.labels[index]
  }));
  const line=points.map((point,index)=>\`\${index?"L":"M"} \${point.x} \${point.y}\`).join(" ");
  document.getElementById("chartLine").setAttribute("d",line);
  document.getElementById("chartArea").setAttribute("d",\`\${line} L \${right} \${bottom} L \${left} \${bottom} Z\`);
  document.getElementById("chartPoints").innerHTML=points.map(point=>
    \`<circle class="chart-point" tabindex="0" role="img" aria-label="\${point.label}: \${point.value} tickets (demonstração)" cx="\${point.x}" cy="\${point.y}" r="4" fill="#ed3348" stroke="#191a1d" stroke-width="2"><title>\${point.label}: \${point.value} tickets (demonstração)</title></circle>\`
  ).join("");
  document.getElementById("chartLabels").innerHTML=points.map(point=>
    \`<text x="\${point.x}" y="218" fill="#858892" text-anchor="middle" font-size="11">\${point.label}</text>\`
  ).join("");
}

const categoryData={
  daily:[
    {name:"Suporte",value:35,color:"#ed3348"},
    {name:"Cidadão",value:25,color:"#f59e45"},
    {name:"Staff",value:20,color:"#36b9d6"},
    {name:"Parcerias",value:12,color:"#9270db"},
    {name:"Outros",value:8,color:"#737781"}
  ],
  weekly:[
    {name:"Suporte",value:42,color:"#ed3348"},
    {name:"Cidadão",value:31,color:"#f59e45"},
    {name:"Staff",value:27,color:"#36b9d6"},
    {name:"Parcerias",value:18,color:"#9270db"},
    {name:"Outros",value:12,color:"#737781"}
  ]
};
let selectedCategory=null;

function drawDonut(period){
  const categories=categoryData[period];
  const total=categories.reduce((sum,item)=>sum+item.value,0);
  let cursor=0;
  const segments=categories.map(item=>{
    const start=cursor;
    cursor+=(item.value/total)*100;
    return \`\${item.color} \${start}% \${cursor}%\`;
  });
  document.getElementById("donutChart").style.background=\`conic-gradient(\${segments.join(",")})\`;
  document.getElementById("donutTotal").textContent=total;
  document.getElementById("donutCenterLabel").textContent="tickets";
  document.getElementById("donutLegend").innerHTML=categories.map((item,index)=>
    \`<button type="button" data-category="\${index}" class="\${selectedCategory===index?"active":""}" aria-pressed="\${selectedCategory===index}"><i class="legend-dot" style="background:\${item.color}"></i>\${item.name}<b>\${item.value}</b></button>\`
  ).join("");
  document.querySelectorAll("#donutLegend button").forEach(button=>{
    button.addEventListener("click",()=>{
      const index=Number(button.dataset.category);
      selectedCategory=selectedCategory===index?null:index;
      const item=selectedCategory===null?null:categories[selectedCategory];
      document.getElementById("donutTotal").textContent=item?item.value:total;
      document.getElementById("donutCenterLabel").textContent=item?item.name:"tickets";
      document.querySelectorAll("#donutLegend button").forEach((entry,entryIndex)=>{
        const active=entryIndex===selectedCategory;
        entry.classList.toggle("active",active);
        entry.setAttribute("aria-pressed",String(active));
      });
      document.getElementById("donutChart").style.filter=item?"drop-shadow(0 0 9px "+item.color+"55)":"none";
    });
  });
  document.getElementById("donutChart").style.filter="none";
}

document.querySelectorAll(".period-button").forEach(button=>{
  button.addEventListener("click",()=>{
    const chart=button.dataset.chart;
    const period=button.dataset.period;
    document.querySelectorAll(\`.period-button[data-chart="\${chart}"]\`).forEach(item=>{
      const active=item===button;
      item.classList.toggle("active",active);
      item.setAttribute("aria-pressed",String(active));
    });
    if(chart==="line") drawLineChart(period);
    if(chart==="donut"){selectedCategory=null;drawDonut(period);}
  });
});

const date=new Intl.DateTimeFormat("pt-BR",{
  weekday:"long",day:"2-digit",month:"long",year:"numeric"
}).format(new Date());
const dateElement=document.getElementById("todayDate");
dateElement.textContent=date.charAt(0).toUpperCase()+date.slice(1);

drawLineChart("daily");
drawDonut("daily");
const initial=location.hash.slice(1);
openPage(pageNames[initial]?initial:"inicio");
