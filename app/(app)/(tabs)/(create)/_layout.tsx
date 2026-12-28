import { CreateEventFlowResetProvider } from "@/hooks/useCreateEventFlowReset";
import { Stack } from "expo-router";

export default function CreateLayout() {
  return (
    <CreateEventFlowResetProvider>
      <Stack screenOptions={{
        headerShown: false
      }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="confirm" />
      </Stack>
    </CreateEventFlowResetProvider>
  );
}
