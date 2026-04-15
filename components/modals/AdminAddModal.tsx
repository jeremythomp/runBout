import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Dimensions,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from "react-native-reanimated";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getAuth } from "@react-native-firebase/auth";
import { doc, updateDoc, getFirestore, arrayUnion } from "@react-native-firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { facilityAdminSchema, FacilityAdminFormData } from "@/schemas/facility";
import { useUserStore } from "@/stores/userStore";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

interface AdminAddModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function AdminAddModal({
  visible,
  onClose,
}: AdminAddModalProps) {
  const [loading, setLoading] = useState(false);
  const [internalVisible, setInternalVisible] = useState(false);
  const loadCurrentUser = useUserStore(state => state.loadCurrentUser);

  // Animation values
  const backdropOpacity = useSharedValue(0);
  const slideOffset = useSharedValue(SCREEN_HEIGHT);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FacilityAdminFormData>({
    resolver: zodResolver(facilityAdminSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
    },
  });

  // Handle open/close animations
  useEffect(() => {
    if (visible) {
      setInternalVisible(true);
      // Animate in
      backdropOpacity.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.ease) });
      slideOffset.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) });
    } else {
      // Animate out
      backdropOpacity.value = withTiming(0, { duration: 200, easing: Easing.in(Easing.ease) });
      slideOffset.value = withTiming(SCREEN_HEIGHT, { 
        duration: 250, 
        easing: Easing.in(Easing.cubic) 
      }, () => {
        runOnJS(setInternalVisible)(false);
      });
    }
  }, [visible, backdropOpacity, slideOffset]);

  // Reset form when modal opens
  useEffect(() => {
    if (visible) {
      reset({
        firstName: "",
        lastName: "",
        email: "",
      });
    }
  }, [visible, reset]);

  // Animated styles
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideOffset.value }],
  }));

  const onSubmit = async (data: FacilityAdminFormData) => {
    setLoading(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) {
        Alert.alert("Error", "No authenticated user found");
        setLoading(false);
        return;
      }

      const db = getFirestore();
      
      // Add the new admin to the admins array
      await updateDoc(doc(db, "users", user.uid), {
        admins: arrayUnion({
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
        }),
        updatedAt: new Date(),
      });

      // Reload user data
      await loadCurrentUser(true);

      Alert.alert("Success", "Admin added successfully");
      onClose();
    } catch (error) {
      console.error("Error adding admin:", error);
      Alert.alert("Error", "Failed to add admin. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!internalVisible) return null;

  return (
    <Modal
      visible={internalVisible}
      animationType="none"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1 justify-end">
          {/* Animated Backdrop */}
          <Animated.View 
            style={[
              { 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                backgroundColor: 'rgba(0,0,0,0.5)' 
              },
              backdropStyle
            ]}
          >
            <TouchableOpacity 
              style={{ flex: 1 }} 
              activeOpacity={1} 
              onPress={onClose}
            />
          </Animated.View>

          {/* Animated Content */}
          <Animated.View 
            style={[{ maxHeight: '90%' }, contentStyle]}
            className="rounded-t-3xl bg-white"
          >
            {/* Header */}
            <View className="flex-row items-center justify-between border-b border-gray-200 px-6 py-4">
              <Text className="text-xl font-bold text-gray-800">
                Add Admin
              </Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView className="px-6 py-4" keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              <Text className="mb-4 text-sm text-gray-600">
                Add a new administrator for your facility
              </Text>

              {/* First Name */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  First Name *
                </Text>
                <Controller
                  control={control}
                  name="firstName"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="Enter first name"
                      className="rounded-lg border border-gray-300 px-4 py-3 text-base"
                      autoCapitalize="words"
                    />
                  )}
                />
                {errors.firstName && (
                  <Text className="mt-1 text-sm text-red-500">
                    {errors.firstName.message}
                  </Text>
                )}
              </View>

              {/* Last Name */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  Last Name *
                </Text>
                <Controller
                  control={control}
                  name="lastName"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="Enter last name"
                      className="rounded-lg border border-gray-300 px-4 py-3 text-base"
                      autoCapitalize="words"
                    />
                  )}
                />
                {errors.lastName && (
                  <Text className="mt-1 text-sm text-red-500">
                    {errors.lastName.message}
                  </Text>
                )}
              </View>

              {/* Email */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  Email Address *
                </Text>
                <Controller
                  control={control}
                  name="email"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="Enter email address"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      className="rounded-lg border border-gray-300 px-4 py-3 text-base"
                    />
                  )}
                />
                {errors.email && (
                  <Text className="mt-1 text-sm text-red-500">
                    {errors.email.message}
                  </Text>
                )}
              </View>
            </ScrollView>

            {/* Footer */}
            <View className="border-t border-gray-200 px-6 pb-8 pt-4">
              <TouchableOpacity
                onPress={handleSubmit(onSubmit)}
                disabled={loading}
                className={`rounded-lg py-4 ${loading ? "bg-gray-400" : "bg-[#53E8F9]"}`}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text className="text-center text-base font-bold text-black">
                    Add Admin
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

