import '@testing-library/jest-native/extend-expect';

// Silence specific warnings in tests
const originalWarn = console.warn;
const originalError = console.error;

beforeAll(() => {
  console.warn = (...args: unknown[]) => {
    // Suppress known warnings from RN/Expo in test env
    if (
      typeof args[0] === 'string' &&
      (args[0].includes('NativeEventEmitter') ||
        args[0].includes('Animated:') ||
        args[0].includes('RCTBridge'))
    ) {
      return;
    }
    originalWarn(...args);
  };

  console.error = (...args: unknown[]) => {
    if (
      typeof args[0] === 'string' &&
      (args[0].includes('Warning:') ||
        args[0].includes('act(') ||
        args[0].includes('not wrapped in act') ||
        /^(Error |EventStore:)/.test(args[0]))
    ) {
      return;
    }
    originalError(...args);
  };
});

afterAll(() => {
  console.warn = originalWarn;
  console.error = originalError;
});

// Mock react-native-maps
jest.mock('react-native-maps', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: View,
    Marker: View,
    Callout: View,
    Circle: View,
    Polygon: View,
    Polyline: View,
    PROVIDER_GOOGLE: 'google',
    PROVIDER_DEFAULT: null,
  };
});

// Mock react-native-safe-area-context
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: View,
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
    useSafeAreaFrame: () => ({ x: 0, y: 0, width: 375, height: 812 }),
  };
});

// Mock @react-native-google-signin/google-signin
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    signIn: jest.fn(() => Promise.resolve({ data: { idToken: 'mock-id-token' } })),
    signOut: jest.fn(() => Promise.resolve()),
    isSignedIn: jest.fn(() => Promise.resolve(false)),
    hasPlayServices: jest.fn(() => Promise.resolve(true)),
  },
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  },
}));

// Mock expo-image-picker
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(() =>
    Promise.resolve({ canceled: true, assets: null })
  ),
  launchCameraAsync: jest.fn(() =>
    Promise.resolve({ canceled: true, assets: null })
  ),
  requestMediaLibraryPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: 'granted' })
  ),
  requestCameraPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: 'granted' })
  ),
  MediaTypeOptions: { Images: 'Images', All: 'All' },
}));

// Mock expo-location
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: 'granted' })
  ),
  getCurrentPositionAsync: jest.fn(() =>
    Promise.resolve({
      coords: { latitude: 10.6918, longitude: -61.2225, accuracy: 10 },
    })
  ),
  Accuracy: { Balanced: 3, High: 4 },
}));

// Mock nativewind and css-interop to be a passthrough (no className processing in tests)
jest.mock('nativewind', () => ({
  styled: (component: unknown) => component,
}));

// Mock react-native-css-interop to avoid className processing errors in tests
jest.mock('react-native-css-interop', () => ({
  remapProps: (component: unknown) => component,
  cssInterop: (component: unknown) => component,
  createCssInterop: (component: unknown) => component,
  useColorScheme: jest.fn(() => ({ colorScheme: 'light', setColorScheme: jest.fn() })),
}));

// Mock react-native-worklets (dependency of reanimated)
jest.mock('react-native-worklets', () => ({
  makeShareableCloneRecursive: jest.fn((x: unknown) => x),
  makeShareable: jest.fn((fn: unknown) => fn),
  createSerializable: jest.fn((x: unknown) => x),
  runOnUI: jest.fn((fn: unknown) => fn),
  runOnJS: jest.fn((fn: unknown) => fn),
  useSharedValue: jest.fn((init: unknown) => ({ value: init })),
  useWorkletCallback: jest.fn((fn: unknown) => fn),
  IWorkletNativeModule: {},
  WorkletsModule: {
    makeShareableCloneRecursive: jest.fn((x: unknown) => x),
    runOnUI: jest.fn((fn: unknown) => fn),
    createSerializable: jest.fn((x: unknown) => x),
  },
  initialize: jest.fn(),
  isConfigInitialized: jest.fn(() => true),
}));

// Mock @react-native-community/datetimepicker
jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: View };
});
