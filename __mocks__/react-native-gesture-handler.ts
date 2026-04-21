// Comprehensive mock for react-native-gesture-handler
const { View, Text, TouchableOpacity, ScrollView, TextInput } = require('react-native');

const Gesture = {
  Pan: jest.fn(() => ({
    onStart: jest.fn().mockReturnThis(),
    onUpdate: jest.fn().mockReturnThis(),
    onEnd: jest.fn().mockReturnThis(),
    runOnJS: jest.fn().mockReturnThis(),
    enabled: jest.fn().mockReturnThis(),
  })),
  Tap: jest.fn(() => ({
    onStart: jest.fn().mockReturnThis(),
    onEnd: jest.fn().mockReturnThis(),
  })),
  Simultaneous: jest.fn((...gestures: unknown[]) => gestures[0]),
  Exclusive: jest.fn((...gestures: unknown[]) => gestures[0]),
};

module.exports = {
  Gesture,
  GestureDetector: View,
  GestureHandlerRootView: View,
  PanGestureHandler: View,
  TapGestureHandler: View,
  PinchGestureHandler: View,
  RotationGestureHandler: View,
  FlingGestureHandler: View,
  LongPressGestureHandler: View,
  NativeViewGestureHandler: View,
  ScrollView,
  Switch: View,
  TextInput,
  DrawerLayoutAndroid: View,
  TouchableHighlight: TouchableOpacity,
  TouchableNativeFeedback: TouchableOpacity,
  TouchableOpacity,
  TouchableWithoutFeedback: TouchableOpacity,
  FlatList: require('react-native').FlatList,
  State: {
    UNDETERMINED: 0,
    FAILED: 1,
    BEGAN: 2,
    CANCELLED: 3,
    ACTIVE: 4,
    END: 5,
  },
  Directions: {
    RIGHT: 1,
    LEFT: 2,
    UP: 4,
    DOWN: 8,
  },
  createNativeWrapper: (component: unknown) => component,
  RectButton: TouchableOpacity,
  BorderlessButton: TouchableOpacity,
  BaseButton: TouchableOpacity,
};
