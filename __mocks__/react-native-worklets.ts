const noop = (x: unknown) => x;
const noopFn = () => {};

const WorkletsModule = {
  makeShareableCloneRecursive: jest.fn(noop),
  makeShareable: jest.fn(noop),
  createSerializable: jest.fn(noop),
  runOnUI: jest.fn((fn: unknown) => fn),
  runOnJS: jest.fn((fn: unknown) => fn),
  initialize: jest.fn(noopFn),
  isConfigInitialized: jest.fn(() => true),
};

module.exports = {
  ...WorkletsModule,
  WorkletsModule,
  IWorkletNativeModule: WorkletsModule,
  useSharedValue: jest.fn((init: unknown) => ({ value: init })),
  useWorkletCallback: jest.fn((fn: unknown) => fn),
};
