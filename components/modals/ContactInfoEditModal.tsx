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
} from "react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getAuth } from "@react-native-firebase/auth";
import { doc, updateDoc, getFirestore } from "@react-native-firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { facilityContactInfoSchema, FacilityContactInfoFormData } from "@/schemas/facility";
import { useUserStore } from "@/stores/userStore";

interface ContactInfoEditModalProps {
  visible: boolean;
  onClose: () => void;
  initialData?: {
    primaryContact: string;
    phone: string;
    email: string;
  };
}

export default function ContactInfoEditModal({
  visible,
  onClose,
  initialData,
}: ContactInfoEditModalProps) {
  const [loading, setLoading] = useState(false);
  const loadCurrentUser = useUserStore(state => state.loadCurrentUser);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FacilityContactInfoFormData>({
    resolver: zodResolver(facilityContactInfoSchema),
    defaultValues: initialData || {
      primaryContact: "",
      phone: "",
      email: "",
    },
  });

  useEffect(() => {
    if (visible && initialData) {
      reset(initialData);
    }
  }, [visible, initialData, reset]);

  const onSubmit = async (data: FacilityContactInfoFormData) => {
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
        primaryContact: data.primaryContact,
        phone: data.phone,
        email: data.email,
        updatedAt: new Date(),
      });

      // Reload user data
      await loadCurrentUser(true);

      Alert.alert("Success", "Contact info updated successfully");
      onClose();
    } catch (error) {
      console.error("Error updating contact info:", error);
      Alert.alert("Error", "Failed to update contact info. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[90%] rounded-t-3xl bg-white">
            {/* Header */}
            <View className="flex-row items-center justify-between border-b border-gray-200 px-6 py-4">
              <Text className="text-xl font-bold text-gray-800">
                Edit Contact Info
              </Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView className="px-6 py-4">
              {/* Primary Contact */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  Contact Person *
                </Text>
                <Controller
                  control={control}
                  name="primaryContact"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="Enter contact person name"
                      className="rounded-lg border border-gray-300 px-4 py-3 text-base"
                    />
                  )}
                />
                {errors.primaryContact && (
                  <Text className="mt-1 text-sm text-red-500">
                    {errors.primaryContact.message}
                  </Text>
                )}
              </View>

              {/* Phone */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  Phone *
                </Text>
                <Controller
                  control={control}
                  name="phone"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="(246) 444-4444"
                      keyboardType="phone-pad"
                      className="rounded-lg border border-gray-300 px-4 py-3 text-base"
                    />
                  )}
                />
                {errors.phone && (
                  <Text className="mt-1 text-sm text-red-500">
                    {errors.phone.message}
                  </Text>
                )}
              </View>

              {/* Email */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  Email *
                </Text>
                <Controller
                  control={control}
                  name="email"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="info@facility.com"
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
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

