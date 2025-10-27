import { getUserSports, updateUserSports } from '@/services/UserService';
import { SportId, SPORTS_ICONS } from '@/utils/icons';
import { create } from 'zustand';

// Sport interface with all necessary data
export interface Sport {
  id: SportId;
  name: string;
  icon: any; // React Native image require() result
}

// Sports store state interface
interface SportsState {
  // All available sports
  allSports: Sport[];
  
  // User's selected sports interests
  userSportsInterests: string[];
  
  // Loading states
  isLoading: boolean;
  isUpdating: boolean;
  
  // Error state
  error: string | null;
}

// Sports store actions interface
interface SportsActions {
  // Initialize sports data
  initializeSports: () => void;
  
  // Load user's sports interests from Firebase
  loadUserSportsInterests: () => Promise<void>;
  
  // Update user's sports interests locally and in Firebase
  updateUserSportsInterests: (sportIds: string[]) => Promise<void>;
  
  // Toggle a single sport interest
  toggleSportInterest: (sportId: string) => Promise<void>;
  
  // Clear error state
  clearError: () => void;
}

// Complete store type
type SportsStore = SportsState & SportsActions;

// All available sports data - matches the existing patterns in the codebase
const ALL_SPORTS: Sport[] = [
  { id: "basketball", name: "Basketball", icon: SPORTS_ICONS.basketball },
  { id: "cricket", name: "Cricket", icon: SPORTS_ICONS.cricket },
  { id: "football", name: "Football", icon: SPORTS_ICONS.football },
  { id: "hockey", name: "Hockey", icon: SPORTS_ICONS.hockey },
  { id: "hiking", name: "Hiking", icon: SPORTS_ICONS.hiking },
  { id: "circuit-training", name: "Circuit Training", icon: SPORTS_ICONS["circuit-training"] },
  { id: "road-tennis", name: "Road Tennis", icon: SPORTS_ICONS["road-tennis"] },
  { id: "pickleball", name: "Pickleball", icon: SPORTS_ICONS.pickleball },
  { id: "running", name: "Running", icon: SPORTS_ICONS.running },
  { id: "skating", name: "Skating", icon: SPORTS_ICONS.skating },
  { id: "tennis", name: "Tennis", icon: SPORTS_ICONS.tennis },
  { id: "volleyball", name: "Volleyball", icon: SPORTS_ICONS.volleyball },
];

// Create the Zustand store
export const useSportsStore = create<SportsStore>((set, get) => ({
  // Initial state
  allSports: ALL_SPORTS,
  userSportsInterests: [],
  isLoading: false,
  isUpdating: false,
  error: null,

  // Initialize sports data (called once on app start)
  initializeSports: () => {
    set({ allSports: ALL_SPORTS });
  },

  // Load user's sports interests from Firebase
  loadUserSportsInterests: async () => {
    set({ isLoading: true, error: null });
    
    try {
      const userSports = await getUserSports();
      set({ 
        userSportsInterests: userSports, 
        isLoading: false 
      });
    } catch (error) {
      console.error('Error loading user sports interests:', error);
      set({ 
        error: 'Failed to load sports interests', 
        isLoading: false 
      });
    }
  },

  // Update user's sports interests both locally and in Firebase
  updateUserSportsInterests: async (sportIds: string[]) => {
    set({ isUpdating: true, error: null });
    
    try {
      // Update in Firebase first
      await updateUserSports(sportIds);
      
      // Update local state on success
      set({ 
        userSportsInterests: sportIds, 
        isUpdating: false 
      });
    } catch (error) {
      console.error('Error updating user sports interests:', error);
      set({ 
        error: 'Failed to update sports interests', 
        isUpdating: false 
      });
      throw error; // Re-throw so components can handle if needed
    }
  },

  // Toggle a single sport interest
  toggleSportInterest: async (sportId: string) => {
    const { userSportsInterests, updateUserSportsInterests } = get();
    
    const newInterests = userSportsInterests.includes(sportId)
      ? userSportsInterests.filter(id => id !== sportId)
      : [...userSportsInterests, sportId];
    
    await updateUserSportsInterests(newInterests);
  },

  // Clear error state
  clearError: () => {
    set({ error: null });
  },
}));

// Selector hooks for better performance and easier usage
export const useAllSports = () => useSportsStore(state => state.allSports);
export const useUserSportsInterests = () => useSportsStore(state => state.userSportsInterests);
export const useSportsLoading = () => useSportsStore(state => state.isLoading);
export const useSportsUpdating = () => useSportsStore(state => state.isUpdating);
export const useSportsError = () => useSportsStore(state => state.error);

// Action hooks - using individual selectors to avoid object recreation
export const useInitializeSports = () => useSportsStore(state => state.initializeSports);
export const useLoadUserSportsInterests = () => useSportsStore(state => state.loadUserSportsInterests);
export const useUpdateUserSportsInterests = () => useSportsStore(state => state.updateUserSportsInterests);
export const useToggleSportInterest = () => useSportsStore(state => state.toggleSportInterest);
export const useClearSportsError = () => useSportsStore(state => state.clearError);
