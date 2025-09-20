/* ============================
   script.js for Career Advisor
   Advanced front-end features
   ============================ */

/* ---------- Utilities ---------- */
function $(id){ return document.getElementById(id); }
function q(sel){ return document.querySelector(sel); }

function toast(msg){ alert(msg); }

/* ---------- Theme Toggle ---------- */
function initThemeToggle() {
  const toggle = document.getElementById('themeToggle') || document.getElementById('themeToggleTop');
  if (!toggle) return;
  const apply = (light) => document.body.classList.toggle('light', !!light);
  // restore preference
  const pref = localStorage.getItem('theme') || 'dark';
  apply(pref === 'light');
  toggle.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
  });
}
document.addEventListener('DOMContentLoaded', initThemeToggle);

/* ---------- Auth (Local demo) ---------- */
function registerUser(e){
  e.preventDefault();
  const username = $('reg_username')?.value?.trim() || '';
  const password = $('reg_password')?.value || '';
  const name = $('reg_name')?.value || '';
  if(!username || !password){ toast('Please fill username & password'); return; }
  const users = JSON.parse(localStorage.getItem('users')||'[]');
  if(users.find(u=>u.username===username)){ toast('Username exists'); return; }
  users.push({username,password,name});
  localStorage.setItem('users', JSON.stringify(users));
  toast('Registered — please login');
  location.href='login.html';
}

function loginUser(e){
  e.preventDefault();
  const username = $('username')?.value?.trim();
  const password = $('password')?.value;
  const users = JSON.parse(localStorage.getItem('users')||'[]');
  const found = users.find(u => u.username === username && u.password === password);
  if(!found){ toast('Invalid credentials'); return; }
  localStorage.setItem('currentUser', JSON.stringify(found));
  location.href='dashboard.html';
}

function logoutUser(){
  localStorage.removeItem('currentUser');
  toast('Logged out');
  location.href='index.html';
}

/* ---------- Protect Page ---------- */
function protectPage(){
  const current = localStorage.getItem('currentUser');
  if(!current){ location.href='login.html'; return false; }
  return true;
}

/* ---------- Dashboard: load user & profile ---------- */
function loadDashboard(){
  const cur = JSON.parse(localStorage.getItem('currentUser') || 'null');
  if(!cur) { /* user may be redirected by protectPage */ return; }
  $('userName').innerText = cur.name || cur.username || 'Student';
  // load saved profile
  const profiles = JSON.parse(localStorage.getItem('profiles')||'{}');
  const p = profiles[cur.username] || {};
  if(p.education) $('userBio').innerText = `Education: ${p.education} • Interest: ${p.interest || '—'}`;
}

/* ---------- Profile Editor ---------- */
function openProfileEditor(){
  $('profileModal').style.display='flex';
  const cur = JSON.parse(localStorage.getItem('currentUser')||'null');
  const profiles = JSON.parse(localStorage.getItem('profiles')||'{}');
  const p = profiles[cur.username]||{};
  $('modalEducation').value = p.education || '';
  $('modalInterest').value = p.interest || '';
}
function closeProfileEditor(){ $('profileModal').style.display='none'; }
function saveProfile(){
  const cur = JSON.parse(localStorage.getItem('currentUser')||'null');
  if(!cur) return toast('Login required');
  const education = $('modalEducation').value.trim();
  const interest = $('modalInterest').value.trim();
  const profiles = JSON.parse(localStorage.getItem('profiles')||'{}');
  profiles[cur.username] = {education,interest};
  localStorage.setItem('profiles', JSON.stringify(profiles));
  $('userBio').innerText = `Education: ${education} • Interest: ${interest}`;
  toast('Profile saved');
  closeProfileEditor();
}

/* ---------- Recommendations ---------- */
async function getRecommendations(e){
  if(e && e.preventDefault) e.preventDefault();
  const education = ($('education')?.value||'').trim().toLowerCase();
  const interest = ($('interest')?.value||'').trim().toLowerCase();
  const list = $('recommendationList');
  list.innerHTML = '';
  try {
    const res = await fetch('careers.json');
    const data = await res.json();
    // find best match
    let match = data.find(c => education.includes(c.education.toLowerCase()) && interest.includes(c.interest.toLowerCase()));
    if(!match){
      match = data.find(c => education.includes(c.education.toLowerCase()) || interest.includes(c.interest.toLowerCase()));
    }
    if(match){
      match.recommendations.forEach(r => {
        const li = document.createElement('li'); li.textContent = r; list.appendChild(li);
      });
    } else {
      list.innerHTML = '<li>No strong matches — try varied interest or check colleges</li>';
    }
  } catch(err){
    console.error(err); list.innerHTML = '<li>Unable to fetch recommendations</li>';
  }
}

/* ---------- Colleges ---------- */
async function searchColleges(){
  const q = ($('collegeSearch')?.value||'').trim().toLowerCase();
  const filter = ($('collegeFilter')?.value||'').trim().toLowerCase();
  const container = $('collegeResults');
  container.innerHTML = '';
  try {
    const res = await fetch('colleges.json');
    const arr = await res.json();
    const out = arr.filter(c => {
      let ok = true;
      if(q) ok = ok && (c.name.toLowerCase().includes(q)||c.stream.toLowerCase().includes(q)||c.location.toLowerCase().includes(q));
      if(filter) ok = ok && (c.stream.toLowerCase().includes(filter));
      return ok;
    });
    if(out.length===0){ container.innerHTML = '<p class="muted">No colleges found.</p>'; return; }
    out.forEach(c=>{
      const d = document.createElement('div'); d.className='card';
      d.innerHTML = `<h3>${escapeHtml(c.name)}</h3>
        <p><strong>Stream:</strong> ${escapeHtml(c.stream)}</p>
        <p><strong>Location:</strong> ${escapeHtml(c.location)}</p>
        <p><a href="${c.website}" target="_blank" class="btn-small">Visit Website</a>
           <button class="btn-small btn-outline" onclick="bookmarkCollege('${escapeHtml(c.name)}')"><i class="fas fa-bookmark"></i> Bookmark</button></p>`;
      container.appendChild(d);
    });
  } catch(err){ console.error(err); container.innerHTML = '<p class="muted">Error loading colleges</p>'; }
}
async function loadAllColleges(){ $('collegeSearch').value=''; $('collegeFilter').value=''; await searchColleges(); }
function bookmarkCollege(name){
  const cur = JSON.parse(localStorage.getItem('currentUser')||'null'); if(!cur) return toast('Login required');
  const b = JSON.parse(localStorage.getItem('bookmarks')||'{}');
  b[cur.username] = b[cur.username] || [];
  if(!b[cur.username].includes(name)) b[cur.username].push(name);
  localStorage.setItem('bookmarks', JSON.stringify(b));
  toast('Bookmarked: '+name);
}
function showSavedBookmarks(){
  const cur = JSON.parse(localStorage.getItem('currentUser')||'null'); if(!cur) return toast('Login required');
  const b = JSON.parse(localStorage.getItem('bookmarks')||'{}');
  const list = b[cur.username] || [];
  alert('Bookmarks:\\n' + (list.length? list.join('\\n') : 'No bookmarks'));
}

/* ---------- Scholarships ---------- */
async function loadScholarships(){
  try {
    const res = await fetch('scholarships.json');
    const arr = await res.json();
    const container = $('scholarshipList');
    container.innerHTML = '';
    arr.forEach(s=>{
      const d = document.createElement('div'); d.className='card';
      d.innerHTML = `<h3>${escapeHtml(s.name)}</h3>
        <p><strong>Eligibility:</strong> ${escapeHtml(s.eligibility)}</p>
        <p><strong>Benefit:</strong> ${escapeHtml(s.benefit)}</p>
        <p><a class="btn" href="${s.website}" target="_blank">Apply / Details</a></p>`;
      container.appendChild(d);
    });
  } catch(err){ console.error(err); $('scholarshipList').innerHTML='<p class="muted">Unable to load scholarships</p>'; }
}

function filterScholarships(){
  const q = ($('scholarSearch')?.value||'').toLowerCase();
  const tag = ($('scholarshipFilter')?.value||'').toLowerCase();
  // simple filter by reload then filter client-side
  fetch('scholarships.json').then(r=>r.json()).then(arr=>{
    const out = arr.filter(s => {
      let ok = true;
      if(q) ok = ok && (s.name.toLowerCase().includes(q) || s.eligibility.toLowerCase().includes(q));
      if(tag) ok = ok && (s.name.toLowerCase().includes(tag) || (s.category && s.category.toLowerCase().includes(tag)));
      return ok;
    });
    const container = $('scholarshipList'); container.innerHTML=''; out.forEach(s=>{
      const d = document.createElement('div'); d.className='card';
      d.innerHTML = `<h3>${escapeHtml(s.name)}</h3>
        <p><strong>Eligibility:</strong> ${escapeHtml(s.eligibility)}</p>
        <p><strong>Benefit:</strong> ${escapeHtml(s.benefit)}</p>
        <p><a class="btn" href="${s.website}" target="_blank">Apply / Details</a></p>`;
      container.appendChild(d);
    });
  });
}

/* ---------- Chatbot (AI hookup with fallback) ---------- */

async function handleAiChat(){
  const input = ($('chatInput')?.value||'').trim();
  if(!input) return;
  appendChat('You', input);
  $('chatInput').value = '';
  // Attempt backend AI call
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({query: input})
    });
    if(res.ok){
      const {reply} = await res.json();
      appendChat('Advisor', reply);
      return;
    }
    // else fall through to fallback
  } catch(err){
    // no backend or network error -> fallback
    console.warn('AI backend not available, using fallback responder.', err);
  }
  // fallback local responder (smarter than trivial)
  const reply = localResponder(input);
  appendChat('Advisor', reply);
}

function appendChat(sender, text){
  const cb = $('chatbox');
  const p = document.createElement('p');
  p.innerHTML = `<strong>${escapeHtml(sender)}:</strong> ${escapeHtml(text)}`;
  cb.appendChild(p);
  cb.scrollTop = cb.scrollHeight;
}

/* A somewhat smarter fallback responder (rules + template) */
function localResponder(input){
  const q = input.toLowerCase();
  if(q.includes('after 12') || q.includes('after 12th') || q.includes('12th')) {
    return 'After 12th, common routes: Engineering (B.Tech), Medical (MBBS/NEET), Pure Sciences (B.Sc), Commerce, or vocational diplomas. Tell me your stream (science/commerce/arts) for tailored suggestions.';
  }
  if(q.includes('engineering') && q.includes('colleges')) return 'Top engineering options in J&K: NIT Srinagar, IUST, GCET Jammu. Use the college search for details.';
  if(q.includes('scholarship')) return 'You can check the Scholarships page. Common portals: National Scholarship Portal (scholarships.gov.in) and PMSSS for J&K.';
  if(q.includes('recommend') || q.includes('what should i do')) return 'Tell me your education and primary interest (e.g., 12th+science, interest: engineering) and I will recommend.';
  if(q.includes('hello')||q.includes('hi')) return 'Hello! I can help with career options, college search, scholarships, and application advice.';
  // fallback generic
  return "That's interesting — could you ask more specifically? For example: 'Suggest careers after 12th science', 'List medical colleges in Jammu', or 'scholarships for J&K students'.";
}

/* ---------- Voice recognition ---------- */
let recognition = null;
function initVoice(){
  if(!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) return;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.lang = 'en-IN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onresult = (e) => {
    const txt = e.results[0][0].transcript;
    $('chatInput').value = txt;
  };
  recognition.onerror = (e) => console.warn('Voice error', e);
}
function startVoice(){
  if(!recognition) { toast('Voice not supported in this browser'); return; }
  recognition.start();
}
initVoice();

/* ---------- contact form ---------- */
function contactSubmit(e){
  e.preventDefault();
  const name = $('contact_name').value, email = $('contact_email').value, msg = $('contact_message').value;
  // store locally for demo
  const feedback = JSON.parse(localStorage.getItem('feedback')||'[]');
  feedback.push({name,email,msg,when:new Date().toISOString()});
  localStorage.setItem('feedback', JSON.stringify(feedback));
  toast('Thanks — message received (demo).');
  e.target.reset();
}

/* ---------- Small helpers ---------- */
function escapeHtml(s){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

/* ---------- Init reveals (simple) ---------- */
window.addEventListener('load', ()=> {
  document.querySelectorAll('.reveal').forEach((el,i)=> setTimeout(()=> el.classList.add('visible'), 120*i));
});

/* ---------- Expose functions for HTML onload handlers ---------- */
window.registerUser = registerUser;
window.loginUser = loginUser;
window.logoutUser = logoutUser;
window.protectPage = protectPage;
window.loadDashboard = loadDashboard;
window.openProfileEditor = openProfileEditor;
window.closeProfileEditor = closeProfileEditor;
window.saveProfile = saveProfile;
window.getRecommendations = getRecommendations;
window.searchColleges = searchColleges;
window.loadAllColleges = loadAllColleges;
window.bookmarkCollege = bookmarkCollege;
window.showSavedBookmarks = showSavedBookmarks;
window.loadScholarships = loadScholarships;
window.filterScholarships = filterScholarships;
window.handleAiChat = handleAiChat;
window.startVoice = startVoice;
window.contactSubmit = contactSubmit;
window.initThemeToggle = initThemeToggle;
