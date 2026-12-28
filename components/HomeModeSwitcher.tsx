import {
  useActiveManagedFacilityId,
  useActiveMemberships,
  useLoadUserMemberships,
  useSetActiveManagedFacilityId,
} from "@/stores/facilityMembershipStore";
import React from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";

export default function HomeModeSwitcher(): React.ReactElement {
  const activeMemberships = useActiveMemberships();
  const activeManagedFacilityId = useActiveManagedFacilityId();
  const setActiveManagedFacilityId = useSetActiveManagedFacilityId();

  if (activeMemberships.length === 0) {
    return <></>;
  }

  return (
    <View className="px-6 pt-2">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        <TouchableOpacity
          onPress={() => setActiveManagedFacilityId(null)}
          className={`rounded-full px-4 py-2 ${
            activeManagedFacilityId == null ? "bg-[#00B0FF]" : "bg-white"
          }`}
        >
          <Text
            className={`text-sm font-semibold ${
              activeManagedFacilityId == null ? "text-white" : "text-[#626670]"
            }`}
          >
            Personal
          </Text>
        </TouchableOpacity>
        {activeMemberships.map((membership) => {
          const isActive = activeManagedFacilityId === membership.facilityId;
          return (
            <TouchableOpacity
              key={membership.id}
              onPress={() => setActiveManagedFacilityId(membership.facilityId)}
              className={`rounded-full px-4 py-2 ${
                isActive ? "bg-[#00B0FF]" : "bg-white"
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  isActive ? "text-white" : "text-[#626670]"
                }`}
              >
                Manage {membership.facilityName}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}
