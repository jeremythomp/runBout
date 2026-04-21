import { Stack } from "expo-router";

export default function AuthLayout() {
  return (
    <Stack screenOptions={{
      headerShown: false
    }}>   
      <Stack.Screen name="index" />  
      <Stack.Screen name="login" />  
      <Stack.Screen name="signupChoice" />  
      <Stack.Screen name="signup" />
      <Stack.Screen name="signupFacility" />  
    </Stack>
  );
}