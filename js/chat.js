import { requireAny } from './auth.js';
import { db } from './firebase.js';
import { collection, query, where, getDocs, addDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = function (id) { return document.getElementById(id); };
const esc = function (s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
const { user, profile } = await requireAny();
const isMentor = profile.role === 'mentor';
$('back').href = isMentor ? 'mentor.html' : 'student.html';

let studentId = null, unsub = null;

function open(sid) {
  studentId = sid;
  if (unsub) unsub();
  const q = isMentor
    ? query(collection(db, 'messages'), where('studentId', '==', sid), where('mentorId', '==', user.uid))
    : query(collection(db, 'messages'), where('studentId', '==', user.uid));
  unsub = onSnapshot(q, function (snap) {
    const list = snap.docs.map(function (d) { return d.data(); })
      .sort(function (a, b) { return (a.createdAt ? a.createdAt.toMillis() : Date.now()) - (b.createdAt ? b.createdAt.toMillis() : Date.now()); });
    $('msgs').innerHTML = list.length ? list.map(function (m) {
      const t = m.createdAt ? m.createdAt.toDate().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'sending…';
      return '<div class="bub ' + (m.senderId === user.uid ? 'me' : 'them') + '"><small class="who">' + esc(m.senderName) + '</small>' +
        '<div>' + esc(m.text) + '</div><small class="when">' + t + '</small></div>';
    }).join('') : '<p class="muted center">No messages yet. Say hello 👋</p>';
    $('msgs').scrollTop = $('msgs').scrollHeight;
  }, function () {
    $('msgs').innerHTML = '<p class="muted center">Could not load messages. Publish the latest firestore.rules and check your internet.</p>';
  });
}

try {
  if (isMentor) {
    $('ctitle').textContent = 'Chat with students';
    const r = await getDocs(query(collection(db, 'users'), where('mentorId', '==', user.uid)));
    const students = r.docs.map(function (d) { return { id: d.id, name: d.data().name }; });
    if (!students.length) { $('msgs').innerHTML = '<p class="muted center">No students yet.</p>'; $('sendForm').style.display = 'none'; }
    else {
      $('cpick').hidden = false;
      $('cpick').innerHTML = students.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('');
      $('cpick').onchange = function () { open($('cpick').value); };
      open(students[0].id);
    }
  } else {
    $('ctitle').textContent = 'Chat with ' + profile.mentorName;
    $('csub').textContent = 'Only you and your mentor can see this';
    open(user.uid);
  }
} catch (e) {
  $('msgs').innerHTML = '<p class="muted center">Could not load the chat. Check your internet.</p>';
}

$('sendForm').addEventListener('submit', async function (e) {
  e.preventDefault();
  const text = $('msgText').value.trim();
  if (!text || !studentId) return;
  $('msgText').value = '';
  try {
    await addDoc(collection(db, 'messages'), {
      studentId: studentId,
      mentorId: isMentor ? user.uid : profile.mentorId,
      senderId: user.uid, senderName: profile.name,
      text: text, createdAt: serverTimestamp()
    });
  } catch (err) {
    $('msgText').value = text;
    $('msgs').insertAdjacentHTML('beforeend', '<p class="muted center">Could not send. Check your internet and the security rules.</p>');
  }
});
