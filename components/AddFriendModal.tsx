import { Friend, FriendsService } from "@/services/FriendsService";
import { useClearSearchResults, useIsSearching, useLoadAllUsers, useSearchError, useSearchResults, useSearchUsers } from "@/stores/userStore";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";

interface AddFriendModalProps {
  visible: boolean;
  onClose: () => void;
  onFriendAdded: (friendName: string) => void;
  friends: Friend[];
  onRefreshFriends: () => Promise<void>;
}

export default function AddFriendModal({ 
  visible, 
  onClose, 
  onFriendAdded, 
  friends, 
  onRefreshFriends 
}: AddFriendModalProps) {
  const [friendSearchText, setFriendSearchText] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isAddingFriend, setIsAddingFriend] = useState(false);
  const [addedFriendName, setAddedFriendName] = useState<string>("");
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Global user store hooks
  const searchResults = useSearchResults();
  const isGlobalSearching = useIsSearching();
  const searchUsers = useSearchUsers();
  const loadAllUsers = useLoadAllUsers();
  const clearSearchResults = useClearSearchResults();
  const searchError = useSearchError();

  const friendsService = new FriendsService();

  // Simple hash function for color selection
  const getHashCode = (str: string): number => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  };

  // Clear pending timeouts on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  // Load all users when modal opens
  useEffect(() => {
    if (visible) {
      loadAllUsers();
    }
  }, [visible, loadAllUsers]);

  // Debounced search function using global user store
  const debouncedSearch = useCallback((searchTerm: string) => {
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
        console.error('AddFriendModal: Error in searchUsers:', error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    searchTimeoutRef.current = timeout;
  }, [searchUsers, clearSearchResults]);

  const handleSearchTextChange = (text: string) => {
    setFriendSearchText(text);
    debouncedSearch(text);
  };

  const handleCloseModal = () => {
    setFriendSearchText("");
    clearSearchResults();
    setIsSearching(false);
    setAddedFriendName("");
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
    if (isAddingFriend) return; // Prevent multiple clicks
    
    try {
      setIsAddingFriend(true);
      await friendsService.addFriend(friend.id);
      // Refresh friends list
      await onRefreshFriends();
      // Remove from search results
      clearSearchResults();
      // Set success state
      setAddedFriendName(friend.displayName);
      
      // Notify parent component
      onFriendAdded(friend.displayName);
      
      // Show success message for 2 seconds then close modal
      closeTimeoutRef.current = setTimeout(() => {
        handleCloseModal();
        setAddedFriendName("");
      }, 2000);
    } catch (error) {
      console.error("Error adding friend:", error);
      // You might want to show an error message to the user
    } finally {
      setIsAddingFriend(false);
    }
  };

  // Check if user is already a friend
  const isAlreadyFriend = (userId: string) => {
    return friends.some(friend => friend.id === userId);
  };

  const renderSearchResult = (friend: Friend) => {
    const colors = ['#00B0FF', '#FF5722', '#4CAF50', '#FF9800', '#9C27B0', '#F44336'];
    const backgroundColor = colors[getHashCode(friend.id) % colors.length];
    
    // Check if this user is already a friend
    const alreadyFriend = isAlreadyFriend(friend.id);
    
    // Check if this is the current user
    const auth = getAuth();
    const currentUser = auth.currentUser;
    const isCurrentUser = currentUser?.uid === friend.id;
    
    return (
      <View key={friend.id} className="flex-row items-center justify-between border-b border-gray-100 py-3">
        <View className="flex-1 flex-row items-center">
          <View
            className="mr-3 h-10 w-10 items-center justify-center rounded-full"
            style={{ backgroundColor }}
          >
            <Text className="text-sm font-semibold text-white">{friend.initials}</Text>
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
            className={`rounded-lg px-4 py-2 ${isAddingFriend ? 'bg-gray-400' : 'bg-[#00B0FF]'}`}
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

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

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
        {/* Header */}
        <View className="flex-row items-center justify-between border-b border-gray-200 px-4 py-3">
          <TouchableOpacity onPress={handleCloseModal}>
            <Text className="text-lg text-blue-500">Cancel</Text>
          </TouchableOpacity>
          <Text className="text-lg font-semibold">Add Friend</Text>
          <TouchableOpacity onPress={handleSearchFriend} disabled={!friendSearchText.trim()}>
            <Text
              className={`text-lg ${friendSearchText.trim() ? 'text-blue-500' : 'text-gray-400'}`}
            >
              Search
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View className="flex-1 p-4">
          {addedFriendName ? (
            <View className="mb-6 items-center justify-center rounded-lg bg-green-100 p-4">
              <Ionicons name="checkmark-circle" size={48} color="#10B981" />
              <Text className="mt-2 text-center text-lg font-semibold text-green-800">
                Friend Added!
              </Text>
              <Text className="text-center text-green-600">
                {addedFriendName} is now your friend
              </Text>
            </View>
          ) : (
            <>
              <Text className="mb-6 text-gray-600">
                Search for friends by their name or email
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
              
              {/* Search Results */}
              <View className="flex-1">
                {isSearching || isGlobalSearching ? (
                  <View className="flex-1 items-center justify-center">
                    <ActivityIndicator size="large" color="#00B0FF" />
                    <Text className="mt-2 text-gray-500">Searching...</Text>
                  </View>
                ) : searchError ? (
                  <View className="flex-1 items-center justify-center px-4">
                    <Text className="mb-2 text-center text-red-500">Search Error</Text>
                    <Text className="text-center text-sm text-gray-400">
                      {searchError}
                    </Text>
                    <TouchableOpacity 
                      onPress={() => debouncedSearch(friendSearchText)}
                      className="mt-4 rounded-lg bg-[#00B0FF] px-4 py-2"
                    >
                      <Text className="font-medium text-white">Try Again</Text>
                    </TouchableOpacity>
                  </View>
                ) : searchResults.length > 0 ? (
                  <View className="flex-1">
                    <Text className="mb-3 text-sm text-gray-500">
                      Found {searchResults.length} user{searchResults.length !== 1 ? 's' : ''}
                    </Text>
                    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                      {searchResults.map(renderSearchResult)}
                    </ScrollView>
                  </View>
                ) : friendSearchText.trim() ? (
                  <View className="flex-1 items-center justify-center px-4">
                    <Text className="mb-2 text-center text-gray-400">No users found</Text>
                    <Text className="text-center text-sm text-gray-400">
                      Try searching with a different name or email address.
                    </Text>
                  </View>
                ) : (
                  <View className="flex-1 items-center justify-center">
                    <Text className="text-gray-400">Search results will appear here</Text>
                  </View>
                )}
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
