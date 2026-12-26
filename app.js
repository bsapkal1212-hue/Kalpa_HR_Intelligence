"use strict";
(() => {
const $ = (s,r=document)=>r.querySelector(s);
const app=$("#app"), modal=$("#modal");
const config=window.HR_CONFIG||{}, online=!!(config.supabaseUrl&&config.supabaseAnonKey);
const base=(config.supabaseUrl||"").replace(/\/$/,"");
const STORE="kalpa-hr-workboard-v1", SESSION="kalpa-hr-session-v1";
const statusInfo={
  completed:{label:"Completed",color:"#3f9a65",icon:"check"},
  progress:{label:"In progress",color:"#6596d3",icon:"clock"},
  ongoing:{label:"Ongoing",color:"#9a7bc3",icon:"repeat"},
  notyet:{label:"Not yet started",color:"#e7b15a",icon:"circle"}
};
const keys=Object.keys(statusInfo);
const icons={
 home:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
 task:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 11l2 2 4-4M9 17h6"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 15h2m4 0h2"/>',
 team:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 repeat:'<path d="m17 2 4 4-4 4M3 11V8a2 2 0 0 1 2-2h16M7 22l-4-4 4-4m14-1v3a2 2 0 0 1-2 2H3"/>',
 circle:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5"/>',
 alert:'<path d="M10.3 4.5 2.9 17.5A2 2 0 0 0 4.6 20h14.8a2 2 0 0 0 1.7-2.5L13.7 4.5a2 2 0 0 0-3.4 0ZM12 9v4m0 3v.1"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 left:'<path d="m15 18-6-6 6-6"/>',
 right:'<path d="m9 18 6-6-6-6"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 logout:'<path d="M11 5H4v14h7m3-12 5 5-5 5m5-5H9"/>',
 refresh:'<path d="M20 7v5h-5M4 17v-5h5m-4-1a7 7 0 0 1 12-5l3 3M4 15l3 3a7 7 0 0 0 12-5"/>',
 edit:'<path d="m4 16 12-12 4 4L8 20H4zM14 6l4 4"/>'
};
const I=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(icons[n]||icons.task)+'</svg>';
const E=v=>String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const parse=s=>new Date(s+"T00:00:00");
const today=()=>iso(new Date());
const dateAdd=(n)=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const fmt=(s,opts={day:"2-digit",month:"short",year:"numeric"})=>s?parse(s).toLocaleDateString("en-IN",opts):"—";
const uid=()=>globalThis.crypto?.randomUUID?.()||"demo-"+Date.now()+"-"+Math.random().toString(36).slice(2);
const safeRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}};
const demoMembers=[
 {id:"m1",name:"HR Manager",title:"HR Manager",role:"manager",manager_id:null},
 {id:"e1",name:"Ananya Sharma",title:"HR Operations",role:"employee",manager_id:"m1"},
 {id:"e2",name:"Rohan Patil",title:"Talent Acquisition",role:"employee",manager_id:"m1"},
 {id:"e3",name:"Isha Mehta",title:"Learning & Development",role:"employee",manager_id:"m1"},
 {id:"e4",name:"Neha Desai",title:"Employee Engagement",role:"employee",manager_id:"m1"},
 {id:"e5",name:"Aarav Kulkarni",title:"HR Executive",role:"employee",manager_id:"m1"}
];
const seed=()=>({members:demoMembers,tasks:[
 ["Review monthly attendance","e1","progress","high",2],["Update employee onboarding tracker","e1","completed","medium",-2],["Verify insurance endorsements","e1","ongoing","medium",5],
 ["Screen candidates for open roles","e2","progress","high",1],["Prepare recruitment MIS","e2","notyet","medium",6],["Schedule technical interviews","e2","completed","medium",-1],["Follow up on offer acceptance","e2","ongoing","low",4],
 ["Prepare training calendar","e3","progress","high",3],["Collect training feedback","e3","completed","low",-3],["Coordinate facilitator sessions","e3","notyet","medium",9],
 ["Plan employee engagement activity","e4","ongoing","medium",2],["Share event communication","e4","completed","low",-1],["Collect employee pulse feedback","e4","notyet","high",7],
 ["Update JD and KRA tracker","e5","progress","medium",0],["Complete BGV follow-ups","e5","ongoing","high",-1],["Maintain HR documentation","e5","completed","medium",-4],["Prepare HR monthly dashboard","e5","notyet","high",5]
].map((t,i)=>({id:"t"+i,title:t[0],assignee_id:t[1],status:t[2],priority:t[3],due_date:dateAdd(t[4]),start_date:dateAdd(-7),description:"",created_by:"m1",created_at:new Date().toISOString()})),active:"m1"});
let demo=safeRead(STORE,seed()), session=online?safeRead(SESSION,null):null;
let me=null,members=[],tasks=[],view="dashboard",filter={q:"",status:"",assignee:"",priority:""},selected=today(),month=parse(today()),calAssignee="",toastTimer,busy=false;
month.setDate(1);
function notify(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),3200)}
function persist(){localStorage.setItem(STORE,JSON.stringify(demo))}
function setSession(s){session=s;if(s)localStorage.setItem(SESSION,JSON.stringify(s));else localStorage.removeItem(SESSION)}
async function request(path,{method="GET",body,auth=true,prefer,retry=true}={}){
 const headers={apikey:config.supabaseAnonKey,"Content-Type":"application/json"};
 if(auth&&session?.access_token)headers.Authorization="Bearer "+session.access_token;
 if(prefer)headers.Prefer=prefer;
 const res=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 let value=null;try{value=await res.json()}catch{}
 if(res.status===401&&auth&&retry&&session?.refresh_token){await refreshSession();return request(path,{method,body,auth,prefer,retry:false})}
 if(!res.ok)throw new Error(value?.message||value?.msg||value?.error_description||value?.error||"Request failed ("+res.status+")");
 return value;
}
async function refreshSession(){try{if(!session?.refresh_token)throw new Error("Sign in again.");const s=await request("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:{refresh_token:session.refresh_token},auth:false,retry:false});setSession(s)}catch(err){setSession(null);me=null;renderLogin("Your session expired. Please sign in again.");throw err}}
async function readAll(path){
 const all=[];for(let offset=0;;offset+=500){const batch=await request(path+"&limit=500&offset="+offset);all.push(...batch);if(batch.length<500)return all;}
}
async function load(){
 if(!online){me=demo.members.find(x=>x.id===demo.active)||demo.members[0];members=demo.members;tasks=demo.tasks.filter(t=>me.role==="manager"?t.created_by===me.id||t.assignee_id===me.id||reports().some(x=>x.id===t.assignee_id):t.assignee_id===me.id);return}
 if(!session)return;
 const user=await request("/auth/v1/user");
 members=await readAll("/rest/v1/profiles?select=id,name,title,role,manager_id&order=name.asc,id.asc");
 me=members.find(x=>x.id===user.id);
 if(!me)throw new Error("Your HR profile has not been configured. Contact the portal administrator.");
 tasks=await readAll("/rest/v1/tasks?select=*&order=created_at.desc,id.asc");
}
function reports(){return members.filter(x=>x.manager_id===me?.id)}
function assignees(){return me?.role==="manager"?[me,...reports()]:[me]}
function person(id){return members.find(x=>x.id===id)||{id,name:"Unknown member",title:""}}
function initials(name){return String(name||"?").split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase()}
function avatar(p){const num=Array.from(String(p.id)).reduce((s,c)=>s+c.charCodeAt(0),0)%4;return '<div class="avatar c'+num+'">'+E(initials(p.name))+'</div>'}
function member(p){return '<div class="member">'+avatar(p)+'<div><b>'+E(p.name)+'</b><small>'+E(p.title||p.role)+'</small></div></div>'}
function stats(list){const s={total:list.length,completed:0,progress:0,ongoing:0,notyet:0};list.forEach(t=>{if(keys.includes(t.status))s[t.status]++});s.pct=s.total?Math.round(s.completed/s.total*100):0;return s}
function statusPill(s){return '<span class="pill tone-'+E(s)+'"><span class="dot"></span>'+E(statusInfo[s]?.label||s)+'</span>'}
function isOverdue(t){return t.status!=="completed"&&t.due_date&&t.due_date<today()}
const opt=(value,label,cur)=>'<option value="'+E(value)+'"'+(String(value)===String(cur)?' selected':'')+'>'+E(label)+'</option>';
const options=(list,cur)=>list.map(p=>opt(p.id,p.name,cur)).join("");
const navItems=[["dashboard","home","Dashboard"],["tasks","task","Task board"],["calendar","calendar","Calendar"],["team","team","Team"]];
function nav(v){view=v;render()}
function btn(text,action,opts={}){return '<button type="button" class="btn '+(opts.primary?"primary ":"")+(opts.small?"small ":"")+(opts.cls||"")+'" data-action="'+E(action)+'" '+(opts.data?'data-id="'+E(opts.data)+'"':"")+' '+(opts.disabled?"disabled":"")+' aria-label="'+E(text||({close:"Close dialog",prev:"Previous month",next:"Next month"}[action])||action)+'">'+''+(opts.icon?I(opts.icon):"")+E(text)+'</button>'}
function render(){
 if(!me){renderLogin();return}
 const item=navItems.find(a=>a[0]===view)||navItems[0];
 app.innerHTML='<div class="shell"><aside class="sidebar"><div class="brand"><div class="mark">K</div><div><strong>KALPA</strong><small>HR Workboard</small></div></div><div class="nav-label">Workspace</div><nav class="nav" aria-label="Main navigation">'+navItems.map(a=>'<button title="'+a[2]+'" aria-label="'+a[2]+'" data-nav="'+a[0]+'" class="'+(view===a[0]?'active':'')+'">'+I(a[1])+'<span>'+a[2]+'</span></button>').join("")+'</nav><div class="sidebottom"><div class="mode"><b>'+ (online?"Shared workspace":"Demo workspace")+'</b><p>'+(online?"Signed in securely. Tasks are synced.":"Sample data · saved in this browser only")+'</p>'+(!online?'<label for="role-switch">Switch demo user</label><select id="role-switch">'+options(demo.members,me.id)+'</select>':btn("Sign out","logout",{icon:"logout",small:true}))+'</div><div class="profile">'+avatar(me)+'<div><b>'+E(me.name)+'</b><small>'+E(me.role==="manager"?"Manager":"Reportee")+'</small></div></div></div></aside><main class="main"><header class="topbar"><div class="crumb">Workspace <span class="breadcrumb-arrow">/</span> '+item[2]+'</div><div class="top-actions"><span class="date-label">'+I("calendar")+E(new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"}))+'</span>'+btn(online?"Refresh":"Demo user",online?"refresh":"switch",{icon:online?"refresh":"team",small:true,cls:online?"":"mobile-menu"})+(online?btn("Sign out","logout",{icon:"logout",small:true,cls:"mobile-menu"}):"")+(me.role==="manager"?btn("New task","new",{primary:true,icon:"plus"}):"")+'</div></header><div class="content">'+({dashboard:dashboard,tasks:taskView,calendar:calendarView,team:teamView}[view]||dashboard)()+'</div></main></div>';
}
function heading(title,sub,cta=""){return '<div class="hero"><div><p class="eyebrow">HUMAN RESOURCES / TASK MANAGEMENT</p><h1>'+E(title)+'</h1><p>'+E(sub)+'</p></div>'+cta+'</div>'}
function dashboard(){
 const s=stats(tasks),over=tasks.filter(isOverdue).length,due=tasks.filter(t=>t.status!=="completed"&&t.due_date>=today()&&t.due_date<=dateAdd(7)).length;
 const items=[["all","Total tasks","task",s.total,"Across visible tasks"],...keys.map(k=>[k,statusInfo[k].label,statusInfo[k].icon,s[k],s.total?Math.round(s[k]/s.total*100)+"% of total":"0% of total"])];
 let acc=0;const gradient=s.total?keys.map(k=>{const start=acc;acc+=s[k]/s.total*100;return statusInfo[k].color+" "+start+"% "+acc+"%"}).join(","):"#e9eeeb 0% 100%";
 const list=me.role==="manager"?reports():[me];
 const rows=list.map(p=>{const st=stats(tasks.filter(t=>t.assignee_id===p.id));return '<tr><td>'+member(p)+'</td><td><b>'+st.total+'</b></td>'+keys.map(k=>'<td><span class="num-pill tone-'+k+'">'+st[k]+'</span></td>').join("")+'<td><div class="completion"><div class="progress-bar"><span style="background:#45a16b;width:'+st.pct+'%"></span></div><span>'+st.pct+'%</span></div></td><td>'+btn("View","member-tasks",{small:true,data:p.id,icon:"arrow"})+'</td></tr>'}).join("");
 const upcoming=tasks.filter(t=>t.status!=="completed").sort((a,b)=>String(a.due_date||"9999").localeCompare(String(b.due_date||"9999"))).slice(0,5);
 return heading(me.role==="manager"?"HR team overview":"My work overview",me.role==="manager"?"Track team assignments, progress and upcoming deadlines in one place.":"Keep your tasks and deadlines on track.",btn("Export report","export-report",{icon:"download"}))+
 '<div class="metrics">'+items.map(a=>'<button class="metric" data-action="metric" data-id="'+a[0]+'"><div class="metric-top"><span class="metric-label">'+a[1]+'</span><span class="metric-icon tone-'+a[0]+'">'+I(a[2])+'</span></div><strong>'+a[3]+'</strong><small>'+a[4]+'</small></button>').join("")+'</div>'+
 '<div class="overview"><section class="panel summary-panel"><div class="summary-title"><h2>Task distribution</h2><span>Current workload</span></div><div class="distribution"><div class="donut" style="background:conic-gradient('+gradient+')"><div class="donut-label"><strong>'+s.pct+'%</strong><span>Complete</span></div></div><div class="legend">'+keys.map(k=>'<div class="legend-item"><span class="dot" style="background:'+statusInfo[k].color+'"></span>'+statusInfo[k].label+'<b>'+s[k]+'</b></div>').join("")+'</div></div></section>'+
 '<section class="panel attention"><h2>Needs attention</h2><div class="attention-card"><span class="metric-icon">'+I("alert")+'</span><div><strong>'+over+'</strong><p>Overdue open tasks</p></div></div><div class="attention-card secondary"><span class="metric-icon">'+I("calendar")+'</span><div><strong>'+due+'</strong><p>Due in next 7 days</p></div></div></section></div>'+
 '<section class="panel"><div class="panel-head"><div><h2>'+(me.role==="manager"?"Reportee performance":"My task summary")+'</h2><p>'+list.length+' '+(me.role==="manager"?"direct reportees":"reportee")+' · Live status breakdown</p></div>'+btn("Task board","all-tasks",{small:true,icon:"arrow"})+'</div><div class="table-scroll"><table class="report-table"><thead><tr><th>Team member</th><th>Total</th><th>Completed</th><th>In progress</th><th>Ongoing</th><th>Not yet</th><th>Completion</th><th>Action</th></tr></thead><tbody>'+rows+'</tbody></table>'+(rows?"":empty("No direct reportees yet","Add staff profiles in the shared workspace setup."))+'</div></section>'+
 '<section class="panel section-gap"><div class="panel-head"><div><h2>Upcoming & overdue tasks</h2><p>Open assignments ordered by deadline</p></div>'+btn("View calendar","go-calendar",{small:true,icon:"calendar"})+'</div>'+taskTable(upcoming)+'</section>';
}
function empty(title,desc){return '<div class="empty"><strong>'+E(title)+'</strong>'+E(desc)+'</div>'}
function filtered(){const q=filter.q.toLowerCase().trim();return tasks.filter(t=>(!filter.status||t.status===filter.status)&&(!filter.assignee||t.assignee_id===filter.assignee)&&(!filter.priority||t.priority===filter.priority)&&(!q||[t.title,t.description,person(t.assignee_id).name].some(x=>String(x||"").toLowerCase().includes(q)))).sort((a,b)=>String(a.due_date||"9999").localeCompare(String(b.due_date||"9999")))}
function taskTable(list){
 if(!list.length)return empty("No matching tasks","Change your filters or add a new task.");
 return '<div class="table-scroll"><table class="report-table"><thead><tr><th>Task</th><th>Assigned to</th><th>Status</th><th>Priority</th><th>Due date</th><th>Action</th></tr></thead><tbody>'+list.map(t=>'<tr><td class="task-name"><b>'+E(t.title)+'</b>'+(t.description?'<span>'+E(t.description.slice(0,90))+(t.description.length>90?"…":"")+'</span>':'')+'</td><td>'+member(person(t.assignee_id))+'</td><td>'+statusPill(t.status)+'</td><td><span class="priority '+E(t.priority)+'">'+E(t.priority.charAt(0).toUpperCase()+t.priority.slice(1))+'</span></td><td class="'+(isOverdue(t)?"overdue":"")+'">'+E(fmt(t.due_date))+(isOverdue(t)?" · Overdue":"")+'</td><td>'+btn(me.role==="manager"?"Edit":"Update","edit",{small:true,icon:"edit",data:t.id})+'</td></tr>').join("")+'</tbody></table></div>'
}
function taskView(){return heading(me.role==="manager"?"Task board":"My tasks",me.role==="manager"?"Assign, prioritize and monitor HR work.":"Review assigned work and update your progress.",me.role==="manager"?btn("Assign task","new",{primary:true,icon:"plus"}):"")+
 '<section class="panel"><div class="panel-head"><div><h2>All assignments</h2><p id="task-count">'+filtered().length+' of '+tasks.length+' tasks</p></div>'+btn("Export CSV","export-tasks",{small:true,icon:"download"})+'</div><div class="toolbar"><input id="search" class="field-control search" type="search" placeholder="Search tasks or team members…" value="'+E(filter.q)+'" aria-label="Search tasks"><select id="status-filter" class="field-control" aria-label="Filter by status">'+opt("","All statuses",filter.status)+keys.map(k=>opt(k,statusInfo[k].label,filter.status)).join("")+'</select><select id="assignee-filter" class="field-control" aria-label="Filter by assignee">'+opt("","All assignees",filter.assignee)+options(assignees(),filter.assignee)+'</select><select id="priority-filter" class="field-control" aria-label="Filter by priority">'+opt("","All priorities",filter.priority)+["high","medium","low"].map(k=>opt(k,k[0].toUpperCase()+k.slice(1),filter.priority)).join("")+'</select>'+btn("Clear","clear",{small:true})+'</div><div id="tasks-table">'+taskTable(filtered())+'</div></section>'}
function updateTable(){const table=$("#tasks-table");if(table){table.innerHTML=taskTable(filtered());$("#task-count").textContent=filtered().length+" of "+tasks.length+" tasks"}}
function calendarView(){
 const start=new Date(month);start.setDate(1);const first=(start.getDay()+6)%7;start.setDate(1-first);
 const list=tasks.filter(t=>!calAssignee||t.assignee_id===calAssignee);
 let grid="";
 for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);const key=iso(d),events=list.filter(t=>t.due_date===key);
 grid+='<button class="day '+(d.getMonth()!==month.getMonth()?"off ":"")+(key===today()?"today ":"")+(key===selected?"selected":"")+'" data-action="day" data-id="'+key+'" aria-label="'+E(fmt(key)+", "+events.length+" tasks due")+'"><span class="daynum">'+d.getDate()+'</span>'+events.slice(0,3).map(t=>'<span class="event tone-'+t.status+'">'+E(t.title)+'</span>').join("")+(events.length>3?'<span class="more">+'+(events.length-3)+' more</span>':"")+'</button>'}
 const agenda=list.filter(t=>t.due_date===selected);
 return heading("Task calendar","See task deadlines across the team and plan your workload.",me.role==="manager"?btn("Assign task","new",{icon:"plus",primary:true}):"")+'<div class="calendar-layout"><section class="panel"><div class="panel-head"><div class="calendar-month"><h2>'+E(month.toLocaleDateString("en-IN",{month:"long",year:"numeric"}))+'</h2><div class="calendar-controls">'+btn("","prev",{icon:"left",cls:"icon",small:true})+btn("Today","today",{small:true})+btn("","next",{icon:"right",cls:"icon",small:true})+'</div></div><select class="field-control" id="cal-assignee" aria-label="Calendar assignee">'+opt("","All assignees",calAssignee)+options(assignees(),calAssignee)+'</select></div><div class="calendar-week">'+["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>"<div>"+d+"</div>").join("")+'</div><div class="calendar-grid">'+grid+'</div></section><section class="panel agenda"><p class="eyebrow">Daily agenda</p><h2>'+E(fmt(selected,{weekday:"long",day:"numeric",month:"long"}))+'</h2><p class="sub">'+agenda.length+' tasks due</p>'+agenda.map(t=>'<button class="agenda-item" data-action="edit" data-id="'+E(t.id)+'"><b>'+E(t.title)+'</b><small>'+E(person(t.assignee_id).name)+'</small><div style="margin-top:7px">'+statusPill(t.status)+'</div></button>').join("")+(agenda.length?"":empty("No deadlines","Select another date."))+(me.role==="manager"?'<div style="margin-top:15px">'+btn("Add task on this date","new-date",{icon:"plus",small:true})+'</div>':"")+'</section></div>';
}
function teamView(){const list=me.role==="manager"?reports():[me];return heading(me.role==="manager"?"HR team":"My profile",me.role==="manager"?"Your reporting team and their individual workload.":"Your account and assignment summary.",!online&&me.role==="manager"?btn("Add demo reportee","add-member",{icon:"plus",primary:true}):"")+'<div class="team-grid">'+list.map(p=>{const s=stats(tasks.filter(t=>t.assignee_id===p.id));return '<section class="panel team-card"><div style="display:flex;justify-content:space-between;align-items:center">'+avatar(p)+'<span class="member-role">Reportee</span></div><h3>'+E(p.name)+'</h3><p class="sub">'+E(p.title)+'</p><div class="line"></div><div class="stats"><div><span class="sub">Assigned</span><b>'+s.total+'</b></div><div><span class="sub">Completed</span><b>'+s.completed+'</b></div><div><span class="sub">Open</span><b>'+(s.total-s.completed)+'</b></div></div><div class="progress-bar"><span style="background:#45a16b;width:'+s.pct+'%"></span></div><p class="small-note">'+s.pct+'% completed</p>'+btn("View tasks","member-tasks",{small:true,data:p.id,icon:"arrow"})+'</section>'}).join("")+'</div>'+(list.length?"":empty("No reportees","Your administrator can set up the reporting structure."))}
function openModal(html){modal.innerHTML='<div class="modal-inner">'+html+'</div>';if(!modal.open)modal.showModal()}
function modalHead(title){return '<div class="modal-head"><h2 id="modal-title">'+E(title)+'</h2>'+btn("","close",{icon:"close",cls:"icon",small:true})+'</div>'}
const field=(label,html,full=false)=>'<label class="field '+(full?"full":"")+'">'+E(label)+html+'</label>';
const input=(name,type,value,req=false,extra="")=>'<input class="field-control" name="'+name+'" type="'+type+'" value="'+E(value)+'" '+(req?"required":"")+' '+extra+'>';
const select=(name,content)=>'<select class="field-control" name="'+name+'" required>'+content+'</select>';
function taskModal(task,date){
 const manager=me.role==="manager";
 if(!task&&!manager)return;
 const t=task||{title:"",description:"",assignee_id:reports()[0]?.id||me.id,status:"notyet",priority:"medium",start_date:today(),due_date:date||today()};
 openModal(modalHead(task?(manager?"Edit task":"Update task"):"Assign a new task")+'<form id="task-form" data-id="'+E(task?.id||"")+'">'+(manager?'<div class="form-grid">'+field("Task title",input("title","text",t.title,true,'maxlength="150" placeholder="e.g. Complete monthly HR MIS"'),true)+field("Assigned to",select("assignee_id",options(assignees(),t.assignee_id)),true)+field("Status",select("status",keys.map(k=>opt(k,statusInfo[k].label,t.status)).join("")))+field("Priority",select("priority",["low","medium","high"].map(k=>opt(k,k[0].toUpperCase()+k.slice(1),t.priority)).join("")))+field("Start date",input("start_date","date",t.start_date,true))+field("Due date",input("due_date","date",t.due_date,true))+field("Description / instructions",'<textarea class="field-control" name="description" maxlength="4000" placeholder="Add details, expected output or instructions">'+E(t.description)+'</textarea>',true)+'</div>':'<h3>'+E(t.title)+'</h3><p class="small-note">Priority: '+E(t.priority)+' · Due: '+E(fmt(t.due_date))+'</p><p class="modal-detail">'+E(t.description||"No additional instructions.")+'</p>'+field("Update status",select("status",keys.map(k=>opt(k,statusInfo[k].label,t.status)).join(""))))+'<div class="error" id="form-error"></div><div class="modal-actions">'+(task&&manager?btn("Delete task","delete",{cls:"danger",data:task.id}):"")+btn("Cancel","close")+'<button class="btn primary" type="submit">'+(task?"Save changes":"Assign task")+'</button></div></form>');
}
function renderLogin(error=""){app.innerHTML='<div class="login-wrap"><section class="panel login-card"><div class="brand"><div class="mark">K</div><div><strong>KALPA</strong><small>HR Workboard</small></div></div><h1>Welcome back</h1><p class="sub">Sign in with your authorized HR team account.</p><form id="login-form"><div class="form-grid">'+field("Email",input("email","email","",true,'autocomplete="username"'),true)+field("Password",input("password","password","",true,'autocomplete="current-password"'),true)+'</div><div id="login-error" class="error">'+E(error)+'</div><div class="modal-actions"><button class="btn primary" type="submit">Sign in '+I("arrow")+'</button></div></form></section></div>'}
async function saveTask(form){
 const id=form.dataset.id,old=tasks.find(t=>t.id===id),fd=Object.fromEntries(new FormData(form));
 let data=me.role==="manager"?{title:fd.title.trim(),description:fd.description.trim(),assignee_id:fd.assignee_id,status:fd.status,priority:fd.priority,start_date:fd.start_date,due_date:fd.due_date}:{status:fd.status};
 if(me.role==="manager"&&(!data.title||data.due_date<data.start_date))throw new Error("Provide a title and ensure the due date is on or after the start date.");
 if(!old&&id)throw new Error("This task no longer exists.");
 if(online){
  if(id){const changed=await request("/rest/v1/tasks?id=eq."+encodeURIComponent(id),{method:"PATCH",body:data,prefer:"return=representation"});if(!changed?.length)throw new Error("Task not found or access changed. Refresh your workspace.");}
  else await request("/rest/v1/tasks",{method:"POST",body:{...data,created_by:me.id},prefer:"return=representation"});
 }else{
  if(id)demo.tasks=demo.tasks.map(t=>t.id===id?{...t,...data}:t);
  else demo.tasks.unshift({...data,id:uid(),created_by:me.id,created_at:new Date().toISOString()});
  persist();
 }
 await load();modal.close();render();notify(id?"Task updated.":"Task assigned successfully.");
}
function csvCell(v){let str=String(v??"");if(/^[\s]*[=+\-@]/.test(str))str="'"+str;return '"'+str.replace(/"/g,'""')+'"'}
function downloadCSV(rows,name){const blob=new Blob(["\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8;"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function exportReport(){const list=me.role==="manager"?reports():[me];downloadCSV([["Reportee","Designation","Total tasks","Completed","In progress","Ongoing","Not yet started","Completion %"],...list.map(p=>{const s=stats(tasks.filter(t=>t.assignee_id===p.id));return [p.name,p.title,s.total,s.completed,s.progress,s.ongoing,s.notyet,s.pct+"%"]})],"HR-team-status-"+today()+".csv")}
function exportTasks(){downloadCSV([["Task","Assigned to","Status","Priority","Start date","Due date","Description"],...filtered().map(t=>[t.title,person(t.assignee_id).name,statusInfo[t.status].label,t.priority,t.start_date,t.due_date,t.description])],"HR-assignments-"+today()+".csv")}
async function switchRole(id){demo.active=id;persist();filter={q:"",status:"",assignee:"",priority:""};calAssignee="";view="dashboard";await load();if(modal.open)modal.close();render()}
function showSwitch(){openModal(modalHead("Switch demo user")+'<p class="small-note">Try the manager or reportee experience using sample accounts. This is not production authentication.</p><form id="switch-form">'+field("Demo user",select("user",options(demo.members,me.id)),true)+'<div class="modal-actions"><button class="btn primary" type="submit">Switch</button></div></form>')}
function addMember(){openModal(modalHead("Add demo reportee")+'<form id="member-form"><div class="form-grid">'+field("Name",input("name","text","",true,'maxlength="100"'),true)+field("Designation",input("title","text","",true,'maxlength="100"'),true)+'</div><div id="form-error" class="error"></div><div class="modal-actions">'+btn("Cancel","close")+'<button type="submit" class="btn primary">Add reportee</button></div></form>')}
function clearFilters(){filter={q:"",status:"",assignee:"",priority:""}}
document.addEventListener("click",async e=>{
 const el=e.target.closest("[data-action],[data-nav]");if(!el)return;
 if(el.dataset.nav){nav(el.dataset.nav);return}
 const action=el.dataset.action,id=el.dataset.id;
 try{
 switch(action){
 case "new":taskModal();break;case "new-date":taskModal(null,selected);break;
 case "edit":{const task=tasks.find(t=>t.id===id);if(task)taskModal(task);break}
 case "close":modal.close();break;case "switch":showSwitch();break;
 case "add-member":if(!online&&me.role==="manager")addMember();break;
 case "refresh":await load();render();notify("Workspace refreshed.");break;
 case "logout":if(online&&session){try{await request("/auth/v1/logout",{method:"POST",retry:false})}catch{}}setSession(null);me=null;members=[];tasks=[];clearFilters();view="dashboard";renderLogin();break;
 case "metric":clearFilters();filter.status=id==="all"?"":id;nav("tasks");break;
 case "all-tasks":clearFilters();nav("tasks");break;
 case "member-tasks":clearFilters();filter.assignee=id;nav("tasks");break;
 case "go-calendar":nav("calendar");break;
 case "clear":clearFilters();render();break;
 case "export-report":exportReport();notify("Report exported.");break;
 case "export-tasks":exportTasks();notify("Tasks exported.");break;
 case "prev":month=new Date(month.getFullYear(),month.getMonth()-1,1);selected=iso(month);render();break;
 case "next":month=new Date(month.getFullYear(),month.getMonth()+1,1);selected=iso(month);render();break;
 case "today":selected=today();month=parse(selected);month.setDate(1);render();break;
 case "day":selected=id;if(parse(id).getMonth()!==month.getMonth()){month=parse(id);month.setDate(1)}render();break;
 case "delete":{if(me.role!=="manager"||!confirm("Delete this task permanently?"))break;if(online){const deleted=await request("/rest/v1/tasks?id=eq."+encodeURIComponent(id),{method:"DELETE",prefer:"return=representation"});if(!deleted?.length)throw new Error("Task not found or access changed.")}else{demo.tasks=demo.tasks.filter(t=>t.id!==id);persist()}await load();modal.close();render();notify("Task deleted.");break}
 }
 }catch(err){notify(err.message)}
});
document.addEventListener("change",e=>{
 const target=e.target;const map={"status-filter":"status","assignee-filter":"assignee","priority-filter":"priority"};
 if(map[target.id]){filter[map[target.id]]=target.value;updateTable()}
 if(target.id==="cal-assignee"){calAssignee=target.value;render()}
 if(target.id==="role-switch")switchRole(target.value);
});
document.addEventListener("input",e=>{if(e.target.id==="search"){filter.q=e.target.value;updateTable()}});
document.addEventListener("submit",async e=>{
 const f=e.target;if(!["task-form","login-form","member-form","switch-form"].includes(f.id))return;e.preventDefault();if(busy)return;
 busy=true;const button=f.querySelector('[type="submit"]');button.disabled=true;
 try{
 if(f.id==="task-form")await saveTask(f);
 if(f.id==="switch-form")await switchRole(new FormData(f).get("user"));
 if(f.id==="member-form"){const fd=Object.fromEntries(new FormData(f));if(!fd.name.trim()||!fd.title.trim())throw new Error("Enter a name and designation.");demo.members.push({id:uid(),name:fd.name.trim(),title:fd.title.trim(),role:"employee",manager_id:me.id});persist();await load();modal.close();render();notify("Reportee added.")}
 if(f.id==="login-form"){const fd=Object.fromEntries(new FormData(f));const s=await request("/auth/v1/token?grant_type=password",{method:"POST",body:fd,auth:false});setSession(s);await load();render();}
 }catch(err){if(f.id==="login-form"){setSession(null);me=null}const errEl=$("#form-error")||$("#login-error");if(errEl)errEl.textContent=err.message;else notify(err.message)}
 finally{busy=false;button.disabled=false}
});
async function init(){if(online&&!session){renderLogin();return}try{await load();render()}catch(err){if(online){setSession(null);me=null;renderLogin(err.message)}else{app.textContent="Could not load local demo. Please enable browser local storage."}}}
init();
})();
