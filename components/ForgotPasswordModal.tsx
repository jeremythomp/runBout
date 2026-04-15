import Button from "@/components/Button";
import { getAuth, sendPasswordResetEmail } from "@react-native-firebase/auth";
import React, { useEffect, useState } from "react";
import {
  Keyboard,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

interface ForgotPasswordModalProps {
  visible: boolean;
  onClose: () => void;
  initialEmail?: string;
}

const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  visible,
  onClose,
  initialEmail = "",
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setEmail(initialEmail);
      setError(null);
      setSuccess(false);
      scale.value = withSpring(1, { damping: 15, stiffness: 150 });
      opacity.value = withTiming(1, { duration: 200 });
    } else {
      scale.value = withTiming(0.8, { duration: 150 });
      opacity.value = withTiming(0, { duration: 150 });
    }
  }, [visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const handleSend = async () => {
    setError(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setError("Please enter your email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(getAuth(), trimmed);
      setSuccess(true);
    } catch (err: any) {
      switch (err?.code) {
        case "auth/user-not-found":
          setError("No account found with this email address.");
          break;
        case "auth/invalid-email":
          setError("Please enter a valid email address.");
          break;
        case "auth/too-many-requests":
          setError("Too many requests. Please wait a moment and try again.");
          break;
        case "auth/network-request-failed":
          setError("Network error. Please check your connection and try again.");
          break;
        default:
          setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setEmail("");
    setError(null);
    setSuccess(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View className="flex-1">
          {/* Backdrop */}
          <Animated.View
            style={[backdropStyle]}
            className="absolute inset-0 bg-black/50"
          >
            <TouchableWithoutFeedback onPress={handleClose}>
              <View className="flex-1" />
            </TouchableWithoutFeedback>
          </Animated.View>

          {/* Modal Content */}
          <View className="flex-1 items-center justify-center px-6">
            <Animated.View
              style={[animatedStyle, { width: "100%", maxWidth: 480 }]}
              className="rounded-2xl bg-white shadow-2xl"
            >
              {/* Header */}
              <View className="border-b border-gray-200 px-6 py-5">
                <Text className="text-2xl font-bold text-gray-900">
                  Reset Password
                </Text>
                <Text className="mt-1 text-sm text-gray-500">
                  Enter your email and we'll send you a reset link.
                </Text>
              </View>

              {/* Body */}
              <View className="px-6 py-6">
                {success ? (
                  <View className="items-center py-4">
                    <Text className="mb-2 text-center text-base font-semibold text-gray-800">
                      Check your email
                    </Text>
                    <Text className="text-center text-sm text-gray-500">
                      We sent a password reset link to{"\n"}
                      <Text className="font-medium text-gray-700">{email.trim()}</Text>
                    </Text>
                  </View>
                ) : (
                  <>
                    <TextInput
                      className="h-12 rounded-xl bg-gray-100 px-4 text-base text-gray-900"
                      placeholder="Email address"
                      placeholderTextColor="#9ca3af"
                      value={email}
                      onChangeText={(text) => {
                        setEmail(text);
                        if (error) setError(null);
                      }}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="send"
                      onSubmitEditing={handleSend}
                    />
                    {error && (
                      <Text className="mt-2 text-sm text-red-500">{error}</Text>
                    )}
                  </>
                )}
              </View>

              {/* Footer */}
              <View className="border-t border-gray-200 px-6 py-4">
                {success ? (
                  <Button
                    title="Done"
                    onPress={handleClose}
                    color="primary"
                    variant="solid"
                    size="lg"
                    fullWidth
                  />
                ) : (
                  <View className="flex-col gap-y-3">
                    <Button
                      title="Send Reset Link"
                      onPress={handleSend}
                      color="primary"
                      variant="solid"
                      size="lg"
                      fullWidth
                      loading={loading}
                      disabled={loading}
                    />
                    <TouchableOpacity onPress={handleClose} className="items-center py-2">
                      <Text className="text-sm text-gray-500">Cancel</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </Animated.View>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default ForgotPasswordModal;
