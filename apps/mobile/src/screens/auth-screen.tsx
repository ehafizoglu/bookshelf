import { useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import axios from "axios";
import { api } from "../api/client";
import { ScreenShell } from "../components/screen-shell";
import { useSessionStore } from "../store/session-store";
import { palette } from "../theme/palette";

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("Demo Reader");
  const [email, setEmail] = useState("demo@bookshelve.app");
  const [password, setPassword] = useState("demo12345");
  const [loading, setLoading] = useState(false);
  const setSession = useSessionStore((state) => state.setSession);

  const submit = async () => {
    try {
      setLoading(true);
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const payload =
        mode === "login" ? { email, password } : { email, password, name };
      const response = await api.post(endpoint, payload);

      setSession({
        accessToken: response.data.accessToken,
        id: response.data.user.id,
        name: response.data.user.name,
        email: response.data.user.email
      });
    } catch (error) {
      const details = axios.isAxiosError(error)
        ? error.response?.data?.message ??
          error.response?.data?.error ??
          error.message
        : "Unknown error";
      Alert.alert(
        "Authentication failed",
        `Make sure the API is running and the demo user has been seeded.\n\n${details}`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenShell
      title="BookShelve"
      subtitle="Sign in and start scanning. The demo seed account is already prefilled so you can get straight into the bookshelf flow."
    >
      <View style={styles.panel}>
        <View style={styles.toggleRow}>
          <Pressable
            style={[styles.toggle, mode === "login" && styles.toggleActive]}
            onPress={() => setMode("login")}
          >
            <Text
              style={[
                styles.toggleLabel,
                mode === "login" && styles.toggleLabelActive
              ]}
            >
              Login
            </Text>
          </Pressable>
          <Pressable
            style={[styles.toggle, mode === "register" && styles.toggleActive]}
            onPress={() => setMode("register")}
          >
            <Text
              style={[
                styles.toggleLabel,
                mode === "register" && styles.toggleLabelActive
              ]}
            >
              Register
            </Text>
          </Pressable>
        </View>
        {mode === "register" ? (
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Name"
            placeholderTextColor={palette.muted}
          />
        ) : null}
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor={palette.muted}
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          placeholderTextColor={palette.muted}
          secureTextEntry
        />
        <Pressable style={styles.button} onPress={submit} disabled={loading}>
          <Text style={styles.buttonLabel}>
            {loading ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
          </Text>
        </Pressable>
        <Text style={styles.helper}>
          Demo seed credentials: `demo@bookshelve.app` / `demo12345`
        </Text>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: palette.paper,
    borderRadius: 24,
    padding: 18,
    gap: 12
  },
  toggleRow: {
    flexDirection: "row",
    backgroundColor: "#F2E5D5",
    borderRadius: 18,
    padding: 4
  },
  toggle: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center"
  },
  toggleActive: {
    backgroundColor: "#fff"
  },
  toggleLabel: {
    color: palette.muted,
    fontWeight: "700"
  },
  toggleLabelActive: {
    color: palette.ink
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 14,
    paddingVertical: 14
  },
  button: {
    backgroundColor: palette.woodDark,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center"
  },
  buttonLabel: {
    color: "white",
    fontWeight: "700"
  },
  helper: {
    color: palette.muted,
    fontSize: 13
  }
});
