# runBout Application Sitemap

## Overview
runBout is a React Native sports and fitness application that connects users through sporting events. The app follows a file-based routing structure with three main user flows: Authentication, Onboarding, and the Main Application experience.

## Application Flow Architecture

### 🏠 Root Level (`/`)
- **Purpose**: Entry point with authentication state management
- **Features**: Font loading, theme provider, Firebase auth state monitoring
- **Navigation Logic**: 
  - Unauthenticated users → Authentication Flow
  - Authenticated users without onboarding → Onboarding Flow  
  - Authenticated users with completed onboarding → Main App

---

## 🔐 Authentication Flow (`/(auth)`)

### Welcome/Landing Page (`/(auth)/`)
- **File**: `app/(auth)/index.tsx`
- **Purpose**: App introduction and entry point for new users
- **Features**: Welcome screen with app branding and navigation options
- **Actions**: Navigate to Login or Sign Up

### Login Page (`/(auth)/login`)
- **File**: `app/(auth)/login.tsx`
- **Purpose**: User authentication for returning users
- **Features**: Email/password login, social login options
- **Success Route**: Onboarding Flow (if incomplete) or Main App

### Sign Up Page (`/(auth)/signup`)
- **File**: `app/(auth)/signup.tsx`
- **Purpose**: New user registration
- **Features**: Account creation form, terms acceptance
- **Success Route**: Onboarding Flow

---

## 👋 Onboarding Flow (`/(onboarding)`)

### User Setup (`/(onboarding)/`)
- **File**: `app/(onboarding)/index.tsx`
- **Purpose**: New user profile setup and sport preferences
- **Features**: 
  - First name collection
  - Sport selection (multiple sports supported)
  - Profile completion
- **Success Route**: Main App Home tab

---

## 📱 Main Application (`/(app)`)

The main application uses a Stack Navigator containing bottom tabs and additional screens.

### 🏠 Bottom Tabs Navigation (`/(app)/(tabs)`)

#### Home Tab (`/(app)/(tabs)/(home)`)
- **File**: `app/(app)/(tabs)/(home)/index.tsx`
- **Purpose**: Main feed and dashboard
- **Features**: Event feed, user activity, quick navigation
- **Icon**: Home icon from assets

#### Map Tab (`/(app)/(tabs)/(map)`)
- **File**: `app/(app)/(tabs)/(map)/index.tsx`
- **Purpose**: Geographical view of events and locations
- **Features**: Interactive map with event markers, location services
- **Icon**: Map View icon from assets

#### Create Event Tab (`/(app)/(tabs)/create`)
- **File**: `app/(app)/(tabs)/create.tsx`
- **Purpose**: Event creation interface
- **Features**: Event form with location, time, sport type selection
- **Components**: Uses `CreateEventForm` component
- **Icon**: Create icon from assets

#### Events Tab (`/(app)/(tabs)/(events)`)
- **File**: `app/(app)/(tabs)/(events)/index.tsx`
- **Purpose**: Browse and manage events
- **Features**: Event listings, filtering, joining/leaving events
- **Icon**: Events icon from assets

#### Settings Tab (`/(app)/(tabs)/(settings)`)
- **File**: `app/(app)/(tabs)/(settings)/index.tsx`
- **Purpose**: App settings and user preferences
- **Features**: Account settings, app preferences, profile access
- **Icon**: Settings icon from assets

### 📑 Additional Stack Screens

#### User Profile (`/(app)/profile`)
- **File**: `app/(app)/profile.tsx`
- **Purpose**: Display user profile information
- **Features**: Profile viewing, stats, activity history
- **Access**: From settings tab or profile links

#### Edit Profile (`/(app)/profileEdit`)
- **File**: `app/(app)/profileEdit.tsx`
- **Purpose**: Profile editing interface
- **Features**: Update personal information, sport preferences, avatar
- **Access**: From profile screen

#### Notifications (`/(app)/notifications`)
- **File**: `app/(app)/notifications.tsx`
- **Purpose**: User notifications and alerts
- **Features**: Event invites, friend requests, system notifications
- **Access**: From settings tab or notification icons

---

## 🔧 Supporting Components

### Key Reusable Components
- `CreateEventForm`: Event creation form with validation
- `SignupForm`: User registration form
- `LocationPicker`: Interactive location selection
- `DateTimeRangePicker`: Event scheduling interface
- `SocialCard`: Social media integration
- `Avatar`: User profile pictures
- `Button`: Consistent button styling

### Services
- `UserService`: User management and authentication
- `FriendsService`: Social connections and friend management  
- `ImageUploadService`: Profile and event image handling

---

## 🚀 Navigation Patterns

### Authentication Flow
```
Landing → (Login/Signup) → Onboarding → Main App
```

### Main App Navigation
```
Bottom Tabs (Always Accessible):
├── Home (Default)
├── Map  
├── Create Event
├── Events
└── Settings

Stack Screens (Modal/Push):
├── Profile (from Settings)
├── Edit Profile (from Profile)
└── Notifications (from Settings/Icons)
```

### Deep Linking Structure
The app supports the following route patterns:
- `/(auth)` - Authentication screens
- `/(onboarding)` - New user setup
- `/(app)/(tabs)/(home)` - Main dashboard
- `/(app)/(tabs)/(map)` - Map view
- `/(app)/(tabs)/(events)` - Events listing
- `/(app)/(tabs)/(settings)` - Settings
- `/(app)/profile` - User profile
- `/(app)/notifications` - Notifications

---

## 📋 User Journey Summary

1. **First Time Users**: Landing → Sign Up → Onboarding → Home Tab
2. **Returning Users**: Landing → Login → Home Tab  
3. **Event Creation**: Any Tab → Create Tab → Form Completion
4. **Profile Management**: Settings Tab → Profile → Edit Profile
5. **Event Discovery**: Home Tab → Events Tab → Map Tab

This sitemap reflects the current application structure and can be updated as new features and screens are added. 