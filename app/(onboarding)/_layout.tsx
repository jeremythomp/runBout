import { Stack } from "expo-router";

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{
      headerShown: false
    }}>   
      <Stack.Screen name="index" />
      <Stack.Screen name="facility" />
      <Stack.Screen name="facility-step2" />
    </Stack>
  );
}