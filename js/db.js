const DB_NAME = 'mathe-app';
const STORE = 'attempts';
let dbPromise;

function open() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const s = req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      s.createIndex('topic', 'topic');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const addAttempt = (a) => run('readwrite', (s) => s.add(a));
export const allAttempts = () => run('readonly', (s) => s.getAll());
export const clearAttempts = () => run('readwrite', (s) => s.clear());

export async function importAttempts(list) {
  await run('readwrite', (s) => {
    for (const { id, ...a } of list) s.add(a);
  });
}
