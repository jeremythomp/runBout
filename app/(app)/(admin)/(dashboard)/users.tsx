import AdminUserRow from "@/components/admin/AdminUserRow";
import AdminUserSheet from "@/components/admin/AdminUserSheet";
import FilterChip from "@/components/admin/FilterChip";
import { useToast } from "@/context/useToast";
import { AdminUser } from "@/services/AdminService";
import { useAdminStore } from "@/stores/adminStore";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Tab = "All" | "Individual" | "Facility" | "Admin";
const TABS: Tab[] = ["All", "Individual", "Facility", "Admin"];

function matchesTab(user: AdminUser, tab: Tab): boolean {
  if (tab === "All") return true;
  if (tab === "Individual") return user.type === "individual";
  if (tab === "Facility") return user.type === "facility";
  return user.isPlatformAdmin;
}

export default function ManageUsersScreen(): React.ReactElement {
  const {
    users,
    isLoadingUsers,
    loadUsers,
    suspendUser,
    setUserAdmin,
    setUserFacilityStatus,
    deactivateUser,
    reactivateUser,
  } = useAdminStore();
  const { show: showToast } = useToast();

  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("All");
  const [openId, setOpenId] = useState<string | null>(null);

  const lastDeactivatedId = useRef<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const onRefresh = useCallback(() => {
    loadUsers();
  }, [loadUsers]);

  const activeUsers = useMemo(
    () => users.filter((u) => !u.deactivated),
    [users]
  );

  const counts = useMemo(
    () => ({
      All: activeUsers.length,
      Individual: activeUsers.filter((u) => u.type === "individual").length,
      Facility: activeUsers.filter((u) => u.type === "facility").length,
      Admin: activeUsers.filter((u) => u.isPlatformAdmin).length,
    }),
    [activeUsers]
  );

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      activeUsers.filter(
        (u) =>
          matchesTab(u, tab) &&
          (!q ||
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q))
      ),
    [activeUsers, tab, q]
  );

  const openUser = useMemo(
    () => users.find((u) => u.id === openId) ?? null,
    [users, openId]
  );

  const handleAction = useCallback(
    async (
      id: string,
      patch: Partial<AdminUser> & { __deactivate?: true },
      msg: string
    ) => {
      try {
        if (patch.__deactivate) {
          lastDeactivatedId.current = id;
          await deactivateUser(id);
          setOpenId(null);
          showToast({
            message: msg,
            variant: "info",
            duration: 5000,
            action: {
              label: "Undo",
              onPress: async () => {
                if (lastDeactivatedId.current) {
                  await reactivateUser(lastDeactivatedId.current);
                  lastDeactivatedId.current = null;
                }
              },
            },
          });
          return;
        }

        if (patch.suspended !== undefined) {
          await suspendUser(id, patch.suspended);
        } else if (patch.isPlatformAdmin !== undefined) {
          await setUserAdmin(id, patch.isPlatformAdmin);
        } else if (patch.facilityStatus !== undefined) {
          await setUserFacilityStatus(id, patch.facilityStatus);
        }

        showToast({ message: msg, variant: "success" });
      } catch (e: unknown) {
        const message =
          e instanceof Error ? e.message : "Action failed";
        showToast({
          message,
          variant: "error",
        });
      }
    },
    [
      deactivateUser,
      reactivateUser,
      suspendUser,
      setUserAdmin,
      setUserFacilityStatus,
      showToast,
    ]
  );

  const renderItem = useCallback(
    ({ item }: { item: AdminUser }) => (
      <AdminUserRow
        id={item.id}
        name={item.name}
        email={item.email}
        initials={item.initials}
        color={item.color}
        type={item.type}
        since={item.since}
        suspended={item.suspended}
        isPlatformAdmin={item.isPlatformAdmin}
        facilityStatus={item.facilityStatus}
        onPress={() => setOpenId(item.id)}
      />
    ),
    []
  );

  const keyExtractor = useCallback((item: AdminUser) => item.id, []);

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]" edges={["top"]}>
      <View className="flex-row items-center px-3.5 pb-1 pt-2.5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          className="mr-1"
          style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
        >
          <Ionicons name="chevron-back" size={22} color="#000000" />
        </Pressable>
        <Text className="flex-1 text-[19px] font-bold text-black">
          Manage Users
        </Text>
        <Text className="pr-2 text-[13px] font-bold text-[#00B0FF]">
          {activeUsers.length} total
        </Text>
      </View>

      <View className="px-4 pb-2.5 pt-2">
        <View className="flex-row items-center gap-2.5 rounded-xl bg-white px-3.5 py-[11px]">
          <Ionicons name="search" size={16} color="#626670" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search name or email"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={Keyboard.dismiss}
            blurOnSubmit
            className="flex-1 text-sm text-black"
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery("")}>
              <Text className="text-xs font-semibold text-[#626670]">
                Clear
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="max-h-12 shrink-0 grow-0"
        contentContainerClassName="flex-row gap-[7px] px-4 pb-3"
        keyboardShouldPersistTaps="handled"
      >
        {TABS.map((t) => (
          <FilterChip
            key={t}
            label={t}
            count={counts[t]}
            active={tab === t}
            onPress={() => setTab(t)}
          />
        ))}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        className="mt-5 flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={isLoadingUsers}
            onRefresh={onRefresh}
            tintColor="#00B0FF"
          />
        }
        ListEmptyComponent={
          <View className="items-center px-8 py-[60px]">
            {isLoadingUsers ? (
              <ActivityIndicator color="#00B0FF" />
            ) : (
              <>
                <Ionicons name="people-outline" size={48} color="#CCCCCC" />
                <Text className="mt-3 text-center text-[15px] font-semibold text-black">
                  No users found
                </Text>
                <Text className="mt-[5px] text-center text-[13px] text-[#626670]">
                  {q
                    ? `Nothing matches "${query}"`
                    : "No users in this filter"}
                </Text>
              </>
            )}
          </View>
        }
        keyboardShouldPersistTaps="handled"
      />

      <AdminUserSheet
        user={openUser}
        visible={openId !== null}
        onClose={() => setOpenId(null)}
        onAction={handleAction}
      />
    </SafeAreaView>
  );
}
