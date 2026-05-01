import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

const TAB_BG = "#0F172A";
const TAB_ACTIVE = "#14B8A6";
const TAB_INACTIVE = "#64748B";

function TabIcon({
  base,
  focused,
  color,
}: {
  base: string;
  focused: boolean;
  color: string;
}) {
  const name = (focused ? base : `${base}-outline`) as IoniconName;
  return <Ionicons name={name} size={23} color={color} />;
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: TAB_ACTIVE,
        tabBarInactiveTintColor: TAB_INACTIVE,
        tabBarStyle: {
          backgroundColor: TAB_BG,
          borderTopWidth: 0,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.25,
          shadowRadius: 20,
          elevation: 24,
          height: 72,
          paddingTop: 10,
          paddingBottom: 16,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
          letterSpacing: 0.3,
          marginTop: 2,
        },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon base="home" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: "Clients",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon base="people" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="deals"
        options={{
          title: "Deals",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon base="briefcase" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="capture"
        options={{
          title: "Capture",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon base="flash" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: "Tasks",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon base="checkmark-circle" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="ai"
        options={{
          title: "AI",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon base="sparkles" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon base="settings" focused={focused} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
