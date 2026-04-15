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
import { doc, updateDoc, getFirestore } from "@react-native-firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { facilityBasicInfoSchema, FacilityBasicInfoFormData } from "@/schemas/facility";
import { useUserStore } from "@/stores/userStore";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

interface BasicInfoEditModalProps {
  visible: boolean;
  onClose: () => void;
  initialData?: {
    facilityName: string;
    facilityType: string;
    description?: string;
  };
}

export default function BasicInfoEditModal({
  visible,
  onClose,
  initialData,
}: BasicInfoEditModalProps) {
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
  } = useForm<FacilityBasicInfoFormData>({
    resolver: zodResolver(facilityBasicInfoSchema),
    defaultValues: initialData || {
      facilityName: "",
      facilityType: "",
      description: "",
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

  useEffect(() => {
    if (visible && initialData) {
      reset(initialData);
    }
  }, [visible, initialData, reset]);

  // Animated styles
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideOffset.value }],
  }));

  const onSubmit = async (data: FacilityBasicInfoFormData) => {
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
      await updateDoc(doc(db, "users", user.uid), {
        facilityName: data.facilityName,
        facilityType: data.facilityType,
        description: data.description || "",
        updatedAt: new Date(),
      });

      // Reload user data
      await loadCurrentUser(true);

      Alert.alert("Success", "Basic info updated successfully");
      onClose();
    } catch (error) {
      console.error("Error updating basic info:", error);
      Alert.alert("Error", "Failed to update basic info. Please try again.");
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
                Edit Basic Info
              </Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView className="px-6 py-4" keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              {/* Facility Name */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  Facility Name *
                </Text>
                <Controller
                  control={control}
                  name="facilityName"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="Enter facility name"
                      className="rounded-lg border border-gray-300 px-4 py-3 text-base"
                    />
                  )}
                />
                {errors.facilityName && (
                  <Text className="mt-1 text-sm text-red-500">
                    {errors.facilityName.message}
                  </Text>
                )}
              </View>

              {/* Facility Type */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  Facility Type *
                </Text>
                <Controller
                  control={control}
                  name="facilityType"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="e.g., Sports Complex, Gym, Stadium"
                      className="rounded-lg border border-gray-300 px-4 py-3 text-base"
                    />
                  )}
                />
                {errors.facilityType && (
                  <Text className="mt-1 text-sm text-red-500">
                    {errors.facilityType.message}
                  </Text>
                )}
              </View>

              {/* Description */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  Description
                </Text>
                <Controller
                  control={control}
                  name="description"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="Enter facility description"
                      multiline
                      numberOfLines={4}
                      textAlignVertical="top"
                      className="rounded-lg border border-gray-300 px-4 py-3 text-base"
                    />
                  )}
                />
                {errors.description && (
                  <Text className="mt-1 text-sm text-red-500">
                    {errors.description.message}
                  </Text>
                )}
              </View>
            </ScrollView>

            {/* Footer */}
            <View className="border-t border-gray-200 px-6 py-4">
              <TouchableOpacity
                onPress={handleSubmit(onSubmit)}
                disabled={loading}
                className={`rounded-lg py-4 ${loading ? "bg-gray-400" : "bg-[#00B0FF]"}`}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text className="text-center text-base font-bold text-white">
                    Save Changes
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

