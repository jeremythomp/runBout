import { EquipmentRental } from "@/schemas/facility";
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

interface EquipmentEditModalProps {
  visible: boolean;
  onClose: () => void;
  initialData?: EquipmentRental[];
}

export default function EquipmentEditModal({
  visible,
  onClose,
  initialData = [],
}: EquipmentEditModalProps) {
  const [loading, setLoading] = useState(false);
  const [internalVisible, setInternalVisible] = useState(false);
  const [equipment, setEquipment] = useState<EquipmentRental[]>(initialData);
  const [newEquipment, setNewEquipment] = useState({
    name: "",
    cost: "",
    quantity: "1",
  });
  
  const loadCurrentUser = useUserStore(state => state.loadCurrentUser);

  // Animation values
  const backdropOpacity = useSharedValue(0);
  const slideOffset = useSharedValue(SCREEN_HEIGHT);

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
    if (visible) {
      setEquipment(initialData);
      setNewEquipment({ name: "", cost: "", quantity: "1" });
    }
  }, [visible, initialData]);

  // Animated styles
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideOffset.value }],
  }));

  const handleAddEquipment = () => {
    if (newEquipment.name.trim() && newEquipment.cost) {
      setEquipment([
        ...equipment,
        {
          name: newEquipment.name.trim(),
          cost: parseFloat(newEquipment.cost),
          quantity: parseInt(newEquipment.quantity) || 1,
          available: true,
        },
      ]);
      setNewEquipment({ name: "", cost: "", quantity: "1" });
    } else {
      Alert.alert("Error", "Please enter equipment name and cost");
    }
  };

  const handleRemoveEquipment = (index: number) => {
    setEquipment(equipment.filter((_, i) => i !== index));
  };

  const handleUpdateQuantity = (index: number, delta: number) => {
    const updated = [...equipment];
    updated[index].quantity = Math.max(0, updated[index].quantity + delta);
    setEquipment(updated);
  };

  const handleToggleAvailability = (index: number) => {
    const updated = [...equipment];
    updated[index].available = !updated[index].available;
    setEquipment(updated);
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
        equipment: equipment,
        updatedAt: new Date(),
      });

      // Reload user data
      await loadCurrentUser(true);

      Alert.alert("Success", "Equipment updated successfully");
      onClose();
    } catch (error) {
      console.error("Error updating equipment:", error);
      Alert.alert("Error", "Failed to update equipment. Please try again.");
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
                Edit Equipment Rentals
              </Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView className="px-6 py-4" keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              <Text className="mb-4 text-sm text-gray-600">
                Manage equipment available for rental
              </Text>

              {/* Add New Equipment */}
              <View className="mb-6 rounded-lg border border-gray-300 p-4">
                <Text className="mb-3 text-sm font-semibold text-gray-700">
                  Add New Equipment
                </Text>
                <TextInput
                  value={newEquipment.name}
                  onChangeText={(text) =>
                    setNewEquipment({ ...newEquipment, name: text })
                  }
                  placeholder="Equipment name"
                  className="mb-2 rounded-lg border border-gray-300 px-4 py-3 text-base"
                />
                <View className="mb-2 flex-row gap-2">
                  <TextInput
                    value={newEquipment.cost}
                    onChangeText={(text) =>
                      setNewEquipment({ ...newEquipment, cost: text })
                    }
                    placeholder="Cost ($)"
                    keyboardType="numeric"
                    className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-base"
                  />
                  <TextInput
                    value={newEquipment.quantity}
                    onChangeText={(text) =>
                      setNewEquipment({ ...newEquipment, quantity: text })
                    }
                    placeholder="Qty"
                    keyboardType="numeric"
                    className="w-20 rounded-lg border border-gray-300 px-4 py-3 text-base"
                  />
                </View>
                <TouchableOpacity
                  onPress={handleAddEquipment}
                  className="items-center rounded-lg bg-[#53E8F9] py-3"
                >
                  <Text className="text-sm font-semibold text-black">
                    Add Equipment
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Equipment List */}
              <View className="space-y-3">
                {equipment.length === 0 ? (
                  <View className="items-center py-8">
                    <Text className="text-sm text-gray-400">
                      No equipment added yet
                    </Text>
                  </View>
                ) : (
                  equipment.map((item, index) => (
                    <View
                      key={index}
                      className="rounded-lg border border-gray-200 bg-white p-4"
                    >
                      <View className="mb-3 flex-row items-start justify-between">
                        <View className="flex-1">
                          <Text className="text-base font-medium text-gray-800">
                            {item.name}
                          </Text>
                          <Text className="mt-1 text-lg font-bold text-gray-800">
                            ${item.cost}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => handleRemoveEquipment(index)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Ionicons name="trash-outline" size={20} color="#EF4444" />
                        </TouchableOpacity>
                      </View>

                      <View className="flex-row items-center justify-between">
                        {/* Quantity Controls */}
                        <View className="flex-row items-center gap-3">
                          <TouchableOpacity
                            onPress={() => handleUpdateQuantity(index, -1)}
                            className="h-8 w-8 items-center justify-center rounded-full border border-gray-300"
                          >
                            <Text className="text-lg text-gray-600">-</Text>
                          </TouchableOpacity>
                          <Text className="text-base font-medium text-gray-800">
                            {item.quantity}
                          </Text>
                          <TouchableOpacity
                            onPress={() => handleUpdateQuantity(index, 1)}
                            className="h-8 w-8 items-center justify-center rounded-full bg-[#53E8F9]"
                          >
                            <Text className="text-lg text-black">+</Text>
                          </TouchableOpacity>
                        </View>

                        {/* Availability Toggle */}
                        <TouchableOpacity
                          onPress={() => handleToggleAvailability(index)}
                          className={`rounded-full px-4 py-2 ${
                            item.available ? "bg-green-100" : "bg-red-100"
                          }`}
                        >
                          <Text
                            className={`text-xs font-semibold ${
                              item.available ? "text-green-700" : "text-red-700"
                            }`}
                          >
                            {item.available ? "Available" : "Unavailable"}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>

            {/* Footer */}
            <View className="border-t border-gray-200 px-6 pb-8 pt-4">
              <TouchableOpacity
                onPress={handleSave}
                disabled={loading}
                className={`rounded-lg py-4 ${loading ? "bg-gray-400" : "bg-[#53E8F9]"}`}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text className="text-center text-base font-bold text-black">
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
