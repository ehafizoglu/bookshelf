import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Text } from "react-native";
import { AuthScreen } from "../screens/auth-screen";
import { FinderScreen } from "../screens/finder-screen";
import { HomeScreen } from "../screens/home-screen";
import { ScanScreen } from "../screens/scan-screen";
import { ShelfEditorScreen } from "../screens/shelf-editor-screen";
import { WishlistScreen } from "../screens/wishlist-screen";
import { useSessionStore } from "../store/session-store";

const Tabs = createBottomTabNavigator();

export function RootNavigator() {
  const accessToken = useSessionStore((state) => state.accessToken);

  const tabRoutes = [
    {
      name: "Shelves" as const,
      component: HomeScreen,
      icons: { focused: "bookshelf", default: "bookshelf" }
    },
    {
      name: "Scan" as const,
      component: ScanScreen,
      icons: { focused: "barcode-scan", default: "barcode-scan" }
    },
    {
      name: "Find" as const,
      component: FinderScreen,
      icons: { focused: "magnify", default: "magnify" }
    },
    {
      name: "Wishlist" as const,
      component: WishlistScreen,
      icons: { focused: "heart", default: "heart-outline" }
    },
    {
      name: "Edit" as const,
      component: ShelfEditorScreen,
      icons: { focused: "pencil-box", default: "pencil-box-outline" }
    }
  ];

  if (!accessToken) {
    return <AuthScreen />;
  }

  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#6E4326",
        tabBarInactiveTintColor: "#8F7A67",
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700"
        },
        tabBarItemStyle: {
          borderRadius: 24,
          marginHorizontal: 8,
          marginTop: 2,
          marginBottom: 0,
          paddingTop: 8,
          paddingBottom: 8,
        },
        tabBarIconStyle: {
          marginTop: 2
        },
        tabBarStyle: {
          backgroundColor: "#FFF9F1",
          borderTopColor: "#E5D7C7",
          borderTopWidth: 1,
          height: 74,
          paddingBottom: 2,
          paddingTop: 6,
          shadowColor: "#000",
          shadowOpacity: 0.08,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: -4 },
          elevation: 12,
          marginHorizontal: 12,
          marginBottom: 12,
          borderRadius: 22,
          position: "absolute"
        },
        tabBarActiveBackgroundColor: "rgba(110, 67, 38, 0.1)"
      }}
    >
      {tabRoutes.map(({ name, component, icons }) => (
        <Tabs.Screen
          key={name}
          name={name}
          component={component}
          options={{
            tabBarIcon: ({ color, focused }) => (
              <MaterialCommunityIcons
                name={focused ? icons.focused : icons.default}
                size={22}
                color={color}
              />
            ),
            tabBarLabel: ({ color, focused }) => (
              <Text style={{ 
                color, 
                fontSize: 11, 
                fontWeight: focused ? "800" : "500",
                marginTop: -2,
              }}>
                {name}
              </Text>
            )
          }}
        />
      ))}
    </Tabs.Navigator>
  );
}
