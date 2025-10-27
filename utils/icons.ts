// Centralized icon utility for the entire application
// This ensures consistent icon usage and makes maintenance easier

export const SPORTS_ICONS = {
  basketball: require("@/assets/images/icons/sports/Runbout_Icons__Basketball.png"),
  cricket: require("@/assets/images/icons/sports/Runbout_Icons__Cricket.png"),
  football: require("@/assets/images/icons/sports/Runbout_Icons__Football.png"),
  hockey: require("@/assets/images/icons/sports/Runbout_Icons__hockey.png"),
  hiking: require("@/assets/images/icons/sports/Runbout_Icons__hiking.png"),
  "circuit-training": require("@/assets/images/icons/sports/Runbout_Icons__Circuit.png"),
  "road-tennis": require("@/assets/images/icons/sports/Runbout_Icons__Road Tennis.png"),
  pickleball: require("@/assets/images/icons/sports/Runbout_Icons__Pickleball.png"),
  running: require("@/assets/images/icons/sports/Runbout_Icons__Running.png"),
  skating: require("@/assets/images/icons/sports/Runbout_Icons__Skating.png"),
  tennis: require("@/assets/images/icons/sports/Runbout_Icons__Tennis.png"),
  volleyball: require("@/assets/images/icons/sports/Runbout_Icons__Volleyball.png"),
} as const;

export const SPORTS_MARKER_ICONS = {
  basketball: require("@/assets/images/icons/sports/Markers/Runbout_Icons__Basketball_Marker.png"),
  cricket: require("@/assets/images/icons/sports/Markers/Runbout_Icons__Cricket_Marker.png"),
  football: require("@/assets/images/icons/sports/Markers/Runbout_Icons__Soccer_Marker.png"), // Note: Soccer marker for football
  hockey: require("@/assets/images/icons/sports/Markers/Runbout_Icons__hockey_Marker.png"),
  hiking: require("@/assets/images/icons/sports/Markers/Runbout_Icons__Hiking_Marker.png"),
  "circuit-training": require("@/assets/images/icons/sports/Markers/Runbout_Icons__Circuit_Marker.png"),
  "road-tennis": require("@/assets/images/icons/sports/Markers/Runbout_Icons__Road Tennis_Marker.png"),
  pickleball: require("@/assets/images/icons/sports/Markers/Runbout_Icons__Pickleball_Marker.png"),
  running: require("@/assets/images/icons/sports/Markers/Runbout_Icons__Running_Marker.png"),
  skating: require("@/assets/images/icons/sports/Markers/Runbout_Icons__Skating_Marker.png"),
  tennis: require("@/assets/images/icons/sports/Markers/Runbout_Icons__Tennis_Marker.png"),
  volleyball: require("@/assets/images/icons/sports/Markers/Runbout_Icons__Volleyball_Marker.png"),
} as const;

export const UI_ICONS = {
  // Navigation icons
  home: require("@/assets/images/icons/sports/Runbout_Icons__Home.png"),
  mapView: require("@/assets/images/icons/sports/Runbout_Icons__MapView.png"),
  create: require("@/assets/images/icons/sports/Runbout_Icons__Create .png"),
  events: require("@/assets/images/icons/sports/Runbout_Icons__Events.png"),
  settings: require("@/assets/images/icons/sports/Runbout_Icons__Settings.png"),
  
  // Action icons
  edit: require("@/assets/images/icons/sports/Runbout_Icons__Edit.png"),
  picture: require("@/assets/images/icons/sports/Runbout_Icons__Picture.png"),
  filters: require("@/assets/images/icons/sports/Runbout_Icons__filters.png"),
  notifications: require("@/assets/images/icons/sports/Runbout_Icons__Notifications.png"),
  currentLocation: require("@/assets/images/icons/sports/Runbout_Icons__MapView.png"),
  
  // Form icons
  eye: require("@/assets/images/icons/eye.png"),
} as const;

export const SOCIAL_ICONS = {
  google: require("@/assets/images/icons/Google_social.png"),
  facebook: require("@/assets/images/icons/facebook_social.png"),
} as const;

// Type definitions for better TypeScript support
export type SportId = keyof typeof SPORTS_ICONS;
export type SportMarkerId = keyof typeof SPORTS_MARKER_ICONS;
export type UiIconId = keyof typeof UI_ICONS;
export type SocialIconId = keyof typeof SOCIAL_ICONS;

// Helper functions for getting icons
export const getSportIcon = (sportId: SportId) => SPORTS_ICONS[sportId];
export const getSportMarkerIcon = (sportId: SportMarkerId) => SPORTS_MARKER_ICONS[sportId];
export const getUiIcon = (iconId: UiIconId) => UI_ICONS[iconId];
export const getSocialIcon = (iconId: SocialIconId) => SOCIAL_ICONS[iconId];

// Combined icon getter for any icon type
export const getIcon = (iconId: SportId | UiIconId | SocialIconId) => {
  if (iconId in SPORTS_ICONS) {
    return SPORTS_ICONS[iconId as SportId];
  }
  if (iconId in UI_ICONS) {
    return UI_ICONS[iconId as UiIconId];
  }
  if (iconId in SOCIAL_ICONS) {
    return SOCIAL_ICONS[iconId as SocialIconId];
  }
  throw new Error(`Icon not found: ${iconId}`);
};

// Export all icons as a single object for backward compatibility
export const ICONS = {
  ...SPORTS_ICONS,
  ...SPORTS_MARKER_ICONS,
  ...UI_ICONS,
  ...SOCIAL_ICONS,
} as const;
