'use strict';
const $ = id => document.getElementById(id);
const STORAGE_USERS='studybuddy_users_v1', STORAGE_SESSION='studybuddy_session_v1', STORAGE_REMEMBERED_EMAIL='studybuddy_remembered_email_v1';
let currentUser=null, tasks=[], plans=[], goals=[], timerSeconds=25*60, timerInterval=null;
function readUsers(){try{return JSON.parse(localStorage.getItem(STORAGE_USERS)||'{}')}catch(e){return {}}}
function saveUsers(users){localStorage.setItem(STORAGE_USERS,JSON.stringify(users))}
function showPage(id){document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));$(id).classList.add('active')}
function showAuthPage(which){showPage(which==='signup'?'signupPage':'loginPage');$('loginError').textContent='';$('signupError').textContent=''}
function safeName(s){return String(s||'Student').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function enterApp(user){
 currentUser=user; tasks=Array.isArray(user.tasks)?user.tasks:[];plans=Array.isArray(user.plans)?user.plans:[];goals=Array.isArray(user.goals)?user.goals:[];
 localStorage.setItem(STORAGE_SESSION,JSON.stringify({email:user.email}));
 $('userName').textContent=user.name;$('profileName').textContent=user.name;$('profileEmail').textContent=user.email;
 $('profileNameInput').value=user.name;$('profileCourse').value=user.course||'';$('profileYear').value=user.year||'';renderProfileAvatar();
 showPage('dashboardPage');switchTab('home');renderAll();
}
function persistUser(){if(!currentUser)return;const users=readUsers();users[currentUser.email]=currentUser;saveUsers(users)}
function renderProfileAvatar(){const img=$('profileAvatarImage');if(currentUser&&currentUser.avatar){img.src=currentUser.avatar;img.hidden=false;$('profileAvatar').classList.add('has-photo')}else{img.removeAttribute('src');img.hidden=true;$('profileAvatar').classList.remove('has-photo');$('profileAvatar').childNodes[0].textContent=(currentUser?.name?.trim()?.[0]||'S').toUpperCase()}}
$('avatarUpload').addEventListener('change',e=>{const file=e.target.files&&e.target.files[0];if(!file)return;if(!file.type.startsWith('image/')){alert('Please choose an image file.');e.target.value='';return}if(file.size>2*1024*1024){alert('Please choose an image smaller than 2 MB.');e.target.value='';return}const reader=new FileReader();reader.onload=()=>{if(!currentUser)return;currentUser.avatar=reader.result;persistUser();renderProfileAvatar()};reader.readAsDataURL(file)});
function removeProfilePicture(){if(!currentUser)return;delete currentUser.avatar;persistUser();renderProfileAvatar();$('avatarUpload').value=''}
function toggleNightMode(){const on=document.body.dataset.theme!=='night';document.body.dataset.theme=on?'night':'day';localStorage.setItem('studybuddy_theme',on?'night':'day');const btn=$('themeToggle');btn.innerHTML=on?'☀ &nbsp; Day mode':'☾ &nbsp; Night mode';btn.setAttribute('aria-pressed',String(on))}
(function restoreTheme(){if(localStorage.getItem('studybuddy_theme')==='night'){document.body.dataset.theme='night';const btn=$('themeToggle');if(btn){btn.innerHTML='☀ &nbsp; Day mode';btn.setAttribute('aria-pressed','true')}}})();
$('loginForm').addEventListener('submit',e=>{
 e.preventDefault();const email=$('loginEmail').value.trim().toLowerCase(),password=$('loginPassword').value;
 const user=readUsers()[email];if(!user||user.password!==password){$('loginError').textContent='Incorrect email or password. Please try again, or use Quick Demo.';return}
 if($('rememberEmail').checked)localStorage.setItem(STORAGE_REMEMBERED_EMAIL,email);else localStorage.removeItem(STORAGE_REMEMBERED_EMAIL);
 $('loginError').textContent='';enterApp(user);
});
(function restoreRememberedEmail(){const saved=localStorage.getItem(STORAGE_REMEMBERED_EMAIL);if(saved){$('loginEmail').value=saved;$('rememberEmail').checked=true}})();
$('signupForm').addEventListener('submit',e=>{
 e.preventDefault();const name=$('signupName').value.trim(),email=$('signupEmail').value.trim().toLowerCase(),password=$('signupPassword').value,confirm=$('signupConfirm').value;
 if(password.length<6){$('signupError').textContent='Password must be at least 6 characters.';return}
 if(password!==confirm){$('signupError').textContent='Passwords do not match.';return}
 const users=readUsers();if(users[email]){$('signupError').textContent='An account with this email already exists. Please log in.';return}
 const user={name,email,password,tasks:[],plans:[],goals:[],course:'',year:''};users[email]=user;saveUsers(users);enterApp(user);
});
function demoLogin(){const email='demo@studybuddy.local';const users=readUsers();let user=users[email];if(!user){user={name:'Demo Student',email,tasks:[
{id:1,title:'Complete Mathematics exercises',due:'',done:false},{id:2,title:'Review Purposive Communication',due:'',done:false},{id:3,title:'Submit office administration activity',due:'',done:true}],plans:[],goals:[{id:101,title:'Review three subjects',target:'',progress:35}],course:'',year:'',demo:true};users[email]=user;saveUsers(users)}enterApp(user)}
function logout(){if(timerInterval){clearInterval(timerInterval);timerInterval=null}localStorage.removeItem(STORAGE_SESSION);currentUser=null;showPage('loginPage')}
function switchTab(tab){document.querySelectorAll('.tab-content').forEach(x=>x.classList.remove('active'));$('tab-'+tab).classList.add('active');document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));if(tab==='home'||tab==='tasks')renderTasks();if(tab==='planner')renderPlans();if(tab==='goals')renderGoals();if(tab==='home')renderHomeSchedule()}
function renderAll(){renderTasks();renderPlans();renderGoals();renderHomeSchedule()}
function persistData(){if(currentUser){currentUser.tasks=tasks;currentUser.plans=plans;currentUser.goals=goals;persistUser()}}
function renderTasks(){
 const pending=tasks.filter(t=>!t.done).length,done=tasks.length-pending;
 $('pendingTotal').textContent=pending;$('completedTotal').textContent=done;
 const filter=$('taskFilter')?.value||'all';const shown=tasks.filter(t=>filter==='all'||(filter==='done'?t.done:!t.done));
 const make=t=>`<div class="task-item"><div><strong>${safeName(t.title)}</strong><small>${t.due?'Due: '+safeName(t.due):'No due date'} · ${t.done?'Completed':'Pending'} · Priority: ${safeName(t.priority||'Medium')}</small></div><div class="task-actions"><button class="small-btn" onclick="toggleTask(${t.id})">${t.done?'Undo':'Complete'}</button><button class="small-btn" onclick="editTask(${t.id})">Edit</button><button class="small-btn danger" onclick="deleteTask(${t.id})" aria-label="Delete task"><span class="ui-icon" aria-hidden="true">×</span></button></div></div>`;
 $('taskList').innerHTML=shown.length?shown.map(make).join(''):'<p class="empty-msg">No tasks here yet. Add a task above to get started.</p>';
 const upcoming=tasks.filter(t=>!t.done).slice(0,4);$('homeTasks').innerHTML=upcoming.length?upcoming.map(t=>`<div class="task-item"><div><strong>${safeName(t.title)}</strong><small>${t.due?'Due: '+safeName(t.due):'No due date'} · ${safeName(t.priority||'Medium')} priority</small></div><span class="badge">Pending</span></div>`).join(''):'<p class="empty-msg">You’re all caught up! Add new tasks in My Tasks.</p>';
}
$('taskForm').addEventListener('submit',e=>{e.preventDefault();tasks.push({id:Date.now(),title:$('taskTitle').value.trim(),due:$('taskDue').value,priority:$('taskPriority').value,done:false});persistData();$('taskForm').reset();renderTasks()});
function toggleTask(id){tasks=tasks.map(t=>t.id===id?{...t,done:!t.done}:t);persistData();renderTasks()}
function deleteTask(id){tasks=tasks.filter(t=>t.id!==id);persistData();renderTasks()}
function editTask(id){const t=tasks.find(x=>x.id===id);if(!t)return;const title=prompt('Task name:',t.title);if(title===null)return;const due=prompt('Due date (YYYY-MM-DD):',t.due||'');if(due===null)return;const priority=prompt('Priority (Low, Medium, High):',t.priority||'Medium');if(priority===null)return;t.title=title.trim()||t.title;t.due=due;t.priority=['Low','Medium','High'].includes(priority)?priority:t.priority;persistData();renderTasks()}
$('plannerForm').addEventListener('submit',e=>{e.preventDefault();plans.push({id:Date.now(),title:$('planTitle').value.trim(),day:$('planDay').value,time:$('planTime').value,endTime:$('planEndTime').value,room:$('planRoom').value.trim()});persistData();$('plannerForm').reset();renderPlans();renderHomeSchedule()});
function renderPlans(){const order=['Monday','Tuesday','Wednesday','Thursday','Friday'];plans.sort((a,b)=>order.indexOf(a.day||'Monday')-order.indexOf(b.day||'Monday')||a.time.localeCompare(b.time));$('plannerList').innerHTML=plans.length?plans.map(p=>`<div class="schedule-item"><span class="schedule-time">${safeName(p.time)}${p.endTime?'–'+safeName(p.endTime):''}</span><div style="flex:1"><strong>${safeName(p.title)}</strong><small style="display:block;color:#64748b">${safeName(p.day||p.date||'Day not set')}${p.room?' · '+safeName(p.room):''}</small></div><button class="small-btn" onclick="editPlan(${p.id})">Edit</button><button class="small-btn danger" onclick="deletePlan(${p.id})" aria-label="Delete class">×</button></div>`).join(''):'<p class="empty-msg">No classes scheduled yet.</p>'}
function editPlan(id){const p=plans.find(x=>x.id===id);if(!p)return;const title=prompt('Subject / activity:',p.title);if(title===null)return;const time=prompt('Start time (HH:MM):',p.time);if(time===null)return;const end=prompt('End time (HH:MM):',p.endTime||'');if(end===null)return;const day=prompt('Day (Monday–Friday):',p.day||'Monday');if(day===null)return;p.title=title.trim()||p.title;p.time=time;p.endTime=end;p.day=day;persistData();renderPlans();renderHomeSchedule()}
function renderHomeSchedule(){const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];const today=days[new Date().getDay()];const todays=plans.filter(p=>p.day===today||p.date===new Date().toISOString().slice(0,10)).sort((a,b)=>a.time.localeCompare(b.time));$('todayClasses').textContent=todays.length;$('todaySchedule').innerHTML=todays.length?todays.map(p=>`<div class="schedule-item"><span class="schedule-time">${safeName(p.time)}${p.endTime?'–'+safeName(p.endTime):''}</span><div><strong>${safeName(p.title)}</strong>${p.room?`<small style="display:block;color:#64748b">${safeName(p.room)}</small>`:''}</div></div>`).join(''):'<p class="empty-msg">No classes scheduled for today. Add one in your Planner.</p>';$('goalTotal').textContent=goals.length}
function deletePlan(id){plans=plans.filter(p=>p.id!==id);persistData();renderPlans();renderHomeSchedule()}

$('goalForm').addEventListener('submit',e=>{e.preventDefault();goals.push({id:Date.now(),title:$('goalTitle').value.trim(),target:$('goalDate').value,progress:0});persistData();$('goalForm').reset();renderGoals()});
function renderGoals(){$('goalTotal').textContent=goals.length;$('goalList').innerHTML=goals.length?goals.map(g=>`<div class="goal-item"><div class="goal-top"><strong>${safeName(g.title)}</strong><span class="badge">${Math.max(0,Math.min(100,Number(g.progress)||0))}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${Math.max(0,Math.min(100,Number(g.progress)||0))}%"></div></div><div class="goal-meta"><span>Target: ${g.target?safeName(g.target):'No target date'}</span><span>${Number(g.progress)>=100?'Completed':'In progress'}</span></div><div class="goal-controls"><label for="progress-${g.id}" class="muted">Progress %</label><input id="progress-${g.id}" type="number" min="0" max="100" value="${Math.max(0,Math.min(100,Number(g.progress)||0))}"><button class="small-btn" onclick="updateGoal(${g.id})">Update</button><button class="small-btn danger" onclick="deleteGoal(${g.id})">Delete</button></div></div>`).join(''):'<p class="empty-msg">No study goals yet. Create your first goal above.</p>'}
function updateGoal(id){const value=Math.max(0,Math.min(100,Number($('progress-'+id).value)||0));goals=goals.map(g=>g.id===id?{...g,progress:value}:g);persistData();renderGoals()}
function deleteGoal(id){goals=goals.filter(g=>g.id!==id);persistData();renderGoals()}

$('profileForm').addEventListener('submit',e=>{e.preventDefault();const name=$('profileNameInput').value.trim();if(!name)return;currentUser.name=name;currentUser.course=$('profileCourse').value.trim();currentUser.year=$('profileYear').value.trim();$('userName').textContent=name;$('profileName').textContent=name;if(!currentUser.avatar)renderProfileAvatar();persistUser();alert('Profile updated successfully.')});
function updateTimerDisplay(){$('timerDisplay').textContent=String(Math.floor(timerSeconds/60)).padStart(2,'0')+':'+String(timerSeconds%60).padStart(2,'0')}
function setTimerMode(minutes,label){pauseTimer();timerSeconds=minutes*60;$('timerMode').textContent=label+' session';updateTimerDisplay()}
function startTimer(){if(timerInterval)return;timerInterval=setInterval(()=>{if(timerSeconds>0){timerSeconds--;updateTimerDisplay()}else{pauseTimer();alert('Session complete! Great work.') }},1000)}
function pauseTimer(){if(timerInterval){clearInterval(timerInterval);timerInterval=null}}
function resetTimer(){pauseTimer();timerSeconds=25*60;$('timerMode').textContent='Focus session';updateTimerDisplay()}
(function restoreSession(){try{const session=JSON.parse(localStorage.getItem(STORAGE_SESSION)||'null');if(session?.email){const user=readUsers()[session.email];if(user)enterApp(user);else localStorage.removeItem(STORAGE_SESSION)}}catch(e){localStorage.removeItem(STORAGE_SESSION)}})();

/* Local, rule-based study coach; no external API or tracking. */
(()=>{
 const root=document.createElement('aside');root.className='coach-widget';root.hidden=true;
 root.innerHTML=`<button class="coach-launch" aria-expanded="false">💬 Study Coach</button><div class="coach-panel" hidden><div class="coach-head"><strong>Study Coach</strong><button class="coach-close" aria-label="Close coach">×</button></div><div class="coach-log" role="log" aria-live="polite"></div><label class="coach-setting"><input type="checkbox" checked> Playful roasts</label><label class="coach-setting"><input type="checkbox" checked> Idle reminders</label><form class="coach-form"><input aria-label="Message study coach" placeholder="Tell me how studying is going…" required maxlength="300"><button type="submit">Send</button></form></div>`;
 document.body.append(root);const q=s=>root.querySelector(s), panel=q('.coach-panel'), launch=q('.coach-launch'), log=q('.coach-log'), checks=root.querySelectorAll('input[type=checkbox]');
 let last=Date.now(), reminded=false, previousUser=null;
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 function say(s,who='Coach'){const p=document.createElement('p');p.className=who==='You'?'coach-you':'coach-message';p.textContent=who+': '+s;log.append(p);while(log.children.length>40)log.firstChild.remove();log.scrollTop=log.scrollHeight;}
 function open(on){panel.hidden=!on;launch.setAttribute('aria-expanded',String(on));}
 function nudge(){return checks[0].checked?pick(['Your assignments are not going to finish themselves, bestie. Pick one and give it five minutes.','Are we studying or just admiring the dashboard? One small task. Go!','The procrastination arc has had enough screen time. Try five minutes of focus.']):'Try one small task for five minutes. Every bit of practice helps.';}
 launch.onclick=()=>open(panel.hidden);q('.coach-close').onclick=()=>open(false);
 q('.coach-form').onsubmit=e=>{e.preventDefault();const input=q('.coach-form input'),s=input.value.trim();if(!s)return;say(s,'You');input.value='';const t=s.toLowerCase();if(/procrastinat|lazy|scroll|later|avoid|distract/.test(t))say(nudge());else if(/stress|tired|sad|overwhelm|burnout|anxious/.test(t))say('Rest is productive too. Take a short break, then choose one manageable step.');else if(/why|benefit|goodness|motivat/.test(t))say('Studying builds knowledge, confidence and future opportunities. Active recall and spaced practice help you remember more. Start small.');else if(/done|finish|complete/.test(t))say('Character development unlocked! Celebrate your effort and take a well-earned break.');else if(/plan|task|start|focus/.test(t)){const pending=tasks.filter(x=>!x.done);say(pending.length?`You have ${pending.length} pending task(s). Try ${pending[0].title} for five minutes, then use the focus timer.`:'Choose one topic, set a small goal, and try a 25-minute focus session.');}else say('Tell me whether you need motivation, a study plan, help with procrastination, or a break.');};
 for(const event of ['pointerdown','keydown','touchstart'])document.addEventListener(event,()=>{last=Date.now();reminded=false;},{passive:true});
 setInterval(()=>{const active=!!currentUser&&document.getElementById('dashboardPage').classList.contains('active');root.hidden=!active;if(!active){previousUser=null;open(false);return;}if(previousUser!==currentUser.email){previousUser=currentUser.email;log.replaceChildren();last=Date.now();reminded=false;say('Ready to study? Ask me for motivation or a plan. I can be a little sarcastic, but I am on your side.');}if(checks[1].checked&&!reminded&&!document.hidden&&!timerInterval&&Date.now()-last>=180000&&tasks.some(x=>!x.done)){reminded=true;say(nudge());open(true);}},1000);
 const originalToggle=toggleTask;toggleTask=function(id){const before=tasks.find(t=>t.id===id);originalToggle(id);if(before&&!before.done){say('Look at you being productive! One step closer to your goals.');}};
 const originalPause=pauseTimer;pauseTimer=function(){const was=!!timerInterval;originalPause();if(was&&timerSeconds>0&&currentUser)say(checks[0].checked?'A plot twist in your academic comeback! Take a break if needed, then resume when ready.':'Take a break if needed, then resume when ready.');};
})();
