import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function AppShellLayout() {
  return (
    <>
      {/* Light app chrome — dark status icons (system dark mode used to force white icons here). */}
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="deal/[id]" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
