import { facilityOnboardingStep2Schema } from "@/schemas/auth";
import { AntDesign } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getFirestore, updateDoc } from "@react-native-firebase/firestore";
import { router } from "expo-router";
import React, { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import {
  Alert,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const FacilityOnboardingStep2 = () => {
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
  } = useForm({
    resolver: zodResolver(facilityOnboardingStep2Schema),
    defaultValues: {
      fieldTypes: [{ name: "", quantity: 1 }],
      facilityFeatures: [{ name: "", quantity: 1 }],
      amenities: [{ name: "", added: false }],
      equipment: [{ name: "", quantity: 1 }],
    },
    mode: "onChange",
  });

  const { fields: fieldTypeFields, append: appendFieldType, remove: removeFieldType } = useFieldArray({
    control,
    name: "fieldTypes",
  });

  const { fields: facilityFeatureFields, append: appendFeature, remove: removeFeature } = useFieldArray({
    control,
    name: "facilityFeatures",
  });

  const { fields: amenityFields, append: appendAmenity, remove: removeAmenity } = useFieldArray({
    control,
    name: "amenities",
  });

  const { fields: equipmentFields, append: appendEquipment, remove: removeEquipment } = useFieldArray({
    control,
    name: "equipment",
  });

  const addFieldType = () => {
    appendFieldType({ name: "", quantity: 1 });
  };

  const updateFieldTypeQuantity = (index: number, delta: number) => {
    const currentFieldTypes = watch("fieldTypes");
    if (currentFieldTypes && currentFieldTypes[index] && currentFieldTypes[index].quantity !== undefined) {
      const newQuantity = Math.max(0, (currentFieldTypes[index].quantity || 0) + delta);
      setValue(`fieldTypes.${index}.quantity`, newQuantity);
    }
  };

  const addFeature = () => {
    appendFeature({ name: "", quantity: 1 });
  };

  const updateFeatureQuantity = (index: number, delta: number) => {
    const currentFeatures = watch("facilityFeatures");
    if (currentFeatures && currentFeatures[index] && currentFeatures[index].quantity !== undefined) {
      const newQuantity = Math.max(0, (currentFeatures[index].quantity || 0) + delta);
      setValue(`facilityFeatures.${index}.quantity`, newQuantity);
    }
  };

  const addAmenity = () => {
    appendAmenity({ name: "", added: false });
  };

  const updateEquipmentQuantity = (index: number, delta: number) => {
    const currentEquipment = watch("equipment");
    const item = currentEquipment?.[index];
    if (item && item.quantity !== undefined) {
      const newQuantity = Math.max(0, item.quantity + delta);
      setValue(`equipment.${index}.quantity`, newQuantity);
    }
  };

  const addEquipment = () => {
    appendEquipment({ name: "", quantity: 1 });
  };

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (user) {
        const db = getFirestore();
        await updateDoc(doc(db, "users", user.uid), {
          fieldTypes: data.fieldTypes.filter((f: any) => f.quantity > 0 && f.name.trim() !== ""),
          facilityFeatures: data.facilityFeatures.filter((f: any) => f.quantity > 0 && f.name.trim() !== ""),
          amenities: data.amenities
            .filter((a: any) => a.name.trim() !== "")
            .map((a: any) => ({ name: a.name.trim(), added: !!a.added })),
          equipment: data.equipment.filter((e: any) => e.quantity > 0 && e.name.trim() !== ""),
          onboardingCompleted: true,
          onboardingStep: 2,
        });

        // Navigate to facility home/feed
        router.replace("/(app)/(tabs)/(home)");
      }
    } catch (error) {
      console.error("Error completing facility onboarding:", error);
      Alert.alert("Error", "Failed to save data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={require("@/assets/images/dark-bg.jpg")}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <StatusBar barStyle="light-content" />
      <SafeAreaView className="flex-1">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Back Arrow */}
          <View className="px-6 pt-3">
            <TouchableOpacity
              onPress={() => router.back()}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="arrow-left" size={15} color="white" />
            </TouchableOpacity>
          </View>

          {/* Logo */}
          <View className="mb-4 items-center">
            <Image
              source={require("@/assets/images/Runbout_Man_white-01.png")}
              style={{ width: 50, height: 39 }}
              resizeMode="contain"
            />
          </View>

          {/* Progress Indicator */}
          <View className="mb-4 items-center">
            <Text className="text-[15px] text-[#00B0FF]">2/2</Text>
          </View>

          {/* Title */}
          <View className="mb-6 px-6">
            <Text className="text-center text-2xl font-semibold text-white">
              Features{'\n'}
              & Amenities
            </Text>
          </View>

          {/* FIELD TYPES */}
          <View className="mb-6 px-6">
            <Text className="mb-3 text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
              FIELD TYPES
            </Text>
            <Text className="mb-3 text-xs text-[#ACB2C0]">
              Bookable playing spaces at your facility, e.g. &quot;Basketball court&quot; or &quot;5-a-side pitch&quot;. This is what event organizers pick when booking.
            </Text>
            <View className="rounded-lg bg-[#22272D] px-5 py-3">
              {fieldTypeFields.map((field, index) => (
                <View key={field.id}>
                  <Controller
                    control={control}
                    name={`fieldTypes.${index}.name`}
                    render={({ field: { onChange, value } }) => (
                      <View className="flex-row items-center justify-between py-2.5">
                        <View className="mr-2 flex-1">
                          <TextInput
                            className="flex-1 bg-transparent text-sm text-white"
                            placeholder="Field type name"
                            placeholderTextColor="#ACB2C0"
                            value={value || ""}
                            onChangeText={onChange}
                          />
                        </View>
                        <View className="flex-row items-center gap-2">
                          <TouchableOpacity
                            onPress={() => updateFieldTypeQuantity(index, -1)}
                            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                          >
                            <Text className="text-lg font-bold text-[#00B0FF]">-</Text>
                          </TouchableOpacity>
                          <Text className="min-w-[30px] text-center text-sm text-white">
                            {watch(`fieldTypes.${index}.quantity`)}
                          </Text>
                          <TouchableOpacity
                            onPress={() => updateFieldTypeQuantity(index, 1)}
                            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                          >
                            <AntDesign name="plus" size={16} color="#00B0FF" />
                          </TouchableOpacity>
                          {fieldTypeFields.length > 1 && (
                            <>
                              <View className="w-4" />
                              <TouchableOpacity
                                onPress={() => removeFieldType(index)}
                                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                              >
                                <AntDesign name="close" size={14} color="#ACB2C0" />
                              </TouchableOpacity>
                            </>
                          )}
                        </View>
                      </View>
                    )}
                  />
                  {index < fieldTypeFields.length - 1 && (
                    <View className="h-[1px] bg-black/25" />
                  )}
                </View>
              ))}
            </View>

            {/* ADD Button - Outside the gray box */}
            <TouchableOpacity
              onPress={addFieldType}
              className="mt-3 flex-row items-center gap-1 self-end"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="plus" size={12} color="#00B0FF" />
              <Text className="text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
                ADD
              </Text>
            </TouchableOpacity>
          </View>

          {/* FACILITY FEATURES */}
          <View className="mb-6 px-6">
            <Text className="mb-3 text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
              FACILITY FEATURES
            </Text>
            <Text className="mb-3 text-xs text-[#ACB2C0]">
              Everything else about your building, e.g. seating, changing rooms, showers, restrooms, or lighting.
            </Text>
            <View className="rounded-lg bg-[#22272D] px-5 py-3">
              {facilityFeatureFields.map((field, index) => (
                <View key={field.id}>
                  <Controller
                    control={control}
                    name={`facilityFeatures.${index}.name`}
                    render={({ field: { onChange, value } }) => (
                      <View className="flex-row items-center justify-between py-2.5">
                        <View className="mr-2 flex-1">
                          <TextInput
                            className="flex-1 bg-transparent text-sm text-white"
                            placeholder="Feature name"
                            placeholderTextColor="#ACB2C0"
                            value={value || ""}
                            onChangeText={onChange}
                          />
                        </View>
                        <View className="flex-row items-center gap-2">
                          <TouchableOpacity 
                            onPress={() => updateFeatureQuantity(index, -1)}
                            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                          >
                            <Text className="text-lg font-bold text-[#00B0FF]">-</Text>
                          </TouchableOpacity>
                          <Text className="min-w-[30px] text-center text-sm text-white">
                            {watch(`facilityFeatures.${index}.quantity`)}
                          </Text>
                          <TouchableOpacity 
                            onPress={() => updateFeatureQuantity(index, 1)}
                            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                          >
                            <AntDesign name="plus" size={16} color="#00B0FF" />
                          </TouchableOpacity>
                          {facilityFeatureFields.length > 1 && (
                            <>
                              <View className="w-4" />
                              <TouchableOpacity
                                onPress={() => removeFeature(index)}
                                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                              >
                                <AntDesign name="close" size={14} color="#ACB2C0" />
                              </TouchableOpacity>
                            </>
                          )}
                        </View>
                      </View>
                    )}
                  />
                  {index < facilityFeatureFields.length - 1 && (
                    <View className="h-[1px] bg-black/25" />
                  )}
                </View>
              ))}
            </View>
            
            {/* ADD Button - Outside the gray box */}
            <TouchableOpacity
              onPress={addFeature}
              className="mt-3 flex-row items-center gap-1 self-end"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="plus" size={12} color="#00B0FF" />
              <Text className="text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
                ADD
              </Text>
            </TouchableOpacity>
          </View>

          {/* AMENITIES */}
          <View className="mb-6 px-6">
            <Text className="mb-3 text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
              AMENITIES
            </Text>
            <View className="rounded-lg bg-[#22272D] px-5 py-3">
              {amenityFields.map((field, index) => (
                <View key={field.id}>
                  <Controller
                    control={control}
                    name={`amenities.${index}.name`}
                    render={({ field: { onChange, value } }) => (
                      <View className="flex-row items-center justify-between py-2.5">
                        <View className="mr-2 flex-1">
                          <TextInput
                            className="flex-1 bg-transparent text-sm text-white"
                            placeholder="Amenity name"
                            placeholderTextColor="#ACB2C0"
                            value={value || ""}
                            onChangeText={onChange}
                          />
                        </View>
                        <View className="flex-row items-center gap-2">
                          {amenityFields.length > 1 && (
                            <>
                              <TouchableOpacity
                                onPress={() => removeAmenity(index)}
                                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                              >
                                <AntDesign name="close" size={14} color="#ACB2C0" />
                              </TouchableOpacity>
                            </>
                          )}
                        </View>
                      </View>
                    )}
                  />
                  {index < amenityFields.length - 1 && (
                    <View className="h-[1px] bg-black/25" />
                  )}
                </View>
              ))}
            </View>
            
            {/* ADD Button - Outside the gray box */}
            <TouchableOpacity
              onPress={addAmenity}
              className="mt-3 flex-row items-center gap-1 self-end"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="plus" size={12} color="#00B0FF" />
              <Text className="text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
                ADD
              </Text>
            </TouchableOpacity>
          </View>

          {/* EQUIPMENT RENTAL */}
          <View className="mb-8 px-6">
            <Text className="mb-3 text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
              EQUIPMENT RENTAL
            </Text>
            <View className="rounded-lg bg-[#22272D] px-5 py-3">
              {equipmentFields.map((field, index) => (
                <View key={field.id}>
                  <View className="flex-row items-center py-2.5">
                    {/* Input to the left */}
                    <View className="mr-2 flex-1">
                      <Controller
                        control={control}
                        name={`equipment.${index}.name`}
                        render={({ field: { onChange, value } }) => (
                          <TextInput
                            className="flex-1 bg-transparent text-sm text-white"
                            placeholder="Equipment name"
                            placeholderTextColor="#ACB2C0"
                            value={value || ""}
                            onChangeText={onChange}
                          />
                        )}
                      />
                    </View>
                    
                    {/* $$ in the middle - takes up middle space */}
                    <View className="mx-4 flex-1 items-center">
                      <Text className="text-sm text-[#ACB2C0]">$$</Text>
                    </View>
                    
                    {/* Quantity controls to the right */}
                    <View className="ml-auto flex-row items-center gap-2">
                      <View className="flex-row items-center gap-2">
                        <TouchableOpacity 
                          onPress={() => updateEquipmentQuantity(index, -1)}
                          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                        >
                          <Text className="text-lg font-bold text-[#00B0FF]">-</Text>
                        </TouchableOpacity>
                        <Text className="min-w-[30px] text-center text-sm text-white">
                          {watch(`equipment.${index}.quantity`)}
                        </Text>
                        <TouchableOpacity 
                          onPress={() => updateEquipmentQuantity(index, 1)}
                          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                        >
                          <AntDesign name="plus" size={16} color="#00B0FF" />
                        </TouchableOpacity>
                      </View>
                      {equipmentFields.length > 1 && (
                        <>
                          <View className="w-4" />
                          <TouchableOpacity
                            onPress={() => removeEquipment(index)}
                            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                          >
                            <AntDesign name="close" size={14} color="#ACB2C0" />
                          </TouchableOpacity>
                        </>
                      )}
                    </View>
                  </View>
                  {index < equipmentFields.length - 1 && (
                    <View className="h-[1px] bg-black/25" />
                  )}
                </View>
              ))}
            </View>
            
            {/* ADD Button - Outside the gray box */}
            <TouchableOpacity
              onPress={addEquipment}
              className="mt-3 flex-row items-center gap-1 self-end"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="plus" size={12} color="#00B0FF" />
              <Text className="text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
                ADD
              </Text>
            </TouchableOpacity>
          </View>

          {/* Continue Button */}
          <View className="px-10">
            <TouchableOpacity
              onPress={handleSubmit(onSubmit)}
              disabled={loading}
              className="items-center justify-center rounded-lg bg-[#00B0FF] py-2.5"
            >
              <Text className="text-lg font-bold text-white">
                {loading ? "Saving..." : "Continue"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default FacilityOnboardingStep2;

