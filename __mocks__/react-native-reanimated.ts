// Standalone Reanimated mock - avoids loading real reanimated internals
// which depend on react-native-worklets being fully initialised in native

const React = require('react');
const { View, Text, Image, ScrollView, FlatList } = require('react-native');

const noop = () => {};
const noopValue = (v: unknown) => ({ value: v });

const Animated = {
  View,
  Text,
  Image,
  ScrollView,
  FlatList,
  createAnimatedComponent: (component: unknown) => component,
};

module.exports = {
  __esModule: true,
  default: Animated,
  // Core animated components (also exported as named exports)
  View,
  Text,
  Image,
  ScrollView,
  FlatList,

  // Hooks
  useSharedValue: jest.fn(noopValue),
  useAnimatedStyle: jest.fn((fn: () => unknown) => fn()),
  useAnimatedRef: jest.fn(() => ({ current: null })),
  useAnimatedScrollHandler: jest.fn(() => noop),
  useAnimatedGestureHandler: jest.fn(() => ({})),
  useAnimatedReaction: jest.fn(),
  useDerivedValue: jest.fn((fn: () => unknown) => ({ value: fn() })),
  useAnimatedProps: jest.fn((fn: () => unknown) => fn()),
  useScrollViewOffset: jest.fn(() => ({ value: 0 })),

  // Animations
  withTiming: jest.fn((toValue: unknown) => toValue),
  withSpring: jest.fn((toValue: unknown) => toValue),
  withDecay: jest.fn(() => 0),
  withDelay: jest.fn((_delay: unknown, animation: unknown) => animation),
  withRepeat: jest.fn((animation: unknown) => animation),
  withSequence: jest.fn((...animations: unknown[]) => animations[animations.length - 1]),
  cancelAnimation: jest.fn(),

  // Easing
  Easing: {
    linear: jest.fn((t: number) => t),
    ease: jest.fn((t: number) => t),
    quad: jest.fn((t: number) => t),
    cubic: jest.fn((t: number) => t),
    in: jest.fn((easing: unknown) => easing),
    out: jest.fn((easing: unknown) => easing),
    inOut: jest.fn((easing: unknown) => easing),
    bezier: jest.fn(() => (t: number) => t),
    back: jest.fn(() => (t: number) => t),
    bounce: jest.fn((t: number) => t),
    elastic: jest.fn(() => (t: number) => t),
    circle: jest.fn((t: number) => t),
    sin: jest.fn((t: number) => t),
    exp: jest.fn((t: number) => t),
    poly: jest.fn(() => (t: number) => t),
    steps: jest.fn(() => (t: number) => t),
  },

  // Worklet utilities
  runOnJS: jest.fn((fn: unknown) => fn),
  runOnUI: jest.fn((fn: unknown) => fn),
  makeMutable: jest.fn(noopValue),
  makeShareable: jest.fn((fn: unknown) => fn),
  interpolate: jest.fn((_v: number, _input: number[], output: number[]) => output[0]),
  interpolateColor: jest.fn(() => 'rgba(0,0,0,1)'),

  // Layout animations
  FadeIn: { duration: jest.fn() },
  FadeOut: { duration: jest.fn() },
  FadeInDown: { duration: jest.fn() },
  FadeInUp: { duration: jest.fn() },
  SlideInRight: { duration: jest.fn() },
  SlideOutRight: { duration: jest.fn() },
  Layout: { duration: jest.fn() },

  // Animated component creator
  createAnimatedComponent: jest.fn((component: unknown) => component),
};
