import { FirebaseAuthTypes } from '@react-native-firebase/auth';

/**
 * Extracts initials from a Firebase user object
 * @param user - Firebase user object
 * @returns String containing user's initials (e.g., "JS" for John Smith)
 */
export const getUserInitials = (user: FirebaseAuthTypes.User | null): string => {
  if (!user) return '';
  
  let initials = '';
  
  if (user.displayName) {
    // Get initials from display name
    const nameParts = user.displayName.trim().split(' ');
    if (nameParts.length >= 2) {
      initials = nameParts[0][0] + nameParts[nameParts.length - 1][0];
    } else {
      initials = nameParts[0][0] + (nameParts[0][1] || '');
    }
  } else if (user.email) {
    // Fallback to email initials
    const emailParts = user.email.split('@')[0].split('.');
    if (emailParts.length >= 2) {
      initials = emailParts[0][0] + emailParts[1][0];
    } else {
      initials = emailParts[0][0] + (emailParts[0][1] || 'U');
    }
  } else {
    // Default fallback
    initials = 'U';
  }
  
  return initials.toUpperCase();
};

/**
 * Gets the user's first name from their Firebase profile
 * @param user - Firebase user object
 * @returns String containing user's first name
 */
export const getUserFirstName = (user: FirebaseAuthTypes.User | null): string => {
  if (!user) return 'User';
  
  if (user.displayName) {
    const nameParts = user.displayName.trim().split(' ');
    return nameParts[0];
  } else if (user.email) {
    // Fallback to email username
    const emailParts = user.email.split('@')[0].split('.');
    return emailParts[0].charAt(0).toUpperCase() + emailParts[0].slice(1);
  }
  
  return 'User';
};

/**
 * Gets time-based greeting message
 * @returns String with appropriate greeting based on current time
 */
export const getTimeBasedGreeting = (): string => {
  const hour = new Date().getHours();
  
  if (hour < 12) {
    return 'Good Morning';
  } else if (hour < 17) {
    return 'Good Afternoon';
  } else {
    return 'Good Evening';
  }
};

/**
 * Combined function to get all user welcome data
 * @param user - Firebase user object
 * @returns Object containing all welcome screen data
 */
export const getUserWelcomeData = (user: FirebaseAuthTypes.User | null) => {
  return {
    initials: getUserInitials(user),
    firstName: getUserFirstName(user),
    greeting: getTimeBasedGreeting(),
  };
};

/**
 * Gets formatted member since date from Firebase user metadata
 * @param user - Firebase user object
 * @returns String containing formatted member since date (e.g., "Member since Jan 2025")
 */
export const getUserMemberSince = (user: FirebaseAuthTypes.User | null): string => {
  if (!user?.metadata?.creationTime) return '';
  
  const creationDate = new Date(user.metadata.creationTime);
  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];
  const month = monthNames[creationDate.getMonth()];
  const year = creationDate.getFullYear();
  
  return `Member since ${month} ${year}`;
}; 