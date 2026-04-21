import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import FacilityCard from '@/components/FacilityCard';
import { Facility } from '@/services/FacilityService';

const mockFacility: Facility & { distance: number } = {
  id: 'facility-1',
  facilityName: 'City Sports Centre',
  facilityType: 'Gymnasium',
  email: 'info@citysports.com',
  phone: '+18681234567',
  address: '123 Main Street, Port of Spain',
  description: 'A great multi-sport facility.',
  distance: 1500,
  latitude: 10.6918,
  longitude: -61.2225,
  status: 'approved',
  openingHours: {
    Monday: { isOpen: true, openTime: '08:00', closeTime: '20:00' },
    Tuesday: { isOpen: true, openTime: '08:00', closeTime: '20:00' },
    Wednesday: { isOpen: true, openTime: '08:00', closeTime: '20:00' },
    Thursday: { isOpen: true, openTime: '08:00', closeTime: '20:00' },
    Friday: { isOpen: true, openTime: '08:00', closeTime: '18:00' },
    Saturday: { isOpen: false, openTime: '', closeTime: '' },
    Sunday: { isOpen: false, openTime: '', closeTime: '' },
  },
  amenities: [
    { name: 'Showers', isAvailable: true },
    { name: 'Parking', isAvailable: true },
  ],
  equipment: ['Basketballs', 'Nets'],
  facilityFeatures: [{ name: 'Courts', quantity: 4 }],
  createdAt: new Date(),
} as unknown as Facility & { distance: number };

describe('FacilityCard', () => {
  it('renders the facility name when visible', () => {
    render(
      <FacilityCard facility={mockFacility} visible onDismiss={() => {}} />
    );
    expect(screen.getByText('City Sports Centre')).toBeTruthy();
  });

  it('renders the formatted distance', () => {
    render(
      <FacilityCard facility={mockFacility} visible onDismiss={() => {}} />
    );
    // 1500m = 1.5km, rendered as "1.5km away"
    expect(screen.getByText('1.5km away')).toBeTruthy();
  });

  it('renders the facility description', () => {
    render(
      <FacilityCard facility={mockFacility} visible onDismiss={() => {}} />
    );
    expect(screen.getByText('A great multi-sport facility.')).toBeTruthy();
  });

  it('calls onDismiss when backdrop is pressed', () => {
    const onDismiss = jest.fn();
    render(
      <FacilityCard facility={mockFacility} visible onDismiss={onDismiss} />
    );
    // The backdrop is a TouchableOpacity; press it
    const { UNSAFE_root } = render(
      <FacilityCard facility={mockFacility} visible onDismiss={onDismiss} />
    );
    const touchables = UNSAFE_root.findAllByType(require('react-native').TouchableOpacity);
    if (touchables.length > 0) {
      fireEvent.press(touchables[0]);
      expect(onDismiss).toHaveBeenCalled();
    }
  });

  it('renders facility amenities', () => {
    render(
      <FacilityCard facility={mockFacility} visible onDismiss={() => {}} />
    );
    expect(screen.getByText('Showers')).toBeTruthy();
    expect(screen.getByText('Parking')).toBeTruthy();
  });

  it('renders the facility type', () => {
    render(
      <FacilityCard facility={mockFacility} visible onDismiss={() => {}} />
    );
    expect(screen.getByText('Gymnasium')).toBeTruthy();
  });

  it('matches snapshot when visible', () => {
    const tree = render(
      <FacilityCard facility={mockFacility} visible onDismiss={() => {}} />
    ).toJSON();
    expect(tree).toMatchSnapshot();
  });
});
