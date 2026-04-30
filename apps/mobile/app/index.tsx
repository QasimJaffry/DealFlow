import { Redirect } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { useAuth } from "@/lib/auth-context";

export default function Index() {
  const { session, loading, demoMode } = useAuth();

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (demoMode) {
    return <Redirect href="/(app)/(tabs)/dashboard" />;
  }
  if (session) {
    return <Redirect href="/(app)/(tabs)/dashboard" />;
  }
  return <Redirect href="/(auth)/login" />;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
