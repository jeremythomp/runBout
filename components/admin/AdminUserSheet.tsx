import { AdminUser } from "@/services/AdminService";
import { ToastHost } from "@/context/useToast";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
} from "react-native-safe-area-context";
import AdminActionRow from "./AdminActionRow";
import InitialsAvatar from "./InitialsAvatar";
import {
  AdminBadge,
  FacilityStatusBadge,
  TypeBadgeFacility,
  TypeBadgeIndividual,
} from "./UserBadges";
import ConfirmDialog, { ConfirmDialogData } from "./ConfirmDialog";

const FACILITY_STATUS_LABEL: Record<string, string> = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
};

interface StatRowProps {
  label: string;
  value: string | number;
  valueColor?: string;
}

function StatRow({
  label,
  value,
  valueColor,
}: StatRowProps): React.ReactElement {
  return (
    <View className="flex-row items-baseline justify-between gap-3 border-b border-[#E7EBEF] py-[11px]">
      <Text className="shrink-0 text-[13px] text-[#626670]">{label}</Text>
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        className="flex-1 text-right text-[13.5px] font-semibold"
        style={{ color: valueColor ?? "#000000" }}
      >
        {String(value)}
      </Text>
    </View>
  );
}

function SectionTitle({ children }: { children: string }): React.ReactElement {
  return (
    <Text className="mb-[11px] mt-[22px] text-[11px] font-bold uppercase tracking-widest text-[#626670]">
      {children}
    </Text>
  );
}

interface AdminUserSheetProps {
  user: AdminUser | null;
  visible: boolean;
  onClose: () => void;
  onAction: (
    id: string,
    patch: Partial<AdminUser> & { __deactivate?: true },
    msg: string
  ) => void;
}

export default function AdminUserSheet({
  user,
  visible,
  onClose,
  onAction,
}: AdminUserSheetProps): React.ReactElement {
  const isFac = user?.type === "facility";
  const [confirm, setConfirm] = useState<ConfirmDialogData | null>(null);

  const requestConfirm = useCallback((data: ConfirmDialogData) => {
    setConfirm({
      ...data,
      onConfirm: () => {
        setConfirm(null);
        data.onConfirm();
      },
    });
  }, []);

  const handleApprove = useCallback(() => {
    if (!user) return;
    onAction(
      user.id,
      { facilityStatus: "approved" },
      `${user.facilityName ?? user.name} approved`
    );
  }, [user, onAction]);

  const handleReject = useCallback(() => {
    if (!user) return;
    requestConfirm({
      title: `Reject ${user.facilityName ?? user.name}?`,
      body: "The facility will be hidden from the platform. You can reset it to pending later.",
      confirmLabel: "Reject",
      confirmColor: "#EF4444",
      tintColor: "#FDEAEA",
      icon: <Ionicons name="close" size={20} color="#C03939" />,
      onConfirm: () =>
        onAction(
          user.id,
          { facilityStatus: "rejected" },
          `${user.facilityName ?? user.name} rejected`
        ),
    });
  }, [user, onAction, requestConfirm]);

  const handleResetPending = useCallback(() => {
    if (!user) return;
    onAction(
      user.id,
      { facilityStatus: "pending" },
      `${user.facilityName ?? user.name} reset to pending`
    );
  }, [user, onAction]);

  const handleSuspend = useCallback(() => {
    if (!user) return;
    if (user.suspended) {
      onAction(user.id, { suspended: false }, `${user.name} unsuspended`);
    } else {
      requestConfirm({
        title: `Suspend ${user.name}?`,
        body: "They keep their data but can't log in or create events until you unsuspend them.",
        confirmLabel: "Suspend",
        confirmColor: "#B88B0B",
        tintColor: "#FFF6E0",
        icon: <Ionicons name="ban" size={20} color="#B88B0B" />,
        onConfirm: () =>
          onAction(user.id, { suspended: true }, `${user.name} suspended`),
      });
    }
  }, [user, onAction, requestConfirm]);

  const handleRevokeAdmin = useCallback(() => {
    if (!user?.isPlatformAdmin) return;
    requestConfirm({
      title: "Revoke admin access?",
      body: `${user.name} will lose access to the admin console and all platform controls.`,
      confirmLabel: "Revoke",
      confirmColor: "#EF4444",
      tintColor: "#FDEAEA",
      icon: <Ionicons name="shield" size={20} color="#C03939" />,
      onConfirm: () =>
        onAction(
          user.id,
          { isPlatformAdmin: false },
          `Admin revoked for ${user.name}`
        ),
    });
  }, [user, onAction, requestConfirm]);

  const handleDeactivate = useCallback(() => {
    if (!user) return;
    requestConfirm({
      title: `Deactivate ${user.name}?`,
      body: "The account is hidden and login is blocked, but events and requests are preserved. You can restore it from here.",
      confirmLabel: "Deactivate",
      confirmColor: "#EF4444",
      tintColor: "#FDEAEA",
      icon: <Ionicons name="trash" size={20} color="#C03939" />,
      onConfirm: () =>
        onAction(
          user.id,
          { __deactivate: true },
          `${user.name} deactivated`
        ),
    });
  }, [user, onAction, requestConfirm]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : undefined}
      statusBarTranslucent={Platform.OS === "android" ? false : undefined}
      onRequestClose={confirm ? () => setConfirm(null) : onClose}
    >
      <View className="flex-1 bg-[#EBEFF2]">
        <SafeAreaProvider
          style={{ flex: 1 }}
          initialMetrics={initialWindowMetrics}
        >
          <SafeAreaView
            className="flex-1 bg-[#EBEFF2]"
            edges={
              Platform.OS === "android"
                ? ["right", "bottom", "left"]
                : ["top", "right", "bottom", "left"]
            }
          >
            <View className="items-center pt-2.5">
              <View className="h-1 w-[38px] rounded-sm bg-black/20" />
            </View>

            <View className="flex-row justify-end px-4 pt-1.5">
              <Pressable
                onPress={onClose}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                className="h-[34px] w-[34px] items-center justify-center rounded-full bg-white"
                style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              >
                <Ionicons name="close" size={16} color="#000000" />
              </Pressable>
            </View>

            {user ? (
              <ScrollView
                className="flex-1"
                contentContainerClassName="px-[18px] pt-1 pb-7"
                showsVerticalScrollIndicator={false}
              >
                <View className="items-center">
                  <InitialsAvatar
                    initials={user.initials}
                    color={user.color}
                    size={84}
                  />
                  <Text className="mt-3 text-[21px] font-bold text-black">
                    {user.name}
                  </Text>
                  <Text className="mt-[3px] text-[13px] text-[#626670]">
                    {user.email}
                  </Text>
                  <View className="mt-[11px] flex-row flex-wrap items-center justify-center gap-1.5">
                    {isFac ? <TypeBadgeFacility /> : <TypeBadgeIndividual />}
                    {isFac && user.facilityStatus ? (
                      <FacilityStatusBadge status={user.facilityStatus} />
                    ) : null}
                    {user.isPlatformAdmin ? <AdminBadge /> : null}
                    {user.suspended ? (
                      <View className="rounded-full bg-[#FDEAEA] px-[9px] py-[3px]">
                        <Text className="text-[10px] font-bold tracking-wide text-[#C03939]">
                          Suspended
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <SectionTitle>
                  {isFac ? "Facility profile" : "Profile"}
                </SectionTitle>
                <View
                  className="rounded-2xl bg-white px-4 py-1"
                  style={{ borderCurve: "continuous" }}
                >
                  <StatRow
                    label="Account type"
                    value={isFac ? "Facility" : "Individual"}
                  />
                  <StatRow label="Member since" value={user.since} />
                  {isFac && user.facilityName ? (
                    <StatRow
                      label="Facility name"
                      value={user.facilityName}
                    />
                  ) : null}
                  {isFac && user.facilityType ? (
                    <StatRow
                      label="Facility type"
                      value={user.facilityType}
                    />
                  ) : null}
                  {isFac && user.facilityStatus ? (
                    <StatRow
                      label="Status"
                      value={
                        FACILITY_STATUS_LABEL[user.facilityStatus] ??
                        user.facilityStatus
                      }
                    />
                  ) : null}
                  <View className="flex-row items-baseline justify-between gap-3 py-[11px]">
                    <Text className="shrink-0 text-[13px] text-[#626670]">
                      Events created
                    </Text>
                    <Text className="flex-1 text-right text-[15px] font-bold text-[#00B0FF]">
                      {user.events}
                    </Text>
                  </View>
                </View>

                {!isFac ? (
                  <>
                    <SectionTitle>Sports interests</SectionTitle>
                    {user.sports.length > 0 ? (
                      <View className="flex-row flex-wrap gap-2">
                        {user.sports.map((s) => (
                          <View
                            key={s}
                            className="rounded-full bg-[#EBEFF2] px-[13px] py-[7px]"
                          >
                            <Text className="text-[12.5px] font-semibold text-black">
                              {s}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <Text className="text-[13px] text-[#969696]">
                        None listed
                      </Text>
                    )}
                  </>
                ) : null}

                {isFac ? (
                  <>
                    <SectionTitle>Facility review</SectionTitle>
                    <View className="gap-[9px]">
                      {user.facilityStatus !== "approved" ? (
                        <AdminActionRow
                          icon={
                            <Ionicons
                              name="checkmark"
                              size={18}
                              color="#1C8A4B"
                            />
                          }
                          tintColor="#E6FAEE"
                          label="Approve facility"
                          sub="Make it live and bookable"
                          onPress={handleApprove}
                        />
                      ) : null}
                      {user.facilityStatus !== "rejected" ? (
                        <AdminActionRow
                          icon={
                            <Ionicons
                              name="close"
                              size={17}
                              color="#C03939"
                            />
                          }
                          tintColor="#FDEAEA"
                          label="Reject facility"
                          sub="Hide from the platform"
                          danger
                          onPress={handleReject}
                        />
                      ) : null}
                      {user.facilityStatus !== "pending" ? (
                        <AdminActionRow
                          icon={
                            <Ionicons
                              name="refresh"
                              size={18}
                              color="#B88B0B"
                            />
                          }
                          tintColor="#FFF6E0"
                          label="Reset to pending"
                          sub="Send back for re-review"
                          onPress={handleResetPending}
                        />
                      ) : null}
                    </View>
                  </>
                ) : null}

                <SectionTitle>Account actions</SectionTitle>
                <View className="gap-[9px]">
                  <AdminActionRow
                    icon={
                      user.suspended ? (
                        <Ionicons
                          name="checkmark"
                          size={18}
                          color="#1C8A4B"
                        />
                      ) : (
                        <Ionicons name="ban" size={18} color="#B88B0B" />
                      )
                    }
                    tintColor={user.suspended ? "#E6FAEE" : "#FFF6E0"}
                    label={
                      user.suspended ? "Unsuspend account" : "Suspend account"
                    }
                    sub={
                      user.suspended
                        ? "Restore login & event creation"
                        : "Block login & event creation"
                    }
                    onPress={handleSuspend}
                  />

                  {user.isPlatformAdmin ? (
                    <AdminActionRow
                      icon={
                        <Ionicons name="shield" size={18} color="#C03939" />
                      }
                      tintColor="#FDEAEA"
                      label="Revoke platform admin"
                      sub="Remove admin access"
                      danger
                      onPress={handleRevokeAdmin}
                    />
                  ) : null}

                  <AdminActionRow
                    icon={<Ionicons name="trash" size={18} color="#C03939" />}
                    tintColor="#FDEAEA"
                    label="Deactivate account"
                    sub="Soft-delete · data kept, reversible"
                    danger
                    onPress={handleDeactivate}
                  />
                </View>
              </ScrollView>
            ) : null}
          </SafeAreaView>
        </SafeAreaProvider>
        <ConfirmDialog data={confirm} onCancel={() => setConfirm(null)} />
        {visible ? <ToastHost /> : null}
      </View>
    </Modal>
  );
}
