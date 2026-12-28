import { useToast } from "@/context/useToast";
import { Friend, FriendsService } from "@/services/FriendsService";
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
  type User,
} from "@/stores/userStore";
import { getAuth } from "@react-native-firebase/auth";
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

/** Individuals only; excludes facilities and platform admins from browse/search lists. */
function isEligibleAddFriendUser(user: {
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

interface AddFriendModalProps {
  visible: boolean;
  onClose: () => void;
  onFriendAdded: (friendName: string) => void;
  friends: Friend[];
  onRefreshFriends: () => Promise<void>;
}

function userToFriendRow(user: User): Friend {
  return {
    id: user.id,
    displayName: user.displayName,
    initials: user.initials,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
  };
}

export default function AddFriendModal({
  visible,
  onClose,
  onFriendAdded,
  friends,
  onRefreshFriends,
}: AddFriendModalProps) {
  const [friendSearchText, setFriendSearchText] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isAddingFriend, setIsAddingFriend] = useState(false);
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

  const friendsService = new FriendsService();

  const eligibleBrowseUsers = useMemo(
    () => allUsers.filter(isEligibleAddFriendUser),
    [allUsers]
  );

  const eligibleSearchResults = useMemo(
    () => searchResults.filter(isEligibleAddFriendUser),
    [searchResults]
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
    }
  }, [visible, loadAllUsers]);

  const debouncedSearch = useCallback(
    (searchTerm: string) => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }

      if (!searchTerm.trim()) {
        clearSearchResults();
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      const timeout = setTimeout(async () => {
        try {
          await searchUsers(searchTerm);
        } catch (error) {
          console.error("AddFriendModal: Error in searchUsers:", error);
        } finally {
          setIsSearching(false);
        }
      }, 300);

      searchTimeoutRef.current = timeout;
    },
    [searchUsers, clearSearchResults]
  );

  const handleSearchTextChange = (text: string) => {
    setFriendSearchText(text);
    debouncedSearch(text);
  };

  const handleCloseModal = () => {
    setFriendSearchText("");
    clearSearchResults();
    setIsSearching(false);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = null;
    }
    onClose();
  };

  const handleSearchFriend = () => {
    if (friendSearchText.trim()) {
      debouncedSearch(friendSearchText);
    }
  };

  const handleAddFriendToFriends = async (friend: Friend) => {
    if (isAddingFriend) return;

    try {
      setIsAddingFriend(true);
      await friendsService.addFriend(friend.id);
      await onRefreshFriends();

      setFriendSearchText("");
      clearSearchResults();

      onFriendAdded(friend.displayName);

      showToast({
        message: `${friend.displayName} is now your friend`,
        variant: "success",
      });
    } catch (error) {
      console.error("Error adding friend:", error);
    } finally {
      setIsAddingFriend(false);
    }
  };

  const isAlreadyFriend = (userId: string) => {
    return friends.some((friend) => friend.id === userId);
  };

  const renderSearchResult = (friend: Friend) => {
    const colors = [
      "#00B0FF",
      "#FF5722",
      "#4CAF50",
      "#FF9800",
      "#9C27B0",
      "#F44336",
    ];
    const backgroundColor = colors[getHashCode(friend.id) % colors.length];

    const alreadyFriend = isAlreadyFriend(friend.id);

    const auth = getAuth();
    const currentUser = auth.currentUser;
    const isCurrentUser = currentUser?.uid === friend.id;

    return (
      <View
        key={friend.id}
        className="flex-row items-center justify-between border-b border-gray-100 py-3"
      >
        <View className="flex-1 flex-row items-center">
          <View
            className="mr-3 h-10 w-10 items-center justify-center rounded-full"
            style={{ backgroundColor }}
          >
            <Text className="text-sm font-semibold text-white">
              {friend.initials}
            </Text>
          </View>
          <View className="flex-1">
            <Text className="font-medium text-gray-800">{friend.displayName}</Text>
            <Text className="text-sm text-gray-500">{friend.email}</Text>
          </View>
        </View>
        {isCurrentUser ? (
          <View className="rounded-lg bg-gray-300 px-4 py-2">
            <Text className="font-medium text-gray-600">You</Text>
          </View>
        ) : alreadyFriend ? (
          <View className="rounded-lg bg-green-500 px-4 py-2">
            <Text className="font-medium text-white">Friends</Text>
          </View>
        ) : (
          <TouchableOpacity
            onPress={() => handleAddFriendToFriends(friend)}
            disabled={isAddingFriend}
            className={`rounded-lg px-4 py-2 ${isAddingFriend ? "bg-gray-400" : "bg-[#00B0FF]"}`}
          >
            {isAddingFriend ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text className="font-medium text-white">Add</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const queryActive = friendSearchText.trim().length > 0;

  const renderListBody = () => {
    if (queryActive) {
      if (isSearching || isGlobalSearching) {
        return (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#00B0FF" />
            <Text className="mt-2 text-gray-500">Searching...</Text>
          </View>
        );
      }
      if (searchError) {
        return (
          <View className="flex-1 items-center justify-center px-4">
            <Text className="mb-2 text-center text-red-500">Search Error</Text>
            <Text className="text-center text-sm text-gray-400">{searchError}</Text>
            <TouchableOpacity
              onPress={() => debouncedSearch(friendSearchText)}
              className="mt-4 rounded-lg bg-[#00B0FF] px-4 py-2"
            >
              <Text className="font-medium text-white">Try Again</Text>
            </TouchableOpacity>
          </View>
        );
      }
      if (eligibleSearchResults.length > 0) {
        return (
          <View className="flex-1">
            <Text className="mb-3 text-sm text-gray-500">
              Found {eligibleSearchResults.length} user
              {eligibleSearchResults.length !== 1 ? "s" : ""}
            </Text>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {eligibleSearchResults.map((u) =>
                renderSearchResult(userToFriendRow(u))
              )}
            </ScrollView>
          </View>
        );
      }
      return (
        <View className="flex-1 items-center justify-center px-4">
          <Text className="mb-2 text-center text-gray-400">No users found</Text>
          <Text className="text-center text-sm text-gray-400">
            Try searching with a different name or email address.
          </Text>
        </View>
      );
    }

    // Browse (no search query)
    if (allUsersError) {
      return (
        <View className="flex-1 items-center justify-center px-4">
          <Text className="mb-2 text-center text-red-500">Could not load users</Text>
          <Text className="text-center text-sm text-gray-400">{allUsersError}</Text>
          <TouchableOpacity
            onPress={() => loadAllUsers(true)}
            className="mt-4 rounded-lg bg-[#00B0FF] px-4 py-2"
          >
            <Text className="font-medium text-white">Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    if (isLoadingAllUsers) {
      return (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#00B0FF" />
          <Text className="mt-2 text-gray-500">Loading users...</Text>
        </View>
      );
    }
    if (eligibleBrowseUsers.length > 0) {
      return (
        <View className="flex-1">
          <Text className="mb-3 text-sm text-gray-500">
            Available users ({eligibleBrowseUsers.length})
          </Text>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            {eligibleBrowseUsers.map((u) =>
              renderSearchResult(userToFriendRow(u))
            )}
          </ScrollView>
        </View>
      );
    }
    return (
      <View className="flex-1 items-center justify-center px-4">
        <Text className="text-center text-gray-500">
          No other individuals to show yet. Try searching by name or email.
        </Text>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleCloseModal}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 bg-white"
      >
        <View className="flex-row items-center justify-between border-b border-gray-200 px-4 py-3">
          <TouchableOpacity onPress={handleCloseModal}>
            <Text className="text-lg text-blue-500">Cancel</Text>
          </TouchableOpacity>
          <Text className="text-lg font-semibold">Add Friend</Text>
          <TouchableOpacity
            onPress={handleSearchFriend}
            disabled={!friendSearchText.trim()}
          >
            <Text
              className={`text-lg ${friendSearchText.trim() ? "text-blue-500" : "text-gray-400"}`}
            >
              Search
            </Text>
          </TouchableOpacity>
        </View>

        <View className="flex-1 p-4">
          <Text className="mb-6 text-gray-600">
            Browse everyone below, or search by name or email.
          </Text>

          <TextInput
            className="mb-4 rounded-lg border border-gray-300 px-4 py-3 text-gray-800"
            placeholder="Enter name or email"
            placeholderTextColor="#9CA3AF"
            value={friendSearchText}
            onChangeText={handleSearchTextChange}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={handleSearchFriend}
          />

          <View className="flex-1">{renderListBody()}</View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
