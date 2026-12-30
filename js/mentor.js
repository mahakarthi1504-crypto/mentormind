import { requireUser, logout } from './auth.js';
import { db } from './firebase.js';
import { setupAvatar } from './avatar.js';
import { collection, query, where, getDocs, addDoc, setDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { CATS, LEARN_LABEL, COMM_LABEL, analyze } from './scoring.js';

const $ = function (id) { return document.getElementById(id); };
const esc = function (s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
const fmt = function (d) { return d ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '–'; };
const toDate = function (x) { return x.createdAt ? x.createdAt.toDate() : new Date(); };

const { user, profile } = await requireUser('mentor');
$('hello').textContent = 'Welcome, ' + profile.name + ' 👋';
$('code').textContent = profile.mentorCode;
setupAvatar($('myAvatar'), $('avPanel'), user.uid, profile.avatar, '🧑‍🏫');
$('logout').onclick = async function () { await logout(); location.href = 'index.html'; };
$('menuBtn').onclick = function () { $('side').classList.toggle('open'); };
$('navMentees').onclick = function (e) { e.preventDefault(); $('side').classList.remove('open'); $('menteeSec').scrollIntoView({ behavior: 'smooth' }); };
$('navReport').onclick = function (e) { e.preventDefault(); window.print(); };

let students = [], assess = [], notes = [], checkins = {}, noteError = false;

async function load() {
  const r = await Promise.all([
    getDocs(query(collection(db, 'users'), where('mentorId', '==', user.uid))),
    getDocs(query(collection(db, 'assessments'), where('mentorId', '==', user.uid)))
  ]);
  students = r[0].docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
  assess = r[1].docs.map(function (d) { const a = d.data(); return Object.assign({ id: d.id, date: toDate(a) }, a); })
    .sort(function (a, b) { return a.date - b.date; });
  try {
    const n = await getDocs(query(collection(db, 'mentorNotes'), where('mentorId', '==', user.uid)));
    notes = n.docs.map(function (d) { const x = d.data(); return Object.assign({ id: d.id, date: toDate(x) }, x); })
      .sort(function (a, b) { return b.date - a.date; });
  } catch (e) { noteError = true; notes = []; }
  try {
    const c = await getDocs(query(collection(db, 'checkins'), where('mentorId', '==', user.uid)));
    c.forEach(function (d) { checkins[d.id] = d.data().date; });
  } catch (e) { checkins = {}; }
}

const listFor = function (sid) { return assess.filter(function (a) { return a.studentId === sid; }); };

function stats() {
  const now = new Date();
  $('stMentees').textContent = students.length;
  $('stDone').textContent = assess.filter(function (a) {
    return a.date.getMonth() === now.getMonth() && a.date.getFullYear() === now.getFullYear();
  }).length;
  $('stSupport').textContent = students.filter(function (s) {
    const l = listFor(s.id); if (!l.length) return false;
    const sc = analyze(l[l.length - 1].answers, s.name).scores;
    return ['confidence', 'stress', 'goalClarity'].some(function (k) { return sc[k] !== null && sc[k] < 50; });
  }).length;
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = Object.keys(checkins).map(function (k) { return checkins[k]; })
    .filter(function (d) { return d && d >= today; }).sort()[0];
  $('stNext').textContent = upcoming ? fmt(new Date(upcoming + 'T00:00:00')) : 'Not set';
}

function ring(label, v) {
  return '<div class="rg"><div class="ring" style="--v:' + (v || 0) + '"><span>' + (v === null ? '–' : v + '%') + '</span></div><small>' + label + '</small></div>';
}
function meters(map, labels) {
  return Object.keys(labels).map(function (k) {
    return '<div class="mrow"><span>' + labels[k] + '</span><div class="meter"><i style="width:' + map[k] + '%"></i></div><b>' + map[k] + '%</b></div>';
  }).join('');
}

function chart(list, name) {
  if (list.length < 2) return '<small class="muted">Progress needs at least 2 assessments. Ask ' + esc(name) + ' to take the next check-in.</small>';
  const pts = list.map(function (a, i) {
    const o = analyze(a.answers, name).overall;
    return { x: 20 + i * (260 / (list.length - 1)), y: 100 - o * 0.8, o: o, d: a.date };
  });
  return '<svg viewBox="0 0 300 130" width="100%" role="img" aria-label="Overall score over time">' +
    '<line x1="20" y1="100" x2="280" y2="100" stroke="#E4DCFF"/><line x1="20" y1="20" x2="280" y2="20" stroke="#E4DCFF"/>' +
    '<polyline fill="none" stroke="#5B3DF5" stroke-width="2.5" points="' + pts.map(function (p) { return p.x + ',' + p.y; }).join(' ') + '"/>' +
    pts.map(function (p) {
      return '<circle cx="' + p.x + '" cy="' + p.y + '" r="4" fill="#5B3DF5"/><text x="' + p.x + '" y="' + (p.y - 8) + '" font-size="9" text-anchor="middle" fill="#2A2350">' + p.o + '</text>' +
        '<text x="' + p.x + '" y="120" font-size="8" text-anchor="middle" fill="#6B6788">' + p.d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + '</text>';
    }).join('') + '</svg>';
}

function notesHtml(s) {
  const mine = notes.filter(function (n) { return n.studentId === s.id; });
  return '<textarea id="noteText" rows="3" placeholder="Write an observation about ' + esc(s.name) + '…"></textarea>' +
    '<button class="btn sm" id="noteBtn" type="button">+ Add note</button><p class="msg" id="noteMsg">' +
    (noteError ? 'Notes need the updated security rules. Publish firestore.rules.' : '') + '</p>' +
    (mine.length ? mine.map(function (n) {
      return '<div class="rrow"><b>' + esc(n.text) + '</b><small>' + fmt(n.date) + ' • ' + esc(profile.name) + '</small></div>';
    }).join('') : '<small class="muted">No notes yet.</small>');
}

function activity(s, list) {
  const ev = list.map(function (a) { return { d: a.date, t: 'Assessment completed' }; })
    .concat(notes.filter(function (n) { return n.studentId === s.id; }).map(function (n) { return { d: n.date, t: 'Mentor note added' }; }))
    .sort(function (a, b) { return b.d - a.d; }).slice(0, 5);
  return ev.length ? ev.map(function (e) { return '<div class="rrow"><b>' + e.t + '</b><small>' + fmt(e.d) + '</small></div>'; }).join('')
                   : '<small class="muted">No activity yet.</small>';
}

function show(id) {
  const s = students.find(function (x) { return x.id === id; });
  const list = listFor(id), last = list[list.length - 1];
  const head = '<div class="prof"><div class="avatar">' + (s.avatar ? s.avatar : esc(s.name.charAt(0).toUpperCase())) + '</div><div><h3>' + esc(s.name) +
    '</h3><small class="muted">Class ' + esc(s.class) + ' • ID ' + esc(s.studentId) + '</small><br><small class="muted">' +
    (last ? 'Last assessment: ' + fmt(last.date) + ' • ' + list.length + ' completed' : 'Assessment not completed yet') + '</small></div></div>';
  let body = '';
  if (last) {
    const r = analyze(last.answers, s.name);
    body = '<div class="insight"><b>Overall insight</b><p>' + esc(r.insight) + '</p></div>' +
      '<h4>Analysis overview</h4><div class="rings">' + CATS.map(function (c) { return ring(c[1], r.scores[c[0]]); }).join('') + '</div>' +
      '<small class="muted">Simple indicators calculated from the 15 answers. They are not a psychological test.</small>' +
      '<div class="grid2"><div class="box"><h4>Learning preference</h4>' + meters(r.learning, LEARN_LABEL) + '</div>' +
      '<div class="box"><h4>Communication style</h4>' + meters(r.comm, COMM_LABEL) + '</div></div>' +
      '<div class="box"><h4>Recommendations for mentor</h4><ul class="recs">' + r.recs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') +
      '</ul><small class="muted">Suggestions only. The mentor makes the final guidance decisions.</small></div>' +
      '<div class="box"><h4>Progress check-in</h4>' + chart(list, s.name) + '</div>';
  }
  const ci = checkins[id] || '';
  const checkBox = '<div class="box"><h4>Next check-in</h4><div class="cirow"><input type="date" id="ciDate" value="' + esc(ci) + '">' +
    '<button class="btn sm noprint" id="ciBtn" type="button">Save date</button></div><small class="muted" id="ciMsg">' +
    (ci ? 'Planned for ' + fmt(new Date(ci + 'T00:00:00')) : 'No date set yet.') + '</small></div>';
  $('detail').innerHTML = '<div class="headrow">' + head + '<button class="btn ghost sm noprint" id="printBtn" type="button">🖨 Print report</button></div>' + body + checkBox +
    '<div class="grid2"><div class="box"><h4>Mentor notes</h4>' + notesHtml(s) + '</div>' +
    '<div class="box"><h4>Recent activity</h4>' + activity(s, list) + '</div></div>' +
    '<div class="printfoot">Report for ' + esc(s.name) + ' • Printed ' + fmt(new Date()) + ' • Indicators are not a psychological test.</div>';

  $('printBtn').onclick = function () { window.print(); };
  $('ciBtn').onclick = async function () {
    const v = $('ciDate').value;
    if (!v) return;
    try {
      await setDoc(doc(db, 'checkins', id), { mentorId: user.uid, studentId: id, date: v, updatedAt: serverTimestamp() });
      checkins[id] = v; stats(); $('ciMsg').textContent = 'Saved. Planned for ' + fmt(new Date(v + 'T00:00:00'));
    } catch (e) { $('ciMsg').textContent = 'Could not save. Publish the latest firestore.rules.'; }
  };
  $('noteBtn').onclick = async function () {
    const text = $('noteText').value.trim();
    if (!text) return;
    $('noteBtn').disabled = true;
    try {
      await addDoc(collection(db, 'mentorNotes'), { mentorId: user.uid, studentId: s.id, studentName: s.name, text: text, createdAt: serverTimestamp() });
      notes.unshift({ id: 'new' + Date.now(), studentId: s.id, text: text, date: new Date() });
      noteError = false;
      show(id);
    } catch (e) { $('noteMsg').textContent = 'Could not save the note. Publish the latest firestore.rules.'; $('noteBtn').disabled = false; }
  };
}

try {
  await load();
  stats();
  if (!students.length) {
    $('pick').style.display = 'none';
    $('detail').innerHTML = '<small class="muted">No students yet. Share your mentor code with your students so they can register.</small>';
  } else {
    $('pick').innerHTML = students.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + ' (' + esc(s.class) + ')</option>'; }).join('');
    $('pick').onchange = function () { show($('pick').value); };
    show(students[0].id);
  }
} catch (e) {
  $('detail').innerHTML = '<small class="muted">Could not load data. Check your internet and publish the latest firestore.rules.</small>';
}
