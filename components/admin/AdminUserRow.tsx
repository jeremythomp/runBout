import { AdminUser } from "@/services/AdminService";
import React, { memo } from "react";
import { Pressable, Text, View } from "react-native";
import InitialsAvatar from "./InitialsAvatar";
import {
  AdminBadge,
  FacilityStatusBadge,
  SuspendedTag,
  TypeBadgeFacility,
  TypeBadgeIndividual,
} from "./UserBadges";

interface AdminUserRowProps {
  id: string;
  name: string;
  email: string;
  initials: string;
  color: string;
  type: AdminUser["type"];
  since: string;
  suspended: boolean;
  isPlatformAdmin: boolean;
  facilityStatus: AdminUser["facilityStatus"];
  onPress: () => void;
}

const AdminUserRow = memo(function AdminUserRow({
  name,
  email,
  initials,
  color,
  type,
  since,
  suspended,
  isPlatformAdmin,
  facilityStatus,
  onPress,
}: AdminUserRowProps): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 border-b border-[#E7EBEF] bg-white px-4 py-3"
      style={({ pressed }) => ({
        opacity: suspended ? 0.62 : pressed ? 0.7 : 1,
      })}
    >
      <InitialsAvatar initials={initials} color={color} size={46} />

      <View className="min-w-0 flex-1">
        <View className="flex-row items-center gap-[7px]">
          <Text
            numberOfLines={1}
            className="shrink text-[14.5px] font-semibold text-black"
          >
            {name}
          </Text>
          {suspended ? <SuspendedTag /> : null}
        </View>

        <Text numberOfLines={1} className="mt-0.5 text-[11.5px] text-[#626670]">
          {email}
        </Text>

        <View className="mt-[7px] flex-row items-center gap-1.5">
          {type === "facility" ? <TypeBadgeFacility /> : <TypeBadgeIndividual />}
          {type === "facility" && facilityStatus ? (
            <FacilityStatusBadge status={facilityStatus} />
          ) : null}
          {isPlatformAdmin ? <AdminBadge /> : null}
          <Text className="ml-auto text-[10.5px] text-[#969696]">
            Since {since}
          </Text>
        </View>
      </View>
    </Pressable>
  );
});

export default AdminUserRow;
