import { getUserWelcomeData } from '@/utils/userHelpers';
import { getAuth } from '@react-native-firebase/auth';
import { useEffect, useState } from 'react';

interface UserWelcomeData {
  initials: string;
  firstName: string;
  greeting: string;
}

/**
 * Custom hook that provides all user welcome data.
 * Subscribes to auth state changes so data stays fresh across login/logout.
 */
export const useUserWelcome = () => {
  const [welcomeData, setWelcomeData] = useState<UserWelcomeData>({
    initials: '',
    firstName: '',
    greeting: '',
  });

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = auth.onAuthStateChanged((user) => {
      const data = getUserWelcomeData(user);
      setWelcomeData(data);
    });
    return unsubscribe;
  }, []);

  return welcomeData;
}; 