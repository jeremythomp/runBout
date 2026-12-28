import { getAuth } from '@react-native-firebase/auth';
import { collection, doc, getDoc, getDocs, getFirestore, limit, query, updateDoc } from '@react-native-firebase/firestore';
import { AmenityItem, normalizeAmenities } from '@/services/FacilityService';
import {
  normalizeNotificationPreferences,
  type NotificationPreferences,
} from '@/utils/notificationPreferences';
import { normalizeOpeningHours, OpeningHours } from '@/utils/openingHours';
import { create } from 'zustand';

/**
 * Helper function to safely convert timestamp to Date
 * Handles ISO strings, Firestore Timestamps, and other formats
 */
const safeToDate = (timestamp: any): Date => {
  if (!timestamp) {
    return new Date();
  }
  
  // If it's already a Date object, return it
  if (timestamp instanceof Date) {
    return timestamp;
  }
  
  // If it's a string (ISO format like "2025-09-18T22:16:00.000Z"), parse it
  if (typeof timestamp === 'string') {
    const parsed = new Date(timestamp);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  
  // If it has a toDate method (Firestore Timestamp), call it
  if (timestamp && typeof timestamp.toDate === 'function') {
    return timestamp.toDate();
  }
  
  // If it's a timestamp object with seconds and nanoseconds
  if (timestamp && typeof timestamp.seconds === 'number') {
    return new Date(timestamp.seconds * 1000 + (timestamp.nanoseconds || 0) / 1000000);
  }
  
  // If it's a number (Unix timestamp), convert it
  if (typeof timestamp === 'number') {
    return new Date(timestamp);
  }
  
  // Fallback to current date
  return new Date();
};

export interface User {
  id: string;
  displayName: string;
  initials: string;
  email: string;
  firstName?: string;
  lastName?: string;
  profilePicture?: string;
  selectedSports?: string[];
  createdAt?: Date;
  updatedAt?: Date;
  isFacility?: boolean;
  facilityStatus?: 'pending' | 'approved' | 'rejected';
  accountType?: 'individual' | 'facility';
  isPlatformAdmin?: boolean;
  suspended?: boolean;
  deactivated?: boolean;
  // Facility-specific fields
  facilityName?: string;
  facilityType?: string;
  primaryContact?: string;
  address?: string;
  phone?: string;
  businessRegistrationNumber?: string;
  description?: string;
  openingHours?: OpeningHours;
  amenities?: AmenityItem[];
  equipment?: any[];
  facilityFeatures?: any[];
  fieldTypes?: any[];
  admins?: { firstName: string; lastName: string; email: string }[];
  notificationPreferences?: NotificationPreferences;
}

interface UserState {
  // All users data
  allUsers: User[];
  
  // Current user data
  currentUser: User | null;
  
  // Search results
  searchResults: User[];
  
  // Loading states
  isLoadingAllUsers: boolean;
  isLoadingCurrentUser: boolean;
  isSearching: boolean;
  
  // Error states
  allUsersError: string | null;
  currentUserError: string | null;
  searchError: string | null;
  
  // Last fetch timestamps for caching
  lastAllUsersFetch: Date | null;
  lastCurrentUserFetch: Date | null;
  
  // Search query
  lastSearchQuery: string;
}

interface UserActions {
  // Load all users (for admin/search purposes)
  loadAllUsers: (forceRefresh?: boolean) => Promise<void>;
  
  // Load current user data
  loadCurrentUser: (forceRefresh?: boolean) => Promise<void>;
  
  // Set current user directly (used during auth flow to avoid redundant Firestore fetch)
  setCurrentUser: (user: User | null) => void;
  
  // Update current user's sports interests
  updateCurrentUserSports: (selectedSports: string[]) => Promise<void>;

  updateNotificationPreferences: (
    partial: Partial<NotificationPreferences>
  ) => Promise<void>;
  
  // Search users by name, email, or other criteria
  searchUsers: (searchTerm: string) => Promise<void>;
  
  // Clear search results
  clearSearchResults: () => void;
  
  // Clear error states
  clearAllUsersError: () => void;
  clearCurrentUserError: () => void;
  clearSearchError: () => void;
  clearAllErrors: () => void;
  
  // Reset store
  reset: () => void;
}

type UserStore = UserState & UserActions;

// Cache duration in milliseconds (10 minutes for user data)
const CACHE_DURATION = 10 * 60 * 1000;

// Helper function to check if data needs refresh
const needsRefresh = (lastFetch: Date | null, forceRefresh: boolean = false): boolean => {
  if (forceRefresh || !lastFetch) return true;
  return Date.now() - lastFetch.getTime() > CACHE_DURATION;
};

// Helper function to get initials from name
const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

// Create the Zustand store
export const useUserStore = create<UserStore>((set, get) => ({
  // Initial state
  allUsers: [],
  currentUser: null,
  searchResults: [],
  isLoadingAllUsers: false,
  isLoadingCurrentUser: false,
  isSearching: false,
  allUsersError: null,
  currentUserError: null,
  searchError: null,
  lastAllUsersFetch: null,
  lastCurrentUserFetch: null,
  lastSearchQuery: '',

  // Load all users (for admin/search purposes)
  loadAllUsers: async (forceRefresh = false) => {
    const { lastAllUsersFetch, isLoadingAllUsers } = get();
    
    // Skip if already loading or if data is fresh and not forcing refresh
    if (isLoadingAllUsers || !needsRefresh(lastAllUsersFetch, forceRefresh)) {
      return;
    }

    set({ isLoadingAllUsers: true, allUsersError: null });

    try {
      const db = getFirestore();
      const usersRef = collection(db, "users");
      const usersQuery = query(usersRef, limit(100)); // Limit to prevent performance issues
      
      const querySnapshot = await getDocs(usersQuery);
      
      const users: User[] = [];
      const auth = getAuth();
      const currentUserId = auth.currentUser?.uid;
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        
        // Skip current user from all users list
        if (currentUserId && doc.id === currentUserId) {
          return;
        }
        
        const fullName = data.displayName || (data.firstName && data.lastName ? `${data.firstName} ${data.lastName}`.trim() : '') || 'Unknown User';
        
        const isFacility = Boolean(data.isFacility);
        users.push({
          id: doc.id,
          displayName: fullName,
          initials: getInitials(fullName),
          email: data.email || '',
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          profilePicture: data.profilePicture || '',
          selectedSports: data.selectedSports || [],
          createdAt: safeToDate(data.createdAt),
          updatedAt: safeToDate(data.updatedAt),
          isFacility,
          accountType:
            data.accountType ?? (isFacility ? 'facility' : 'individual'),
          isPlatformAdmin: data.isPlatformAdmin || false,
          suspended: data.suspended || false,
          deactivated: data.deactivated || false,
        });
      });
      
      set({ 
        allUsers: users, 
        lastAllUsersFetch: new Date(),
        isLoadingAllUsers: false 
      });
    } catch (error) {
      console.error("Error loading all users:", error);
      set({ 
        allUsersError: error instanceof Error ? error.message : 'Failed to load users',
        isLoadingAllUsers: false 
      });
    }
  },

  // Load current user data
  loadCurrentUser: async (forceRefresh = false) => {
    const { lastCurrentUserFetch, isLoadingCurrentUser } = get();
    
    // Skip if already loading or if data is fresh and not forcing refresh
    if (isLoadingCurrentUser || !needsRefresh(lastCurrentUserFetch, forceRefresh)) {
      return;
    }

    set({ isLoadingCurrentUser: true, currentUserError: null });

    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;
      if (!currentUser) {
        set({ currentUser: null, isLoadingCurrentUser: false });
        return;
      }

      const db = getFirestore();
      const userDocRef = doc(db, "users", currentUser.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (userDoc.exists()) {
        const data = userDoc.data();
        if (data) {
          // Determine display name based on user type
          const displayName = data.isFacility 
            ? data.facilityName || 'Unknown Facility'
            : data.displayName || (data.firstName && data.lastName ? `${data.firstName} ${data.lastName}`.trim() : 'Unknown User');
          
          const user: User = {
            id: userDoc.id,
            displayName: displayName,
            initials: getInitials(displayName),
            email: data.email || '',
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            profilePicture: data.profilePicture || '',
            selectedSports: data.selectedSports || [],
            createdAt: safeToDate(data.createdAt),
            updatedAt: safeToDate(data.updatedAt),
            isFacility: data.isFacility || false,
            isPlatformAdmin: data.isPlatformAdmin || false,
            suspended: data.suspended || false,
            deactivated: data.deactivated || false,
            accountType: data.accountType || (data.isFacility ? 'facility' : 'individual'),
            facilityStatus: data.facilityStatus,
            // Facility-specific fields
            facilityName: data.facilityName || '',
            facilityType: data.facilityType || '',
            primaryContact: data.primaryContact || '',
            address: data.address || '',
            phone: data.phone || '',
            businessRegistrationNumber: data.businessRegistrationNumber || '',
            description: data.description || '',
            openingHours: normalizeOpeningHours(data.openingHours),
            amenities: normalizeAmenities(data.amenities),
            equipment: data.equipment || [],
            facilityFeatures: data.facilityFeatures || [],
            fieldTypes: data.fieldTypes || [],
            admins: data.admins || [],
            notificationPreferences: normalizeNotificationPreferences(
              data.notificationPreferences
            ),
          };
          
          set({ 
            currentUser: user, 
            lastCurrentUserFetch: new Date(),
            isLoadingCurrentUser: false 
          });
        } else {
          set({ currentUser: null, isLoadingCurrentUser: false });
        }
      } else {
        set({ currentUser: null, isLoadingCurrentUser: false });
      }
    } catch (error) {
      console.error("Error loading current user:", error);
      set({ 
        currentUserError: error instanceof Error ? error.message : 'Failed to load current user',
        isLoadingCurrentUser: false 
      });
    }
  },

  // Set current user directly (used during auth flow to avoid redundant Firestore fetch)
  setCurrentUser: (user: User | null) => {
    set({ 
      currentUser: user, 
      lastCurrentUserFetch: user ? new Date() : null,
      currentUserError: null,
    });
  },

  // Update current user's sports interests
  updateCurrentUserSports: async (selectedSports: string[]) => {
    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error("No authenticated user found");
      }

      const db = getFirestore();
      const userDocRef = doc(db, "users", currentUser.uid);
      
      await updateDoc(userDocRef, {
        selectedSports: selectedSports,
        updatedAt: new Date(),
      });

      // Update local state
      set((state) => ({
        currentUser: state.currentUser ? {
          ...state.currentUser,
          selectedSports: selectedSports,
          updatedAt: new Date(),
        } : null
      }));

    } catch (error) {
      console.error("Error updating current user sports:", error);
      throw error;
    }
  },

  updateNotificationPreferences: async (partial) => {
    try {
      const auth = getAuth();
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        throw new Error("No authenticated user found");
      }

      const prev = normalizeNotificationPreferences(
        get().currentUser?.notificationPreferences
      );
      const next: NotificationPreferences = { ...prev, ...partial };

      const db = getFirestore();
      const userDocRef = doc(db, "users", firebaseUser.uid);

      await updateDoc(userDocRef, {
        notificationPreferences: next,
        updatedAt: new Date(),
      });

      set((state) => ({
        currentUser: state.currentUser
          ? {
              ...state.currentUser,
              notificationPreferences: next,
              updatedAt: new Date(),
            }
          : null,
      }));
    } catch (error) {
      console.error("Error updating notification preferences:", error);
      throw error;
    }
  },

  // Search users by name, email, or other criteria
  searchUsers: async (searchTerm: string) => {
    const { lastSearchQuery, isSearching } = get();
    
    // Skip if already searching or if search term hasn't changed
    if (isSearching || searchTerm === lastSearchQuery) {
      return;
    }

    set({ isSearching: true, searchError: null, lastSearchQuery: searchTerm });

    try {
      let { allUsers } = get();
      
      // If allUsers is empty, load them first
      if (allUsers.length === 0) {
        await get().loadAllUsers(true); // Force refresh
        allUsers = get().allUsers;
      }
      
      // Get current user ID to exclude from results
      const auth = getAuth();
      const currentUserId = auth.currentUser?.uid;
      
      // Simple client-side search for now
      const results = allUsers.filter(user => {
        // Exclude current user from search results
        if (currentUserId && user.id === currentUserId) {
          return false;
        }
        if (user.isPlatformAdmin) {
          return false;
        }
        
        const searchLower = searchTerm.toLowerCase();
        const matchesDisplayName = user.displayName.toLowerCase().includes(searchLower);
        const matchesEmail = user.email.toLowerCase().includes(searchLower);
        const matchesFirstName = user.firstName && user.firstName.toLowerCase().includes(searchLower);
        const matchesLastName = user.lastName && user.lastName.toLowerCase().includes(searchLower);
        
        return matchesDisplayName || matchesEmail || matchesFirstName || matchesLastName;
      });
      
      set({ searchResults: results, isSearching: false });
    } catch (error) {
      console.error('Error searching users:', error);
      set({ 
        searchError: error instanceof Error ? error.message : 'Failed to search users',
        isSearching: false 
      });
    }
  },

  // Clear search results
  clearSearchResults: () => set({ searchResults: [] }),

  // Clear error states
  clearAllUsersError: () => set({ allUsersError: null }),
  clearCurrentUserError: () => set({ currentUserError: null }),
  clearSearchError: () => set({ searchError: null }),
  clearAllErrors: () => set({ 
    allUsersError: null, 
    currentUserError: null, 
    searchError: null 
  }),

  // Reset store
  reset: () => set({
    allUsers: [],
    currentUser: null,
    searchResults: [],
    isLoadingAllUsers: false,
    isLoadingCurrentUser: false,
    isSearching: false,
    allUsersError: null,
    currentUserError: null,
    searchError: null,
    lastAllUsersFetch: null,
    lastCurrentUserFetch: null,
    lastSearchQuery: '',
  }),
}));

// Export hooks for easy access to store state and actions
export const useAllUsers = () => useUserStore(state => state.allUsers);
export const useSearchResults = () => useUserStore(state => state.searchResults);
export const useIsLoadingAllUsers = () => useUserStore(state => state.isLoadingAllUsers);
export const useIsSearching = () => useUserStore(state => state.isSearching);
export const useAllUsersError = () => useUserStore(state => state.allUsersError);
export const useSearchError = () => useUserStore(state => state.searchError);
export const useLastSearchQuery = () => useUserStore(state => state.lastSearchQuery);

export const useLoadAllUsers = () => useUserStore(state => state.loadAllUsers);
export const useSearchUsers = () => useUserStore(state => state.searchUsers);
export const useClearSearchResults = () => useUserStore(state => state.clearSearchResults);
export const useClearAllUsersError = () => useUserStore(state => state.clearAllUsersError);
export const useClearSearchError = () => useUserStore(state => state.clearSearchError);
export const useClearAllUserErrors = () => useUserStore(state => state.clearAllErrors);
export const useResetUserStore = () => useUserStore(state => state.reset);

// Convenience hooks for current user and facility checks
export const useCurrentUser = () => useUserStore(state => state.currentUser);
export const useIsFacility = () => useUserStore(state => state.currentUser?.isFacility || false);
export const useIsPlatformAdmin = () => useUserStore(state => state.currentUser?.isPlatformAdmin || false);
export const useIsSuspended = () =>
  useUserStore(state => state.currentUser?.suspended === true);
export const useIsDeactivated = () =>
  useUserStore(state => state.currentUser?.deactivated === true);
export const useIsAccountActive = () =>
  useUserStore(
    (state) =>
      state.currentUser != null &&
      state.currentUser.suspended !== true &&
      state.currentUser.deactivated !== true
  );
export const useAccountType = () => useUserStore(state => state.currentUser?.accountType || 'individual');
export const useSetCurrentUser = () => useUserStore(state => state.setCurrentUser);

/** Returns the facilityStatus for the current user, or undefined for non-facility accounts. */
export const useFacilityStatus = () =>
  useUserStore(state => state.currentUser?.facilityStatus);

/**
 * Returns true when the current user is either not a facility (individuals are
 * always "approved") or is a facility with an explicitly approved status.
 * Missing facilityStatus is treated as approved for backward compatibility
 * with existing facility accounts created before this field was added.
 */
export const useIsApprovedFacility = () =>
  useUserStore(state => {
    const u = state.currentUser;
    if (!u?.isFacility) return true;
    const s = u.facilityStatus;
    return !s || s === 'approved';
  });

// Helper to get initials (exported for use in _layout.tsx)
export { getInitials };
