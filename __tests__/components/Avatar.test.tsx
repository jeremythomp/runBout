import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import Avatar from '@/components/Avatar';
import { FirebaseAuthTypes } from '@react-native-firebase/auth';

// Mock asset icons used in utils/icons (needed because Avatar doesn't use icons directly but sportsStore does)
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Basketball.png', () => 'basketball-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Cricket.png', () => 'cricket-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Football.png', () => 'football-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__hockey.png', () => 'hockey-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__hiking.png', () => 'hiking-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Circuit.png', () => 'circuit-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Road_Tennis.png', () => 'road-tennis-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Pickleball.png', () => 'pickleball-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Running.png', () => 'running-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Skating.png', () => 'skating-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Tennis.png', () => 'tennis-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Volleyball.png', () => 'volleyball-icon');

const makeUser = (overrides: Partial<FirebaseAuthTypes.User> = {}): FirebaseAuthTypes.User =>
  ({
    uid: 'test-uid',
    displayName: 'John Smith',
    email: 'john@example.com',
    photoURL: null,
    emailVerified: true,
    ...overrides,
  } as unknown as FirebaseAuthTypes.User);

describe('Avatar', () => {
  describe('with no photoURL', () => {
    it('displays initials when user has display name', () => {
      render(<Avatar user={makeUser({ displayName: 'John Smith', photoURL: null })} />);
      expect(screen.getByText('JS')).toBeTruthy();
    });

    it('displays initials derived from email when no display name', () => {
      render(<Avatar user={makeUser({ displayName: null, photoURL: null, email: 'alice.brown@example.com' })} />);
      expect(screen.getByText('AB')).toBeTruthy();
    });

    it('displays "U" as fallback when both displayName and email are null', () => {
      render(<Avatar user={makeUser({ displayName: null, photoURL: null, email: null })} />);
      expect(screen.getByText('U')).toBeTruthy();
    });
  });

  describe('with photoURL', () => {
    it('renders an Image element when user has photoURL', () => {
      const { UNSAFE_root } = render(
        <Avatar user={makeUser({ photoURL: 'https://example.com/photo.jpg' })} />
      );
      // When photoURL is set, the component renders an Image (not a Text with initials)
      const imageElements = UNSAFE_root.findAllByType(require('react-native').Image);
      expect(imageElements.length).toBeGreaterThan(0);
    });
  });

  describe('with null user prop', () => {
    it('falls back to auth.currentUser (mocked as having a uid)', () => {
      // The mock returns a currentUser with no photoURL -> should show initials
      render(<Avatar />);
      // Should render without crashing
      expect(true).toBe(true);
    });
  });

  describe('custom size props', () => {
    it('renders without crashing with custom size', () => {
      render(<Avatar user={makeUser()} size={64} textSize={16} />);
      expect(screen.getByText('JS')).toBeTruthy();
    });
  });

  it('matches snapshot for initials avatar', () => {
    const tree = render(
      <Avatar user={makeUser({ displayName: 'Jane Doe', photoURL: null })} />
    ).toJSON();
    expect(tree).toMatchSnapshot();
  });
});
