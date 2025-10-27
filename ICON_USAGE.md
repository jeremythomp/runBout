# Icon Usage Guide

This document explains how to use the centralized icon utility system in the runBout application.

## Overview

All icons are now centralized in `utils/icons.ts` to ensure consistency and easier maintenance throughout the application.

## Available Icon Categories

### 1. Sports Icons (`SPORTS_ICONS`)
Used for sport-related functionality:
- `basketball`, `cricket`, `football`, `hockey`, `hiking`
- `circuit-training`, `road-tennis`, `pickleball`, `running`
- `skating`, `tennis`, `volleyball`

### 2. UI Icons (`UI_ICONS`)
Used for navigation and interface elements:
- **Navigation**: `home`, `mapView`, `create`, `events`, `settings`
- **Actions**: `edit`, `picture`, `filters`, `notifications`, `currentLocation`
- **Forms**: `eye`

### 3. Social Icons (`SOCIAL_ICONS`)
Used for social authentication:
- `google`, `facebook`

## Usage Examples

### Basic Usage

```tsx
import { SPORTS_ICONS, getUiIcon, getSocialIcon } from '@/utils/icons';

// Direct access to sports icons
<Image source={SPORTS_ICONS.basketball} />

// Using helper functions
<Image source={getUiIcon('home')} />
<Image source={getSocialIcon('google')} />

// Generic icon getter (works with any icon type)
<Image source={getIcon('basketball')} />
```

### In Components

```tsx
// Before (old way)
<Image source={require("@/assets/images/icons/sports/Runbout_Icons__Basketball.png")} />

// After (new way)
<Image source={SPORTS_ICONS.basketball} />
```

### Type Safety

The utility provides TypeScript types for better development experience:

```tsx
import type { SportId, UiIconId, SocialIconId } from '@/utils/icons';

// These will have proper autocomplete and type checking
const sportIcon: SportId = 'basketball'; // ✅ Valid
const uiIcon: UiIconId = 'home'; // ✅ Valid
const invalidIcon: SportId = 'invalid'; // ❌ Type error
```

## Benefits

1. **Consistency**: All icons are defined in one place
2. **Maintainability**: Easy to update icon paths or add new icons
3. **Type Safety**: TypeScript support prevents typos
4. **Performance**: Icons are imported once and reused
5. **Developer Experience**: Better autocomplete and IntelliSense

## Adding New Icons

To add a new icon:

1. Add the icon file to the appropriate assets folder
2. Add the icon to the corresponding object in `utils/icons.ts`
3. Update the type definitions if needed
4. Use the new icon throughout the application

## Migration Notes

- Replace all `require("@/assets/images/icons/...")` calls with the appropriate utility function
- Use `SPORTS_ICONS` for sport-related icons
- Use `getUiIcon()` for UI and navigation icons
- Use `getSocialIcon()` for social media icons
- The `getIcon()` function works with any icon type for flexibility

## Backward Compatibility

The utility exports an `ICONS` object that contains all icons for backward compatibility:

```tsx
import { ICONS } from '@/utils/icons';

// This still works
<Image source={ICONS.basketball} />
```
