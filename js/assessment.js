import { requireUser } from './auth.js';
import { db } from './firebase.js';
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const { user, profile } = await requireUser('student');
const $ = function (id) { return document.getElementById(id); };
const answers = JSON.parse(localStorage.getItem('mm_answers') || '{}');
let i = 0;
let mode = 'question';

function save() { localStorage.setItem('mm_answers', JSON.stringify(answers)); }

function render(slide) {
  if (mode === 'review') return renderReview();
  if (mode === 'done') return renderDone();
  const q = QUESTIONS[i];
  $('bar').style.width = ((i + 1) / QUESTIONS.length * 100) + '%';
  $('count').textContent = (i + 1) + ' / ' + QUESTIONS.length;
  $('botMsg').textContent = BOT[i % BOT.length];
  $('qcard').className = 'qcard' + (slide ? ' slide' : '');
  $('qcard').innerHTML =
    '<div class="qhead"><div class="qicon">' + q.icon + '</div><div><h3>' + q.q +
    '</h3><small>(Choose one option)</small></div></div>' +
    q.opts.map(function (o, k) {
      return '<button type="button" class="opt' + (answers[i] === k ? ' sel' : '') + '" data-k="' + k + '">' +
        '<span class="oi">' + o[0] + '</span><span class="ot">' + o[1] + '</span><span class="radio"></span></button>';
    }).join('');
  $('qcard').querySelectorAll('.opt').forEach(function (b) {
    b.onclick = function () { answers[i] = Number(b.dataset.k); save(); render(false); };
  });
  $('prev').disabled = i === 0;
  $('next').textContent = i === QUESTIONS.length - 1 ? 'Review ✓' : 'Next →';
}

function renderReview() {
  $('botMsg').textContent = 'Check your answers. You can go back and change any of them.';
  $('count').textContent = 'Review';
  $('qcard').className = 'qcard slide';
  $('qcard').innerHTML = '<h3 class="rtitle">Your answers</h3>' + QUESTIONS.map(function (q, n) {
    const a = answers[n];
    return '<div class="rrow"><small>' + (n + 1) + '. ' + q.q + '</small><b>' +
      (a === undefined ? '— not answered —' : q.opts[a][0] + ' ' + q.opts[a][1]) + '</b></div>';
  }).join('');
  $('next').textContent = 'Submit ✓';
}

function renderDone() {
  $('bar').style.width = '100%';
  $('count').textContent = 'Done';
  $('botMsg').textContent = 'Thank you! 🎉 Your mentor will guide you based on your answers.';
  $('qcard').className = 'qcard slide done';
  $('qcard').innerHTML = '<div class="bigicon">🎉</div><h3>Assessment submitted</h3>' +
    '<small>Your answers are saved.</small><a class="btn lnk" href="student.html">Back to dashboard</a>';
  $('nav').style.display = 'none';
}

async function submitAssessment() {
  $('next').disabled = true;
  $('botMsg').textContent = 'Saving your answers…';
  try {
    await addDoc(collection(db, 'assessments'), {
      studentId: user.uid,
      studentName: profile.name,
      mentorId: profile.mentorId,
      answers: QUESTIONS.map(function (q, n) { return answers[n]; }),
      createdAt: serverTimestamp()
    });
    localStorage.removeItem('mm_answers');
    mode = 'done';
    render();
  } catch (e) {
    $('botMsg').textContent = 'Could not save. Check your internet and press Submit again.';
    $('next').disabled = false;
  }
}

$('next').onclick = function () {
  if (mode === 'question') {
    if (answers[i] === undefined) { $('botMsg').textContent = 'Please choose one option 🙂'; return; }
    if (i < QUESTIONS.length - 1) { i++; render(true); } else { mode = 'review'; render(); }
  } else if (mode === 'review') {
    const missing = QUESTIONS.findIndex(function (q, n) { return answers[n] === undefined; });
    if (missing !== -1) { i = missing; mode = 'question'; render(true); return; }
    submitAssessment();
  }
};

$('prev').onclick = function () {
  if (mode === 'review') { mode = 'question'; i = QUESTIONS.length - 1; render(true); }
  else if (i > 0) { i--; render(true); }
};

render(true);
