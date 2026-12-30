import { registerStudent, registerMentor, login, friendly } from './auth.js';

const role = new URLSearchParams(location.search).get('role') === 'mentor' ? 'mentor' : 'student';
let mode = 'login';
const $ = function (id) { return document.getElementById(id); };

const FIELDS = {
  student: {
    login: [['school', 'School code'], ['sid', 'Student ID'], ['pw', 'Password', 'password']],
    reg: [['name', 'Your name'], ['cls', 'Class / year'], ['school', 'School code'], ['sid', 'Student ID'],
          ['mentor', 'Mentor code (from your teacher)'], ['pw', 'Create a password (min 6 characters)', 'password']]
  },
  mentor: {
    login: [['email', 'Email', 'email'], ['pw', 'Password', 'password']],
    reg: [['name', 'Your name'], ['email', 'Email', 'email'],
          ['pw', 'Create a password (min 6 characters)', 'password'], ['invite', 'Teacher invite code']]
  }
};

function draw() {
  $('roleIcon').textContent = role === 'mentor' ? '🧑‍🏫' : '🎓';
  $('title').textContent = role === 'mentor' ? 'Teacher (Mentor)' : 'Student (Mentee)';
  $('tabLogin').classList.toggle('on', mode === 'login');
  $('tabReg').classList.toggle('on', mode === 'reg');
  $('submit').textContent = mode === 'login' ? 'Login' : 'Create account';
  $('msg').textContent = '';
  $('fields').innerHTML = FIELDS[role][mode].map(function (f) {
    const type = f[2] || 'text';
    const ac = type === 'password' ? (mode === 'login' ? 'current-password' : 'new-password') : 'off';
    return '<label for="' + f[0] + '">' + f[1] + '</label><input id="' + f[0] + '" type="' + type +
           '" autocomplete="' + ac + '" required>';
  }).join('');
}

$('tabLogin').onclick = function () { mode = 'login'; draw(); };
$('tabReg').onclick = function () { mode = 'reg'; draw(); };

$('form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const v = {};
  FIELDS[role][mode].forEach(function (f) { v[f[0]] = $(f[0]).value; });
  $('submit').disabled = true;
  $('msg').textContent = 'Please wait…';
  try {
    if (mode === 'reg') { await (role === 'student' ? registerStudent(v) : registerMentor(v)); }
    else { await login(role, v); }
    location.href = role === 'mentor' ? 'mentor.html' : 'student.html';
  } catch (err) {
    $('msg').textContent = friendly(err);
    $('submit').disabled = false;
  }
});

draw();
