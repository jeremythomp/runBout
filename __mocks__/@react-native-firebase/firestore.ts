export const mockDocData = {};

const mockDocSnapshot = {
  exists: jest.fn(() => true),
  id: 'mock-doc-id',
  data: jest.fn(() => mockDocData),
  get: jest.fn((field: string) => mockDocData[field as keyof typeof mockDocData]),
};

const mockQuerySnapshot = {
  docs: [],
  empty: true,
  size: 0,
  forEach: jest.fn((cb: (doc: unknown) => void) => [].forEach(cb)),
};

export const getFirestore = jest.fn(() => ({}));
export const collection = jest.fn(() => ({}));
export const doc = jest.fn(() => ({}));
export const getDoc = jest.fn(() => Promise.resolve(mockDocSnapshot));
export const getDocs = jest.fn(() => Promise.resolve(mockQuerySnapshot));
export const setDoc = jest.fn(() => Promise.resolve());
export const updateDoc = jest.fn(() => Promise.resolve());
export const deleteDoc = jest.fn(() => Promise.resolve());
export const addDoc = jest.fn(() => Promise.resolve({ id: 'new-doc-id' }));
export const query = jest.fn((...args: unknown[]) => args[0]);
export const where = jest.fn(() => ({}));
export const limit = jest.fn(() => ({}));
export const orderBy = jest.fn(() => ({}));
export const serverTimestamp = jest.fn(() => ({ _seconds: 0, _nanoseconds: 0 }));
export const arrayUnion = jest.fn((...items: unknown[]) => items);
export const arrayRemove = jest.fn((...items: unknown[]) => items);
export const runTransaction = jest.fn((db: unknown, fn: (t: unknown) => Promise<unknown>) =>
  fn({
    get: jest.fn(() => Promise.resolve(mockDocSnapshot)),
    set: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  })
);
export const Timestamp = {
  now: jest.fn(() => ({ seconds: 0, nanoseconds: 0, toDate: () => new Date() })),
  fromDate: jest.fn((date: Date) => ({ seconds: date.getTime() / 1000, nanoseconds: 0, toDate: () => date })),
};

export default {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  limit,
  orderBy,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  runTransaction,
  Timestamp,
};
