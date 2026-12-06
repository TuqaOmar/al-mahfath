import { doc, collection, onSnapshot, runTransaction } from 'firebase/firestore';
import { db } from './firebase';

export { PRACTICE_THRESHOLDS, practiceStatus, mergePagePractice } from './pageMapRules';

const validPage = page => Number.isInteger(page) && page >= 1 && page <= 604;

/**
 * Applies only the given page changes ({ [pageNumber]: status | 'unmemorized' }) to the
 * student's self-declared pages, inside a transaction on the latest server copy.
 * Two devices editing different pages no longer overwrite each other.
 */
export async function applyDeclaredPageChanges(uid, changes) {
  if (!uid) throw new Error('Authentication required');
  const userRef = doc(db, 'users', uid);
  return runTransaction(db, async tx => {
    const snapshot = await tx.get(userRef);
    if (!snapshot.exists()) throw new Error('User profile not found');
    const preferences = snapshot.data().preferences || {};
    const pages = new Set((Array.isArray(preferences.studentDeclaredPages) ? preferences.studentDeclaredPages : []).filter(validPage));
    const statuses = { ...(preferences.studentDeclaredPageStatuses || {}) };
    const now = new Date().toISOString();
    for (const [key, status] of Object.entries(changes || {})) {
      const page = Number(key);
      if (!validPage(page)) continue;
      if (status === 'unmemorized') { pages.delete(page); delete statuses[page]; }
      else { pages.add(page); statuses[page] = { status, lastReviewed: now }; }
    }
    for (const key of Object.keys(statuses)) if (!pages.has(Number(key))) delete statuses[key];
    const studentDeclaredPages = [...pages].sort((a, b) => a - b);
    tx.update(userRef, {
      'preferences.studentDeclaredPages': studentDeclaredPages,
      'preferences.studentDeclaredPageStatuses': statuses
    });
    return { studentDeclaredPages, studentDeclaredPageStatuses: statuses };
  });
}

/** Live per-page practice results written by the server (users/{uid}/page_progress). */
export function subscribeToPageProgress(uid, onChange, onError = () => {}) {
  if (!uid) return () => {};
  return onSnapshot(collection(db, 'users', uid, 'page_progress'), snapshot => {
    const byPage = {};
    snapshot.docs.forEach(item => {
      const data = item.data();
      const page = Number(data.pageNumber ?? item.id);
      if (validPage(page)) byPage[page] = data;
    });
    onChange(byPage);
  }, onError);
}

