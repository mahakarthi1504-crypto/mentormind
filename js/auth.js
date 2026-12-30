import { auth, db } from './firebase.js';
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Students have no email: School code + Student ID becomes a private login name.
export const toEmail = (school, sid) =>
  (school + '-' + sid).toLowerCase().replace(/[^a-z0-9-]/g, '') + '@mentormind.app';

export async function registerStudent(f) {
  const code = f.mentor.trim().toUpperCase();
  const cred = await createUserWithEmailAndPassword(auth, toEmail(f.school, f.sid), f.pw);
  try {
    const m = await getDoc(doc(db, 'mentorCodes', code));
    if (!m.exists()) throw new Error('Mentor code not found. Ask your teacher for the correct code.');
    await setDoc(doc(db, 'users', cred.user.uid), {
      role: 'student', name: f.name.trim(), class: f.cls.trim(),
      schoolCode: f.school.trim().toUpperCase(), studentId: f.sid.trim().toUpperCase(),
      mentorCode: code, mentorId: m.data().mentorId, mentorName: m.data().name,
      createdAt: serverTimestamp()
    });
  } catch (e) { await cred.user.delete(); throw e; }
}

export async function registerMentor(f) {
  const cred = await createUserWithEmailAndPassword(auth, f.email.trim(), f.pw);
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  try {
    await setDoc(doc(db, 'users', cred.user.uid), {
      role: 'mentor', name: f.name.trim(), email: f.email.trim(),
      mentorCode: code, inviteCode: f.invite.trim(), createdAt: serverTimestamp()
    });
    await setDoc(doc(db, 'mentorCodes', code), { mentorId: cred.user.uid, name: f.name.trim() });
  } catch (e) { await cred.user.delete(); throw e; }
}

export async function login(role, f) {
  const email = role === 'student' ? toEmail(f.school, f.sid) : f.email.trim();
  const cred = await signInWithEmailAndPassword(auth, email, f.pw);
  const snap = await getDoc(doc(db, 'users', cred.user.uid));
  if (!snap.exists() || snap.data().role !== role) {
    await signOut(auth);
    throw new Error('This account is not a ' + (role === 'student' ? 'student' : 'teacher') + ' account.');
  }
}

export const logout = () => signOut(auth);

// Protects a page: only the right role gets in, everyone else goes to the home page.
export function requireUser(role) {
  return new Promise(function (resolve) {
    onAuthStateChanged(auth, async function (user) {
      if (!user) { location.href = 'index.html'; return; }
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (!snap.exists() || snap.data().role !== role) { await signOut(auth); location.href = 'index.html'; return; }
      resolve({ user: user, profile: snap.data() });
    });
  });
}

export function friendly(e) {
  const c = e && e.code;
  if (c === 'auth/email-already-in-use') return 'This ID is already registered. Please use Login.';
  if (c === 'auth/invalid-credential' || c === 'auth/wrong-password' || c === 'auth/user-not-found') return 'Wrong ID or password.';
  if (c === 'auth/weak-password') return 'Password must be at least 6 characters.';
  if (c === 'auth/invalid-email') return 'Please enter a valid email.';
  if (c === 'auth/network-request-failed') return 'No internet. Please check your connection.';
  if (c === 'permission-denied') return 'Not allowed. Please check your invite code or mentor code.';
  return e && e.message ? e.message : 'Something went wrong. Try again.';
}

// For pages used by both roles (chat).
export function requireAny() {
  return new Promise(function (resolve) {
    onAuthStateChanged(auth, async function (user) {
      if (!user) { location.href = 'index.html'; return; }
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (!snap.exists()) { await signOut(auth); location.href = 'index.html'; return; }
      resolve({ user: user, profile: snap.data() });
    });
  });
}
