import { db } from './firebase.js';
import { doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Emoji avatars: no photo upload, so no student photos are stored.
const EMOJIS = ['🙂', '😎', '🧑‍🎓', '👩‍🎓', '👨‍🏫', '👩‍🏫', '🦁', '🐼', '🚀', '🌟', '📚', '🎨'];

export function setupAvatar(el, panel, uid, current, fallback) {
  el.textContent = current || fallback || '🙂';
  panel.innerHTML = EMOJIS.map(function (e) { return '<button type="button" class="em">' + e + '</button>'; }).join('');
  el.onclick = function () { panel.hidden = !panel.hidden; };
  panel.querySelectorAll('.em').forEach(function (b) {
    b.onclick = async function () {
      el.textContent = b.textContent; panel.hidden = true;
      try { await updateDoc(doc(db, 'users', uid), { avatar: b.textContent }); } catch (e) { /* keeps working locally */ }
    };
  });
}
