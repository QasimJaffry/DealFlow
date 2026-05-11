import { Stack } from "expo-router";

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerBackTitle: "Back",
      }}
    >
      <Stack.Screen
        name="login"
        options={{ headerShown: false, title: "Sign in" }}
      />
      <Stack.Screen name="onboarding" options={{ title: "Workspace" }} />
    </Stack>
  );
}
