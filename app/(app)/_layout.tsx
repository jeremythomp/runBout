import { Stack } from "expo-router";

export default function AppLayout() {
  return (
    <Stack screenOptions={{
      headerShown: false
    }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="profileEdit" />
      <Stack.Screen name="notifications" />
      <Stack.Screen 
        name="eventCreated" 
        options={{
          presentation: 'fullScreenModal'
        }}
      />
    </Stack>
  );
}