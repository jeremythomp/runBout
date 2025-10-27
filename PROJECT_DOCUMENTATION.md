# runBout - Complete Project Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Architecture](#architecture)
5. [Features](#features)
6. [Installation & Setup](#installation--setup)
7. [Development](#development)
8. [Firebase Configuration](#firebase-configuration)
9. [Data Models](#data-models)
10. [API & Services](#api--services)
11. [State Management](#state-management)
12. [Routing & Navigation](#routing--navigation)
13. [Components](#components)
14. [Styling](#styling)
15. [Security](#security)
16. [Build & Deployment](#build--deployment)
17. [Testing](#testing)
18. [Future Enhancements](#future-enhancements)

---

## Project Overview

**runBout** is a cross-platform mobile application (iOS, Android, Web) that connects people through sports and fitness activities. Users can discover, create, and join local sporting events, build communities around their favorite sports, and find like-minded fitness enthusiasts in their area.

### Core Purpose
- Connect users through shared sports interests
- Enable easy event creation and discovery
- Foster local sports communities
- Provide location-based event searching

### Target Platforms
- iOS (via Expo & React Native)
- Android (via Expo & React Native)
- Web (Progressive Web App)

### Version
- **Current Version**: 1.0.0
- **Bundle Identifier**: `com.runbout.firebase`
- **EAS Project ID**: `c62965a3-e6a7-4a63-93e3-912164341bde`

---

## Technology Stack

### Frontend Framework
- **React**: 19.0.0
- **React Native**: 0.79.5
- **Expo SDK**: 53.0.22
- **TypeScript**: 5.8.3

### Navigation
- **Expo Router**: 5.1.6 (File-based routing)
- **React Navigation**: 7.1.6
- **React Navigation Bottom Tabs**: 7.3.10

### Backend & Database
- **Firebase**: 12.1.0 (Web SDK)
- **React Native Firebase**: 22.1.0
  - Authentication
  - Firestore (Database)
  - Cloud Storage
- **Firebase Admin**: 13.4.0

### State Management
- **Zustand**: 5.0.7 (Lightweight state management)

### Form Handling & Validation
- **React Hook Form**: 7.57.0
- **Zod**: 3.25.63 (Schema validation)
- **@hookform/resolvers**: 5.1.1

### UI & Styling
- **NativeWind**: 4.1.23 (TailwindCSS for React Native)
- **TailwindCSS**: 3.4.17
- **Expo Linear Gradient**: 14.1.5
- **Expo Blur**: 14.1.5

### Maps & Location
- **React Native Maps**: 1.20.1
- **Expo Location**: 18.1.6

### Image Handling
- **Expo Image**: 2.4.0
- **Expo Image Picker**: 16.1.4

### Authentication
- **Google Sign-In**: @react-native-google-signin/google-signin 14.0.1
- **Expo Web Browser**: 14.2.0
- **Expo Auth Session**: Built-in

### Additional Libraries
- **Expo Haptics**: 14.1.4 (Touch feedback)
- **Expo Checkbox**: 4.1.4
- **React Native Gesture Handler**: 2.24.0
- **React Native Reanimated**: 3.17.4
- **React Native Safe Area Context**: 5.4.0
- **@react-native-community/datetimepicker**: 8.4.1

### Development Tools
- **ESLint**: 9.25.0
- **Babel**: 7.25.2
- **Metro Bundler**: Built-in with Expo

---

## Project Structure

```
runBout/
├── app/                          # File-based routing (Expo Router)
│   ├── _layout.tsx              # Root layout with auth & theme setup
│   ├── (auth)/                  # Authentication flow
│   │   ├── _layout.tsx
│   │   ├── index.tsx           # Landing/welcome page
│   │   ├── login.tsx
│   │   ├── signup.tsx
│   │   ├── signupChoice.tsx
│   │   └── signupFacility.tsx
│   ├── (onboarding)/           # New user onboarding
│   │   ├── _layout.tsx
│   │   └── index.tsx
│   └── (app)/                  # Main application
│       ├── _layout.tsx
│       ├── (tabs)/             # Bottom tab navigation
│       │   ├── (home)/
│       │   ├── (map)/
│       │   ├── (events)/
│       │   ├── (settings)/
│       │   └── create.tsx
│       ├── profile.tsx
│       ├── profileEdit.tsx
│       ├── notifications.tsx
│       └── eventCreated.tsx
│
├── components/                  # Reusable UI components
│   ├── AddFriendModal.tsx
│   ├── Avatar.tsx
│   ├── Button.tsx
│   ├── CreateEventForm.tsx
│   ├── DateTimeRangePicker.tsx
│   ├── EventCardLong.tsx
│   ├── EventCardMain.tsx
│   ├── EventCardSm.tsx
│   ├── EventDetailsCard.tsx
│   ├── EventDetailsModal.tsx
│   ├── Header.tsx
│   ├── LocationPicker.tsx
│   ├── MapViewComponent.tsx
│   ├── SignupForm.tsx
│   ├── SignupFormFacility.tsx
│   ├── SocialCard.tsx
│   └── SportsFilterOverlay.tsx
│
├── services/                    # Business logic & API calls
│   ├── EventService.ts         # Event CRUD operations
│   ├── FriendsService.ts       # Friend management
│   ├── ImageUploadService.ts   # Image upload to Firebase Storage
│   └── UserService.ts          # User profile management
│
├── stores/                      # Zustand state management
│   ├── eventStore.ts           # Event state & actions
│   ├── sportsStore.ts          # Sports data & user interests
│   └── userStore.ts            # User data & search
│
├── schemas/                     # Zod validation schemas
│   ├── auth.ts                 # Login/signup schemas
│   ├── event.ts                # Event creation schemas
│   └── index.ts                # Schema exports
│
├── utils/                       # Utility functions
│   ├── icons.ts                # Icon mappings & helpers
│   └── userHelpers.ts          # User-related utilities
│
├── hooks/                       # Custom React hooks
│   ├── useNotifications.ts
│   └── useUserWelcome.ts
│
├── assets/                      # Static assets
│   ├── fonts/                  # Inter font family
│   └── images/                 # App icons, sports icons, backgrounds
│       └── icons/
│           └── sports/         # Sport-specific icons
│               └── Markers/    # Map marker icons
│
├── android/                     # Android native code
│   └── app/
│       ├── build.gradle
│       └── google-services.json
│
├── ios/                         # iOS native code
│   ├── Podfile
│   └── runBout/
│       └── GoogleService-Info.plist
│
├── firebase.json               # Firebase configuration
├── firestore.rules             # Firestore security rules
├── firestore.indexes.json      # Firestore indexes
├── storage.rules               # Storage security rules
├── app.json                    # Expo configuration
├── eas.json                    # EAS Build configuration
├── package.json                # Dependencies
├── tsconfig.json               # TypeScript configuration
├── tailwind.config.js          # TailwindCSS configuration
├── babel.config.js             # Babel configuration
└── metro.config.js             # Metro bundler configuration
```

---

## Architecture

### Design Pattern
**Feature-Based Architecture** with clear separation of concerns:

1. **Presentation Layer** (`app/` + `components/`)
   - UI components and screens
   - Route-based organization via Expo Router
   - Presentational components (stateless)

2. **Business Logic Layer** (`services/`)
   - API calls to Firebase
   - Data transformation
   - Business rules enforcement

3. **State Management Layer** (`stores/`)
   - Global state with Zustand
   - Caching strategies
   - Async operations

4. **Data Layer** (Firebase Cloud Services)
   - Firestore (NoSQL database)
   - Firebase Authentication
   - Cloud Storage

### Key Architectural Decisions

#### 1. File-Based Routing (Expo Router)
- Automatic route generation from file structure
- Type-safe navigation with TypeScript
- Nested layouts for shared UI patterns
- Route groups for organization: `(auth)`, `(app)`, `(tabs)`

#### 2. Zustand for State Management
- Lightweight alternative to Redux
- Simple API with hooks
- Built-in TypeScript support
- No boilerplate code required

#### 3. Firebase Backend
- Serverless architecture
- Real-time updates via Firestore
- Scalable authentication
- Cloud storage for media files

#### 4. Schema-First Validation
- Zod schemas for runtime validation
- Type inference from schemas
- Form validation with React Hook Form
- API data validation

---

## Features

### 1. Authentication & User Management
- **Email/Password Authentication**
- **Google Sign-In**
- **User Profiles**
  - Profile pictures
  - Sports interests
  - Personal information
- **Friend System**
  - Add/remove friends
  - Search users globally
  - View friend profiles

### 2. Event Management
- **Create Events**
  - Event name, description
  - Sport type selection
  - Date/time range picker
  - Location selection (map-based)
  - Max participants
  - Public/Private visibility
- **Browse Events**
  - View all public events
  - Filter by sport type
  - See event details
  - Join/leave events
- **My Events**
  - Created events
  - Joined events
  - Event management

### 3. Map & Location Features
- **Interactive Map View**
  - Event markers by sport type
  - Custom sport-specific markers
  - Location-based discovery
- **Location Services**
  - Current location detection
  - Address search
  - Coordinate-based location selection

### 4. Sports & Interests
**Supported Sports:**
- Basketball
- Cricket
- Football (Soccer)
- Hockey
- Hiking
- Circuit Training
- Road Tennis
- Pickleball
- Running
- Skating
- Tennis
- Volleyball

### 5. Social Features
- **Friends List**
- **User Search**
  - Search by name or email
  - Filter existing friends
- **Profile Management**
  - Edit profile information
  - Update sports interests
  - Change profile picture

### 6. Notifications
- Event invitations
- Friend requests
- Event updates
- System notifications

---

## Installation & Setup

### Prerequisites
```bash
# Node.js (v18 or higher)
node --version

# npm or yarn
npm --version

# Expo CLI
npm install -g expo-cli

# iOS (macOS only)
xcode-select --install

# Android
# Install Android Studio and Android SDK
```

### Installation Steps

1. **Clone the Repository**
```bash
git clone https://github.com/your-username/runBout.git
cd runBout
```

2. **Install Dependencies**
```bash
npm install
```

3. **Configure Firebase**
   - Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
   - Enable Authentication (Email/Password, Google)
   - Create Firestore database
   - Enable Cloud Storage
   - Download configuration files:
     - `google-services.json` → `android/app/`
     - `GoogleService-Info.plist` → `ios/`

4. **iOS Setup** (macOS only)
```bash
cd ios
pod install
cd ..
```

5. **Start Development Server**
```bash
npm start
```

6. **Run on Platform**
```bash
# iOS
npm run ios

# Android
npm run android

# Web
npm run web
```

### Environment Variables
Create a `.env` file in the root directory:
```env
# Firebase Configuration (if needed for web)
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

---

## Development

### Available Scripts

```bash
# Start Expo development server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator/device
npm run android

# Run in web browser
npm run web

# Run ESLint
npm run lint

# Reset project to blank state
npm run reset-project
```

### Development Workflow

1. **Branch Strategy**
   - `main` - Production-ready code
   - `develop` - Development branch
   - `feature/*` - Feature branches
   - `bugfix/*` - Bug fix branches

2. **Code Style Guidelines**
   - Use TypeScript strict mode
   - Follow ESLint rules (Expo config)
   - Use absolute imports with `@/` alias
   - PascalCase for components/files
   - camelCase for functions/variables
   - Explicit return types for functions

3. **Component Structure**
```typescript
// components/ExampleComponent.tsx
import React from 'react';
import { View, Text } from 'react-native';

interface ExampleComponentProps {
  title: string;
  onPress?: () => void;
}

export const ExampleComponent: React.FC<ExampleComponentProps> = ({ 
  title, 
  onPress 
}) => {
  return (
    <View>
      <Text>{title}</Text>
    </View>
  );
};
```

4. **Styling Approach**
   - Use NativeWind (TailwindCSS) for styling
   - Create reusable style utilities
   - Follow mobile-first design principles

---

## Firebase Configuration

### Firestore Database Structure

```
firestore/
├── users/
│   └── {userId}/
│       ├── email: string
│       ├── firstName: string
│       ├── lastName: string
│       ├── displayName: string
│       ├── profilePicture: string (URL)
│       ├── selectedSports: string[]
│       ├── friends: string[] (userIds)
│       ├── onboardingCompleted: boolean
│       ├── createdAt: timestamp
│       └── updatedAt: timestamp
│
└── events/
    └── {eventId}/
        ├── name: string
        ├── type: string (sport type)
        ├── description: string
        ├── location: object
        │   ├── coordinates: [lat, lng]
        │   ├── name: string
        │   └── address: string
        ├── startsAt: timestamp
        ├── endsAt: timestamp
        ├── maxParticipants: number
        ├── participants: string[] (userIds)
        ├── visibility: "Public" | "Private"
        ├── createdByUserId: string
        ├── createdAt: timestamp
        └── updatedAt: timestamp
```

### Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow read/write access to authenticated users
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### Storage Structure

```
storage/
├── profile-pictures/
│   └── {userId}_{timestamp}.jpg
└── event-images/
    └── {eventId}_{timestamp}.jpg
```

### Storage Security Rules

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### Authentication Methods
- Email/Password
- Google OAuth 2.0

### Firebase Indexes
Defined in `firestore.indexes.json`:
- Events by visibility + createdAt
- Events by type + startsAt
- User friends array queries

---

## Data Models

### User Interface
```typescript
interface User {
  id: string;
  displayName: string;
  initials: string;
  email: string;
  firstName?: string;
  lastName?: string;
  profilePicture?: string;
  selectedSports?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}
```

### Event Interface
```typescript
interface Event {
  id: string;
  name: string;
  type: string; // Sport type
  location: EventLocation;
  startsAt: Date;
  endsAt: Date;
  description?: string;
  maxParticipants: number;
  visibility: "Public" | "Private";
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
  currentParticipants?: number;
  participants?: string[];
}

interface EventLocation {
  coordinates: [number, number]; // [latitude, longitude]
  name: string;
  address?: string;
}
```

### Sport Interface
```typescript
interface Sport {
  id: SportId;
  name: string;
  icon: any; // React Native image require() result
}

type SportId = 
  | "basketball" 
  | "cricket" 
  | "football" 
  | "hockey" 
  | "hiking"
  | "circuit-training" 
  | "road-tennis" 
  | "pickleball" 
  | "running"
  | "skating" 
  | "tennis" 
  | "volleyball";
```

### Friend Interface
```typescript
interface Friend {
  id: string;
  displayName: string;
  initials: string;
  email: string;
  firstName?: string;
  lastName?: string;
}
```

---

## API & Services

### EventService
**Location**: `services/EventService.ts`

```typescript
// Get all public events
getPublicEvents(): Promise<Event[]>

// Get events created by current user
getUserEvents(): Promise<Event[]>

// Get events user has joined
getUserJoinedEvents(): Promise<Event[]>

// Get all user events (created + joined)
getAllUserEvents(): Promise<Event[]>

// Get events filtered by sports
getCommunityEventsBySports(userSports: string[]): Promise<Event[]>

// Get single event by ID
getEventById(eventId: string): Promise<Event | null>

// Create new event
createEvent(eventData: CreateEventFormData): Promise<string>
```

### UserService
**Location**: `services/UserService.ts`

```typescript
// Get user's selected sports
getUserSports(): Promise<string[]>

// Update user's sports interests
updateUserSports(selectedSports: string[]): Promise<void>

// Update user interests (alias)
updateUserInterests(interests: string[]): Promise<void>

// Complete onboarding
completeOnboarding(selectedSports: string[]): Promise<void>
```

### FriendsService
**Location**: `services/FriendsService.ts`

```typescript
// Get user's friends list
getFriends(): Promise<Friend[]>

// Add a friend
addFriend(friendUserId: string): Promise<void>

// Remove a friend
removeFriend(friendUserId: string): Promise<void>

// Search users by email
searchUsersByEmail(email: string): Promise<Friend[]>

// Search users (deprecated - use userStore instead)
searchUsers(searchTerm: string): Promise<Friend[]>
```

### ImageUploadService
**Location**: `services/ImageUploadService.ts`

```typescript
// Request media library permissions
requestPermissions(): Promise<boolean>

// Pick image from gallery
pickImage(): Promise<ImagePickerResult | null>

// Upload image to Firebase Storage
uploadImage(uri: string, path: string): Promise<string>

// Upload profile picture
uploadProfilePicture(uri: string): Promise<string>
```

---

## State Management

### Zustand Stores

#### 1. Event Store
**Location**: `stores/eventStore.ts`

**State:**
```typescript
{
  userCreatedEvents: Event[];
  userJoinedEvents: Event[];
  communityEvents: Event[];
  lastCreatedEvent: Event | null;
  isLoadingUserCreatedEvents: boolean;
  isLoadingUserJoinedEvents: boolean;
  isLoadingCommunityEvents: boolean;
  isCreatingEvent: boolean;
  // Error states...
}
```

**Actions:**
```typescript
loadUserCreatedEvents(forceRefresh?: boolean): Promise<void>
loadUserJoinedEvents(forceRefresh?: boolean): Promise<void>
loadCommunityEvents(forceRefresh?: boolean): Promise<void>
loadAllUserEvents(forceRefresh?: boolean): Promise<void>
loadAllEvents(forceRefresh?: boolean): Promise<void>
createEvent(eventData: CreateEventFormData): Promise<string>
```

**Hooks:**
```typescript
useUserCreatedEvents()
useUserJoinedEvents()
useCommunityEvents()
useCreateEvent()
useLoadUserCreatedEvents()
// ... more hooks
```

#### 2. Sports Store
**Location**: `stores/sportsStore.ts`

**State:**
```typescript
{
  allSports: Sport[];
  userSportsInterests: string[];
  isLoading: boolean;
  isUpdating: boolean;
  error: string | null;
}
```

**Actions:**
```typescript
initializeSports(): void
loadUserSportsInterests(): Promise<void>
updateUserSportsInterests(sportIds: string[]): Promise<void>
toggleSportInterest(sportId: string): Promise<void>
```

**Hooks:**
```typescript
useAllSports()
useUserSportsInterests()
useUpdateUserSportsInterests()
useToggleSportInterest()
```

#### 3. User Store
**Location**: `stores/userStore.ts`

**State:**
```typescript
{
  allUsers: User[];
  currentUser: User | null;
  searchResults: User[];
  isLoadingAllUsers: boolean;
  isLoadingCurrentUser: boolean;
  isSearching: boolean;
  // Error states...
}
```

**Actions:**
```typescript
loadAllUsers(forceRefresh?: boolean): Promise<void>
loadCurrentUser(forceRefresh?: boolean): Promise<void>
updateCurrentUserSports(selectedSports: string[]): Promise<void>
searchUsers(searchTerm: string): Promise<void>
clearSearchResults(): void
```

**Hooks:**
```typescript
useAllUsers()
useSearchResults()
useSearchUsers()
useLoadCurrentUser()
```

### Caching Strategy
- **Event Store**: 5-minute cache duration
- **User Store**: 10-minute cache duration
- Force refresh option available
- Automatic cache invalidation on data mutations

---

## Routing & Navigation

### Route Structure

```
/(auth)/                    # Authentication flow
├── index                  # Landing page
├── login                  # Login screen
├── signup                 # Individual signup
├── signupChoice          # Choose account type
└── signupFacility        # Facility signup

/(onboarding)/             # Onboarding flow
└── index                  # Sport selection

/(app)/                    # Main app (requires auth)
├── (tabs)/               # Bottom tab navigation
│   ├── (home)/
│   │   └── index         # Home feed
│   ├── (map)/
│   │   └── index         # Map view
│   ├── create            # Create event
│   ├── (events)/
│   │   └── index         # Events list
│   └── (settings)/
│       └── index         # Settings
├── profile               # User profile
├── profileEdit          # Edit profile
├── notifications        # Notifications
└── eventCreated         # Event success screen
```

### Navigation Flow

```
App Start
    ↓
Root Layout (_layout.tsx)
    ↓
Check Auth State
    ↓
├─→ Not Authenticated → /(auth)/
│   ├── Landing → Login/Signup
│   └── Success → Check Onboarding
│
└─→ Authenticated
    ↓
    Check Onboarding Status
    ↓
    ├─→ Not Complete → /(onboarding)/
    │   └── Complete → /(app)/(tabs)/(home)/
    │
    └─→ Complete → /(app)/(tabs)/(home)/
```

### Navigation Utilities

```typescript
import { router } from 'expo-router';

// Navigate to screen
router.push('/(app)/profile');

// Replace current screen
router.replace('/(auth)/login');

// Go back
router.back();

// Navigate with params
router.push({
  pathname: '/event/[id]',
  params: { id: '123' }
});
```

---

## Components

### Core Components

#### 1. Button
**File**: `components/Button.tsx`
- Reusable button with variants
- Loading states
- Icon support

#### 2. Avatar
**File**: `components/Avatar.tsx`
- User profile pictures
- Initials fallback
- Size variants

#### 3. Header
**File**: `components/Header.tsx`
- Navigation header
- Title customization
- Back button support

### Form Components

#### 1. SignupForm
**File**: `components/SignupForm.tsx`
- Individual user signup
- Form validation with Zod
- Error handling

#### 2. SignupFormFacility
**File**: `components/SignupFormFacility.tsx`
- Facility/organization signup
- Business information fields
- Registration validation

#### 3. CreateEventForm
**File**: `components/CreateEventForm.tsx`
- Event creation interface
- Location picker integration
- Date/time range selection
- Sport type selector

#### 4. DateTimeRangePicker
**File**: `components/DateTimeRangePicker.tsx`
- Start/end date selection
- Time picker
- Validation

#### 5. LocationPicker
**File**: `components/LocationPicker.tsx`
- Map-based location selection
- Address search
- Coordinate display

### Event Components

#### 1. EventCardMain
**File**: `components/EventCardMain.tsx`
- Featured event display
- Large format card
- Action buttons

#### 2. EventCardSm
**File**: `components/EventCardSm.tsx`
- Compact event card
- List view format
- Quick info display

#### 3. EventCardLong
**File**: `components/EventCardLong.tsx`
- Detailed event card
- Full event information
- Participant list

#### 4. EventDetailsCard
**File**: `components/EventDetailsCard.tsx`
- Complete event details
- Organizer information
- Join/leave actions

#### 5. EventDetailsModal
**File**: `components/EventDetailsModal.tsx`
- Modal overlay for event details
- Full-screen event view
- Close/dismiss functionality

### Social Components

#### 1. SocialCard
**File**: `components/SocialCard.tsx`
- Social media sign-in buttons
- Google/Facebook integration
- Icon + text layout

#### 2. AddFriendModal
**File**: `components/AddFriendModal.tsx`
- Friend search interface
- User search results
- Add friend action

### Map Components

#### 1. MapViewComponent
**File**: `components/MapViewComponent.tsx`
- React Native Maps integration
- Custom markers
- Event location display
- User location tracking

#### 2. SportsFilterOverlay
**File**: `components/SportsFilterOverlay.tsx`
- Filter events by sport
- Multi-select sports
- Apply/clear filters

---

## Styling

### TailwindCSS with NativeWind

**Configuration**: `tailwind.config.js`

```javascript
module.exports = {
  content: [
    "./index.tsx",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}"
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
```

### Usage Example

```typescript
import { View, Text } from 'react-native';

export const Example = () => {
  return (
    <View className="flex-1 bg-white p-4">
      <Text className="text-2xl font-bold text-gray-900">
        Hello World
      </Text>
    </View>
  );
};
```

### Font System

**Available Fonts:**
- Inter Regular
- Inter Medium
- Inter SemiBold
- Inter Bold

**Usage:**
```typescript
<Text style={{ fontFamily: 'Inter-Bold' }}>Bold Text</Text>
```

Or with TailwindCSS:
```typescript
<Text className="font-bold">Bold Text</Text>
```

### Color Scheme
- Theme-aware components
- Dark/light mode support
- System preference detection

### Responsive Design
- Mobile-first approach
- Flexible layouts with Flexbox
- SafeAreaView for notch handling
- Platform-specific styling when needed

---

## Security

### Authentication
- Firebase Authentication
- Secure token management
- Session persistence
- Auto-logout on token expiration

### Firestore Security Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read all authenticated user data
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Events can be read by all authenticated users
    match /events/{eventId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && 
        resource.data.createdByUserId == request.auth.uid;
    }
  }
}
```

### Storage Security Rules
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Profile pictures
    match /profile-pictures/{userId}_{timestamp} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        request.auth.uid == userId;
    }
    
    // Event images
    match /event-images/{eventId}_{timestamp} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
  }
}
```

### Data Validation
- Zod schemas for runtime validation
- TypeScript for compile-time safety
- Form validation on client side
- Server-side validation via Firebase rules

### Best Practices
1. Never store sensitive data in AsyncStorage
2. Use HTTPS for all API calls (enforced by Firebase)
3. Validate all user inputs
4. Sanitize data before display
5. Use Firebase Security Rules as server-side validation
6. Regular security audits
7. Keep dependencies updated

---

## Build & Deployment

### EAS Build Configuration
**File**: `eas.json`

```json
{
  "cli": {
    "version": ">= 16.4.0",
    "appVersionSource": "remote"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

### Build Commands

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo account
eas login

# Configure project
eas build:configure

# Build for iOS (development)
eas build --platform ios --profile development

# Build for Android (development)
eas build --platform android --profile development

# Build for production
eas build --platform all --profile production

# Submit to App Store
eas submit --platform ios

# Submit to Google Play
eas submit --platform android
```

### Pre-Build Checklist

1. **Version Numbers**
   - Update version in `app.json`
   - Update build numbers

2. **Environment Variables**
   - Configure production Firebase project
   - Update API keys if needed

3. **Assets**
   - App icon (1024x1024)
   - Splash screen
   - Adaptive icon (Android)

4. **Configuration**
   - Bundle identifiers
   - Permissions
   - Capabilities

5. **Testing**
   - Run on real devices
   - Test authentication flows
   - Verify Firebase integration
   - Check map functionality

### Deployment Steps

#### iOS Deployment
1. Build with EAS: `eas build --platform ios --profile production`
2. Download IPA from EAS
3. Upload to App Store Connect
4. Submit for review

#### Android Deployment
1. Build with EAS: `eas build --platform android --profile production`
2. Download AAB from EAS
3. Upload to Google Play Console
4. Submit for review

#### Web Deployment
1. Build web version: `expo export:web`
2. Deploy to hosting service (Firebase Hosting, Vercel, Netlify)

```bash
# Firebase Hosting deployment
npm install -g firebase-tools
firebase login
firebase init hosting
firebase deploy
```

---

## Testing

### Manual Testing Checklist

#### Authentication Flow
- [ ] Email/password signup
- [ ] Email/password login
- [ ] Google Sign-In
- [ ] Logout
- [ ] Password reset (if implemented)
- [ ] Session persistence

#### Onboarding
- [ ] Sport selection
- [ ] Profile setup
- [ ] Skip functionality
- [ ] Navigation to home

#### Event Management
- [ ] Create public event
- [ ] Create private event
- [ ] View event details
- [ ] Join event
- [ ] Leave event
- [ ] Edit own event
- [ ] Delete own event

#### Map & Location
- [ ] View events on map
- [ ] Filter by sport type
- [ ] Select location for new event
- [ ] Current location detection
- [ ] Marker interactions

#### Social Features
- [ ] Search users
- [ ] Add friend
- [ ] Remove friend
- [ ] View friend profile
- [ ] View own profile
- [ ] Edit profile

#### Performance
- [ ] App launch time
- [ ] Navigation smoothness
- [ ] List scrolling
- [ ] Image loading
- [ ] Map performance

### Testing Tools

```bash
# Run linter
npm run lint

# TypeScript type checking
npx tsc --noEmit

# Test on iOS simulator
npm run ios

# Test on Android emulator
npm run android
```

### Future Testing Enhancements
- Unit tests with Jest
- Integration tests with React Native Testing Library
- E2E tests with Detox
- Continuous Integration with GitHub Actions
- Automated deployment on successful tests

---

## Future Enhancements

### Planned Features

#### 1. Enhanced Social Features
- [ ] Friend requests system (accept/decline)
- [ ] Direct messaging
- [ ] Group chats for events
- [ ] User ratings/reviews
- [ ] Social feed with activity updates

#### 2. Advanced Event Features
- [ ] Recurring events
- [ ] Event categories/tags
- [ ] Event photos/gallery
- [ ] Check-in system
- [ ] Weather integration
- [ ] Event reminders
- [ ] Calendar integration
- [ ] Event sharing to social media

#### 3. Gamification
- [ ] Achievement system
- [ ] Leaderboards
- [ ] Points/rewards
- [ ] Badges for participation
- [ ] Streaks tracking
- [ ] Challenge events

#### 4. Discovery & Recommendations
- [ ] AI-powered event recommendations
- [ ] Trending events
- [ ] Popular sports in area
- [ ] Similar users suggestions
- [ ] Event discovery feed

#### 5. Analytics & Insights
- [ ] Personal activity dashboard
- [ ] Sports participation stats
- [ ] Distance traveled
- [ ] Events attended
- [ ] Friends made
- [ ] Time spent active

#### 6. Payment Integration
- [ ] Paid events support
- [ ] Facility bookings
- [ ] Equipment rentals
- [ ] Subscription model
- [ ] In-app purchases

#### 7. Facility Features
- [ ] Facility profiles
- [ ] Court/field management
- [ ] Booking system
- [ ] Pricing management
- [ ] Reviews & ratings

#### 8. Advanced Search & Filters
- [ ] Advanced filter options
- [ ] Search by distance radius
- [ ] Search by date range
- [ ] Search by skill level
- [ ] Save search preferences

#### 9. Notifications Enhancement
- [ ] Push notifications
- [ ] Email notifications
- [ ] SMS notifications
- [ ] Notification preferences
- [ ] In-app notification center

#### 10. Accessibility
- [ ] Screen reader support
- [ ] High contrast mode
- [ ] Font size options
- [ ] Voice commands
- [ ] Localization (i18n)

### Technical Improvements

#### 1. Performance Optimization
- [ ] Image optimization & lazy loading
- [ ] Code splitting
- [ ] Bundle size reduction
- [ ] Offline mode support
- [ ] Background sync

#### 2. Testing
- [ ] Unit test coverage
- [ ] Integration tests
- [ ] E2E tests
- [ ] Visual regression tests
- [ ] Performance testing

#### 3. DevOps
- [ ] CI/CD pipeline
- [ ] Automated testing
- [ ] Automated deployment
- [ ] Error tracking (Sentry)
- [ ] Analytics (Firebase Analytics)

#### 4. Code Quality
- [ ] Code documentation
- [ ] API documentation
- [ ] Component Storybook
- [ ] Design system
- [ ] Accessibility audit

#### 5. Security Enhancements
- [ ] Two-factor authentication
- [ ] Biometric authentication
- [ ] End-to-end encryption for messages
- [ ] Rate limiting
- [ ] Advanced security rules

---

## Troubleshooting

### Common Issues

#### 1. Build Errors

**Issue**: Metro bundler errors
```bash
# Clear cache
npx expo start -c
# or
npm start -- --reset-cache
```

**Issue**: iOS pod install fails
```bash
cd ios
pod deintegrate
pod install
cd ..
```

**Issue**: Android build fails
```bash
cd android
./gradlew clean
cd ..
```

#### 2. Firebase Issues

**Issue**: Authentication not working
- Check `google-services.json` and `GoogleService-Info.plist` are in correct locations
- Verify Firebase project configuration
- Check SHA fingerprints for Android

**Issue**: Firestore permission denied
- Review security rules
- Ensure user is authenticated
- Check user has required permissions

#### 3. Development Issues

**Issue**: Hot reload not working
- Restart development server
- Clear cache: `npx expo start -c`

**Issue**: TypeScript errors
```bash
# Rebuild TypeScript
npx tsc --noEmit
```

**Issue**: Dependencies issues
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

### Debug Mode

```bash
# Enable debug mode
npx expo start --dev-client

# View logs
npx expo start --android --dev-client
npx expo start --ios --dev-client
```

---

## Contributing

### Guidelines

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Commit your changes**
   ```bash
   git commit -m 'Add amazing feature'
   ```
4. **Push to the branch**
   ```bash
   git push origin feature/amazing-feature
   ```
5. **Open a Pull Request**

### Code Review Process
- All PRs require review
- Follow code style guidelines
- Include tests if applicable
- Update documentation
- Keep commits atomic and descriptive

---

## License

**Copyright © 2025 runBout**

All rights reserved. This project is proprietary and confidential.

---

## Contact & Support

### Developer Contact
- **GitHub**: [Project Repository](https://github.com/your-username/runBout)
- **Email**: support@runbout.com

### Resources
- [Expo Documentation](https://docs.expo.dev/)
- [React Native Documentation](https://reactnative.dev/)
- [Firebase Documentation](https://firebase.google.com/docs)
- [React Navigation](https://reactnavigation.org/)

---

## Acknowledgments

- **Expo Team** - For the amazing development platform
- **Firebase Team** - For backend services
- **React Native Community** - For libraries and support
- **Contributors** - For making this project better

---

**Last Updated**: January 2025  
**Document Version**: 1.0.0  
**Project Version**: 1.0.0

