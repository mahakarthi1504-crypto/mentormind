// TODO (Stage 5): replace this demo with Firebase Authentication.
const role = new URLSearchParams(location.search).get('role') === 'mentor' ? 'mentor' : 'student';
const isMentor = role === 'mentor';

document.getElementById('roleIcon').textContent = isMentor ? '🧑‍🏫' : '🎓';
document.getElementById('title').textContent = isMentor ? 'Teacher login' : 'Student login';
document.getElementById('sub').textContent = isMentor
  ? 'Sign in to view your students and guide them.'
  : 'Sign in to start your assessment.';
document.getElementById('idLabel').textContent = isMentor ? 'Teacher ID or email' : 'Student ID';

document.getElementById('form').addEventListener('submit', function (e) {
  e.preventDefault();
  const msg = document.getElementById('msg');
  msg.textContent = 'Demo mode: real login will be connected with Firebase.';
  if (!isMentor) {
    setTimeout(function () { location.href = 'assessment.html'; }, 1200);
  } else {
    msg.textContent += ' The mentor dashboard comes in the next stage.';
  }
});
