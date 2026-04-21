import React from 'react';

export const router = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  navigate: jest.fn(),
  dismiss: jest.fn(),
  dismissAll: jest.fn(),
};

export const useRouter = jest.fn(() => router);
export const useLocalSearchParams = jest.fn(() => ({}));
export const usePathname = jest.fn(() => '/');
export const useSegments = jest.fn(() => []);
export const useNavigation = jest.fn(() => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  setOptions: jest.fn(),
}));

export const Link = ({ children }: { children: React.ReactNode }) => children;
export const Redirect = () => null;

export const Slot = () => null;
export const Stack = Object.assign(() => null, {
  Screen: () => null,
});
export const Tabs = Object.assign(() => null, {
  Screen: () => null,
});

export default {
  router,
  useRouter,
  useLocalSearchParams,
  usePathname,
  useSegments,
  Link,
  Redirect,
  Slot,
  Stack,
  Tabs,
};
