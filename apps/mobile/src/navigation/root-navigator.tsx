import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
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

  if (!accessToken) {
    return <AuthScreen />;
  }

  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#6E4326",
        tabBarStyle: {
          backgroundColor: "#FFF9F1",
          borderTopColor: "#E5D7C7"
        }
      }}
    >
      <Tabs.Screen name="Shelves" component={HomeScreen} />
      <Tabs.Screen name="Scan" component={ScanScreen} />
      <Tabs.Screen name="Find" component={FinderScreen} />
      <Tabs.Screen name="Wishlist" component={WishlistScreen} />
      <Tabs.Screen name="Edit" component={ShelfEditorScreen} />
    </Tabs.Navigator>
  );
}
