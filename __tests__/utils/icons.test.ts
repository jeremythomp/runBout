import {
  getIcon,
  getSocialIcon,
  getSportIcon,
  getSportMarkerIcon,
  getUiIcon,
  ICONS,
  SOCIAL_ICONS,
  SPORTS_ICONS,
  SPORTS_MARKER_ICONS,
  UI_ICONS,
} from '@/utils/icons';

// Mock all require() calls for image assets so Jest doesn't try to load them
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Basketball.png', () => 'basketball-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Cricket.png', () => 'cricket-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Football.png', () => 'football-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__hockey.png', () => 'hockey-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__hiking.png', () => 'hiking-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Circuit.png', () => 'circuit-training-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Road_Tennis.png', () => 'road-tennis-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Pickleball.png', () => 'pickleball-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Running.png', () => 'running-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Skating.png', () => 'skating-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Tennis.png', () => 'tennis-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Volleyball.png', () => 'volleyball-icon');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__Basketball_Marker.png', () => 'basketball-marker');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__Cricket_Marker.png', () => 'cricket-marker');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__Soccer_Marker.png', () => 'football-marker');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__hockey_Marker.png', () => 'hockey-marker');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__Hiking_Marker.png', () => 'hiking-marker');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__Circuit_Marker.png', () => 'circuit-marker');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__Road_Tennis_Marker.png', () => 'road-tennis-marker');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__Pickleball_Marker.png', () => 'pickleball-marker');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__Running_Marker.png', () => 'running-marker');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__Skating_Marker.png', () => 'skating-marker');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__Tennis_Marker.png', () => 'tennis-marker');
jest.mock('@/assets/images/icons/sports/Markers/Runbout_Icons__Volleyball_Marker.png', () => 'volleyball-marker');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Home.png', () => 'home-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__MapView.png', () => 'mapview-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Create.png', () => 'create-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Events.png', () => 'events-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Settings.png', () => 'settings-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Edit.png', () => 'edit-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Picture.png', () => 'picture-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__filters.png', () => 'filters-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Notifications.png', () => 'notifications-icon');
jest.mock('@/assets/images/icons/eye.png', () => 'eye-icon');
jest.mock('@/assets/images/icons/Google_social.png', () => 'google-icon');
jest.mock('@/assets/images/icons/facebook_social.png', () => 'facebook-icon');

describe('SPORTS_ICONS', () => {
  it('contains all expected sport keys', () => {
    const expectedSports = [
      'basketball', 'cricket', 'football', 'hockey', 'hiking',
      'circuit-training', 'road-tennis', 'pickleball', 'running',
      'skating', 'tennis', 'volleyball',
    ];
    expectedSports.forEach((sport) => {
      expect(sport in SPORTS_ICONS).toBe(true);
    });
  });

  it('each sport icon value is truthy', () => {
    Object.values(SPORTS_ICONS).forEach((icon) => {
      expect(icon).toBeTruthy();
    });
  });
});

describe('SPORTS_MARKER_ICONS', () => {
  it('contains all expected sport marker keys', () => {
    const expectedSports = [
      'basketball', 'cricket', 'football', 'hockey', 'hiking',
      'circuit-training', 'road-tennis', 'pickleball', 'running',
      'skating', 'tennis', 'volleyball',
    ];
    expectedSports.forEach((sport) => {
      expect(sport in SPORTS_MARKER_ICONS).toBe(true);
    });
  });
});

describe('UI_ICONS', () => {
  it('contains all expected UI icon keys', () => {
    const expectedKeys = ['home', 'mapView', 'create', 'events', 'settings', 'edit', 'picture', 'filters', 'notifications', 'currentLocation', 'eye'];
    expectedKeys.forEach((key) => {
      expect(key in UI_ICONS).toBe(true);
    });
  });
});

describe('SOCIAL_ICONS', () => {
  it('contains google and facebook keys', () => {
    expect('google' in SOCIAL_ICONS).toBe(true);
    expect('facebook' in SOCIAL_ICONS).toBe(true);
  });
});

describe('getSportIcon', () => {
  it('returns the icon for a valid sport ID', () => {
    expect(getSportIcon('basketball')).toBeTruthy();
    expect(getSportIcon('tennis')).toBeTruthy();
    expect(getSportIcon('volleyball')).toBeTruthy();
  });
});

describe('getSportMarkerIcon', () => {
  it('returns the marker icon for a valid sport ID', () => {
    expect(getSportMarkerIcon('basketball')).toBeTruthy();
    expect(getSportMarkerIcon('running')).toBeTruthy();
  });
});

describe('getUiIcon', () => {
  it('returns the icon for a valid UI icon ID', () => {
    expect(getUiIcon('home')).toBeTruthy();
    expect(getUiIcon('create')).toBeTruthy();
    expect(getUiIcon('notifications')).toBeTruthy();
  });
});

describe('getSocialIcon', () => {
  it('returns the icon for a valid social icon ID', () => {
    expect(getSocialIcon('google')).toBeTruthy();
    expect(getSocialIcon('facebook')).toBeTruthy();
  });
});

describe('getIcon', () => {
  it('returns sport icon for valid sport ID', () => {
    expect(getIcon('basketball')).toBeTruthy();
  });

  it('returns UI icon for valid UI icon ID', () => {
    expect(getIcon('home')).toBeTruthy();
  });

  it('returns social icon for valid social ID', () => {
    expect(getIcon('google')).toBeTruthy();
  });

  it('throws an error for an unknown icon ID', () => {
    expect(() => getIcon('unknown-icon' as Parameters<typeof getIcon>[0])).toThrow('Icon not found: unknown-icon');
  });
});

describe('ICONS combined object', () => {
  it('contains all sport icons', () => {
    expect(ICONS.basketball).toBeTruthy();
    expect(ICONS.tennis).toBeTruthy();
  });

  it('contains all UI icons', () => {
    expect(ICONS.home).toBeTruthy();
    expect(ICONS.create).toBeTruthy();
  });

  it('contains social icons', () => {
    expect(ICONS.google).toBeTruthy();
  });
});
