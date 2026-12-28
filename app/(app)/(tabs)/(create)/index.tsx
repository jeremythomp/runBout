import CreateEventForm from "@/components/CreateEventForm";
import { useCreateEventFlowReset } from "@/hooks/useCreateEventFlowReset";
import { CreateEventFormData } from "@/schemas/event";
import { findClosestFacility } from "@/services/FacilityService";
import { useActiveMemberships } from "@/stores/facilityMembershipStore";
import { useCurrentUser, useIsAccountActive } from "@/stores/userStore";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { router } from "expo-router";
import React, { useMemo } from "react";
import { Platform, Text, TouchableOpacity, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";

const AccountInactiveScreen = () => (
  <SafeAreaView className="flex-1 bg-[#EBEFF2]">
    <View className="flex-1 items-center justify-center px-10">
      <View className="mb-5 h-[72px] w-[72px] items-center justify-center rounded-full bg-[#FFF6E0]">
        <Ionicons name="ban" size={36} color="#B88B0B" />
      </View>
      <Text className="mb-3 text-center text-[22px] font-bold text-[#1A1A1A]">
        Account unavailable
      </Text>
      <Text className="text-center text-[15px] leading-[22px] text-[#626670]">
        Your account is suspended or deactivated. You cannot create events until
        access is restored.
      </Text>
    </View>
  </SafeAreaView>
);

const FacilityNotApprovedScreen = ({ status }: { status: "pending" | "rejected" }) => (
  <SafeAreaView className="flex-1 bg-[#EBEFF2]">
    <View className="flex-1 items-center justify-center px-10">
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: status === "pending" ? "#FFF3CD" : "#FDECEA",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 20,
        }}
      >
        <Ionicons
          name={status === "pending" ? "time-outline" : "close-circle-outline"}
          size={36}
          color={status === "pending" ? "#F59E0B" : "#EF4444"}
        />
      </View>
      <Text
        style={{
          fontSize: 22,
          fontWeight: "700",
          color: "#1A1A1A",
          textAlign: "center",
          marginBottom: 12,
        }}
      >
        {status === "pending" ? "Approval Pending" : "Application Not Approved"}
      </Text>
      <Text
        style={{
          fontSize: 15,
          color: "#626670",
          textAlign: "center",
          lineHeight: 22,
        }}
      >
        {status === "pending"
          ? "Your facility is awaiting approval from the runBout team. You'll be able to create events as soon as your account is approved."
          : "Your facility application was not approved. Please contact support for more information."}
      </Text>
    </View>
  </SafeAreaView>
);

const Create = () => {
  const { resetToken } = useCreateEventFlowReset();
  const currentUser = useCurrentUser();
  const isAccountActive = useIsAccountActive();
  const activeMemberships = useActiveMemberships();
  const managedFacilityIds = useMemo(
    () => new Set(activeMemberships.map((m) => m.facilityId)),
    [activeMemberships]
  );

  const isOwnOrManagedFacility = (
    facilityId: string | undefined,
    currentUserId: string | undefined
  ): boolean => {
    if (!facilityId || !currentUserId) return false;
    if (facilityId === currentUserId) return true;
    return managedFacilityIds.has(facilityId);
  };

  if (!isAccountActive) {
    return <AccountInactiveScreen />;
  }

  // Gate facility accounts that have not yet been approved
  if (currentUser?.isFacility && currentUser.facilityStatus === "pending") {
    return <FacilityNotApprovedScreen status="pending" />;
  }
  if (currentUser?.isFacility && currentUser.facilityStatus === "rejected") {
    return <FacilityNotApprovedScreen status="rejected" />;
  }

  const handleEventSubmit = async (data: CreateEventFormData) => {
    const currentUserId = getAuth().currentUser?.uid;

    // User explicitly picked a facility from the list — skip the proximity lookup
    if (data.facilityId) {
      const isOwnFacility = isOwnOrManagedFacility(data.facilityId, currentUserId);
      router.push({
        pathname: isOwnFacility
          ? "/(app)/(tabs)/(create)/confirm"
          : "/(app)/(tabs)/(create)/facilityOptions",
        params: { eventData: JSON.stringify(data) },
      });
      return;
    }

    // No explicit facility picked — fall back to proximity detection
    try {
      const [latitude, longitude] = data.location.coordinates;
      const closestFacility = await findClosestFacility(latitude, longitude);
      const isOwnFacility = !!(
        closestFacility &&
        currentUserId &&
        isOwnOrManagedFacility(closestFacility.id, currentUserId)
      );

      if (closestFacility && !isOwnFacility) {
        router.push({
          pathname: "/(app)/(tabs)/(create)/facilityOptions",
          params: { eventData: JSON.stringify(data) }
        });
      } else {
        router.push({
          pathname: "/(app)/(tabs)/(create)/confirm",
          params: { eventData: JSON.stringify(data) }
        });
      }
    } catch (error: any) {
      if (error?.code !== 'firestore/permission-denied') {
        console.error("Error checking for facility:", error);
      }
      router.push({
        pathname: "/(app)/(tabs)/(create)/confirm",
        params: { eventData: JSON.stringify(data) }
      });
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]">
      <View className="mx-5 my-5 flex-row items-center justify-between">
        <Text className="text-3xl font-bold">Create</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={"#3B3B38"} />
        </TouchableOpacity>
      </View>

      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        enableOnAndroid
        extraScrollHeight={Platform.OS === "ios" ? 110 : 90}
        enableResetScrollToCoords={false}
        contentContainerStyle={{ paddingHorizontal: 32, paddingBottom: 140 }}
      >
        <View className="mx-auto w-full max-w-sm">
          <CreateEventForm key={resetToken} onSubmit={handleEventSubmit} />
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
};

export default Create;
