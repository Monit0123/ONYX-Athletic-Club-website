// Each tab has its own, resettable club. No connection to a remote account.
const previewStore = (() => {
  const prefix='onyx-tour-v1:';
  let area;
  try {area=window.sessionStorage;area.setItem(prefix+'ok','1');}
  catch {const data={};area={getItem:k=>data[k],setItem:(k,v)=>data[k]=v,removeItem:k=>delete data[k]};}
  return {getItem:k=>area.getItem(prefix+k),setItem:(k,v)=>area.setItem(prefix+k,v),
    removeItem:k=>area.removeItem(prefix+k),clear:()=>Object.keys(area).filter(k=>k.startsWith(prefix)).forEach(k=>area.removeItem(k))};
})();
const tour = (() => {
  const table=(k,fallback=[])=>JSON.parse(previewStore.getItem(k)||'null')??fallback;
  const put=(k,v)=>previewStore.setItem(k,JSON.stringify(v));
  const date=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString()};
  const day=n=>new Date(date(n)).toLocaleDateString('en-CA');
  const member='riya@example.invalid',trainer='nadia@example.invalid',admin='owner@example.invalid';
  const paths={member:'profile.html',trainer:'trainers.html',admin:'admin.html'};
  const presets={member,trainer,admin};
  const account=(name,email,role,ago=0)=>({name,email,role,supabaseRole:role,supabaseId:'preview-'+email.split('@')[0],supabaseToken:'preview-'+email,createdAt:date(-ago)});
  const activate=(u,plan,start=0,renew=false)=>{
    const months={'Monthly':1,'3 months':3,'6 months':6,'12 months':12}[plan]||1;
    // Extend in club time and clamp month ends, including February.
    const carry=renew && u.membershipStatus==='active' && Date.parse(u.expiresAt)>Date.now();
    const end=new Date(Date.parse(carry?u.expiresAt:date(start))+19800000);
    const d=end.getUTCDate();
    end.setUTCMonth(end.getUTCMonth()+months+1,0);
    end.setUTCDate(Math.min(d,end.getUTCDate()));
    end.setTime(end.getTime()-19800000);
    Object.assign(u,{plan,activatedAt:carry?u.activatedAt:date(start),expiresAt:end.toISOString(),membershipStatus:'active',pendingPayment:null});
  };
  const seed=()=>{
    if (previewStore.getItem('onyx-users')) return;
    const users={};
    const names=['Riya Kapoor','Ishaan Mehta','Rohan Gill','Meera Anand','Aarav Sen','Neha Rao','Kabir Singh','Tara Shah','Rehan Ali','Kavya Nair','Nikhil Sethi','Anya Paul','Aditi Malik','Varun Sharma','Priya Verma','Aditya Joshi','Siya Roy','Isha Khanna','Sahil Batra','Dev Patel','Leena Bose','Veer Sood','Zoya Khan','Karan Das'];
    const coaches=[trainer,'marcus@example.invalid','sasha@example.invalid','leo@example.invalid'];
    users[admin]=account('Aman Bedi',admin,'admin',380);
    coaches.forEach((email,i)=>{
      const availability=Object.fromEntries([1,2,3,4,5,6].map(n=>[n,['07:00','09:00','11:00','16:00','18:00']]));
      users[email]={...account(['Nadia Cole','Marcus Reed','Sasha Hart','Leo Morris'][i],email,'trainer',180),availability};
    });
    names.forEach((name,i)=>{
      const email=i?'member'+i+'@example.invalid':member;
      const coach=coaches[i%4],age=i<17?90+i*3:25-(i-17)*3;
      const u=users[email]={...account(name,email,'member',age),assignedCoach:coach};
      const plan=['3 months','Monthly','6 months','12 months'][i%4];
      if(i<22) activate(u,plan,i===1?-27:i===5?-25:-Math.min(age,(i%11)+2));
      const visits=Array.from({length:Math.min(Math.floor(age/2),7+i%8)},(_,j)=>({at:date(-(j*2+(i===0?1:(i*3+Math.floor(i/4))%4))),method:'desk'})).reverse();
      visits.forEach((v,j)=>{
        if(visitDay(v.at)===visitDay()){
          v.at=new Date(Math.max(Date.now()-((i*11)%60)*60000,Date.parse(visitDay()+'T00:00:00+05:30'))).toISOString();
        }else{
          v.at=new Date(visitDay(v.at)+'T'+['07:30','17:15','08:00','18:30'][(i+j)%4]+':00+05:30').toISOString();
          v.out=new Date(Date.parse(v.at)+(45+j%4*10)*60000).toISOString();
        }
      });
      const profile={age:27,height:168,weight:64,target:66,sex:'female',goal:'build',days:4,diet:'veg',experience:'intermediate'};
      Object.assign(u,{visits,checkins:visits.map(v=>visitDay(v.at)),checkinCount:0,
        goals:[{id:'squat',title:'Back squat',current:55+i,target:80,unit:'kg'}],sessions:[],threads:{},coachNotes:[],notifs:[]});
      if (i<6 && new Date(date(1+i)).getDay()!==0) u.sessions.push({id:'session'+i,date:day(1+i),time:i===0?'16:00':'09:00',type:'Personal training',coach,status:i===4?'requested':'scheduled'});
      if(!i)Object.assign(u,{profile:{...profile,...generateMemberPlan(profile)},onboarded:true,goalsSeeded:true,mainGoal:{type:'build',start:62,target:66},
        measurements:[{d:day(-28),weight:62},{d:day(-14),weight:63},{d:day(0),weight:64}],
        coachNotes:[{id:'n1',text:'Keep the last two reps controlled. We’ll review your squat on Thursday.',by:'Nadia Cole',shared:true,at:date(-1)}],
        threads:{[trainer]:[{from:'coach',text:'Nice work on your last set. Ready for our next session?',at:date(-1)},{from:'member',text:'Yes! Can we work on squat depth?',at:date(0)}]}});
    });
    put('onyx-users',users);
    put('leads',['Simran Anand','Alex Roy','Vikram Rao','Tanya Lal','Ayaan Sen','Jas Kaur'].map((name,i)=>({id:'lead'+i,name,source:'Website',plan:['Monthly','3 months','Free trial'][i%3],phone:'000000000'+i,status:['lead','lead','contacted','trial','trial','joined'][i],created_at:date(-i)})));
    put('inventory_items',['Protein shake','Training towel','Resistance band','Steel bottle'].map((name,i)=>({id:'item'+i,name,price:[180,350,450,750][i],stock:[32,4,16,8][i],sold:[84,12,7,17][i],threshold:5})));
    put('staff_directory',coaches.map((email,i)=>({id:'coach'+i,name:users[email].name,role:'Trainer',hours:"7 AM – 3 PM",days:[day(-2),day(-1),day(0)],salary:32000+2000*i,phone:''})));
  };
  const choose=role=>{
    const users=readUsers(),email=role==='member'?previewStore.getItem('focus')||member:presets[role];
    previewStore.setItem('onyx-session',users[email]?.role===role?email:presets[role]);
  };
  const jump=role=>{choose(role);location.href=paths[role]+'?v=31ec89afec52'};
  const api=async(url,opts={})=>{
    const uri=new URL(url,'https://example.invalid'),path=uri.pathname,route=path.split('/').pop(),method=opts.method||'GET';
    const input=opts.body?JSON.parse(opts.body):{}, actor=currentUser(), users=readUsers();
    const reply=(data,status=200)=>({ok:status<400,status,json:async()=>data,text:async()=>JSON.stringify(data)});
    if(route==='admin-members'){
      const members=Object.values(users).filter(u=>actor.role!=='trainer'||u.assignedCoach===actor.email).map(u=>({id:u.supabaseId,email:u.email,fullName:u.name,role:u.role,phone:u.phone,createdAt:u.createdAt,plan:u.plan,membershipStartsAt:u.activatedAt,membershipEndsAt:u.expiresAt,membershipStatus:u.membershipStatus,assignedCoachEmail:u.assignedCoach,suspended:u.suspended,appData:u}));
      return reply({members});
    }
    if(route==='admin-member-write'){
      const {email,name,action,plan,role}=input;
      if(action==='create_member'&&users[email])return reply({error:'That sample email is already in use.'},400);
      if(action==='create_member'&&!users[email])users[email]={...account(name,email,'member'),phone:input.phone,assignedCoach:trainer};
      const u=users[email];if(!u)return reply({error:'Choose a member'},400);
      if(action==='delete_member'||action==='set_role'){
        if(Object.values(presets).includes(email))return reply({error:'This account is used for the guided tour. Select another record.'},400);
        if(action==='delete_member')delete users[email];else u.role=u.supabaseRole=role;
      }else if(action==='renew'){
        const end=new Date(Math.max(Date.parse(u.expiresAt)||0,Date.now()));end.setMonth(end.getMonth()+Number(input.months||1));u.expiresAt=end.toISOString();u.plan ||= 'Monthly';u.membershipStatus='active';
      }else if(plan)activate(u,plan.replace(/ membership$/,''));else if(action==='set_plan'){u.plan=null;u.membershipStatus='none';u.expiresAt=null;}
      writeUsers(users);return reply({ok:true});
    }
    if(route==='my_coach_availability'){
      const c=users[actor?.assignedCoach];return reply(c?[{full_name:c.name,availability:c.availability}]:[]);
    }
    if(route==='my_unavailable_slots')return reply([]);
    if(['inventory_items','leads','staff_directory','site_content'].includes(route)){
      let rows=table(route),id=uri.searchParams.get('id')?.slice(3);
      if(method==='POST')rows.unshift({...input,id:String(Date.now()),created_at:date(0)});
      if(method==='PATCH'){
        if(route==='site_content'&&!rows.length)rows=[{id:'1'}];
        rows=rows.map(r=>String(r.id)===id?{...r,...input}:r);
      }
      if(method==='DELETE')rows=rows.filter(r=>String(r.id)!==id);
      if(method!=='GET')put(route,rows);
      return reply(rows);
    }
    return reply({error:'Unavailable in this preview'},400);
  };
  return {seed,choose,jump,api,activate,account,presets,paths,trainer,table,put,date};
})();

/* ===========================================================================
   ONYX — SITE CONFIGURATION
   This is the only block you need to edit when wiring the site to a backend.
   Every integration below degrades safely when left blank.
   =========================================================================== */
const ONYX = {
  // Presentation mode: keeps payment links and business data safe while owners review the prototype.
  DEMO_MODE: true,

  // Where "Request a call back" leads are POSTed as JSON:
  // { name, phone, source, at }.  Leave '' to use the WhatsApp/email handoff.
  CONTACT_ENDPOINT: '',

  // Supabase public browser config. RLS protects the tables; never put a service-role key here.
  SUPABASE_URL: 'https://demo.invalid',
  SUPABASE_KEY: 'sample',

  // Real signup/login API. Leave '' to keep browser-local demo accounts.
  AUTH_ENDPOINT: '',

  // Server route that verifies a Razorpay payment against the Payments API and
  // returns { active: true, plan: '...' }. ** Until this is deployed, no
  // membership is ever activated in the browser ** — see beginPaymentFlow()
  // and supabase/functions/verify-payment/index.ts (deploy steps: SUPABASE_SETUP.md).
  MEMBERSHIP_VERIFY_ENDPOINT: 'https://demo.invalid/functions/v1/verify-payment',

  // Fallback contact channels used when CONTACT_ENDPOINT is blank.
  WHATSAPP: '+91 00000 00000',
  PHONE: '+91 00000 00000',
  EMAIL: 'hello@onyx.example'
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scrollBehavior = () => (reducedMotion ? 'auto' : 'smooth');

document.querySelectorAll('a[href^="#"]:not(.pillar)').forEach(link => link.addEventListener('click', event => {
  const target = document.querySelector(link.getAttribute('href'));
  if (target) { event.preventDefault(); target.scrollIntoView({ behavior: scrollBehavior() }); }
}));

document.querySelectorAll('.directional-tile').forEach(tile => {
  const direction = event => {
    const box = tile.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    return Math.abs(x / box.width) > Math.abs(y / box.height)
      ? (x > 0 ? 'right' : 'left')
      : (y > 0 ? 'bottom' : 'top');
  };
  tile.addEventListener('pointerenter', event => {
    tile.classList.remove('enter-left', 'enter-right', 'enter-top', 'enter-bottom');
    tile.classList.add(`enter-${direction(event)}`);
    requestAnimationFrame(() => tile.classList.add('is-hovered'));
  });
  tile.addEventListener('pointerleave', event => {
    tile.classList.remove('enter-left', 'enter-right', 'enter-top', 'enter-bottom');
    tile.classList.add(`enter-${direction(event)}`);
    requestAnimationFrame(() => tile.classList.remove('is-hovered'));
  });
});

document.querySelectorAll('.nav-directional').forEach(link => {
  const setDirection = event => {
    const box = link.getBoundingClientRect();
    link.classList.toggle('enter-left', event.clientX < box.left + box.width / 2);
  };
  link.addEventListener('pointerenter', event => {
    setDirection(event);
    requestAnimationFrame(() => link.classList.add('is-hovered'));
  });
  link.addEventListener('pointerleave', event => {
    setDirection(event);
    requestAnimationFrame(() => link.classList.remove('is-hovered'));
  });
});

const stories = [
  { quote: '“It gave me more than a stronger body. It gave me a place to show up as my <em>best self.</em>”', attribution: 'ALEX MERCER · ONYX MEMBER' },
  { quote: '“The programming is hard. The people make it <em>worth coming back for.</em>”', attribution: 'PRIYA NAIR · ONYX MEMBER' },
  { quote: '“I came for the strength work. I stayed because I found my <em>community.</em>”', attribution: 'JORDAN LEE · ONYX MEMBER' },
  { quote: '“Every session leaves me feeling more capable than when I <em>walked in.</em>”', attribution: 'MAYA SHAH · ONYX MEMBER' },
  { quote: '“The coaches see what you can become—and help you <em>get there.</em>”', attribution: 'DANIEL PARK · ONYX MEMBER' }
];

const quoteText = document.querySelector('.quote blockquote');
const quoteAttribution = document.querySelector('.quote-attribution');
const storyDots = [...document.querySelectorAll('.story-dot')];
let activeStory = 0;
let isChangingStory = false;
let storyTimer;
const storyDelay = 6000;
const updateStoryDots = () => {
  storyDots.forEach((dot, index) => {
    dot.classList.remove('is-active');
    dot.setAttribute('aria-selected', String(index === activeStory));
  });
  const activeDot = storyDots[activeStory];
  if (activeDot) {
    void activeDot.offsetWidth;
    activeDot.classList.add('is-active');
  }
};
/* ── WCAG 2.2.2 — the rotation can always be paused ────────────────────────
   Auto-advance stops for the visible Pause control, for pointer hover over the
   quote, for keyboard focus anywhere inside it, for prefers-reduced-motion
   (starts paused), and while the tab is hidden.
   While it runs the quote is aria-live="off" so a screen reader is not
   interrupted every 6 s; once stopped it becomes "polite" so changes made with
   the dots or the control are announced (WAI-ARIA carousel pattern). */
const quoteSection = document.querySelector('.quote');
const storyPauseButton = document.getElementById('story-pause');
const storyReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const storyCanHover = window.matchMedia('(hover: hover)');
let storyUserPaused = storyReducedMotion.matches;
let storyHoverHold = false;
let storyFocusHold = false;

const storyRotationRunning = () => !storyUserPaused && !storyHoverHold && !storyFocusHold;

const syncStoryRotation = () => {
  window.clearTimeout(storyTimer);
  const running = storyRotationRunning();
  if (quoteText) quoteText.setAttribute('aria-live', running ? 'off' : 'polite');
  if (storyPauseButton) {
    storyPauseButton.setAttribute('aria-pressed', String(storyUserPaused));
    storyPauseButton.title = storyUserPaused ? 'Start automatic rotation' : 'Stop automatic rotation';
  }
  if (running) storyTimer = window.setTimeout(() => changeStory((activeStory + 1) % stories.length), storyDelay);
};
const changeStory = async nextStory => {
  if (!quoteText || !quoteAttribution) return;
  if (isChangingStory || nextStory === activeStory) return;
  isChangingStory = true;
  window.clearTimeout(storyTimer);
  const direction = nextStory > activeStory || (activeStory === stories.length - 1 && nextStory === 0) ? 1 : -1;
  storyDots.forEach(dot => { dot.disabled = true; });
  const moveOut = [
    { opacity: 1, transform: 'translateX(0)' },
    { opacity: 0, transform: `translateX(${-28 * direction}px)` }
  ];
  const moveIn = [
    { opacity: 0, transform: `translateX(${28 * direction}px)` },
    { opacity: 1, transform: 'translateX(0)' }
  ];
  await Promise.all([
    quoteText.animate(moveOut, { duration: 260, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }).finished,
    quoteAttribution.animate(moveOut, { duration: 190, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }).finished
  ]);
  activeStory = nextStory;
  quoteText.innerHTML = stories[activeStory].quote;
  quoteAttribution.textContent = stories[activeStory].attribution;
  updateStoryDots();
  await Promise.all([
    quoteText.animate(moveIn, { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }).finished,
    quoteAttribution.animate(moveIn, { duration: 280, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }).finished
  ]);
  quoteText.getAnimations().forEach(animation => animation.cancel());
  quoteAttribution.getAnimations().forEach(animation => animation.cancel());
  storyDots.forEach(dot => { dot.disabled = false; });
  isChangingStory = false;
  syncStoryRotation();
};
storyDots.forEach((dot, index) => dot.addEventListener('click', () => changeStory(index)));

if (storyPauseButton) {
  storyPauseButton.addEventListener('click', () => {
    storyUserPaused = !storyUserPaused;
    syncStoryRotation();
  });
}
if (quoteSection) {
  if (storyCanHover.matches) {
    quoteSection.addEventListener('pointerenter', () => { storyHoverHold = true; syncStoryRotation(); });
    quoteSection.addEventListener('pointerleave', () => { storyHoverHold = false; syncStoryRotation(); });
  }
  quoteSection.addEventListener('focusin', () => { storyFocusHold = true; syncStoryRotation(); });
  quoteSection.addEventListener('focusout', event => {
    if (event.relatedTarget && quoteSection.contains(event.relatedTarget)) return;
    storyFocusHold = false;
    syncStoryRotation();
  });
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) window.clearTimeout(storyTimer);
  else syncStoryRotation();
});
storyReducedMotion.addEventListener('change', event => {
  if (event.matches) { storyUserPaused = true; syncStoryRotation(); }
});
syncStoryRotation();

// Membership plans dialog
const plansDialog = document.getElementById('plans-dialog');
// Razorpay Payment Links, one per plan. Clicking Continue opens the link but does
// NOT grant membership — see beginPaymentFlow() for why and how activation works.
if (plansDialog) {
  const openPlansButton = document.getElementById('open-plans');
  const plansMain = plansDialog.querySelector('.plans-main');
  const plansConfirmation = plansDialog.querySelector('.plans-confirmation');
  const planCards = [...plansDialog.querySelectorAll('.plan-card')];
  const plansSummary = plansDialog.querySelector('.plans-summary');
  const continueButton = plansDialog.querySelector('.plans-continue');
  let selectedCard = null;

  if (openPlansButton) {
    openPlansButton.addEventListener('click', () => {
      plansConfirmation.hidden = true;
      plansMain.hidden = false;
      plansDialog.showModal();
    });
  }

  // Clicking the backdrop (or the dialog's padding) closes it.
  plansDialog.addEventListener('click', event => {
    if (event.target === plansDialog) plansDialog.close();
  });

  planCards.forEach(card => card.addEventListener('click', () => {
    selectedCard = card;
    planCards.forEach(c => c.classList.toggle('is-selected', c === card));
    plansSummary.textContent = `SELECTED — ${card.dataset.plan.toUpperCase()} · ${card.dataset.price} TOTAL`;
    continueButton.disabled = false;
  }));

  continueButton.addEventListener('click', () => {
    if (!selectedCard) return;
    beginPaymentFlow(selectedCard.dataset.plan);
  });

  plansDialog.querySelector('.plans-done').addEventListener('click', () => plansDialog.close());
}

// Pillar program dialog: tile morphs into a pill, then opens a per-discipline flow
const programDialog = document.getElementById('program-dialog');
if (programDialog) {
  const PROGRAMS = {
    strength: {
      tag: '01 / STRENGTH',
      title: 'Strength',
      desc: 'Progressive barbell and dumbbell work that builds real, usable power. Every block is coached, tracked and periodized — you just show up and lift.',
      meta: '45–60 MIN SESSIONS · COACH-LED · PROGRESSIVE BLOCKS',
      note: 'Progression: add 2.5 kg to your main lift each week. Miss a week? Repeat it. This is a generic template — your coach will personalize it.',
      targets: [
        { label: 'Chest', block: '4-WEEK BLOCK · 2 SESSIONS / WEEK', days: [
          { name: 'Session A — Heavy press', items: ['Barbell bench press — 4 × 5', 'Incline dumbbell press — 3 × 8', 'Weighted dips — 3 × 6', 'Push-up finisher — 2 × max reps'] },
          { name: 'Session B — Volume', items: ['Dumbbell bench press — 4 × 10', 'Machine incline press — 3 × 12', 'Cable fly — 3 × 14', 'Tempo push-ups — 3 × 8'] }] },
        { label: 'Back', block: '4-WEEK BLOCK · 2 SESSIONS / WEEK', days: [
          { name: 'Session A — Pull power', items: ['Deadlift — 4 × 5', 'Pull-ups — 4 × 6', 'Barbell row — 4 × 8', 'Face pulls — 3 × 15'] },
          { name: 'Session B — Volume', items: ['Lat pulldown — 3 × 10', 'Chest-supported row — 3 × 10', 'Single-arm dumbbell row — 3 × 12', 'Dead hang — 3 × 30s'] }] },
        { label: 'Legs', block: '4-WEEK BLOCK · 2 SESSIONS / WEEK', days: [
          { name: 'Session A — Squat focus', items: ['Back squat — 4 × 5', 'Romanian deadlift — 3 × 8', 'Walking lunges — 3 × 10 / side', 'Standing calf raise — 4 × 12'] },
          { name: 'Session B — Posterior chain', items: ['Front squat — 3 × 6', 'Leg press — 3 × 10', 'Seated leg curl — 3 × 12', 'Split-squat hold — 3 × 20s / side'] }] },
        { label: 'Shoulders & arms', block: '4-WEEK BLOCK · 2 SESSIONS / WEEK', days: [
          { name: 'Session A — Press', items: ['Overhead press — 4 × 5', 'Lateral raise — 3 × 12', 'Barbell curl — 3 × 10', 'Rope pressdown — 3 × 12'] },
          { name: 'Session B — Volume', items: ['Seated dumbbell press — 3 × 8', 'Rear-delt fly — 3 × 14', 'Incline curl — 3 × 10', 'Overhead extension — 3 × 12'] }] },
        { label: 'Full body', block: '4-WEEK BLOCK · 2 SESSIONS / WEEK', days: [
          { name: 'Session A', items: ['Back squat — 3 × 5', 'Bench press — 3 × 5', 'Bent-over row — 3 × 8', 'Plank — 3 × 40s'] },
          { name: 'Session B', items: ['Deadlift — 3 × 5', 'Overhead press — 3 × 6', 'Pull-ups — 3 × 6', 'Farmer carry — 3 × 40m'] }] }
      ]
    },
    conditioning: {
      tag: '02 / CONDITIONING',
      title: 'Conditioning',
      desc: 'Engine-building interval work — sleds, ropes, ergs and sprints — scaled by heart rate so every session meets you where you are.',
      meta: '30–45 MIN SESSIONS · HEART-RATE GUIDED · 2–3 SESSIONS / WEEK',
      note: 'Effort: hard intervals should be truly hard (RPE 8–9), easy parts truly easy. Add one round per week.',
      targets: [
        { label: 'Legs', block: '3-WEEK BLOCK · 2 SESSIONS / WEEK', days: [
          { name: 'Session A — Power intervals', items: ['Sled push — 10 × 20m', 'Hill sprints — 8 × 15s', 'Air squats EMOM — 10 × 15', 'Pogo hops — 3 × 20s'] },
          { name: 'Session B — Capacity', items: ['Assault bike — 10 rounds: 30s hard / 60s easy', 'Walking lunges — 4 × 40m', 'Box step-overs — 3 × 20', 'Calf jumps — 3 × 15'] }] },
        { label: 'Upper body', block: '3-WEEK BLOCK · 2 SESSIONS / WEEK', days: [
          { name: 'Session A — Rope & row', items: ['Battle ropes — 10 rounds: 20s on / 40s off', 'Row erg — 5 × 250m', 'Med-ball slams — 4 × 20', 'Push-up ladder — 1 to 10'] },
          { name: 'Session B — Volume', items: ['Ski erg — 6 × 200m', 'Rope waves Tabata — 8 × (20s / 10s)', 'Dumbbell clean & press — 3 × 10 / side', 'Plank shoulder taps — 3 × 30'] }] },
        { label: 'Core', block: '3-WEEK BLOCK · 2 SESSIONS / WEEK', days: [
          { name: 'Session A — Loaded carries', items: ['Farmer carry — 6 × 30m', 'Mountain climbers — 4 × 40s', 'Hollow hold — 4 × 20s', 'Kettlebell swings — 4 × 15'] },
          { name: 'Session B — Anti-rotation', items: ['Backward sled drag — 6 × 20m', 'Russian twists — 3 × 20', 'Side plank — 3 × 30s / side', 'Burpees — 3 × 10'] }] },
        { label: 'Full body', block: '3-WEEK BLOCK · 2 SESSIONS / WEEK', days: [
          { name: 'Session A — Aerobic base', items: ['Row — 3 × 1000m at 5K pace', 'Burpee box step-ups — 4 × 10', 'Kettlebell swings — 4 × 20', 'Bike sprints — 6 × 20s'] },
          { name: 'Session B — AMRAP', items: ['20-min AMRAP: 10 cal bike + 10 wall balls + 10 KB swings', 'Rest 4 min', 'Finisher: sled sprints — 4 × 15m'] }] }
      ]
    },
    recovery: {
      tag: '03 / RECOVERY',
      title: 'Recovery',
      desc: 'Mobility and down-regulation practices that keep you supple and ready to train tomorrow — breath-led flows you can run daily.',
      meta: '15–25 MIN · DAILY FLOW · BREATH-LED',
      note: 'Dosage: run the flow daily or on rest days. Move slowly and never into pain — mild stretch sensation only.',
      targets: [
        { label: 'Hips & hamstrings', block: 'DAILY FLOW · 15 MIN', days: [
          { name: 'Daily flow', items: ['90/90 hip switches — 60s', 'Couch stretch — 45s / side', 'Pigeon pose — 60s / side', 'Light Jefferson curl — 3 × 8', 'Foam roll hamstrings — 60s / side'] }] },
        { label: 'Spine & back', block: 'DAILY FLOW · 15 MIN', days: [
          { name: 'Daily flow', items: ['Cat-cow — 10 reps', 'Thoracic open books — 8 / side', 'Child’s pose with reach — 60s', 'Foam roll upper back — 60s', 'Dead hang — accumulate 60s'] }] },
        { label: 'Shoulders & neck', block: 'DAILY FLOW · 15 MIN', days: [
          { name: 'Daily flow', items: ['Band dislocates — 12 reps', 'Wall slides — 10 reps', 'Scap push-ups — 12 reps', 'Neck CARs — 5 / side', 'Doorway pec stretch — 45s / side'] }] },
        { label: 'Full body reset', block: 'DAILY FLOW · 20 MIN', days: [
          { name: 'Daily flow', items: ['World’s greatest stretch — 5 / side', 'Deep squat hold — 60s', 'Thread the needle — 8 / side', 'Frog pose — 45s', 'Box breathing 4-4-4-4 — 2 min'] }] }
      ]
    }
  };

  const steps = {};
  programDialog.querySelectorAll('.program-step').forEach(step => { steps[step.dataset.step] = step; });
  const introTag = programDialog.querySelector('.program-tag');
  const introTitle = programDialog.querySelector('.program-title');

  const introDesc = programDialog.querySelector('.program-desc');
  const introMeta = programDialog.querySelector('.program-meta');
  const muscleList = programDialog.querySelector('.muscle-list');
  const planTitle = programDialog.querySelector('.plan-title');
  const planMeta = programDialog.querySelector('.plan-meta');
  const planDays = programDialog.querySelector('.plan-days');
  const planNote = programDialog.querySelector('.plan-note');
  let currentProgram = null;

  const animateIn = () => [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }];

  const showStep = (name, delay = 0) => {
    Object.values(steps).forEach(step => { step.hidden = step.dataset.step !== name; });
    const active = steps[name];
    let targets = [...active.children];
    if (name === 'muscle') {
      targets = [...active.children].filter(el => el !== muscleList);
      targets.splice(2, 0, ...muscleList.children);
    }
    if (name === 'plan') {
      targets = [...active.children].filter(el => el !== planDays);
      targets.splice(3, 0, ...planDays.children);
    }
    targets.forEach((el, index) => el.animate(animateIn(), {
      duration: reducedMotion ? 1 : 480,
      delay: reducedMotion ? 0 : delay + index * 55,
      easing: 'cubic-bezier(.16,1,.3,1)',
      fill: 'backwards'
    }));
    programDialog.scrollTop = 0;
  };

  const renderIntro = key => {
    const program = PROGRAMS[key];
    currentProgram = { key, program };
    introTag.textContent = program.tag;
    introTitle.textContent = program.title;
    introDesc.textContent = program.desc;
    introMeta.textContent = program.meta;
    showStep('intro', 120);
  };

  const renderMuscles = () => {
    muscleList.innerHTML = '';
    currentProgram.program.targets.forEach((target, index) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'muscle-option';
      option.innerHTML = `<span>${target.label}</span><svg aria-hidden="true" class="move-icon next" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12H20M13 5l7 7-7 7"/></svg>`;
      option.addEventListener('click', () => renderPlan(target));
      muscleList.appendChild(option);
    });
    showStep('muscle');
  };

  const renderPlan = target => {
    const { program } = currentProgram;
    planTitle.textContent = `${program.title} — ${target.label}`;
    planMeta.textContent = target.block;
    planDays.innerHTML = target.days.map(day =>
      `<div class="plan-day"><h4>${day.name}</h4><ul>${day.items.map(item => `<li>${item}</li>`).join('')}</ul></div>`
    ).join('');
    planNote.textContent = program.note;
    showStep('plan');
  };

  const openProgram = (pillar, key) => {
    renderIntro(key);
    programDialog.showModal();
    if (reducedMotion) return;
    const dialogRect = programDialog.getBoundingClientRect();
    const tileRect = pillar.getBoundingClientRect();
    // The dialog itself emerges from where the tile was clicked — no image transition.
    programDialog.style.transformOrigin = `${tileRect.left + tileRect.width / 2 - dialogRect.left}px ${tileRect.top + tileRect.height / 2 - dialogRect.top}px`;
    programDialog.animate([
      { transform: 'scale(.3)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1 }
    ], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' });
  };

  document.querySelectorAll('.pillar').forEach(pillar => {
    const key = pillar.classList.contains('pillar-conditioning') ? 'conditioning'
      : pillar.classList.contains('pillar-recovery') ? 'recovery' : 'strength';
    pillar.addEventListener('click', event => {
      event.preventDefault();
      openProgram(pillar, key);
    });
  });

  programDialog.querySelector('.program-get-started').addEventListener('click', renderMuscles);
  programDialog.querySelector('.program-link-back').addEventListener('click', () => showStep('intro'));
  programDialog.querySelector('.plan-ghost').addEventListener('click', () => showStep('muscle'));
  programDialog.querySelector('.plan-join').addEventListener('click', () => {
    programDialog.close();
    const membership = document.getElementById('membership');
    if (membership) membership.scrollIntoView({ behavior: scrollBehavior() });
  });

  // Clicking the backdrop (or the dialog's padding) closes it.
  programDialog.addEventListener('click', event => {
    if (event.target === programDialog) programDialog.close();
  });
}

// Mobile menu
const menuButton = document.getElementById('menu-button');
const mobileMenu = document.getElementById('mobile-menu');
if (menuButton && mobileMenu) {
  // Everything that must stay inside the Tab loop while the drawer is open:
  // the header controls that sit above the overlay (wordmark + ☰/✕ toggle)
  // plus the drawer links. Hidden ones (desktop nav) drop out via getClientRects.
  const menuFocusables = () => [...document.querySelectorAll('.site-header a[href], .site-header button, #mobile-menu a[href], #mobile-menu button')].filter(el => el.getClientRects().length);
  const setMenuOpen = open => {
    const wasOpen = mobileMenu.classList.contains('is-open');
    document.body.classList.toggle('menu-open', open);
    mobileMenu.classList.toggle('is-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menuButton.textContent = open ? '✕' : '☰';
    if (open && !wasOpen) {
      // Park focus on the first drawer link so Tab starts inside the menu
      // instead of behind it (mouse clicks don't focus buttons in Safari).
      // The rAF may land after a rapid close — never focus a closing drawer.
      requestAnimationFrame(() => {
        if (mobileMenu.classList.contains('is-open')) (mobileMenu.querySelector('a[href], button') || menuButton).focus({ preventScroll: true });
      });
    } else if (!open && (wasOpen || mobileMenu.contains(document.activeElement))) {
      // Hand focus back to the ☰ toggle rather than dropping it on <body> —
      // including when focus is stranded on a drawer link during the 550ms
      // close transition (the link is still focusable until visibility flips).
      menuButton.focus({ preventScroll: true });
      if (document.activeElement !== menuButton) {
        // ☰ is display:none past 950px (force-close on resize): land on the
        // wordmark instead of <body>.
        const fallback = document.querySelector('.site-header .wordmark, .site-header a[href]');
        if (fallback && fallback.getClientRects().length) fallback.focus({ preventScroll: true });
      }
    }
  };
  menuButton.addEventListener('click', () => setMenuOpen(!mobileMenu.classList.contains('is-open')));
  window.addEventListener('keydown', event => {
    if (!mobileMenu.classList.contains('is-open')) return;
    if (event.key === 'Escape') { setMenuOpen(false); return; }
    if (event.key !== 'Tab') return;
    const focusable = menuFocusables();
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    const active = document.activeElement;
    // Focus escaped the drawer (e.g. landed on <body>): pull it back in.
    if (!focusable.includes(active)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); return; }
    if (event.shiftKey && active === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
  });
  window.matchMedia('(min-width: 951px)').addEventListener('change', event => {
    if (event.matches) setMenuOpen(false);
  });
  // Same-page anchors: unlock the body first, then smooth-scroll. Delegated in
  // the capture phase so it also covers links injected later (the "Sign in"
  // auth link) and runs before a link's own handler — the drawer closes and
  // focus moves to the ☰ button before e.g. the auth dialog takes focus, so
  // closing that dialog returns focus to the button instead of a hidden link.
  mobileMenu.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !mobileMenu.contains(link)) return;
    const target = document.querySelector(link.getAttribute('href'));
    setMenuOpen(false);
    if (target) {
      event.preventDefault();
      requestAnimationFrame(() => target.scrollIntoView({ behavior: scrollBehavior() }));
    }
  }, true);
}

// Contact / reach-out dialog (shared by "Still confused?" and the floating "Reach out to us" button)
const contactDialog = document.getElementById('contact-dialog');
if (contactDialog) {
  const contactMain = contactDialog.querySelector('.contact-main');
  const contactSuccess = contactDialog.querySelector('.contact-success');
  const contactForm = document.getElementById('contact-form');
  const nameInput = contactForm.querySelector('input[name="name"]');
  const phoneInput = contactForm.querySelector('input[name="phone"]');
  const fieldError = contactForm.querySelector('.field-error');
  const contactEcho = contactDialog.querySelector('.contact-echo');

  const showFieldError = message => {
    fieldError.textContent = message;
    fieldError.hidden = !message;
  };

  // The dialog is opened from ten different buttons ("Book free trial", "Talk to
  // a coach", "Support"…), so it introduces itself with the action the visitor
  // actually asked for instead of one generic heading for every entry point.
  const CONTACT_HEADINGS = [
    { test: /trial|free class|first class|book in/i, eyebrow: 'Free trial', title: 'Book your<br /><em>free trial.</em>' },
    { test: /coach|trainer|speak|talk|support|question/i, eyebrow: 'Talk to a coach', title: 'Talk to a<br /><em>coach.</em>' },
    { test: /visit|tour|direction|find us|come/i, eyebrow: 'Visit ONYX', title: 'Plan your<br /><em>visit.</em>' }
  ];
  const CONTACT_DEFAULT_HEADING = { eyebrow: 'Reach out to us', title: 'Talk to a<br /><em>human.</em>' };
  const contactEyebrow = contactMain.querySelector('.eyebrow');
  const contactTitle = contactDialog.querySelector('#contact-title');

  // Set by openClassBooking() when a visitor taps a specific session in the
  // timetable. Every other opener clears it, so a stale class can never leak
  // into an unrelated enquiry.
  let booking = null;

  const showContact = () => {
    nameInput.value='Sam Taylor';phoneInput.value='9000000000';
    phoneInput.readOnly=true;nameInput.autocomplete='off';
    contactForm.elements['contact-consent'].checked=true;
    contactSuccess.hidden = true;
    contactMain.hidden = false;
    showFieldError('');
    contactDialog.showModal();
    requestAnimationFrame(() => nameInput.focus());
  };

  const openContact = event => {
    booking = null;
    const label = String(event?.currentTarget?.textContent || '').replace(/\s+/g, ' ').trim();
    const heading = CONTACT_HEADINGS.find(h => h.test.test(label)) || CONTACT_DEFAULT_HEADING;
    if (contactEyebrow) contactEyebrow.textContent = heading.eyebrow;
    if (contactTitle) contactTitle.innerHTML = heading.title;
    showContact();
  };

  /* Per-class booking. The timetable hands over the exact session, so the
     visitor never retypes it and the gym receives it in the lead record.
     Time windows are read off the form itself — never hardcoded — so renaming
     an option cannot silently break the prefill. */
  const FULL_DAY = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
  const toMinutes = hhmm => { const [h, m] = String(hhmm).split(':').map(Number); return (h || 0) * 60 + (m || 0); };

  const slotFor = (hhmm, timeField) => {
    if (!timeField) return '';
    const mins = toMinutes(hhmm);
    let best = '', bestDist = Infinity;
    [...timeField.options].forEach(option => {
      const bounds = option.value.match(/\d{1,2}:\d{2}/g);
      if (!bounds || bounds.length < 2) return;
      const shift = /pm/i.test(option.value) ? 12 * 60 : 0;
      const normalise = value => { const v = toMinutes(value); return v + (shift && v < 12 * 60 ? shift : 0); };
      const dist = Math.min(Math.abs(mins - normalise(bounds[0])), Math.abs(mins - normalise(bounds[1])));
      if (dist < bestDist) { bestDist = dist; best = option.value; }
    });
    return best;
  };

  // Next date that falls on the class's weekday, so "Mon 06:00" prefill is a
  // real future date rather than an empty field the visitor must work out.
  const nextDateFor = dayAbbr => {
    const order = Object.keys(FULL_DAY);
    const target = order.indexOf(dayAbbr);
    if (target < 0) return '';
    const now = new Date();
    const today = (now.getDay() + 6) % 7;               // 0 = Monday
    const delta = (target - today + 7) % 7 || 7;        // never a past date
    return new Date(now.getTime() + delta * 86400000).toLocaleDateString('en-CA');
  };

  const openClassBooking = session => {
    const name = String(session?.name || '').trim();
    const day = String(session?.day || '').trim();
    const time = String(session?.time || '').trim();
    if (!name) return;
    booking = { name, day, time };
    if (contactEyebrow) contactEyebrow.textContent = 'Book a class';
    if (contactTitle) {
      contactTitle.innerHTML = `${esc(name)}<br /><em>${esc(FULL_DAY[day] || day)} &middot; ${esc(time)}</em>`;
    }
    const dateField = contactForm.elements['preferred-date'];
    const timeField = contactForm.elements['preferred-time'];
    if (dateField) dateField.value = nextDateFor(day);
    const slot = slotFor(time, timeField);
    if (timeField && slot) timeField.value = slot;
    showContact();
  };
  // Exposed because the timetable builds its Book buttons after this block runs.
  window.openClassBooking = openClassBooking;
  document.querySelectorAll('[data-open-contact]').forEach(button => button.addEventListener('click', openContact));
  // Exposed so controls created later (mobile action bar) open the same way and
  // get the same contextual heading.
  window.openContactDialog = openContact;

  contactDialog.addEventListener('click', event => {
    if (event.target === contactDialog) contactDialog.close();
  });

  phoneInput.addEventListener('input', () => {
    phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 10);
  });

  contactForm.addEventListener('submit', async event => {
    event.preventDefault();
    const name = nameInput.value.trim();
    const phone = phoneInput.value.replace(/\D/g, '');
    if (name.length < 2) return showFieldError('Please tell us your name.');
    if (!/^[6-9]\d{9}$/.test(phone)) return showFieldError('Enter a valid 10-digit Indian mobile number.');
    showFieldError('');

    const valueOf = name => { const field = contactForm.elements[name]; return field ? String(field.value || '').trim() : ''; };
    if (!contactForm.elements['contact-consent']?.checked) return showFieldError('Please agree to be contacted about your request.');
    const day = valueOf('preferred-date');
    const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Kolkata'}).format(new Date());
    if (day && day < today) return showFieldError('Please choose today or a future date.');
    const goal = valueOf('goal');
    const capturedAt = new Date().toISOString();
    const lead = {
      name,
      phone: '+91' + phone,
      source: 'Website',
      plan: goal || 'General',
      at: capturedAt,
      preferredDate: valueOf('preferred-date'),
      preferredTime: valueOf('preferred-time'),
      goal,
      experience: valueOf('experience'),
      consent: !!contactForm.elements['contact-consent']?.checked,
      status: 'lead',
      followUp: '',
      notes: booking ? `Requested class: ${booking.name} \u2014 ${booking.day} ${booking.time}` : ''
    };
    const supabaseLead = {
      name,
      phone: '+91' + phone,
      source: 'website',
      plan: goal || 'General',
      preferred_date: valueOf('preferred-date') || null,
      preferred_time: valueOf('preferred-time') || null,
      goal: goal || null,
      experience: valueOf('experience') || null,
      consent: !!contactForm.elements['contact-consent']?.checked,
      status: 'lead',
      notes: `Page: ${window.location.pathname}` +
        (booking ? ` \u00b7 Requested class: ${booking.name}, ${booking.day} ${booking.time}` : ''),
      follow_up: null
    };
    if (contactForm.dataset.sending) return;
    contactForm.dataset.sending = 'true';
    const submit = contactForm.querySelector('[type="submit"]');
    if (submit) submit.disabled = true;
    contactSuccess.querySelector('.contact-handoff')?.remove();
    let delivered = false;
    if (ONYX.CONTACT_ENDPOINT || (ONYX.SUPABASE_URL && ONYX.SUPABASE_KEY)) {
      try {
        const endpoint = ONYX.CONTACT_ENDPOINT || `${ONYX.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/leads`;
        const headers = { 'Content-Type': 'application/json' };
        if (!ONYX.CONTACT_ENDPOINT) {
          headers.apikey = ONYX.SUPABASE_KEY;
          headers.Authorization = `Bearer ${ONYX.SUPABASE_KEY}`;
          headers.Prefer = 'return=minimal';
        }
        const response = await tour.api(endpoint, {
          method: 'POST', headers, signal: AbortSignal.timeout(12000), body: JSON.stringify(ONYX.CONTACT_ENDPOINT ? lead : supabaseLead)
        });
        delivered = response.ok;
        if (!delivered) console.warn('Lead endpoint responded', response.status);
      } catch (error) { console.warn('Could not deliver trial request.', error); }
    }

    // No endpoint (or it failed): hand the lead straight to a human instead of
    // letting it die in previewStore. WhatsApp first, email as the fallback.
    if (!delivered) {
      const message = `Hi ONYX, please call me back.\n\nName: ${name}\nPhone: +91 ${phone}` +
        (booking ? `\nClass: ${booking.name}, ${booking.day} ${booking.time}` : '') +
        `\nPage: ${window.location.pathname}`;
      const handoff = contactSuccess.querySelector('.contact-handoff') || (() => {
        const el = document.createElement('p');
        el.className = 'contact-handoff';
        contactSuccess.querySelector('.contact-echo').after(el);
        return el;
      })();
      if (ONYX.DEMO_MODE) {
        handoff.textContent = 'Demo only — this request stayed in this browser and was not sent to the gym.';
      } else {
        const whatsapp = `https://wa.me/${ONYX.WHATSAPP}?text=${encodeURIComponent(message)}`;
        handoff.innerHTML =
          `<a class="handoff-primary" href="${whatsapp}" target="_blank" rel="noopener">Send it on WhatsApp</a>` +
          `<a href="tel:${ONYX.PHONE}">Call ${ONYX.PHONE}</a>` +
          `<a href="mailto:${ONYX.EMAIL}?subject=${encodeURIComponent('Call back request — ' + name)}&body=${encodeURIComponent(message)}">Email us</a>`;

      }
    }

    contactEcho.textContent = `${name.toUpperCase()} · +91 ${phone.slice(0, 5)} ${phone.slice(5)}` +
      (booking ? ` · ${booking.name}, ${booking.day} ${booking.time}` : '');
    const successEyebrow = contactSuccess.querySelector('.eyebrow');
    const successTitle = contactSuccess.querySelector('.contact-success-title');
    const successCopy = contactSuccess.querySelector('.plans-confirmation-copy');
    if (delivered) {
      if (successEyebrow) successEyebrow.textContent = 'Demo request saved';
      if (successTitle) successTitle.innerHTML = 'You’re on<br /><em>our list.</em>';
      if (successCopy) successCopy.textContent = 'Open the owner dashboard and choose Leads to see this request. No message was sent.';
    } else {
      if (successEyebrow) successEyebrow.textContent = 'One last step';
      if (successTitle) successTitle.innerHTML = 'Send it to<br /><em>ONYX.</em>';
      if (successCopy) successCopy.textContent = 'Your request is ready. Please use WhatsApp, call, or email below so a coach can confirm your slot. Nothing is booked until a human confirms it.';
    }
    delete contactForm.dataset.sending;
    if (submit) submit.disabled = false;
    contactForm.reset();
    contactMain.hidden = true;
    contactSuccess.hidden = false;
  });

  contactDialog.querySelector('.contact-done').addEventListener('click', () => contactDialog.close());
}

// ── Member accounts, assessment & profile (local demo store) ──────────────────
// Backend developer: replace with real auth. Seams: AUTH_ENDPOINT for signup/login,
// and swap readUsers/writeUsers/currentUser for token-based API calls. Passwords are
// SHA-256 hashed locally until then; this is demo-grade client-side auth only.
const USERS_KEY = 'onyx-users';
const SESSION_KEY = 'onyx-session';
let pendingAfterAuth = null;

/* Password hashing.
   Demo accounts live in this browser only, but they still must not store a
   password that survives a look-up table. PBKDF2-SHA256, 210k iterations
   (OWASP 2023 guidance), 16 random bytes of salt per user. Legacy records
   written by the old bare-SHA-256 build are re-hashed on next successful
   login, so nobody gets locked out. */
const PBKDF2_ITERATIONS = 210000;
const toHex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('');

const legacyHash = async password => {
  if (window.crypto && crypto.subtle) {
    return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password)));
  }
  return btoa(unescape(encodeURIComponent(password)));
};

const hashPassword = async (password, saltHex) => {
  if (!(window.crypto && crypto.subtle && crypto.subtle.importKey)) {
    return { algo: 'legacy-sha256', salt: '', hash: await legacyHash(password) };
  }
  const salt = saltHex
    ? Uint8Array.from(saltHex.match(/.{2}/g).map(b => parseInt(b, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' }, key, 256);
  return { algo: 'pbkdf2-sha256', salt: toHex(salt), hash: toHex(bits) };
};

// Constant-time-ish comparison so a timing side channel can't leak the digest.
const safeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

const verifyPassword = async (record, password) => {
  if (record.algo === 'pbkdf2-sha256' && record.salt) {
    const { hash } = await hashPassword(password, record.salt);
    return safeEqual(hash, record.pass);
  }
  return safeEqual(record.pass, await legacyHash(password));   // legacy record
};
const readUsers = () => { try { const users=JSON.parse(previewStore.getItem(USERS_KEY)||'{}');
  for(const u of Object.values(users))if(u.role==='member')reconcileVisits(u);
  return users; } catch { return {}; } };
const writeUsers = users => previewStore.setItem(USERS_KEY, JSON.stringify(users));
const currentUser = () => {
  const email = previewStore.getItem(SESSION_KEY);
  const users = readUsers();
  return email && users[email]?.supabaseId && users[email]?.supabaseToken ? users[email] : null;
};
const endSession=()=>{previewStore.removeItem(SESSION_KEY);location.href='index.html?v=31ec89afec52#demo';};
const saveCurrentUser = record => {
  const users = readUsers();
  const prev = users[record.email] || {};
  // Never let a stale in-memory snapshot overwrite a newer session
  // (e.g. one minted by a background refresh in another call or tab).
  if (prev.supabaseToken && jwtExpSeconds(prev.supabaseToken) > jwtExpSeconds(record.supabaseToken)) {
    record.supabaseToken = prev.supabaseToken;
    if (prev.supabaseRefreshToken) record.supabaseRefreshToken = prev.supabaseRefreshToken;
  } else if (prev.supabaseRefreshToken && !record.supabaseRefreshToken) {
    record.supabaseRefreshToken = prev.supabaseRefreshToken;
  }
  // A form opened before a visit must not overwrite the newer attendance record.
  if(prev.visits){record.visits=prev.visits;record.checkins=prev.checkins;}
  users[record.email] = record;
  writeUsers(users);
  return syncRecordToSupabase(record, prev);
};

const supabaseHeaders = token => ({
  'Content-Type': 'application/json',
  apikey: ONYX.SUPABASE_KEY,
  Authorization: `Bearer ${token || ONYX.SUPABASE_KEY}`
});

/* Supabase access tokens expire after ~1 hour. Login/signup stores the
   refresh_token alongside the access_token; before any shared-sync call we
   check the JWT's exp claim and silently renew the session when it is stale.
   Without this, an expired token makes the edge-function gateway reject the
   request (surfacing in the browser as an opaque "Failed to fetch") and the
   admin dashboard silently degrades to browser-local demo data. */
const jwtExpSeconds = token => {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return 0;
    const exp = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))).exp;
    return Number(exp) || 0;
  } catch { return 0; }
};
const supabaseTokenIsFresh = token => !!token && (jwtExpSeconds(token) - Date.now() / 1000) > 60;
let supabaseRefreshInFlight = null;
// Refreshes the session. Resolves to the NEW access token on success, to the
// untouched current token when no refresh was attempted (nothing to refresh
// with), or to null when a refresh was attempted and failed.
const refreshSupabaseSession = user => {
  const fallback = (user && user.supabaseToken) || '';
  if (!user || !user.email || !user.supabaseRefreshToken || !(ONYX.SUPABASE_URL && ONYX.SUPABASE_KEY)) {
    return Promise.resolve(fallback);
  }
  if (supabaseRefreshInFlight) return supabaseRefreshInFlight;
  const base = ONYX.SUPABASE_URL.replace(/\/$/, '');
  const refreshToken = user.supabaseRefreshToken;
  supabaseRefreshInFlight = (async () => {
    try {
      const response = await tour.api(`${base}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: supabaseHeaders(),
        body: JSON.stringify({ refresh_token: refreshToken })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.access_token) return null;
      const users = readUsers();
      const record = users[user.email];
      if (record) {
        record.supabaseToken = payload.access_token;
        if (payload.refresh_token) record.supabaseRefreshToken = payload.refresh_token;
        writeUsers(users);
      }
      return payload.access_token;
    } catch { return null; }
    finally { supabaseRefreshInFlight = null; }
  })();
  return supabaseRefreshInFlight;
};
// Returns a usable access token for the user, refreshing it first if stale.
const ensureSupabaseToken = async user => {
  const target = user || currentUser();
  if (!target) return '';
  if (supabaseTokenIsFresh(target.supabaseToken)) return target.supabaseToken;
  if (target.supabaseRefreshToken) {
    const renewed = await refreshSupabaseSession(target);
    if (renewed) return renewed;
  }
  return target.supabaseToken || '';
};

const stripSupabaseAppData = record => {
  const copy = JSON.parse(JSON.stringify(record || {}));
  ['pass', 'salt', 'algo', 'supabaseToken', 'supabaseRefreshToken', 'supabaseRole', 'supabaseId', '_adminSource', '_sharedSyncedAt', 'pendingPayment'].forEach(key => { delete copy[key]; });
  ['name', 'email', 'phone', 'role', 'plan', 'expiresAt', 'activatedAt', 'assignedCoach', 'suspended'].forEach(key => { delete copy[key]; });
  return copy;
};
const syncRecordToSupabase=async()=>true;
const syncCurrentUserFromSupabase=async()=>currentUser();
const supabaseAuth=async()=>null;
// Inject the auth + assessment dialogs once, on every page.
if (!document.getElementById('auth-dialog')) {
  document.body.insertAdjacentHTML('beforeend', `
    <dialog class="auth-dialog" id="auth-dialog" aria-labelledby="auth-title">
      <form method="dialog"><button class="plans-close" aria-label="Close" value="close"><svg aria-hidden="true" class="move-icon cross" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l14 14M19 5 5 19"/></svg></button></form>
      <p class="eyebrow">Member access</p>
      <h2 id="auth-title">Your ONYX<br /><em>account.</em></h2>
      <div class="auth-tabs" role="tablist" aria-label="Log in or create an account"><button type="button" class="auth-tab is-active" role="tab" id="auth-tab-login" aria-selected="true" aria-controls="auth-form" data-mode="login">Log in</button><button type="button" class="auth-tab" role="tab" id="auth-tab-signup" aria-selected="false" aria-controls="auth-form" data-mode="signup">Sign up</button></div>
      <p class="auth-note" id="auth-note" hidden></p>
      <form class="auth-form" id="auth-form" novalidate>
        <label class="field" id="auth-name-field" hidden><span class="field-label">YOUR NAME</span><input type="text" name="auth-name" autocomplete="name" placeholder="e.g. Aarav Sharma" /></label>
        <label class="field"><span class="field-label">EMAIL</span><input type="email" name="auth-email" autocomplete="email" placeholder="you@example.com" /></label>
        <label class="field"><span class="field-label">PASSWORD</span><input type="password" name="auth-password" autocomplete="current-password" placeholder="Your password" /></label>
        <p class="field-error" id="auth-error" role="alert" hidden></p>
        <button type="submit" class="auth-submit">Log in</button>
        <button type="button" id="forgot-password" class="reset-help">Forgot password?</button>
      </form>
    </dialog>
    <dialog class="auth-dialog" id="reset-box" aria-labelledby="reset-title">
      <form method="dialog"><button class="plans-close" aria-label="Back to login">×</button></form>
      <p class="eyebrow">Member access</p>
      <h2 id="reset-title">Reset <em>password.</em></h2>
      <p id="reset-message" role="status" aria-live="polite"></p>
      <form class="auth-form" id="reset-request" hidden>
        <label class="field">Email<input type="email" autocomplete="email" name="email" required></label>
        <button class="auth-submit">Send reset code</button>
      </form>
      <form class="auth-form" id="reset-finish" hidden>
        <label class="field">Email code<input name="code" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6,10}" required></label>
        <label class="field">New password<input name="password" type="password" minlength="10" autocomplete="new-password" required placeholder="At least 10 characters"></label>
        <label class="field">Confirm password<input name="repeat" type="password" minlength="10" autocomplete="new-password" required></label>
        <button class="auth-submit">Save password</button>
      </form>
      <div class="reset-contact"><a href="tel:+91 00000 00000">Call ONYX</a><a href="mailto:hello@onyx.example?subject=ONYX%20account%20help">Email the club</a></div>
    </dialog>`);
}
if (!document.getElementById('onboard-dialog')) {
  const chip = (field, value, label) => `<button type="button" data-value="${value}">${label}</button>`;
  const group = (label, field, chipsHtml) => `<div class="ob-group"><span class="field-label">${label}</span><div class="ob-chips" data-field="${field}">${chipsHtml}</div></div>`;
  document.body.insertAdjacentHTML('beforeend', `
    <dialog class="onboard-dialog" id="onboard-dialog" aria-labelledby="onboard-title">
      <form method="dialog"><button class="plans-close" aria-label="Skip assessment" value="close"><svg aria-hidden="true" class="move-icon cross" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l14 14M19 5 5 19"/></svg></button></form>
      <p class="eyebrow">Your assessment</p>
      <h2 id="onboard-title">Built for<br /><em>your body.</em></h2>
      <p class="contact-copy">Seven quick answers — your training week and diet plan write themselves onto your profile page.</p>
      <form class="ob-form" id="onboard-form" novalidate>
        <div class="ob-grid">
          <label class="field"><span class="field-label">AGE</span><input type="number" name="age" min="14" max="80" inputmode="numeric" placeholder="27" /></label>
          <label class="field"><span class="field-label">HEIGHT (CM)</span><input type="number" name="height" min="120" max="230" inputmode="numeric" placeholder="175" /></label>
          <label class="field"><span class="field-label">CURRENT WEIGHT (KG)</span><input type="number" name="weight" min="30" max="250" inputmode="decimal" step="0.5" placeholder="78" /></label>
          <label class="field"><span class="field-label">TARGET WEIGHT (KG)</span><input type="number" name="target" min="30" max="250" inputmode="decimal" step="0.5" placeholder="72" /></label>
        </div>
        ${group('SEX', 'sex', chip('sex','male','Male') + chip('sex','female','Female'))}
        ${group('MAIN GOAL', 'goal', chip('goal','build','Build muscle') + chip('goal','lose','Lose fat') + chip('goal','fit','Get fit & lean') + chip('goal','athlete','Athletic performance'))}
        ${group('TRAINING EXPERIENCE', 'experience', chip('experience','beginner','Beginner · &lt;6 mo') + chip('experience','intermediate','6–24 mo') + chip('experience','advanced','2+ years'))}
        ${group('DAYS YOU CAN TRAIN / WEEK', 'days', chip('days','3','3 days') + chip('days','4','4 days') + chip('days','5','5 days') + chip('days','6','6 days'))}
        ${group('DIET PREFERENCE', 'diet', chip('diet','veg','Vegetarian') + chip('diet','eggs','Eggs included') + chip('diet','nonveg','Non-veg'))}
        <p class="field-error" id="ob-error" role="alert" hidden></p>
        <button type="submit" class="auth-submit">Generate my plan</button>
        <button type="button" class="auth-text-btn" id="ob-skip">Skip for now</button>
      </form>
    </dialog>`);
}

const authDialog = document.getElementById('auth-dialog');
const onboardDialog = document.getElementById('onboard-dialog');
let authMode = 'login';

const openAuth = () => window.onyxPreview.menu(); const forgot=document.getElementById("forgot-password");
const openOnboard = () => {
  if (!onboardDialog.open) onboardDialog.showModal();
};
const runPendingAction = () => {
  const pending = pendingAfterAuth;
  pendingAfterAuth = null;
  if (!pending) return;
  document.querySelectorAll('dialog[open]').forEach(d => { if (d !== onboardDialog) d.close(); });
  if (pending.kind === 'payment') {
    // Route back through the single, safe entry point — never grant here.
    beginPaymentFlow(pending.plan.replace(/ membership$/, ''));
  }
};
const beginPaymentFlow = plan => { plansDialog?.close(); window.onyxPreview.checkout(plan); };
document.querySelectorAll('[data-pt-plan]').forEach(button =>
  button.addEventListener('click', () => beginPaymentFlow(button.dataset.ptPlan)));

 /* Put the confirmation panel back into its PENDING wording.
   The verified-return path (see the razorpay_payment_link_status handler)
   rewrites the heading and replaces the copy paragraph's text outright, which
   destroys the .chosen-plan element. Without this reset a LATER pending payment
   inherits "Payment confirmed." plus the previous plan's activation date, and
   silently loses its plan name. So rebuild the wording every time rather than
   trusting whatever the last render happened to leave behind. */

authDialog.querySelectorAll('.auth-tab').forEach(tab => tab.addEventListener('click', () => {
  authMode = tab.dataset.mode;
  forgot.hidden = authMode !== 'login';
  document.getElementById('auth-error').hidden = true;
  document.getElementById('auth-note').hidden = true;
  const pwd = authDialog.querySelector('[name="auth-password"]');
  pwd.autocomplete = authMode === 'signup' ? 'new-password' : 'current-password';
  pwd.placeholder = authMode === 'signup' ? 'At least 10 characters' : 'Your password';
  authDialog.querySelectorAll('.auth-tab').forEach(t => {
    t.classList.toggle('is-active', t === tab);
    t.setAttribute('aria-selected', String(t === tab));
  });
  document.getElementById('auth-name-field').hidden = authMode === 'login';
  authDialog.querySelector('.auth-submit').textContent = authMode === 'login' ? 'Log in' : 'Create account';
}));

authDialog.addEventListener('click', event => { if (event.target === authDialog) authDialog.close(); });
onboardDialog.addEventListener('click', event => { if (event.target === onboardDialog) { onboardDialog.close(); runPendingAction(); } });

document.querySelectorAll('[data-open-auth]').forEach(button => button.addEventListener('click', () => openAuth()));

// ── Post-auth routing — role aware ─────────────────────────────────────
const handlePostAuth = (user, opts = {}) => {
  const isSignup = !!opts.isSignup;
  updateAuthLinks();
  if (typeof renderProfile === 'function') renderProfile();
  if (typeof renderCoach === 'function') renderCoach();
  if (typeof renderAdmin === 'function') renderAdmin();
  if (user && user.supabaseToken) {
    syncCurrentUserFromSupabase().then(() => {
      updateAuthLinks();
      if (typeof renderProfile === 'function') renderProfile();
      if (typeof renderCoach === 'function') renderCoach();
      if (typeof renderAdmin === 'function') renderAdmin();
    });
    if (canAccessTrainer(user)) loadAdminSupabaseMembers(true);
  }
  const role = roleOf(user);
  // Role-based auto-routing: staff should land in their own dashboard, never member upsell
  if (role === 'admin' || role === 'manager') {
    if (!document.body.classList.contains('admin-page')) {
      // If on profile or trainer page, or coming from index with ?redirect, go to admin
      if (document.body.classList.contains('profile-page') || document.body.classList.contains('coach-page') || isSignup) {
        window.location.href = 'admin.html?v=31ec89afec52';
        return;
      }
    }
  } else if (role === 'trainer') {
    if (!document.body.classList.contains('coach-page') && !document.body.classList.contains('admin-page')) {
      if (document.body.classList.contains('profile-page') || isSignup) {
        window.location.href = 'trainers.html?v=31ec89afec52';
        return;
      }
    }
  }
  // Member flow
  if (isSignup) openOnboard();
  else runPendingAction();
};

document.getElementById('auth-form').addEventListener('submit', async event => {
  event.preventDefault();
  const errorEl = document.getElementById('auth-error');
  const fail = message => { errorEl.textContent = message; errorEl.hidden = !message; };
  const form = event.target;
  const email = form.querySelector('input[name="auth-email"]').value.trim().toLowerCase();
  const password = form.querySelector('input[name="auth-password"]').value;
  const nameField = form.querySelector('input[name="auth-name"]');
  const name = nameField.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email address.');
  if (authMode === 'signup' && password.length < 10) return fail('Please use at least 10 characters.');
  if (password.length < 6) return fail('Password needs at least 6 characters.');
  if (authMode === 'signup' && name.length < 2) return fail('Please tell us your name.');
  fail('');

  const submit = form.querySelector('[type="submit"]');
  if (submit.disabled) return;
  submit.disabled = true;
  try {
    const remote = await supabaseAuth(authMode, email, password, name);
    if (remote?.needsConfirmation) {
      form.reset();
      authDialog.querySelector('[data-mode="login"]').click();
      const note = document.getElementById('auth-note');
      note.textContent = 'Check your inbox to confirm your email, then log in.';
      note.hidden = false;
      return;
    }
    if (!remote?.token || !remote.id) return fail('Sign-in is unavailable. Please try again later.');
    const record = { name: remote.name, email: remote.email, supabaseId: remote.id,
      supabaseToken: remote.token, supabaseRefreshToken: remote.refreshToken,
      createdAt: remote.createdAt, role: remote.role, supabaseRole: remote.role };
    const users = readUsers();
    users[record.email] = { ...(users[record.email]?.supabaseId === remote.id ? users[record.email] : {}), ...record };
    writeUsers(users);
    previewStore.setItem(SESSION_KEY, record.email);
    
    form.reset();
    authDialog.close();
    await syncCurrentUserFromSupabase();
    handlePostAuth(currentUser(), { isSignup: authMode === 'signup' });
  } catch (error) {
    fail(error.message || 'Sign-in failed. Please try again.');
  } finally {
    submit.disabled = false;
  }
});

// Assessment placeholder
// Assessment: chips + validation + plan generation
const obForm = document.getElementById('onboard-form');
const obState = {};
onboardDialog.querySelectorAll('.ob-chips').forEach(groupEl => {
  groupEl.addEventListener('click', event => {
    const chipButton = event.target.closest('button[data-value]');
    if (!chipButton) return;
    obState[groupEl.dataset.field] = chipButton.dataset.value;
    groupEl.querySelectorAll('button').forEach(b => b.classList.toggle('is-on', b === chipButton));
  });
});
document.getElementById('ob-skip').addEventListener('click', () => { onboardDialog.close(); runPendingAction(); });
onboardDialog.addEventListener('close', () => runPendingAction());

const GOAL_LABELS = { build: 'Build muscle', lose: 'Lose fat', fit: 'Get fit & lean', athlete: 'Athletic performance', strength: 'Strength', endurance: 'Endurance' };
const EXP_LABELS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

const generateMemberPlan = p => {
  const bmr = p.sex === 'female'
    ? 10 * p.weight + 6.25 * p.height - 5 * p.age - 161
    : 10 * p.weight + 6.25 * p.height - 5 * p.age + 5;
  const activity = { 3: 1.4, 4: 1.5, 5: 1.55, 6: 1.65 }[p.days] || 1.45;
  const goalDelta = { build: 0.1, lose: -0.2, fit: -0.05, athlete: 0.05 }[p.goal] || 0;
  const calories = Math.min(3800, Math.max(1200, Math.round(bmr * activity * (1 + goalDelta) / 10) * 10));
  const protein = Math.round(p.weight * 1.8);
  const perMeal = Math.max(20, Math.round(protein / 4));

  const splits = {
    beginner: [
      ['Full body A', ['Goblet squat — 3 × 10', 'Bench press — 3 × 8', 'Seated row — 3 × 10', 'Plank — 3 × 30s']],
      ['Full body B', ['Romanian deadlift — 3 × 8', 'Overhead press — 3 × 8', 'Lat pulldown — 3 × 10', 'Glute bridge — 3 × 12', 'Farmer carry — 3 × 30m']]
    ],
    intermediate: [
      ['Upper body', ['Bench press — 4 × 6', 'Barbell row — 4 × 8', 'Incline dumbbell press — 3 × 10', 'Lat pulldown — 3 × 10', 'Lateral raise — 3 × 12']],
      ['Lower body', ['Back squat — 4 × 6', 'Romanian deadlift — 3 × 8', 'Leg press — 3 × 10', 'Seated leg curl — 3 × 12', 'Standing calf raise — 4 × 12']]
    ],
    advanced: [
      ['Push', ['Bench press — 4 × 5', 'Overhead press — 3 × 8', 'Incline dumbbell press — 3 × 10', 'Weighted dips — 2 × 8']],
      ['Pull', ['Deadlift — 4 × 5', 'Pull-ups — 3 × 6', 'Barbell row — 3 × 8', 'Face pulls — 3 × 12']],
      ['Legs + core', ['Back squat — 4 × 6', 'Romanian deadlift — 3 × 8', 'Walking lunges — 3 × 10 / side', 'Hanging leg raise — 3 × 12']]
    ]
  }[p.experience] || [];

  const finisher = { build: '', lose: 'Bike / rope finisher — 10 min', fit: 'Core circuit — 8 min', athlete: 'Sprints — 6 × 40m' }[p.goal] || '';
  const week = Array.from({ length: p.days }, (_, i) => {
    const [focus, items] = splits[i % splits.length];
    return { label: `Day ${i + 1}`, focus, items: finisher ? [...items, finisher] : items };
  });

  const mealsByDiet = {
    veg: [
      ['Breakfast', `Oats porridge in milk, banana, 1 tbsp peanut butter, paneer bhurji on toast (~${perMeal}g protein)`],
      ['Lunch', `2 rotis, dal, jeera rice small portion, big salad bowl, curd (~${perMeal}g protein)`],
      ['Snack', `Soya chunks fry or roasted chana + buttermilk (~${perMeal}g protein)`],
      ['Dinner', `Paneer sabzi or mixed dal khichdi + veggies, 1 roti (~${perMeal}g protein)`]
    ],
    eggs: [
      ['Breakfast', `4 eggs (2 whole + whites), oats with milk, fruit (~${perMeal}g protein)`],
      ['Lunch', `2 rotis, dal, rice small portion, salad, curd (~${perMeal}g protein)`],
      ['Snack', `3 boiled eggs + sprouts chaat (~${perMeal}g protein)`],
      ['Dinner', `Paneer/tofu sabzi + veggies + 1 roti (~${perMeal}g protein)`]
    ],
    nonveg: [
      ['Breakfast', `Oats + milk + fruit + 3 egg whites (~${perMeal}g protein)`],
      ['Lunch', `150g chicken curry, 2 rotis, rice small, salad (~${perMeal}g protein)`],
      ['Snack', `Greek yogurt / paneer + nuts (~${perMeal}g protein)`],
      ['Dinner', `150g chicken or fish + veggies + 1 roti (~${perMeal}g protein)`]
    ]
  }[p.diet];

  return { calories, protein, week, meals: mealsByDiet };
};

obForm.addEventListener('submit', event => {
  event.preventDefault();
  const errorEl = document.getElementById('ob-error');
  const fail = message => { errorEl.textContent = message; errorEl.hidden = !message; };
  const num = name => parseFloat(obForm.querySelector(`input[name="${name}"]`).value);
  const p = {
    age: num('age'), height: num('height'), weight: num('weight'), target: num('target'),
    sex: obState.sex, goal: obState.goal, experience: obState.experience,
    days: parseInt(obState.days, 10), diet: obState.diet
  };
  if (!(p.age >= 14 && p.age <= 80)) return fail('Age must be between 14 and 80.');
  if (!(p.height >= 120 && p.height <= 230)) return fail('Height must be between 120 and 230 cm.');
  if (!(p.weight >= 30 && p.weight <= 250)) return fail('Enter your current weight in kg.');
  if (!(p.target >= 30 && p.target <= 250)) return fail('Enter your target weight in kg.');
  for (const field of ['sex', 'goal', 'experience', 'diet']) {
    if (!p[field]) return fail('Pick one option in every row below the numbers.');
  }
  if (!p.days) return fail('Pick how many days a week you can train.');
  fail('');

  const user = currentUser();
  if (!user) return fail('Session expired — log in again.');
  const generated = generateMemberPlan(p);
  user.profile = { ...p, ...generated, assessedAt: new Date().toISOString() };
  user.onboarded = true;
  user.mainGoal = { type: p.goal === 'athlete' ? 'endurance' : p.goal, target:p.target, start:p.weight };
  user.goals = (user.goals || []).filter(g => g.id !== 'g-seed');
  user.goalsSeeded = false;
  if (user.activeProgram?.source === 'assessment') user.activeProgram = null;
  saveCurrentUser(user);
  onboardDialog.close();
  if (typeof renderProfile === 'function') renderProfile();
});

// Header: show "Sign in" when logged out, first name (→ profile) when logged in.
const updateAuthLinks=()=>{};
/* ── Role system — single source of truth ────────────────────────────────
   Supabase `profiles.role` is authoritative. Email lists are fallback for
   local demo accounts. Canonical roles: admin (owner), manager, trainer,
   member (default), receptionist.
   Hierarchy: admin > manager > trainer > member.
   - Admin: full access — admin dashboard all tabs, trainer dashboard, member view override
   - Manager: admin dashboard limited (members, reminders, inventory, reports) + trainer access
   - Trainer: trainer dashboard only, no admin
   - Member: profile.html only
   ------------------------------------------------------------------------ */
/* ===========================================================================
   SHARED CORE UTILITIES — promoted here from the dashboard sections (role
   helpers, formatting, gamification points, supabase roster sync, site CMS)
   so this core file is self-contained. js/dashboard.js and js/admin.js load
   after it and re-use these bindings.
   =========================================================================== */
ONYX.ADMIN_EMAILS = ONYX.ADMIN_EMAILS || [];
ONYX.MANAGER_EMAILS = ONYX.MANAGER_EMAILS || [];
ONYX.COACH_EMAILS = ONYX.COACH_EMAILS || [];
const normalizeRole = user => {
  if (!user) return 'guest';
  const raw = String(user.supabaseRole || user.role || '').toLowerCase().trim();
  if (['admin', 'owner'].includes(raw)) return 'admin';
  if (['manager'].includes(raw)) return 'manager';
  if (['trainer', 'coach'].includes(raw)) return 'trainer';
  if (['receptionist', 'staff'].includes(raw)) return 'receptionist';
  const email = String(user.email || '').toLowerCase();
  if (ONYX.ADMIN_EMAILS.map(e => String(e).toLowerCase()).includes(email)) return 'admin';
  if (ONYX.MANAGER_EMAILS.map(e => String(e).toLowerCase()).includes(email)) return 'manager';
  if (ONYX.COACH_EMAILS.map(e => String(e).toLowerCase()).includes(email)) return 'trainer';
  return 'member';
};
const roleOf = user => normalizeRole(user);
const isAdminStrict = user => roleOf(user) === 'admin';
const isManagerStrict = user => roleOf(user) === 'manager';
const isTrainerStrict = user => roleOf(user) === 'trainer';
const isAdmin = user => roleOf(user) === 'admin'; // strict admin only
const isManager = user => ['admin', 'manager'].includes(roleOf(user)); // admin has manager perms
const isTrainer = user => ['admin', 'manager', 'trainer'].includes(roleOf(user)); // admin/manager can access trainer
const isCoach = isTrainer; // legacy alias
const isMember = user => roleOf(user) === 'member';
const isReceptionist = user => roleOf(user) === 'receptionist';
const canAccessAdmin = isManager; // admin + manager
const canAccessTrainer = isTrainer; // admin + manager + trainer

const routeByRole = user => {
  if (!user) return;
  const role = roleOf(user);
  const body = document.body;
  const onAdmin = body.classList.contains('admin-page');
  const onCoach = body.classList.contains('coach-page');
  const onProfile = body.classList.contains('profile-page');
  // Admin/Manager should live in admin.html, Trainer in trainers.html, Member in profile.html
  if ((role === 'admin' || role === 'manager') && !onAdmin) {
    // Avoid redirect loop from index — only auto-route when coming from auth or profile/coach pages
    if (onProfile || onCoach || window.location.pathname.includes('profile.html') || window.location.pathname.includes('trainers.html')) {
      window.location.href = 'admin.html?v=31ec89afec52';
    }
  } else if (role === 'trainer' && !onCoach && !onAdmin) {
    if (onProfile) {
      window.location.href = 'trainers.html?v=31ec89afec52';
    }
  } else if (role === 'member' && (onAdmin || onCoach)) {
    window.location.href = 'profile.html?v=31ec89afec52';
  }
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dayKey = (d = new Date()) => d.toLocaleDateString('en-CA');
const fmtDate = iso => {
  try { return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch { return '—'; }
};
const planMonths = plan => {
  if (!plan) return 0;
  const m = String(plan).trim().match(/^(\d+)\s*months?(?:\s*membership)?/i);
  if (m) return parseInt(m[1], 10);
  if (/^monthly/i.test(plan)) return 1;
  if (/single PT/i.test(plan)) return 1;
  if (/PT pack/i.test(plan)) return 3;
  return 1;
};
const addMonths = (date, n) => { const d = new Date(date); d.setMonth(d.getMonth() + n); return d; };

// One attendance day per member in Kharar. All views derive their counts from visits.
const clubZone = 'Asia/Kolkata';
const clubDateFormat = new Intl.DateTimeFormat('sv-SE',{timeZone:clubZone});
const visitDay = (at=Date.now()) => clubDateFormat.format(new Date(at));
const clubClock = (at=Date.now()) => new Date(new Date(at).getTime()+19800000);
const visitTime = at => new Date(at).toLocaleTimeString('en-IN',{timeZone:clubZone,hour:'numeric',minute:'2-digit'});
const visitLabel = at => new Date(at).toLocaleDateString('en-IN',{timeZone:clubZone,day:'numeric',month:'short',year:'numeric'});
const visitDaysAgo = n => visitDay(Date.now()-n*86400000);
const visitMethods = {desk:'Front desk',manual:'Member',reception:'Front desk',trainer:'Trainer',code:'Pass code',qr:'QR pass',geo:'Location',nfc:'NFC',pt:'Training session'};
function reconcileVisits(u){
  const unique=new Map();
  const source=Array.isArray(u.visits)?u.visits:(u.checkins||[]).map(d=>({at:d+'T12:00:00+05:30',method:'manual'}));
  for(const v of source.filter(v=>v && Number.isFinite(Date.parse(v.at)) && Date.parse(v.at)<=Date.now()).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))){
    const key=visitDay(v.at);
    if(key<visitDay()&&!v.out){
      v.out=key+'T23:59:59.999+05:30';
      v.autoClosed=true;
    }
    if(!unique.has(key))unique.set(key,v);
  }
  u.visits=[...unique.values()];
  u.checkins=[...unique.keys()];
  return u;
}
function visitBlock(u){
  if(!u || !isMember(u))return 'Member account required';
  if(u.suspended)return 'Account suspended';
  if(!u.plan)return 'No active plan';
  if(u.pendingPayment || u.membershipStatus==='pending')return 'Payment pending';
  if(u.expiresAt && !(Date.parse(u.expiresAt)>Date.now()))return 'Plan expired';
  if(u.activatedAt && !(Date.parse(u.activatedAt)<=Date.now()))return 'Plan not started';
  if(u.membershipStatus && u.membershipStatus!=='active')return 'Inactive plan';
  return '';
}
const todayVisit = u => u.visits?.find(v=>visitDay(v.at)===visitDay());
const visitState = u => {
  const v=todayVisit(u);
  return v ? v.out?'Checked out':'Checked in' : visitBlock(u)||'Ready to check in';
};
function visitAction(email,action,method,proof=''){
  const users=readUsers(), actor=currentUser(),u=users[email];
  const fail=message=>({error:true,message});
  if(!actor || !u || !isMember(u) || actor.suspended)return fail('Account unavailable');
  const own=isMember(actor)&&actor.email===email;
  const staff=canAccessAdmin(actor)||(isTrainerStrict(actor)&&u.assignedCoach===actor.email);
  if(!own&&!staff)return fail('You cannot manage this member.');
  const v=todayVisit(u);
  if(action==='out'){
    if(!v||v.out)return fail('There is no open visit today.');
    v.out=new Date().toISOString();
  }else{
    if(action!=='in')return fail('Unknown action');
    if(v)return fail('Attendance already recorded today.');
    if(visitBlock(u))return fail(visitBlock(u));
    if(own && previewStore.getItem('staffOnly'))return fail('Show your member pass at reception.');
    if(own)method='manual';
    else if(proof){
      if(!u.passSecret || !u.memberId)return fail('Open the member pass first.');
      const ok=[slotNow(),slotNow()-1].some(s=>proof===passCode(u,s)||proof===qrPayload(u,s));
      if(!ok)return fail('Invalid or expired pass. Try the latest code.');
      method=proof.startsWith('O1.')?'qr':'code';
    }else if(method!=='pt')method=isTrainerStrict(actor)?'trainer':'desk';
    u.visits.push({at:new Date().toISOString(),method});
    reconcileVisits(u);
  }
  try{writeUsers(users)}catch{return fail('Visit could not be saved. Check browser storage and retry.')}
  return {user:u,message:action==='in'?'Checked in':'Checked out'};
}
function renderRegister(anchor,roster,refresh){
  const target=document.getElementById(anchor);
  if(!target)return;
  let panel=document.getElementById('club-register');
  if(!panel){
    panel=document.createElement('details');
    panel.id='club-register';
    panel.innerHTML='<summary><span>Attendance desk</span><small></small></summary><div class="reg-tools"><input type="search" aria-label="Find a member by name or pass ID" placeholder="Name or pass ID"><select aria-label="Attendance status"><option value="">All members</option><option>Checked in</option><option>Checked out</option><option>Ready to check in</option></select><input type="date" aria-label="View visits by club date"></div><p class="reg-note">Today · India time · One visit per member. Use a member pass or record a staff check-in.</p><div class="reg-feedback" role="status"></div><div class="reg-rows"></div>';
    target.after(panel);
  }
  const field=panel.querySelector('input'), filter=panel.querySelector('select'), rows=panel.querySelector('.reg-rows'), feedback=panel.querySelector('[role=status]');
  const directory=readUsers();
  const members=roster.map(m=>directory[m.email]).filter(Boolean);
  staffBrief(anchor,members);
  const calendar=panel.querySelector('input[type=date]');
  if(!calendar.value||calendar.value===calendar.max)calendar.value=visitDay();
  calendar.max=visitDay();
  const count=members.filter(todayVisit).length;
  panel.querySelector('small').textContent=members.filter(m=>{const v=todayVisit(m);return v&&!v.out}).length+' inside · '+count+' visits today';
  if(isAdminStrict(currentUser()))ownerAttendance(panel,members,refresh);
  function draw(){
    const q=field.value.trim().toLowerCase();
    const date=calendar.value||visitDay();
    const history=date!==visitDay();
    filter.disabled=history;
    panel.querySelector('.reg-note').textContent=history?'Visit history · India time · Read only':'Today · India time · One visit per member. Use a member pass or record a staff check-in.';
    const relevant=m=>m.visits.find(v=>visitDay(v.at)===date);
    const matches=members.filter(m=>(history?!!relevant(m):!filter.value||filter.value===visitState(m))&&[m.name,m.memberId].some(x=>x?.toLowerCase().includes(q)));
    rows.innerHTML=matches.map(m=>{
      const v=relevant(m),status=history?'Visited':visitState(m);
      return '<div class="reg-row"><div><strong>'+esc(m.name)+'</strong><small>'+esc(status)+(v?' · '+visitTime(v.at)+(v.out?' – '+visitTime(v.out):'')+' · '+esc(visitMethods[v.method]||'Visit')+(v.autoClosed?' · Auto-closed':''):'')+'</small></div>'+
        (history||v?.out||(!v&&visitBlock(m))?'':'<button type="button" data-visit="'+esc(m.email)+'" data-direction="'+(v?'out':'in')+'">'+(v?'Check out':'Check in')+'</button>')+'</div>';
    }).join('')||'<p class="reg-note">No matching members.</p>';
  }
  field.oninput=filter.onchange=calendar.onchange=()=>{feedback.textContent="";draw()};
  rows.onclick=event=>{
    const btn=event.target.closest('[data-visit]');if(!btn)return;
    const m=getMember(btn.dataset.visit),action=btn.dataset.direction;
    if(!m)return;
    const selectedDay=visitDay();
    const dialog=document.createElement('dialog');
    dialog.className='visit-confirm';
    dialog.setAttribute('aria-label','Confirm attendance');
    dialog.innerHTML='<form><small>Attendance desk · Demo</small><h2>'+esc(m.name)+'</h2><p>'+esc(m.plan||'')+' · '+esc(visitState(m))+'</p>'+
      (action==='in'&&m.passSecret?'<label>Optional pass code or QR text<input maxlength="80" autocomplete="off" placeholder="Leave blank for staff check-in"></label>':'')+
      '<p role="status"></p><div><button type="button">Cancel</button><button type="submit">Confirm check-'+action+'</button></div></form>';
    document.body.append(dialog);
    dialog.onclose=()=>dialog.remove();
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      if(selectedDay!==visitDay()){dialog.close();refresh();feedback.textContent='The club date changed. Select a member again.';return}
      const res=visitAction(m.email,action,'desk',dialog.querySelector('input')?.value.trim()||'');
      if(res.error){dialog.querySelector('[role=status]').textContent=res.message;return}
      dialog.close();
      feedback.textContent=m.name+' · '+res.message+' at '+visitTime(Date.now());
      refresh();
    };
    dialog.showModal();
  };
  draw();
}
const cyrb53 = (str, seed = 0) => {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
};
const slotNow = () => Math.floor(Date.now() / 30000);
const memberPass = user => {
  if (!user.memberId || !user.passSecret) {
    const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const pick = n => {
      const buf = new Uint32Array(n);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(buf);
      else for (let i = 0; i < n; i++) buf[i] = Math.floor(Math.random() * 4294967296);
      return buf;
    };
    let id = '';
    pick(6).forEach(v => { id += abc[v % abc.length]; });
    let secret = '';
    pick(4).forEach(v => { secret += v.toString(16).padStart(8, '0'); });
    user.memberId = 'ONYX-' + id;
    user.passSecret = secret;
    saveCurrentUser(user);
  }
  return user;
};
const passCode = (user, slot) => {
  const s = slot === undefined ? slotNow() : slot;
  return String(cyrb53(`${user.passSecret}|${s}`) % 1000000).padStart(6, '0');
};
const qrPayload = (user, slot) => {
  const s = slot === undefined ? slotNow() : slot;
  return `O1.${user.memberId.slice(5)}.${passCode(user, s)}.${s}`;
};

const calcStreak = checkins => {
  const set = new Set(checkins || []);
  let i=set.has(visitDay())?0:1, streak=0;
  while(set.has(visitDaysAgo(i++)))streak++;
  return streak;
};

const getMember = email => { const users = readUsers(); return users[email] || null; };
const saveMember = m => { const users = readUsers(); const prev = users[m.email]; if(prev?.visits){m.visits=prev.visits;m.checkins=prev.checkins} users[m.email] = m; writeUsers(users); return syncRecordToSupabase(m, prev); };

/* Diet targets: trainer plan wins, else assessment template, else sensible default. */
const getDietTargets = user => {
  const d = user.customDiet;
  if (d && d.calories) return { kcal: d.calories, p: d.protein || 0, c: d.carbs || 0, f: d.fat || 0 };
  const p = user.profile;
  if (p && p.calories) return { kcal: p.calories, p: p.protein || 0, c: Math.round(p.calories * 0.45 / 4), f: Math.round(p.calories * 0.25 / 9) };
  return { kcal: 2400, p: 150, c: 270, f: 65 };
};
const lastNDayKeys = n => {
  const out = [];
  for (let i = 0; i < n; i++) { const d = new Date(); d.setDate(d.getDate() - i); out.push(dayKey(d)); }
  return out;
};
const sumMacroDay = (user, key, k) => ((user.foodLog || {})[key] || []).reduce((a, e) => a + (+e[k] || 0), 0);
const mergedWeights = (user, extra = []) => {
  const all = [...(user.measurements || []).filter(m => +m.weight > 0).map(m => ({ d: String(m.d || '').slice(0, 10), weight: +m.weight })), ...extra];
  const uniq = [];
  all.forEach(w => { const i = uniq.findIndex(u => u.d === w.d); if (i >= 0) uniq[i] = w; else uniq.push(w); });
  return uniq.sort((a, b) => String(a.d).localeCompare(String(b.d)));
};const LEVELS = [[0, 'Rookie'], [100, 'Regular'], [250, 'Committed'], [500, 'Grinder'], [1000, 'Athlete'], [1750, 'Elite'], [2750, 'Legend'], [4000, 'Icon']];
const levelOf = pts => {
  let idx = 0;
  LEVELS.forEach(([need], i) => { if (pts >= need) idx = i; });
  const next = LEVELS[idx + 1] || null;
  const base = LEVELS[idx][0];
  const pct = next ? Math.min(100, Math.round(((pts - base) / (next[0] - base)) * 100)) : 100;
  return { n: idx + 1, name: LEVELS[idx][1], pts, next: next ? next[0] : null, pct };
};
const proteinStreak = u => {
  const tg = getDietTargets(u).p || 0;
  if (!tg) return 0;
  const keys = lastNDayKeys(30);
  let n = 0;
  const start = sumMacroDay(u, keys[0], 'p') >= tg ? 0 : 1;
  for (let i = start; i < keys.length; i++) {
    if (sumMacroDay(u, keys[i], 'p') >= tg) n++;
    else break;
  }
  return n;
};
const logStreak = u => {
  const keys = lastNDayKeys(60);
  let n = 0;
  const start = ((u.foodLog || {})[keys[0]] || []).length ? 0 : 1;
  for (let i = start; i < keys.length; i++) {
    if (((u.foodLog || {})[keys[i]] || []).length) n++;
    else break;
  }
  return n;
};
const weightGoalPct = u => {
  const mg = u.mainGoal || {};
  const ws = mergedWeights(u);
  const target = +mg.target > 0 ? +mg.target : (u.profile && +u.profile.target) || 0;
  if (!target || !ws.length) return 0;
  const start = +mg.start > 0 ? +mg.start : ws[0].weight;
  const cur = ws[ws.length - 1].weight;
  const total = Math.abs(target - start);
  if (!total) return 0;
  const done = target < start ? start - cur : cur - start;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
};
const CHALLENGES = [
  { id: 'first', emoji: '👣', name: 'First Check-In', desc: 'Walk through the door once.', target: 1, reward: 25, prog: u => (u.visits || []).length },
  { id: 'streak7', emoji: '🔥', name: 'Week Warrior', desc: '7-day check-in streak.', target: 7, reward: 50, prog: u => calcStreak(u.checkins) },
  { id: 'streak30', emoji: '♾️', name: 'Unstoppable', desc: '30-day check-in streak.', target: 30, reward: 200, prog: u => calcStreak(u.checkins) },
  { id: 'club100', emoji: '💯', name: 'Century Club', desc: '100 all-time visits.', target: 100, reward: 300, prog: u => (u.visits || []).length },
  { id: 'steps10k', emoji: '👟', name: '10K Day', desc: '10,000 steps in one day.', target: 10000, reward: 60, prog: u => Math.max(0, ...Object.values(u.stepsLog || {})) },
  { id: 'steps70k', emoji: '🚀', name: 'Step Machine', desc: '70,000 steps in 7 days.', target: 70000, reward: 120, prog: u => lastNDayKeys(7).reduce((a, k) => a + ((u.stepsLog || {})[k] || 0), 0) },
  { id: 'protein5', emoji: '🍗', name: 'Protein Streak', desc: 'Hit protein 5 days straight.', target: 5, reward: 100, prog: u => proteinStreak(u) },
  { id: 'log7', emoji: '📝', name: 'Consistent Logger', desc: 'Log food 7 days straight.', target: 7, reward: 80, prog: u => logStreak(u) },
  { id: 'pr1', emoji: '🏅', name: 'PR Hunter', desc: 'Log your first PR.', target: 1, reward: 50, prog: u => (u.prs || []).length },
  { id: 'squat', emoji: '🦵', name: 'Squat PR', desc: 'Log a squat personal record.', target: 1, reward: 60, prog: u => (u.prs || []).filter(r => /squat/i.test(r.lift || '')).length },
  { id: 'workouts50', emoji: '⚒️', name: 'Half Century', desc: 'Complete 50 workouts.', target: 50, reward: 150, prog: u => Object.keys(u.workoutDone || {}).length },
  { id: 'goal100', emoji: '🎯', name: 'Goal Crusher', desc: 'Reach your weight goal.', target: 100, reward: 150, prog: u => weightGoalPct(u) },
  { id: 'transform4', emoji: '📸', name: 'Transformation', desc: 'Log 4 weekly check-ins.', target: 4, reward: 120, prog: u => u.checkinCount || 0 },
  { id: 'early5', emoji: '🌅', name: 'Early Bird', desc: '5 check-ins before 8 AM.', target: 5, reward: 70, prog: u => (u.visits || []).filter(v => clubClock(v.at).getUTCHours() < 8).length }
];
const pointsOf = u => {
  if (!u) return 0;
  const visits = (u.visits || []).length;
  const workouts = Object.keys(u.workoutDone || {}).length;
  const foodDays = Object.keys(u.foodLog || {}).filter(k => (u.foodLog[k] || []).length).length;
  const prs = (u.prs || []).length;
  const measures = (u.measurements || []).length;
  const goalsDone = (u.goals || []).filter(g => g.done).length;
  const checkins = u.checkinCount || 0;
  let pts = visits * 10 + workouts * 20 + foodDays * 5 + prs * 50 + measures * 10 + goalsDone * 100 + checkins * 30;
  CHALLENGES.forEach(c => {
    let cur = 0;
    try { cur = c.prog(u) || 0; } catch (err) { cur = 0; }
    if (cur >= c.target) pts += c.reward;
  });
  return pts;
};const pushNotif = (u, icon, text) => {
  u.notifs = u.notifs || [];
  u.notifs.unshift({ id: 'n' + Date.now().toString(36) + Math.floor(Math.random() * 90 + 10), icon, text: String(text).slice(0, 200), at: new Date().toISOString(), read: false });
  if (u.notifs.length > 30) u.notifs.length = 30;
};
const coachList = () => (adminSupabaseState.loaded ? adminSupabaseState.members : Object.values(readUsers()))
  .filter(u => u && isTrainerStrict(u) && !u.suspended && u.name);
const PLAN_PRICES = { 'Monthly': 1999, '3 months': 5499, '6 months': 9999, '12 months': 17999 };
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const adminMembersEndpoint = () => ONYX.SUPABASE_URL
  ? `${ONYX.SUPABASE_URL.replace(/\/$/, '')}/functions/v1/admin-members`
  : '';
let adminSupabaseState = { token: '', loading: false, loaded: false, error: '', members: [] };

const normalizeSupabaseDate = value => {
  if (!value) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? `${value}T00:00:00.000Z` : String(value);
};
const remoteAdminMember = raw => ({
  ...stripSupabaseAppData(raw.appData || {}),
  id: raw.id || raw.email,
  supabaseId: raw.id || null,
  email: raw.email || '',
  name: raw.fullName || raw.name || raw.email || 'Member',
  phone: raw.phone || '',
  role: raw.role || 'member',
  supabaseRole: raw.role || 'member',
  createdAt: raw.createdAt || null,
  plan: raw.plan || null,
  activatedAt: normalizeSupabaseDate(raw.membershipStartsAt),
  expiresAt: normalizeSupabaseDate(raw.membershipEndsAt),
  membershipStatus: raw.membershipStatus || (raw.plan ? 'active' : 'none'),
  paymentReference: raw.paymentReference || null,
  assignedCoach: raw.assignedCoachEmail || null,
  suspended: !!raw.suspended,
  pendingPayment: raw.membershipStatus === 'pending' && raw.plan ? { plan: raw.plan, ref: raw.paymentReference || '' } : null,
  _adminSource: 'supabase'
});

const shadowSharedMembers = members => {
  const users = readUsers();
  let changed = false;
  (members || []).forEach(member => {
    if (!member || !member.email) return;
    const existing = users[member.email] || {};
    const merged = {
      ...existing,
      ...member,
      email: member.email,
      name: member.name || existing.name || member.email,
      supabaseId: member.supabaseId || existing.supabaseId || null,
      role: member.supabaseRole || member.role || existing.role || 'member',
      supabaseRole: member.supabaseRole || member.role || existing.supabaseRole || 'member',
      phone: member.phone || existing.phone || '',
      assignedCoach: member.assignedCoach || null,
      suspended: typeof member.suspended === 'boolean' ? member.suspended : !!existing.suspended,
      _sharedSyncedAt: new Date().toISOString()
    };
    users[member.email] = merged;
    changed = true;
  });
  if (changed) writeUsers(users);
};

const loadAdminSupabaseMembers = async (force = false) => {
  const user = currentUser();
  const endpoint = adminMembersEndpoint();
  if (!user || !user.supabaseToken || !endpoint || !canAccessTrainer(user)) return [];
  let token = await ensureSupabaseToken(user);
  if (!token) token = user.supabaseToken;
  if (!force && adminSupabaseState.loading) return adminSupabaseState.members;
  if (!force && adminSupabaseState.loaded && adminSupabaseState.token === token) return adminSupabaseState.members;
  adminSupabaseState = { ...adminSupabaseState, token, loading: true, error: '' };
  const attempt = async tok => {
    const response = await tour.api(endpoint, {
      headers: {
        apikey: ONYX.SUPABASE_KEY,
        Authorization: `Bearer ${tok}`
      }
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(payload.error || payload.message || payload.msg || `HTTP ${response.status}`);
      err.status = response.status;
      throw err;
    }
    return payload;
  };
  try {
    let payload;
    try {
      payload = await attempt(token);
    } catch (firstError) {
      // 401 = expired/invalid session; TypeError ("Failed to fetch") = the
      // gateway rejected the request before a readable response reached us.
      // In both cases one silent token refresh + retry is worth trying.
      const retriable = firstError.status === 401 || firstError.name === 'TypeError';
      const renewed = retriable && user.supabaseRefreshToken ? await refreshSupabaseSession(currentUser() || user) : null;
      if (!retriable || renewed === null) throw firstError;
      token = renewed;
      payload = await attempt(token);
    }
    adminSupabaseState = {
      token,
      loading: false,
      loaded: true,
      error: '',
      members: (payload.members || []).filter(m => !(m.suspended &&
        /^onyx-e2e-(member|trainer)-[a-f0-9]{10}@example\.invalid$/i.test(m.email))).map(remoteAdminMember)
    };
    if (currentUser()?.supabaseId === user.supabaseId) shadowSharedMembers(adminSupabaseState.members);
  } catch (error) {
    adminSupabaseState = {
      ...adminSupabaseState,
      token,
      loading: false,
      loaded: true,
      error: error && error.message ? error.message : 'sync failed'
    };
  }
  if (document.body.classList.contains('admin-page') && typeof renderAdmin === 'function') renderAdmin();
  if (document.body.classList.contains('coach-page') && typeof renderCoach === 'function') renderCoach();
  if (document.body.classList.contains('profile-page') && typeof renderProfile === 'function') renderProfile();
  return adminSupabaseState.members;
};const SITE_KEY = 'onyx-site-content';
const readSiteLocal = () => {
  try { return JSON.parse(previewStore.getItem(SITE_KEY) || '{}') || {}; }
  catch (err) { return {}; }
};
const writeSiteLocal = v => previewStore.setItem(SITE_KEY, JSON.stringify(v));
let siteSharedState = { loading: false, loaded: false, error: '', data: null };
const siteData = () => (siteSharedState.loaded && !siteSharedState.error && siteSharedState.data ? siteSharedState.data : readSiteLocal());
const loadRemoteSiteContent = async (force = false) => {
  if (!(ONYX.SUPABASE_URL && ONYX.SUPABASE_KEY)) return siteData();
  if (!force && siteSharedState.loading) return siteSharedState.data;
  if (!force && siteSharedState.loaded) return siteSharedState.data;
  siteSharedState = { ...siteSharedState, loading: true, error: '' };
  try {
    const response = await tour.api(`${ONYX.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/site_content?id=eq.1&select=payload`, {
      headers: {
        apikey: ONYX.SUPABASE_KEY,
        Authorization: `Bearer ${ONYX.SUPABASE_KEY}`,
        Accept: 'application/json'
      }
    });
    const payload = await response.json().catch(() => []);
    if (!response.ok) throw new Error(payload && payload.message ? payload.message : `HTTP ${response.status}`);
    const data = payload && payload[0] && payload[0].payload ? payload[0].payload : {};
    siteSharedState = { loading: false, loaded: true, error: '', data };
    writeSiteLocal(data);
    applySiteContent();
    if (typeof renderAdminSite === 'function') renderAdminSite();
  } catch (error) {
    siteSharedState = { ...siteSharedState, loading: false, loaded: true, error: error && error.message ? error.message : 'sync failed' };
  }
  return siteSharedState.data;
};
const SITE_DEFAULT_PRICES = { 'Monthly': 1999, '3 months': 5499, '6 months': 9999, '12 months': 17999 };
const SITE_PLAN_MONTHS = { 'Monthly': 1, '3 months': 3, '6 months': 6, '12 months': 12 };
const siteDefaults = { faqHTML: null, hoursText: null, phoneHref: null, phoneText: null, emailText: null, addressHTML: null };
const captureSiteDefaults = () => {
  if (siteDefaults.faqHTML === null) {
    const list = document.querySelector('#faq .faq-list');
    siteDefaults.faqHTML = list ? list.innerHTML : null;
  }
  if (siteDefaults.hoursText === null) {
    document.querySelectorAll('.visit-grid > div').forEach(div => {
      const label = div.querySelector('span');
      if (label && label.textContent.trim() === 'HOURS') {
        const p = div.querySelector('p');
        siteDefaults.hoursText = p ? p.textContent : null;
      }
      if (label && label.textContent.trim() === 'CALL US') {
        const a = div.querySelector('a');
        siteDefaults.phoneHref = a ? a.getAttribute('href') : null;
        siteDefaults.phoneText = a ? a.textContent : null;
      }
      if (label && label.textContent.trim() === 'EMAIL') {
        const a = div.querySelector('a');
        siteDefaults.emailText = a ? a.textContent : null;
      }
      if (label && label.textContent.trim() === 'ADDRESS') {
        siteDefaults.addressHTML = div.querySelector('p') ? div.querySelector('p').innerHTML : null;
      }
    });
  }
};
const applySiteContent = () => {
  captureSiteDefaults();
  const site = siteData();
  document.querySelectorAll('.wordmark').forEach(mark=>{
    const brand=(site.brand||'ONYX').toUpperCase();
    mark.replaceChildren(document.createElement('span'),brand);
    mark.setAttribute('aria-label',brand+' home');
    mark.classList.toggle('custom-mark',brand.length>5);
  });
  const prices = site.prices || {};
  Object.keys(SITE_DEFAULT_PRICES).forEach(plan => {
    const val = parseFloat(prices[plan]);
    PLAN_PRICES[plan] = val > 0 ? Math.round(val) : SITE_DEFAULT_PRICES[plan];
  });
  document.querySelectorAll('.plan-card[data-plan]').forEach(card => {
    const plan = card.dataset.plan;
    const val = PLAN_PRICES[plan];
    const strong = card.querySelector('.plan-price strong');
    if (strong) strong.textContent = inr(val);
    card.dataset.price = inr(val);
    const perMo = card.querySelectorAll('ul li')[2];
    const mo = SITE_PLAN_MONTHS[plan] || 1;
    if (perMo) perMo.textContent = `≈ ${inr(Math.round(val / mo))} / month`;
  });
  document.querySelectorAll('.hero-trust strong,#membership strong').forEach(el=>{
    if(/^₹[0-9,]+( \/ month)?$/.test(el.textContent))el.textContent=inr(PLAN_PRICES.Monthly)+(el.closest('.hero-trust')?' / month':'');
  });
  const mem = document.getElementById('membership');
  let banner = document.getElementById('cms-offer');
  if (mem && site.offer && site.offer.active && site.offer.title) {
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'cms-offer';
      banner.className = 'cms-offer';
      mem.prepend(banner);
    }
    banner.innerHTML = `<strong>${esc(site.offer.title)}</strong>${site.offer.text ? `<span>${esc(site.offer.text)}</span>` : ''}`;
  } else if (banner) {
    banner.remove();
  }
  let announce = document.getElementById('cms-announce');
  if (site.announcement && site.announcement.active && site.announcement.text && !previewStore.getItem('onyx-ann-x')) {
    if (!announce) {
      announce = document.createElement('div');
      announce.id = 'cms-announce';
      announce.className = 'cms-announce';
      document.body.prepend(announce);
    }
    announce.innerHTML = `<span>${esc(site.announcement.text)}</span><button type="button" id="cms-announce-x" aria-label="Dismiss">×</button>`;
    document.getElementById('cms-announce-x').addEventListener('click', () => {
      previewStore.setItem('onyx-ann-x', '1');
      announce.remove();
    });
  } else if (announce) {
    announce.remove();
  }
  const list = document.querySelector('#faq .faq-list');
  if (list) {
    if (Array.isArray(site.faqs) && site.faqs.length) list.innerHTML = site.faqs.map(f => `<details><summary>${esc(f.q)}<span aria-hidden="true"></span></summary><p>${esc(f.a)}</p></details>`).join('');
    else if (siteDefaults.faqHTML !== null) list.innerHTML = siteDefaults.faqHTML;
  }
  const contact = site.contact || {};
  document.querySelectorAll('.visit-grid > div').forEach(div => {
    const label = div.querySelector('span');
    if (!label) return;
    const key = label.textContent.trim();
    if (key === 'HOURS') {
      const p = div.querySelector('p');
      if (p) p.textContent = contact.hours || siteDefaults.hoursText || p.textContent;
    }
    if (key === 'CALL US') {
      const a = div.querySelector('a');
      if (!a) return;
      if (contact.phone) {
        const digits = String(contact.phone).replace(/\D/g, '');
        if (digits.length >= 10) {
          ONYX.WHATSAPP = digits;
          ONYX.PHONE = '+' + digits;
          a.href = 'tel:+' + digits;
          a.textContent = '+' + digits.slice(0, 2) + ' ' + digits.slice(2);
        }
      } else {
        if (siteDefaults.phoneHref) a.href = siteDefaults.phoneHref;
        if (siteDefaults.phoneText) a.textContent = siteDefaults.phoneText;
      }
    }
    if (key === 'EMAIL') {
      const a = div.querySelector('a');
      if (!a) return;
      if (contact.email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.email)) {
        a.href = 'mailto:' + contact.email;
        a.textContent = contact.email;
      } else if (siteDefaults.emailText) {
        a.textContent = siteDefaults.emailText;
      }
    }
    if (key === 'ADDRESS') {
      const p = div.querySelector('p');
      if (!p) return;
      if (contact.address) {
        const map = p.querySelector('.visit-map');
        p.innerHTML = `${esc(contact.address)}<br />`;
        if (map) p.appendChild(map);
      } else if (siteDefaults.addressHTML) {
        p.innerHTML = siteDefaults.addressHTML;
      }
    }
  });
};// First paint — deferred to DOMContentLoaded so it runs AFTER every chunk
// (js/dashboard.js, js/admin.js) has been evaluated: deferred scripts always
// execute before DOMContentLoaded fires. Chunk-provided renderers are guarded
// with typeof so pages that don't ship a chunk skip them cleanly.
window.addEventListener('DOMContentLoaded', () => {
  applySiteContent();
  updateAuthLinks();
  if (!currentUser()?.supabaseToken && typeof renderProfile === 'function') renderProfile();
  if (typeof renderCoach === 'function') renderCoach();
  if (typeof renderAdmin === 'function') renderAdmin();
  loadRemoteSiteContent();
  const bootUser = currentUser();
  if (bootUser && bootUser.supabaseToken) {
    syncCurrentUserFromSupabase().then(() => {
      updateAuthLinks();
      if (typeof renderProfile === 'function') renderProfile();
      if (typeof renderCoach === 'function') renderCoach();
      if (typeof renderAdmin === 'function') renderAdmin();
    });
    if (canAccessTrainer(bootUser)) loadAdminSupabaseMembers();
  }
});


// Demo privacy controls: make the browser-only nature of the prototype actionable.
(() => {
  const exportButton = document.getElementById('pf-export');
  const deleteButton = document.getElementById('pf-delete-device'); if(deleteButton)deleteButton.hidden=true;
  const safeUser = () => {
    const user = currentUser();
    if (!user) return null;
    const copy = JSON.parse(JSON.stringify(user));
    // The local password record is stored as { pass, salt, algo } (see the
    // signup path) — deleting `password`/`hash` only removed keys that never
    // exist, so the PBKDF2 hash and salt were exported in the JSON file.
    // Supabase session tokens and the pass-code seed (passSecret, which the
    // reception check-in validates against) must never leave the browser.
    ['pass', 'password', 'hash', 'salt', 'algo', 'supabaseToken', 'supabaseRefreshToken', 'passSecret']
      .forEach(key => { delete copy[key]; });
    return copy;
  };
  exportButton?.addEventListener('click', () => {
    const data = safeUser();
    if (!data) return;
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), member: data }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = 'onyx-my-data.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  deleteButton?.addEventListener('click', () => {
    if (!window.confirm('Delete ONYX data from this device? This cannot be undone.')) return;
    endSession();
    for (const store of [previewStore, previewStore]) {
      Object.keys(store).filter(key => /^onyx[-_]/i.test(key)).forEach(key => store.removeItem(key));
    } window.location.href = 'index.html?v=31ec89afec52';
  });
})();

// Installable shell for the demo. Private/member data is deliberately not cached by the service worker.

// === MEMORIES WALL ENHANCED — zoom + explore more, super smooth ===
(() => {
  const grid = document.getElementById('memory-grid');
  const extra = document.getElementById('memory-extra');
  const exploreBtn = document.getElementById('memory-explore');
  if (!grid) return;

  // Create lightbox dialog if not exists
  let lightbox = document.getElementById('memory-lightbox');
  if (!lightbox) {
    document.body.insertAdjacentHTML('beforeend', `
      <dialog class="memory-lightbox" id="memory-lightbox" aria-labelledby="memory-lightbox-title">
        <button type="button" class="plans-close" aria-label="Close memory"><svg aria-hidden="true" class="move-icon cross" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l14 14M19 5 5 19"/></svg></button>
        <div class="memory-lightbox-grid">
          <div class="memory-lightbox-image"><img id="memory-lightbox-img" alt="" /></div>
          <div class="memory-lightbox-copy">
            <p class="eyebrow" id="memory-lightbox-eyebrow">ONYX MEMORY</p>
            <h3 id="memory-lightbox-title">Moment</h3>
            <p id="memory-lightbox-story"></p>
            <div class="memory-lightbox-meta">TAP OUTSIDE OR PRESS ESC TO CLOSE · ONYX ATHLETIC CLUB · KHARAR</div>
          </div>
        </div>
      </dialog>
    `);
    lightbox = document.getElementById('memory-lightbox');
  }

  const imgEl = document.getElementById('memory-lightbox-img');
  const titleEl = document.getElementById('memory-lightbox-title');
  const eyebrowEl = document.getElementById('memory-lightbox-eyebrow');
  const storyEl = document.getElementById('memory-lightbox-story');

  const MEMORY_IMAGES = {
    '01': 'assets/memory-5k.jpg',
    '02': 'assets/memory-post-class.jpg',
    '03': 'assets/memory-pr-bell.jpg',
    '04': 'assets/memory-friday-lifts.jpg',
    '05': 'assets/memory-6am-crew.jpg',
    '06': 'assets/memory-community-wod.jpg',
    '07': 'assets/memory-recovery.jpg',
    '08': 'assets/memory-coach-corner.jpg'
  };

  const closeLightbox = () => {
    if (!lightbox.open) return;
    if (lightbox.classList.contains('is-closing')) return;
    lightbox.classList.add('is-closing');
    setTimeout(() => {
      lightbox.classList.remove('is-closing');
      try { lightbox.close(); } catch(e) { lightbox.removeAttribute('open'); }
    }, 360);
  };

  const openLightbox = (card) => {
    const id = card.dataset.memory || '01';
    const title = card.dataset.title || card.querySelector('span')?.textContent || 'ONYX Moment';
    const story = card.dataset.story || 'This is what training at ONYX feels like — you have to be here to understand it.';
    const src = MEMORY_IMAGES[id] || MEMORY_IMAGES['01'];

    // Set content
    eyebrowEl.textContent = `${id} / ${title.toUpperCase()}`;
    titleEl.textContent = title;
    storyEl.textContent = story;
    imgEl.src = src;
    imgEl.alt = `${title} — ONYX memory wall`;

    // Direction-aware origin for super smooth emergence
    const rect = card.getBoundingClientRect();
    const lbRect = { left: window.innerWidth/2, top: window.innerHeight/2, width: 400, height: 400 };
    const originX = ((rect.left + rect.width/2) / window.innerWidth) * 100;
    const originY = ((rect.top + rect.height/2) / window.innerHeight) * 100;
    lightbox.style.transformOrigin = `${originX}% ${originY}%`;

    lightbox.classList.remove('is-closing');
    try { lightbox.showModal(); } catch(e) { lightbox.setAttribute('open',''); }

    // Focus trap handled by dialog, but ensure close button focus
    requestAnimationFrame(() => {
      lightbox.querySelector('.plans-close')?.focus({ preventScroll: true });
    });
  };

  // Click on any memory card
  document.querySelectorAll('.memory-card[data-memory]').forEach(card => {
    card.addEventListener('click', (e) => {
      // If clicking zoom btn, handled separately but also opens
      if (e.target.closest('.memory-zoom-btn')) {
        e.stopPropagation();
      }
      openLightbox(card);
    });
    /* Keyboard + screen-reader access goes through the real .memory-zoom-btn
       inside the card. Marking the card itself role="button" nested one
       interactive control inside another (axe: nested-interactive) and put a
       role on <article> that ARIA does not allow there (axe: aria-allowed-role),
       while adding a second tab stop for the exact same action. The click
       handler stays as a pointer convenience only. */
  });

  // Zoom buttons (stop propagation handled above)
  document.querySelectorAll('.memory-zoom-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = btn.closest('.memory-card');
      if (card) openLightbox(card);
    });
  });

  // Explore more toggle with super smooth height + stagger
  if (exploreBtn && extra) {
    // Directional hover for explore button (same as site)
    const dir = ev => {
      const b = exploreBtn.getBoundingClientRect();
      const x = ev.clientX - b.left - b.width/2;
      const y = ev.clientY - b.top - b.height/2;
      return Math.abs(x / b.width) > Math.abs(y / b.height) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'bottom' : 'top');
    };
    exploreBtn.addEventListener('pointerenter', ev => {
      exploreBtn.classList.remove('enter-left','enter-right','enter-top','enter-bottom');
      exploreBtn.classList.add(`enter-${dir(ev)}`);
      requestAnimationFrame(() => exploreBtn.classList.add('is-hovered'));
    });
    exploreBtn.addEventListener('pointerleave', ev => {
      exploreBtn.classList.remove('enter-left','enter-right','enter-top','enter-bottom');
      exploreBtn.classList.add(`enter-${dir(ev)}`);
      requestAnimationFrame(() => exploreBtn.classList.remove('is-hovered'));
    });

    exploreBtn.addEventListener('click', () => {
      const isOpen = extra.classList.contains('is-open');
      if (!isOpen) {
        // Opening
        extra.hidden = false;
        // Force reflow for transition
        void extra.offsetHeight;
        extra.classList.add('is-open');
        exploreBtn.classList.add('is-open');
        exploreBtn.querySelector('span').textContent = 'Show less moments';
        // Smooth scroll to extra after animation starts
        setTimeout(() => {
          extra.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 320);
      } else {
        // Closing
        extra.classList.remove('is-open');
        exploreBtn.classList.remove('is-open');
        exploreBtn.querySelector('span').textContent = 'Explore more moments';
        setTimeout(() => {
          if (!extra.classList.contains('is-open')) {
            extra.hidden = true;
            document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 750);
      }
    });
  }

  // Lightbox close handlers
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  lightbox.querySelector('.plans-close')?.addEventListener('click', (e) => {
    e.preventDefault();
    closeLightbox();
  });
  lightbox.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeLightbox();
  });
  // Prevent form submit
  lightbox.querySelectorAll('form[method="dialog"]').forEach(f => f.addEventListener('submit', ev => { ev.preventDefault(); closeLightbox(); }));

  // Keyboard trap for lightbox (reuse existing logic)
  lightbox.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusable = [...lightbox.querySelectorAll('button:not([disabled])')].filter(el => !el.closest('[hidden]'));
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length-1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
})();

// === FILM PRO — tap to play/pause with voiceover + progress ===
(() => {
  const wrap = document.getElementById('film-video-wrap');
  const video = document.getElementById('onyx-film');
  const btn = document.getElementById('film-play-btn');
  const bar = document.getElementById('film-progress-bar');
  if (!wrap || !video) return;

  // Defer media downloads until the visitor requests playback.
  video.preload = 'none';
  const sync = () => {
    const playing = !video.paused && !video.ended;
    wrap.classList.toggle('is-playing', playing);
    if (btn) btn.setAttribute('aria-label', playing ? 'Pause tour' : 'Play tour with voiceover');
    if (btn) {
      const icon = btn.querySelector('.film-play-icon');
      if (icon) icon.textContent = playing ? '❚❚' : '▶';
    }
  };

  const toggle = (e) => {
    if (e) e.preventDefault();
    if (video.paused) {
      if (!video.getAttribute('src')) video.src = matchMedia('(max-width:720px)').matches ? video.dataset.mobileSrc : video.dataset.desktopSrc;
      video.play().then(sync).catch(() => {
        video.controls = true;
        if (btn) btn.hidden = true;
      });
    } else {
      video.pause();
      sync();
    }
  };

  wrap.addEventListener('click', event => { if (!video.controls) toggle(event); });
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  video.addEventListener('ended', () => {
    video.currentTime = 0;
    sync();
    if (bar) bar.style.width = '0%';
  });

  video.addEventListener('timeupdate', () => {
    if (!bar) return;
    const pct = video.duration ? (video.currentTime / video.duration) * 100 : 0;
    bar.style.width = `${pct}%`;
  });

  // Initial state
  sync();
})();

/* ===========================================================================
   TRAINER RAIL — keyboard + button navigation and a position read-out
   The rail used to be drag/scroll only: a <div> carrying an aria-label with no
   role (so the label was never exposed), hidden scrollbars, no controls and no
   way to tell how many coaches there are. It is now a labelled, focusable
   region with prev/next buttons, arrow-key scrolling and a live "X–Y of Z"
   status. Dragging, swiping and the scrollbar all still work.
   =========================================================================== */
(() => {
  const rail = document.querySelector('.trainer-rail');
  if (!rail) return;
  const cards = [...rail.querySelectorAll('.trainer-card')];
  if (!cards.length) return;
  const prevButton = document.getElementById('rail-prev');
  const nextButton = document.getElementById('rail-next');
  const statusEl = document.getElementById('rail-status');
  const motion = () => (reducedMotion ? 'auto' : 'smooth');

  // One card plus the gap between cards, so a press always lands on a snap point.
  const cardStep = () => {
    const first = cards[0].getBoundingClientRect();
    if (first.width > 0) {
      const gap = cards.length > 1 ? cards[1].getBoundingClientRect().left - first.right : 0;
      return first.width + Math.max(gap, 0);
    }
    return rail.clientWidth || 300;
  };

  // Cards count as visible once more than half of them is on screen.
  const visibleRange = () => {
    const box = rail.getBoundingClientRect();
    let first = -1;
    let last = -1;
    cards.forEach((card, index) => {
      const rect = card.getBoundingClientRect();
      const overlap = Math.min(rect.right, box.right) - Math.max(rect.left, box.left);
      if (rect.width > 0 && overlap >= rect.width * 0.5) {
        if (first < 0) first = index;
        last = index;
      }
    });
    if (first < 0) {
      const fallback = Math.min(cards.length - 1, Math.max(0, Math.round(rail.scrollLeft / (cardStep() || 1))));
      first = last = fallback;
    }
    return [first, last];
  };

  let lastAnnounced = '';
  const updateRail = () => {
    const scrollable = rail.scrollWidth - rail.clientWidth > 2;
    const atStart = rail.scrollLeft <= 2;
    const atEnd = !scrollable || rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
    if (prevButton) prevButton.disabled = atStart;
    if (nextButton) nextButton.disabled = atEnd;
    if (statusEl) {
      const [first, last] = visibleRange();
      const text = first === last
        ? `Coach ${first + 1} of ${cards.length}`
        : `Coaches ${first + 1}–${last + 1} of ${cards.length}`;
      // Only touch the DOM when the range actually changes, so the live region
      // is not announced several times during one smooth scroll.
      if (text !== lastAnnounced) {
        lastAnnounced = text;
        statusEl.textContent = text;
      }
    }
  };

  const scrollRail = left => rail.scrollBy({ left, behavior: motion() });

  prevButton?.addEventListener('click', () => scrollRail(-cardStep()));
  nextButton?.addEventListener('click', () => scrollRail(cardStep()));

  rail.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step = cardStep();
    const handled = {
      ArrowRight: () => scrollRail(step),
      ArrowLeft: () => scrollRail(-step),
      PageDown: () => scrollRail(rail.clientWidth),
      PageUp: () => scrollRail(-rail.clientWidth),
      Home: () => rail.scrollTo({ left: 0, behavior: motion() }),
      End: () => rail.scrollTo({ left: rail.scrollWidth, behavior: motion() })
    }[event.key];
    if (!handled) return;
    // Stop the page from scrolling as well; the rail owns these keys once focused.
    event.preventDefault();
    handled();
    updateRail();
  });

  let railFrame = null;
  rail.addEventListener('scroll', () => {
    if (railFrame) return;
    railFrame = window.requestAnimationFrame(() => { railFrame = null; updateRail(); });
  }, { passive: true });
  window.addEventListener('resize', updateRail);
  updateRail();
})();

/* ---------------------------------------------------------------------------
   IN-PAGE PLAN BUTTONS — open the plans dialog in place.
   Pages that list the plans in the page body (membership.html) used to render
   "Start monthly" as <a href="index.html?v=31ec89afec52#membership">: a round trip back to the
   home page that also threw away the plan the visitor had just picked. Those
   are now real buttons that open #plans-dialog on the CURRENT page with that
   plan already selected, so the next tap is Continue -> secure payment.
   --------------------------------------------------------------------------- */
(() => {
  const dialog = document.getElementById('plans-dialog');
  // Only the cards that live in the page body — the dialog carries its own set.
  const pageCards = [...document.querySelectorAll('.plan-card[data-plan]')]
    .filter(card => !card.closest('dialog'));
  if (!pageCards.length) return;

  const dialogCards = dialog ? [...dialog.querySelectorAll('.plan-card[data-plan]')] : [];

  // Defensive: a page could ship the cards without the dialog. Rather than leave
  // a button that does nothing, fall back to the old destination.
  if (!dialogCards.length) {
    pageCards.forEach(card => {
      const button = card.querySelector('.plan-select');
      if (button) button.addEventListener('click', () => { window.location.assign('index.html?v=31ec89afec52#membership'); });
    });
    return;
  }

  pageCards.forEach(card => {
    const button = card.querySelector('.plan-select');
    const match = dialogCards.find(c => c.dataset.plan === card.dataset.plan);
    if (!button || !match) return;
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => {
      const main = dialog.querySelector('.plans-main');
      const confirmation = dialog.querySelector('.plans-confirmation');
      // Always land on the plan grid, never on a stale payment confirmation.
      if (main) main.hidden = false;
      if (confirmation) confirmation.hidden = true;
      if (!dialog.open) dialog.showModal();
      // Re-use the dialog's own click handler so the highlight, the summary and
      // the Continue button all stay in sync — no duplicated selection state.
      match.click();
    });
  });
})();

/* ---------------------------------------------------------------------------
   TIMETABLE — day picker + per-class booking.
   On a phone the grid was a 740px-wide horizontal scroller: seven columns you
   had to drag sideways through, and the only way to act on any of it was the
   generic "Book a free trial class" button at the bottom of the section.
   Below 900px it now collapses to ONE day — today by default — picked from a
   row of day chips, and every class in it is a Book button that opens the
   contact dialog already filled in with that exact session. Above 900px the
   full week stays on screen exactly as before; the classes are still bookable.
   The picker, the caption and the buttons are all built from the existing
   table, so without JS the page degrades to the original static timetable.
   --------------------------------------------------------------------------- */
(() => {
  const grid = document.querySelector('.schedule-grid');
  const head = grid && grid.querySelector('.schedule-head');
  if (!head) return;
  const headCells = [...head.children];
  const dayNames = headCells.slice(1).map(cell => cell.textContent.trim());
  const rows = [...grid.querySelectorAll('.schedule-row')];
  if (!dayNames.length || !rows.length) return;

  const BLANK = ['', '\u2014', '\u2013', '-'];
  const isBlank = text => BLANK.includes(String(text || '').trim());
  const bodyCells = rows.map(row => [...row.children]);

  /* ---- 1. every real class in the grid becomes a Book button ---- */
  let bookable = 0;
  bodyCells.forEach(cells => {
    const time = cells[0] ? cells[0].textContent.trim() : '';
    cells.slice(1).forEach((cell, dayIndex) => {
      const label = cell.textContent.trim();
      if (isBlank(label)) return;
      const day = dayNames[dayIndex];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'class-book';
      button.innerHTML = `${esc(label)}<span class="class-book-cta" aria-hidden="true">Book</span>`;
      // The visible text is just the class name, so name the control fully.
      button.setAttribute('aria-label', `Book ${label}, ${day} at ${time}`);
      cell.textContent = '';
      cell.appendChild(button);
      button.addEventListener('click', () => {
        if (window.openClassBooking) window.openClassBooking({ name: label, day, time });
        else if (window.openContactDialog) window.openContactDialog({ currentTarget: { textContent: 'Book a free trial class' } });
      });
      bookable++;
    });
  });
  if (!bookable) return;

  /* ---- 2. day chips + a line that says what you are looking at ---- */
  const picker = document.createElement('div');
  picker.className = 'schedule-days';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Choose a day to view');
  const chips = dayNames.map((day, index) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'schedule-day';
    chip.dataset.day = String(index);
    chip.setAttribute('aria-pressed', 'false');
    chip.textContent = day;
    picker.appendChild(chip);
    return chip;
  });

  const caption = document.createElement('p');
  caption.className = 'schedule-caption';
  caption.setAttribute('role', 'status');
  caption.setAttribute('aria-live', 'polite');


  const ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const FULL_DAY = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
  const todayIndex = (new Date().getDay() + 6) % 7;            // 0 = Monday
  const isToday = dayNames.indexOf(ORDER[todayIndex]);
  let active = isToday >= 0 ? isToday : 0;                     // Sunday: floor closed

  const classesOn = dayIndex => bodyCells.reduce((total, cells) => {
    const cell = cells[dayIndex + 1];
    return total + (cell && cell.querySelector('.class-book') ? 1 : 0);
  }, 0);

  const narrow = window.matchMedia('(max-width: 900px)');
  const applyView = () => {
    const single = narrow.matches;
    headCells.slice(1).forEach((cell, index) => { cell.hidden = single && index !== active; });
    bodyCells.forEach(cells => cells.slice(1).forEach((cell, index) => { cell.hidden = single && index !== active; }));
    if (single) grid.dataset.day = String(active); else delete grid.dataset.day;
    chips.forEach((chip, index) => chip.setAttribute('aria-pressed', String(single && index === active)));
    const count = classesOn(active);
    const day = dayNames[active] || '';
    // role="table" carries an accessible name — keep it true to what is on screen.
    grid.setAttribute('aria-label', single
      ? `${FULL_DAY[day] || day} class timetable`
      : 'Weekly class timetable');
    caption.textContent = single
      ? `${active === isToday ? 'TODAY \u00b7 ' : ''}${day.toUpperCase()} \u00b7 ${count} CLASS${count === 1 ? '' : 'ES'}`
      : 'SELECT ANY CLASS TO BOOK IT';
  };

  chips.forEach((chip, index) => chip.addEventListener('click', () => {
    active = index;
    applyView();
  }));

  if (narrow.addEventListener) narrow.addEventListener('change', applyView);
  else if (narrow.addListener) narrow.addListener(applyView);
  // First paint happens before the caption joins the DOM, so the live region
  // never announces the initial state — only changes the visitor makes.
  applyView();
  grid.parentNode.insertBefore(picker, grid);
  grid.parentNode.insertBefore(caption, grid);
})();

// Keep mobile shortcuts out of the way while the main actions are visible.
{
  const quickActions = document.querySelector('.mobile-action-bar');
  const hero = document.querySelector('.hero');
  if (quickActions && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      quickActions.classList.toggle('past-hero', !entry.isIntersecting);
    }).observe(hero);
  }
}

document.querySelector('.desk-refresh')?.addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  button.textContent = 'Refreshing…';
  try {
    await loadAdminSupabaseMembers(true);
    if (typeof adminTab !== 'undefined') {
      if (adminTab === 'leads') await loadAdminLeads(true);
      if (adminTab === 'inv') await loadAdminInventory(true);
      if (adminTab === 'staff') await loadAdminStaff(true);
    }
  } finally {
    button.disabled = false;
    button.textContent = 'Refresh';
  }
});

function startTour(){
  tour.seed();
  const role=Object.keys(tour.paths).find(k=>location.pathname.endsWith('/'+tour.paths[k]));
  if(role)tour.choose(role);
  document.body.insertAdjacentHTML('beforeend',`<dialog id="tour-panel" aria-labelledby="tour-heading">
    <form method="dialog"><button aria-label="Close preview" class="tour-close"><svg aria-hidden="true" class="move-icon cross" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l14 14M19 5 5 19"/></svg></button></form>
    <div id="tour-content"></div></dialog>`);
  const box=document.getElementById('tour-panel'),content=document.getElementById('tour-content');
  const show=(label,title,desc,html)=>{
    if(document.body.classList.contains('menu-open'))document.querySelector('#menu-button')?.click();
    content.innerHTML=`<small>ONYX &nbsp; / &nbsp; ${label}</small><h2 id="tour-heading">${title}</h2><p>${desc}</p>${html}`;
    if(!box.open)box.showModal();
    box.scrollTop=0;
  };
  const button=(action,name,detail,primary=false)=>`<button type="button" data-tour="${action}" class="tour-row${primary?' primary':''}"><span><b>${name}</b>${detail?'<span>'+detail+'</span>':''}</span><svg aria-hidden="true" class="move-icon next" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12H20M13 5l7 7-7 7"/></svg></button>`;
  const menu=()=>show('Interactive demo','Explore the club','Switch roles to follow the same activity. Sample data stays in this tab. Use fictional details only.',
    button('guide','Take the guided tour','Join, check in and follow a member across roles',true)+
    button('member','Member dashboard','Book a session, log a workout or message a coach')+
    button('trainer','Trainer dashboard','Confirm bookings and assign training plans')+
    button('admin','Owner dashboard','Manage members, trial leads and reports')+
    button('register','Try registration','Create a sample account and activate a plan')+
    button('enquire','Get this site for your gym','Prepare a customisation enquiry')+
    '<div class="tour-foot"><a href="index.html?v=31ec89afec52">Visit website</a><button data-tour="reset">Reset demo</button></div>');
  box.addEventListener('close',()=>{pendingPlan=null;selected=null});
  const register=()=>show(previewStore.getItem('guided')?'Tour 1 of 6':'New member','Join the club','Try the signup experience with a sample name. No password or email is needed.',
    '<form id="tour-signup"><label>Sample member name<input name="name" required minlength="2" maxlength="38" value="Sam Taylor" autocomplete="off"></label><button type="submit" class="tour-row primary"><b>Create demo account</b><svg aria-hidden="true" class="move-icon next" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12H20M13 5l7 7-7 7"/></svg></button></form><button data-tour="menu" class="tour-link">Back to roles</button>');
  const offer=()=>show(previewStore.getItem('guided')?'Tour 2 of 6':'Registration complete','Choose a plan','Your sample account is ready. Pick a plan to preview checkout or explore the free dashboard.',
    Object.entries(PLAN_PRICES).map(([plan,price])=>button('buy:'+plan,plan,inr(price))).join('')+'<button class="tour-link" data-tour="member">Continue without a plan</button>');
  let selected, pendingPlan;
  const enquiry=()=>show(previewStore.getItem('guided')?'Tour 6 of 6':'For gym owners','Make it yours','Customise the brand, plans, timetable and staff roles. Copy this brief and send it to the person who shared the demo.',
    '<label for="brief">Editable enquiry</label><textarea id="brief" rows="6" maxlength="900">I’d like a proposal for my gym based on the ONYX demo. Please include branding, membership plans, attendance, staff dashboards, hosting and ongoing support. What would setup cost and how long would it take?</textarea>'+button('copy','Copy enquiry','Nothing is sent automatically',true)+'<p role="status" id="copied"></p><button class="tour-link" data-tour="menu">Back to demo</button>');
  const checkout=(plan,confirmed=false)=>{
    if(!confirmed && role!=='member' && !previewStore.getItem('focus')){
      pendingPlan=plan;
      return show('Membership preview','Who is joining?',esc(plan)+' · Use fictional details. No real payments.',
        button('new','New member','Keep this selection and create a sample account',true)+button('existing','Existing member','Continue with Riya Kapoor'));
    }
    const price=Number(siteData().prices?.[plan])||PLAN_PRICES[plan]||{'Single PT session':799,'8-session PT pack':4999,'12-session PT pack':6999}[plan];
    if(!price)return menu();
    selected=plan;pendingPlan=null;
    const u=readUsers()[previewStore.getItem('focus')||tour.presets.member]||readUsers()[tour.presets.member];
    const extension=!plan.includes('PT')&&!visitBlock(u);
    const projected={...u};
    if(extension)tour.activate(projected,plan,0,true);
    show('Simulated checkout',esc(plan),'For '+esc(u.name)+'. '+(extension?'Your current time is protected. '+esc(plan)+' applies now and extends access through '+visitLabel(projected.expiresAt)+'. ':'')+'No money will be charged.',
      '<div class="tour-total"><span>Demo total</span><strong>'+inr(price)+'</strong></div>'+button('pay','Simulate payment','Activate in this tab',true)+'<button class="tour-link" data-tour="new">Try as a new member</button>');
  };
  const pay=()=>{
    if(!selected)return;
    const plan=selected;selected=null;
    tour.choose('member');
    const u=currentUser();
    if(plan.includes('PT'))(u.ptPurchases ||= []).push({plan,expires_at:tour.date(90)});
    else tour.activate(u,plan,0,true);
    u.lastPayment={amount:PLAN_PRICES[plan]||{'Single PT session':799,'8-session PT pack':4999,'12-session PT pack':6999}[plan],at:new Date().toISOString(),ref:'DEMO-'+Date.now(),plan,source:'Simulation',verified:false};
    (u.receipts ||= []).push(u.lastPayment);
    pushNotif(u,'✓',plan+' activated in this demo.');
    saveCurrentUser(u);
    show('Simulation complete',plan.includes('PT')?'Training added':'Membership active',esc(u.name)+' · '+esc(plan)+'. No money was collected.',
      button('member','Open member dashboard','See your updated account',true)+button('admin','Open owner dashboard','Review the member directory'));
  };
  const route=action=>{
    if(tour.paths[action])return tour.jump(action);
    if(action==='menu')return menu();
    if(action==='enquire')return enquiry();
    if(action==='copy'){
      const field=document.getElementById('brief'),status=document.getElementById('copied');
      field.focus();field.select();
      navigator.clipboard?.writeText(field.value).then(()=>status.textContent='Copied. Paste into your conversation with the presenter.').catch(()=>status.textContent='Copy the selected text using your device menu.');
      if(!navigator.clipboard)status.textContent='Copy the selected text using your device menu.';
      return;
    }
    if(action==='guide'){selected=null;previewStore.setItem('guided','1');pendingPlan=null;return register()}
    if(action==='new'){pendingPlan=selected||pendingPlan;return register()}
    if(action==='existing')return checkout(pendingPlan,true);
    if(action==='register'){pendingPlan=null;return register()}
    if(action==='pay')return pay();
    if(action.startsWith('buy:'))return checkout(action.slice(4));
    if(action==='reset')return show('Fresh start','Reset this demo?','This clears only the sample activity in this tab.',button('restore','Restore sample club','Start a fresh tour',true)+button('menu','Go back','Keep my changes'));
    if(action==='restore'){previewStore.clear();location.href='index.html?v=31ec89afec52';}
  };
  box.addEventListener('submit',e=>{
    if(e.target.id!=='tour-signup')return;
    e.preventDefault();
    const name=e.target.elements.name.value.trim();
    if(name.length<2){e.target.elements.name.value='Sam Taylor';e.target.elements.name.focus();return;}
    const users=readUsers(),email='guest'+Date.now()+'@example.invalid';
    users[email]={...tour.account(name,email,'member'),assignedCoach:tour.trainer};
    writeUsers(users);previewStore.setItem('focus',email);tour.choose('member');if(pendingPlan)checkout(pendingPlan,true);else offer();
  });
  box.addEventListener('click',e=>{if(e.target===box)box.close();});
  const launch=document.createElement('button');
  launch.type='button';launch.className='tour-launch';launch.dataset.tour='menu';
  launch.innerHTML='<span></span>'+(role?'Switch role':'Explore demo')+' <svg aria-hidden="true" class="move-icon out" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M6 5h13v13"/></svg>';
  const header=document.querySelector('.site-header');
  if(header)header.insertBefore(launch,header.querySelector('.menu-button'));
  document.addEventListener('click',e=>{
    const item=e.target.closest('[data-tour],a[href], [data-open-auth]');
    if(!item)return;
    const href=item.getAttribute('href')||'';
    if(item.dataset.tour || item.hasAttribute('data-open-auth') || href==='#signin'){
      e.preventDefault();e.stopImmediatePropagation();route(item.dataset.tour||'menu');
    }else if(/^(tel:|mailto:|https?:\/\/(wa\.me|www\.instagram\.com|api\.whatsapp\.com)|#preview-contact)/i.test(href)){
      e.preventDefault();e.stopImmediatePropagation();
      show('Contact preview','Your club, your channels','This demonstration keeps calls, email and WhatsApp offline. Try the trial form and open Leads in the owner dashboard to follow up.',button('enquire','Get this site for your gym','Copy a project enquiry')+button('admin','View owner dashboard','See the sample leads')+button('menu','Explore roles','Continue the tour'));
    }
  },true);
  window.onyxPreview={menu,checkout,show,button};
  if(location.hash==='#demo')menu();
  if(location.hash==='#tour')route('guide');
  if(location.hash==='#proposal')enquiry();
  const footer=document.querySelector('footer');
  if(footer)footer.insertAdjacentHTML('afterbegin','<button class="brief-link" data-tour="enquire">Want this for your gym? &nbsp; Get a proposal →</button>');
  if(location.hash==='#join')register();
}
startTour();

// The next class follows the displayed timetable in club time, including Sundays.
function showNextClass(){
  const name=document.querySelector('#next-name');
  if(!name)return;
  const now=clubClock();
  const hhmm=now.toISOString().slice(11,16);
  for(let ahead=0;ahead<=7;ahead++){
    const day=new Date(now.getTime()+ahead*86400000);
    if(!day.getUTCDay())continue;
    for(const row of document.querySelectorAll('.schedule-row')){
      const time=row.children[0].textContent.trim();
      if(!ahead&&time<=hhmm)continue;
      const button=row.children[day.getUTCDay()]?.querySelector('.class-book');
      if(!button)continue;
      const weekday=ahead===0?'Today':ahead===1?'Tomorrow':day.toLocaleDateString('en-IN',{weekday:'long',timeZone:'UTC'});
      name.textContent=button.firstChild.textContent.trim();
      document.querySelector('#next-time').textContent=weekday+' · '+time;
      return;
    }
  }
}
if(document.querySelector('#next-name')){showNextClass();setInterval(showNextClass,30000)}

(()=>{
  if(document.body.classList.contains('workspace'))return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const header=document.querySelector('.site-header');
  if(!header)return;
  const hero=document.querySelector('.gym-hero');
  const meter=document.createElement('div');
  meter.className='scroll-meter';
  header.append(meter);
  const links=[...header.querySelectorAll('nav a[href^="#"]')].map(a=>[a,document.getElementById(a.hash.slice(1))]).filter(([,s])=>s);
  const steps=[...document.querySelectorAll('.first-steps li')];
  const counter=document.querySelector('.chapter-count');
  let frame=0,chapter=-1;
  function render(){
    frame=0;
    const y=Math.max(0,scrollY),vh=innerHeight;
    const progress=Math.min(1,y/Math.max(1,document.documentElement.scrollHeight-vh));
    const current=links.filter(([,s])=>s.getBoundingClientRect().top<vh*.38).pop();
    const idx=steps.reduce((n,el,i)=>el.getBoundingClientRect().top<vh*.61?i:n,0);
    header.classList.toggle('over-photo',!!hero && y<45);
    meter.style.transform='scaleX('+progress+')';
    links.forEach(([a])=>a.classList.toggle('current-section',current?.[0]===a));
    if(hero && y<vh*1.5 && !reduce.matches)hero.style.setProperty('--drift',Math.min(y*.16,160)+'px');
    if(counter&&idx!==chapter){
      chapter=idx;
      steps.forEach((el,i)=>el.classList.toggle('current-step',idx===i));
      counter.textContent='0'+(idx+1)+' / 03';
      counter.parentElement.dataset.chapter=idx;
    }
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(render)};
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  addEventListener('pageshow',schedule);
  render();
  if(reduce.matches||!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      entry.target.classList.remove('await-entry');observer.unobserve(entry.target);
    }
  },{rootMargin:'0px 0px -4% 0px'});
  const items=document.querySelectorAll('main section:not(.hero) h2,.manifesto-copy,.facility-card,.pillar,.trainer-card,.memory-card,.first-steps li,.plan-card,.pt-card,.membership-grid');
  items.forEach(el=>{
    if(el.getBoundingClientRect().top<innerHeight||el.closest('dialog,.pillar,.trainer-card')!==null&&el.matches('h2'))return;
    const index=[...el.parentNode.children].indexOf(el);
    el.style.setProperty('--delay',Math.min(index,3)*65+'ms');
    el.classList.add('enter-motion','await-entry');
    observer.observe(el);
  });
})();

// Keep the walkthrough in the same tab as the sample accounts.
function dayBrief(anchor,label,heading,detail,actions,step=0){
  const mount=document.getElementById(anchor);
  if(!mount)return;
  let card=document.getElementById(anchor+'-brief');
  if(!card){
    card=document.createElement('aside');
    card.id=anchor+'-brief';
    card.className='day-brief';
    mount.after(card);
  }
  const progress=step?'<progress aria-label="Guided tour" max="6" value="'+step+'"></progress>':'';
  card.innerHTML='<div><small>'+(step?'TOUR '+step+' / 6 · ':'')+esc(label)+'</small><strong>'+esc(heading)+'</strong><p>'+esc(detail)+'</p>'+progress+'</div><nav aria-label="Dashboard shortcuts">'+actions+'</nav>';
}
const briefAction=(key,text)=>'<button type="button" data-brief="'+key+'">'+text+'</button>';
const briefRole=(key,text)=>'<button type="button" data-tour="'+key+'">'+text+'</button>';
function memberBrief(user){
  const guided=previewStore.getItem('guided'),visit=todayVisit(user),block=visitBlock(user);
  const next=(user.sessions||[]).filter(s=>s.status==='scheduled'&&Date.parse(s.date+'T'+s.time+':00+05:30')>=Date.now()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0];
  const workout=document.getElementById('td-workout-title')?.textContent.trim();
  dayBrief('pf-stats','Today · '+(user.plan||'Guest'),visitState(user),
    (!visit&&!block&&previewStore.getItem('staffOnly')?'Staff check-in only. Open Attendance in the trainer view. ':
    (next?'Next session · '+next.date+' at '+next.time+' IST. ':'')+
    (guided?(visit?'Follow your visit in the trainer dashboard.':'Simulate arrival at reception in this tab.'):block?'Choose a plan to start training.':workout||'Explore your training schedule.')),
    (guided&&visit?briefRole('trainer','See trainer view'):'')+
    (block&&!visit?briefAction('plans','View plans'):visit?.out?'':!visit&&previewStore.getItem('staffOnly')?briefRole('trainer','Go to reception'):briefAction('visit',visit?'Check out':'Demo check-in'))+
    briefAction('profile-today','Workout')+briefAction('profile-attendance','Pass & visits'),guided?3:0);
}
function staffBrief(anchor,members){
  const owner=anchor==='admin-stats';
  const focus=members.find(m=>m.email===previewStore.getItem('focus'));
  const guided=focus&&previewStore.getItem('guided');
  const away=members.filter(m=>!visitBlock(m)&&(m.visits.at(-1)?.at||m.activatedAt)<tour.date(-7));
  const sessions=members.flatMap(m=>(m.sessions||[]).filter(s=>s.date===visitDay()&&['scheduled','requested'].includes(s.status)).map(s=>s.time+' '+m.name+' · '+s.status)).sort();
  const unread=owner?0:members.reduce((n,m)=>n+threadUnreadCoach(currentUser(),m),0);
  const leads=tour.table('leads').filter(l=>l.status==='lead').length;
  const inside=members.filter(m=>todayVisit(m)&&!todayVisit(m).out).length;
  const summary=owner?inside+' inside · '+leads+' new leads':sessions.length+' sessions today · '+unread+' unread';
  const detail=(owner?'':sessions.join(' / ')+(sessions.length?' · ':''))+away.length+' away for 7+ days'+(away.length?' · '+away.slice(0,3).map(m=>m.name).join(', '):'');
  dayBrief(anchor,owner?'Club pulse':'Coaching priorities',guided?focus.name+' · '+visitState(focus):summary,
    (guided?summary+' · ':'')+detail,
    (guided?(owner?briefRole('enquire','Get a proposal'):briefRole('admin','See owner view')):'')+
    briefAction('desk','Attendance')+(owner?briefAction('leads','Leads')+briefAction('reports','Reports'):briefAction('clients','My clients')),guided?(owner?5:4):0);
}
document.addEventListener('click',e=>{
  const key=e.target.closest('[data-brief]')?.dataset.brief;
  if(!key)return;
  if(key==='visit')return document.getElementById('att-manual').click();
  if(key==='plans')return document.getElementById('ms-renew').click();
  let target=document.getElementById(key);
  if(key==='leads'||key==='reports'){
    document.querySelector('[data-atab="'+key+'"]').click();
    target=document.getElementById('adm-tabs');
  }
  if(key==='clients'||key==='desk'){
    const desk=key==='desk';
    target=document.getElementById(desk?'club-register':'coach-roster');
    if(desk)target.open=true;
    const search=document.querySelector(desk?'#club-register input[type=search]':'#roster-search');
    search.value=previewStore.getItem('guided')?readUsers()[previewStore.getItem('focus')]?.name||'':'';
    search.dispatchEvent(new Event('input',{bubbles:true}));
  }
  target?.scrollIntoView({block:'start'});
});

// Owner-only sample controls. A correction retains the original timestamps.
function ownerAttendance(panel,members,refresh){
  let tools=panel.querySelector('.desk-policy');
  if(!tools){
    tools=document.createElement('details');
    tools.className='desk-policy';
    panel.append(tools);
  }
  const visits=members.filter(todayVisit);
  const history=tour.table('corrections');
  tools.innerHTML='<summary>Access & corrections</summary>'+
    '<label><input type="checkbox" '+(previewStore.getItem('staffOnly')?'checked':'')+'> Require staff check-in</label>'+
    '<p>Applies to this demo tab. Staff can confirm a pass or check in a member at reception. Open visits close automatically at midnight in India.</p>'+
    (visits.length?'<form><label>Correct an accidental check-in today<select required><option value="">Choose a visit</option>'+
      visits.map(m=>'<option value="'+esc(m.email)+'">'+esc(m.name)+' · '+visitTime(todayVisit(m).at)+'</option>').join('')+
      '</select></label><input aria-label="Correction reason" placeholder="Reason for correction" required maxlength="90" pattern=".*\\S.*"><button>Remove visit and log reason</button></form>':'')+
    '<p>Correction history · '+history.length+'</p>'+
    history.map(x=>'<p>'+esc(x.name)+' · '+visitLabel(x.visit.at)+' '+visitTime(x.visit.at)+' · '+esc(x.reason)+' · '+esc(x.by)+' at '+visitTime(x.at)+'</p>').join('');
  tools.querySelector('input').onchange=e=>{
    if(e.target.checked)previewStore.setItem('staffOnly','1');
    else previewStore.removeItem('staffOnly');
  };
  const form=tools.querySelector('form');
  if(form)form.onsubmit=e=>{
    e.preventDefault();
    const users=readUsers(),u=users[form.querySelector('select').value],actor=currentUser();
    const reason=form.querySelector('input').value.trim(),visit=u&&todayVisit(u);
    if(!visit||!reason||!isAdminStrict(actor))return;
    if(!confirm('Remove today’s visit for '+u.name+'? The original will stay in correction history.'))return;
    u.visits=u.visits.filter(v=>v!==visit);
    reconcileVisits(u);
    tour.put('corrections',[{name:u.name,visit,reason,by:actor.name,at:Date.now()},...history]);
    writeUsers(users);
    refresh();
  };
}
