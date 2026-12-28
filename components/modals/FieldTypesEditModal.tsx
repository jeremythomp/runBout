import { FieldType } from "@/schemas/facility";
import { useUserStore } from "@/stores/userStore";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getFirestore, updateDoc } from "@react-native-firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from "react-native-reanimated";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

interface FieldTypesEditModalProps {
  visible: boolean;
  onClose: () => void;
  initialData?: FieldType[];
}

export default function FieldTypesEditModal({
  visible,
  onClose,
  initialData = [],
}: FieldTypesEditModalProps) {
  const [loading, setLoading] = useState(false);
  const [internalVisible, setInternalVisible] = useState(false);
  const [fieldTypes, setFieldTypes] = useState<FieldType[]>(initialData);
  const [newFieldType, setNewFieldType] = useState("");

  const loadCurrentUser = useUserStore((state) => state.loadCurrentUser);

  // Animation values
  const backdropOpacity = useSharedValue(0);
  const slideOffset = useSharedValue(SCREEN_HEIGHT);

  // Handle open/close animations
  useEffect(() => {
    if (visible) {
      setInternalVisible(true);
      backdropOpacity.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.ease) });
      slideOffset.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) });
    } else {
      backdropOpacity.value = withTiming(0, { duration: 200, easing: Easing.in(Easing.ease) });
      slideOffset.value = withTiming(SCREEN_HEIGHT, {
        duration: 250,
        easing: Easing.in(Easing.cubic),
      }, () => {
        runOnJS(setInternalVisible)(false);
      });
    }
  }, [visible, backdropOpacity, slideOffset]);

  useEffect(() => {
    if (visible) {
      setFieldTypes(initialData);
      setNewFieldType("");
    }
  }, [visible, initialData]);

  // Animated styles
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideOffset.value }],
  }));

  const handleAddFieldType = () => {
    if (newFieldType.trim()) {
      setFieldTypes([...fieldTypes, { name: newFieldType.trim(), quantity: 1 }]);
      setNewFieldType("");
    }
  };

  const handleRemoveFieldType = (index: number) => {
    setFieldTypes(fieldTypes.filter((_, i) => i !== index));
  };

  const handleUpdateQuantity = (index: number, delta: number) => {
    const updated = [...fieldTypes];
    updated[index] = {
      ...updated[index],
      quantity: Math.max(0, updated[index].quantity + delta),
    };
    setFieldTypes(updated);
  };

  const handleSave = async () => {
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
        fieldTypes: fieldTypes,
        updatedAt: new Date(),
      });

      // Reload user data
      await loadCurrentUser(true);

      Alert.alert("Success", "Field types updated successfully");
      onClose();
    } catch (error) {
      console.error("Error updating field types:", error);
      Alert.alert("Error", "Failed to update field types. Please try again.");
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
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(0,0,0,0.5)",
              },
              backdropStyle,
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
            style={[{ maxHeight: "90%" }, contentStyle]}
            className="rounded-t-3xl bg-white"
          >
            {/* Header */}
            <View className="flex-row items-center justify-between border-b border-gray-200 px-6 py-4">
              <Text className="text-xl font-bold text-gray-800">
                Edit Field Types
              </Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView className="px-6 py-4" keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              <Text className="mb-4 text-sm text-gray-600">
                Add the bookable playing spaces at your facility, e.g. &quot;Basketball court&quot; or &quot;5-a-side pitch&quot;. This is what event organizers pick when booking.
              </Text>

              {/* Add New Field Type */}
              <View className="mb-4 flex-row gap-2">
                <TextInput
                  value={newFieldType}
                  onChangeText={setNewFieldType}
                  placeholder="Enter field type name"
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-base"
                  onSubmitEditing={handleAddFieldType}
                  returnKeyType="done"
                />
                <TouchableOpacity
                  testID="field-type-add-button"
                  onPress={handleAddFieldType}
                  className="items-center justify-center rounded-lg bg-[#00B0FF] px-4"
                >
                  <Ionicons name="add" size={24} color="#FFF" />
                </TouchableOpacity>
              </View>

              {/* Field Types List */}
              <View className="space-y-2">
                {fieldTypes.length === 0 ? (
                  <View className="items-center py-8">
                    <Text className="text-sm text-gray-400">
                      No field types added yet
                    </Text>
                  </View>
                ) : (
                  fieldTypes.map((fieldType, index) => (
                    <View
                      key={index}
                      className="flex-row items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-4 py-3"
                    >
                      <Text className="flex-1 text-base text-gray-800">
                        {fieldType.name}
                      </Text>
                      <View className="flex-row items-center gap-3">
                        <TouchableOpacity
                          testID={`field-type-decrement-${index}`}
                          onPress={() => handleUpdateQuantity(index, -1)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Text className="text-lg font-bold text-[#00B0FF]">-</Text>
                        </TouchableOpacity>
                        <Text className="min-w-[24px] text-center text-base text-gray-800">
                          {fieldType.quantity}
                        </Text>
                        <TouchableOpacity
                          testID={`field-type-increment-${index}`}
                          onPress={() => handleUpdateQuantity(index, 1)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Ionicons name="add" size={16} color="#00B0FF" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          testID={`field-type-remove-${index}`}
                          onPress={() => handleRemoveFieldType(index)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Ionicons name="trash-outline" size={20} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>

            {/* Footer */}
            <View className="border-t border-gray-200 px-6 py-4">
              <TouchableOpacity
                onPress={handleSave}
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
