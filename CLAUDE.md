# runBout Project Guidelines

## Build Commands
- `npm run start` - Start Expo development server
- `npm run ios` - Run on iOS simulator
- `npm run android` - Run on Android emulator/device
- `npm run web` - Run in web browser
- `npm run lint` - Run ESLint checks
- `npm run reset-project` - Reset project to blank state

## Code Style
- **Imports**: Use absolute imports with `@/` alias (e.g., `import { HelloWave } from '@/components/HelloWave'`)
- **Types**: Use TypeScript interfaces for props, strict type checking enabled
- **Components**: Function components with explicit return types, props interfaces
- **Naming**: PascalCase for components/files, camelCase for functions/variables
- **Styling**: Use React Native StyleSheet and TailwindCSS/NativeWind
- **Structure**: Follow `/app` (screens), `/components` (UI), `/constants`, `/hooks` organization
- **Firebase**: Use React Native Firebase for auth, Firestore, and storage
- **Patterns**: Theme-aware components using custom hooks like `useThemeColor`

## Project Setup
- TypeScript with strict mode
- ESLint with Expo configuration
- Expo Router for navigation

## Planned product work
When implementing or discussing app changes, consult **[CHANGE_CHECKLIST.md](CHANGE_CHECKLIST.md)** for the current backlog (ads UX, Android testing, payments posture, platform owner tools, facility picker during event creation, etc.). Prefer aligning new work with that checklist unless the request is explicitly out of scope.