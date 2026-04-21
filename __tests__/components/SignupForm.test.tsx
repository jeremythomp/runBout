import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react-native';
import SignupForm from '@/components/SignupForm';
import { getAuth } from '@react-native-firebase/auth';
import { mockCurrentUser } from '@/__mocks__/@react-native-firebase/auth';

// Mock terms modal to avoid rendering complex child
jest.mock('@/components/TermsAndConditionsModal', () => {
  const { View } = require('react-native');
  return ({ visible }: { visible: boolean }) =>
    visible ? <View testID="terms-modal" /> : null;
});

// Mock LocationPicker if it's imported
jest.mock('@/components/LocationPicker', () => {
  const { View } = require('react-native');
  return ({ testID }: { testID?: string }) => <View testID={testID ?? 'location-picker'} />;
});

// Mock Google sign-in
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    signIn: jest.fn(() => Promise.resolve({ data: { idToken: 'mock-token' } })),
    hasPlayServices: jest.fn(() => Promise.resolve(true)),
  },
  statusCodes: { SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED', IN_PROGRESS: 'IN_PROGRESS' },
}));

// Mock social icons
jest.mock('@/assets/images/icons/Google_social.png', () => 'google-social-icon');
jest.mock('@/assets/images/icons/facebook_social.png', () => 'facebook-social-icon');
jest.mock('@/assets/images/icons/eye.png', () => 'eye-icon');

describe('SignupForm', () => {
  it('renders without crashing', () => {
    render(<SignupForm />);
    expect(true).toBe(true);
  });

  it('renders the first name input field', () => {
    render(<SignupForm />);
    expect(screen.getByPlaceholderText('Enter first name')).toBeTruthy();
  });

  it('renders the last name input field', () => {
    render(<SignupForm />);
    expect(screen.getByPlaceholderText('Enter last name')).toBeTruthy();
  });

  it('renders email input field', () => {
    render(<SignupForm />);
    expect(screen.getByPlaceholderText('Enter email')).toBeTruthy();
  });

  it('renders password input field', () => {
    render(<SignupForm />);
    expect(screen.getByPlaceholderText('Enter password')).toBeTruthy();
  });

  it('renders confirm password input field', () => {
    render(<SignupForm />);
    expect(screen.getByPlaceholderText('Confirm password')).toBeTruthy();
  });

  it('renders "Sign Up" submit button', () => {
    render(<SignupForm />);
    expect(screen.getByText('Sign Up')).toBeTruthy();
  });

  it('renders "Sign in with Google" button', () => {
    render(<SignupForm />);
    expect(screen.getByText('Sign in with Google')).toBeTruthy();
  });

  it('shows validation error when submitting empty form', async () => {
    render(<SignupForm />);
    await act(async () => {
      fireEvent.press(screen.getByText('Sign Up'));
    });
    // After submission, at least one validation error should appear
    await waitFor(() => {
      const errorMessages = screen.queryAllByText(/required|invalid|must/i);
      expect(errorMessages.length).toBeGreaterThan(0);
    });
  });

  it('does not call Firebase when form is invalid', async () => {
    render(<SignupForm />);
    const mockAuth = getAuth();
    await act(async () => {
      fireEvent.press(screen.getByText('Sign Up'));
    });
    expect(mockAuth.createUserWithEmailAndPassword).not.toHaveBeenCalled();
  });

  it('matches snapshot', () => {
    const tree = render(<SignupForm />).toJSON();
    expect(tree).toMatchSnapshot();
  });
});
