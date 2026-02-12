import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { loginAction } from '@/app/store/slices/user/authSlice';
import { getAuthToken, getUserDataFromCookies } from '@/lib/auth';
import { checkIsCurrentAndCleanupAuthCookies } from '@/utils/cookieUtils';

export const useAuthInitialization = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    // Check isCurrent cookie and cleanup auth cookies if needed
    checkIsCurrentAndCleanupAuthCookies();
    
    // Check if user is already authenticated via cookies
    const token = getAuthToken();
    const userSession = getUserDataFromCookies();
    if (token && userSession) {
      // Restore authentication state from cookies
      dispatch(loginAction(userSession));
    }
  }, [dispatch]);
};

