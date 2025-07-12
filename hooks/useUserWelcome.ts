import { getUserWelcomeData } from '@/utils/userHelpers';
import { getAuth } from '@react-native-firebase/auth';
import { useEffect, useState } from 'react';

interface UserWelcomeData {
  initials: string;
  firstName: string;
  greeting: string;
}

/**
 * Custom hook that provides all user welcome data
 * Streamlines user data management for welcome screens
 */
export const useUserWelcome = () => {
  const [welcomeData, setWelcomeData] = useState<UserWelcomeData>({
    initials: '',
    firstName: '',
    greeting: '',
  });

  useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;
    const data = getUserWelcomeData(user);
    setWelcomeData(data);
  }, []);

  return welcomeData;
}; 