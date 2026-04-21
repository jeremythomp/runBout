export const getStorage = jest.fn(() => ({}));
export const ref = jest.fn(() => ({
  put: jest.fn(() =>
    Promise.resolve({
      state: 'success',
      ref: { getDownloadURL: jest.fn(() => Promise.resolve('https://mock.storage.url/image.jpg')) },
    })
  ),
  getDownloadURL: jest.fn(() => Promise.resolve('https://mock.storage.url/image.jpg')),
  delete: jest.fn(() => Promise.resolve()),
}));
export const uploadBytes = jest.fn(() =>
  Promise.resolve({
    ref: { getDownloadURL: jest.fn(() => Promise.resolve('https://mock.storage.url/image.jpg')) },
  })
);
export const getDownloadURL = jest.fn(() => Promise.resolve('https://mock.storage.url/image.jpg'));
export const deleteObject = jest.fn(() => Promise.resolve());

export default {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
};
