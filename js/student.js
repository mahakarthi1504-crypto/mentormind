import { requireUser, logout } from './auth.js';
import { db } from './firebase.js';
import { CATS, LEARN_LABEL, analyze } from './scoring.js';
import { setupAvatar } from './avatar.js';
import { collection, query, where, getDocs, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = function (id) { return document.getElementById(id); };
const { user, profile } = await requireUser('student');

$('hello').textContent = 'Hello, ' + profile.name + '! 👋';
$('pId').textContent = profile.studentId;
$('pClass').textContent = profile.class;
$('pSchool').textContent = profile.schoolCode;
$('pMentor').textContent = profile.mentorName;
setupAvatar($('myAvatar'), $('avPanel'), user.uid, profile.avatar, '🙂');
try {
  const ci = await getDoc(doc(db, 'checkins', user.uid));
  if (ci.exists() && ci.data().date) $('pCheck').textContent = new Date(ci.data().date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
} catch (e) { /* not set */ }

try {
  const snap = await getDocs(query(collection(db, 'assessments'), where('studentId', '==', user.uid)));
  if (snap.empty) {
    $('status').textContent = 'Not started yet';
  } else {
    const dates = snap.docs.map(function (d) { const t = d.data().createdAt; return t ? t.toDate() : null; })
      .filter(Boolean).sort(function (a, b) { return b - a; });
    $('status').textContent = 'Completed ' + snap.size + ' time(s)' + (dates[0] ? ', last on ' + dates[0].toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
    $('startBtn').textContent = 'Take assessment again';
    const latest = snap.docs.map(function (d) { return d.data(); })
      .sort(function (a, b) { return (b.createdAt ? b.createdAt.toMillis() : 0) - (a.createdAt ? a.createdAt.toMillis() : 0); })[0];
    showReport(analyze(latest.answers, profile.name));
  }
} catch (e) {
  $('status').textContent = 'Could not load. Check your internet.';
}

$('logout').onclick = async function () { await logout(); location.href = 'index.html'; };

function showReport(r) {
  const TIP = {
    confidence: 'Try speaking up in a small group. Small steps count!',
    communication: 'Share one idea a day with a friend or teacher.',
    motivation: 'Write down why a goal matters to you.',
    goalClarity: 'Talk with your mentor about what you enjoy and where it can lead.',
    stress: 'Make a simple plan before deadlines and take short breaks.',
    problemSolving: 'Break a big problem into small steps.',
    emotional: 'Notice how friends feel and ask how they are doing.',
    adaptability: 'When plans change, take a deep breath and try one new way.'
  };
  const ranked = CATS.filter(function (c) { return r.scores[c[0]] !== null; })
    .sort(function (a, b) { return r.scores[b[0]] - r.scores[a[0]]; });
  const strengths = ranked.slice(0, 3), grow = ranked.slice(-2).reverse();
  const topLearn = Object.keys(r.learning).sort(function (a, b) { return r.learning[b] - r.learning[a]; })[0];
  $('reportBody').innerHTML =
    '<div class="rrow"><small>How you learn best</small><b>' + LEARN_LABEL[topLearn] + '</b></div>' +
    '<div class="rrow"><small>Your strengths 🌟</small><b>' + strengths.map(function (c) { return c[1]; }).join(', ') + '</b></div>' +
    '<div class="rrow"><small>Ways to grow 🌱</small><b>' + grow.map(function (c) { return c[1]; }).join(', ') + '</b></div>' +
    '<div class="rrow"><small>Tips for you</small><b>' + grow.map(function (c) { return TIP[c[0]]; }).join(' ') + '</b></div>' +
    '<small class="muted">This is a simple summary of your answers, not a test or a grade. Your mentor will talk with you about it.</small>';
  $('report').hidden = false;
}
