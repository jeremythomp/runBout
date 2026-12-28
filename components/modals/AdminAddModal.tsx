import { useToast } from "@/context/useToast";
import { inviteFacilityAdmin } from "@/services/FacilityMembershipService";
import {
  useAllUsers,
  useAllUsersError,
  useClearSearchResults,
  useIsLoadingAllUsers,
  useIsSearching,
  useLoadAllUsers,
  useSearchError,
  useSearchResults,
  useSearchUsers,
  useCurrentUser,
  type User,
} from "@/stores/userStore";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

function isEligibleAdminInviteUser(user: {
  isFacility?: boolean;
  accountType?: string;
  isPlatformAdmin?: boolean;
}): boolean {
  return (
    !user.isFacility &&
    user.accountType !== "facility" &&
    !user.isPlatformAdmin
  );
}

interface AdminAddModalProps {
  visible: boolean;
  onClose: () => void;
  excludedUserIds: string[];
  onInviteSent: () => void;
}

export default function AdminAddModal({
  visible,
  onClose,
  excludedUserIds,
  onInviteSent,
}: AdminAddModalProps) {
  const currentUser = useCurrentUser();
  const [searchText, setSearchText] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { show: showToast } = useToast();

  const allUsers = useAllUsers();
  const isLoadingAllUsers = useIsLoadingAllUsers();
  const allUsersError = useAllUsersError();

  const searchResults = useSearchResults();
  const isGlobalSearching = useIsSearching();
  const searchUsers = useSearchUsers();
  const loadAllUsers = useLoadAllUsers();
  const clearSearchResults = useClearSearchResults();
  const searchError = useSearchError();

  const excludedSet = useMemo(() => new Set(excludedUserIds), [excludedUserIds]);

  const eligibleBrowseUsers = useMemo(
    () =>
      allUsers.filter(
        (u) => isEligibleAdminInviteUser(u) && !excludedSet.has(u.id)
      ),
    [allUsers, excludedSet]
  );

  const eligibleSearchResults = useMemo(
    () =>
      searchResults.filter(
        (u) => isEligibleAdminInviteUser(u) && !excludedSet.has(u.id)
      ),
    [searchResults, excludedSet]
  );

  const getHashCode = (str: string): number => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  };

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (visible) {
      loadAllUsers();
      setSearchText("");
      clearSearchResults();
    }
  }, [visible, loadAllUsers, clearSearchResults]);

  const debouncedSearch = useCallback(
    (text: string) => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = setTimeout(() => {
        if (text.trim().length >= 2) {
          searchUsers(text.trim());
        } else {
          clearSearchResults();
        }
      }, 300);
    },
    [searchUsers, clearSearchResults]
  );

  const handleSearchChange = (text: string) => {
    setSearchText(text);
    debouncedSearch(text);
  };

  const handleInvite = async (user: User) => {
    if (!currentUser?.id) return;
    setIsInviting(true);
    try {
      await inviteFacilityAdmin(currentUser.id, user.id);
      showToast({ message: `${user.displayName} has been invited as an admin.` });
      onInviteSent();
      onClose();
    } catch (error) {
      showToast({
        message:
          error instanceof Error ? error.message : "Failed to send invite.",
        variant: "error",
      });
    } finally {
      setIsInviting(false);
    }
  };

  const displayUsers =
    searchText.trim().length >= 2 ? eligibleSearchResults : eligibleBrowseUsers;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 bg-[#EBEFF2]"
      >
        <View className="flex-row items-center justify-between border-b border-gray-200 bg-white px-4 py-4">
          <Text className="text-xl font-bold text-gray-800">Invite Admin</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        <View className="px-4 py-3">
          <Text className="mb-3 text-sm text-gray-600">
            Search for an individual user to invite as a facility administrator.
          </Text>
          <View className="flex-row items-center rounded-lg border border-gray-300 bg-white px-3">
            <Ionicons name="search" size={18} color="#969696" />
            <TextInput
              value={searchText}
              onChangeText={handleSearchChange}
              placeholder="Search by name or email"
              className="ml-2 flex-1 py-3 text-base"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        </View>

        <ScrollView className="flex-1 px-4" keyboardShouldPersistTaps="handled">
          {isLoadingAllUsers || isGlobalSearching ? (
            <View className="items-center py-8">
              <ActivityIndicator size="large" color="#00B0FF" />
            </View>
          ) : allUsersError || searchError ? (
            <Text className="py-4 text-center text-red-500">
              {allUsersError || searchError}
            </Text>
          ) : displayUsers.length === 0 ? (
            <Text className="py-4 text-center text-gray-500">
              {searchText.trim().length >= 2
                ? "No eligible users found"
                : "No users available to invite"}
            </Text>
          ) : (
            displayUsers.map((user) => {
              const avatarColor =
                ["#00B0FF", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444"][
                  getHashCode(user.id) % 5
                ];
              return (
                <View
                  key={user.id}
                  className="mb-2 flex-row items-center justify-between rounded-xl bg-white p-3 shadow-sm"
                >
                  <View className="flex-row items-center gap-3">
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: avatarColor,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text className="text-sm font-bold text-white">
                        {user.initials}
                      </Text>
                    </View>
                    <View>
                      <Text className="text-base font-medium text-gray-900">
                        {user.displayName}
                      </Text>
                      <Text className="text-xs text-gray-500">{user.email}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => void handleInvite(user)}
                    disabled={isInviting}
                    className={`rounded-lg px-3 py-2 ${isInviting ? "bg-gray-300" : "bg-[#53E8F9]"}`}
                  >
                    <Text className="text-xs font-bold text-black">Invite</Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
