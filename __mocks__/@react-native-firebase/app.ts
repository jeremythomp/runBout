const mockApp = {
  name: '[DEFAULT]',
  options: {},
};

export const getApps = jest.fn(() => [mockApp]);
export const initializeApp = jest.fn(() => mockApp);
export const getApp = jest.fn(() => mockApp);

export default {
  getApps,
  initializeApp,
  getApp,
};
