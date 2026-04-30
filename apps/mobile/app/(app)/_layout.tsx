import { Stack } from "expo-router";

export default function AppShellLayout() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="deal/[id]"
        options={{
          headerShown: true,
          title: "Deal",
          headerBackTitle: "Back",
        }}
      />
    </Stack>
  );
}
