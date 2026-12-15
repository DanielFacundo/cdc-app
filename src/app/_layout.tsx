import "../../global.css";
import { Stack } from "expo-router";
import { DogsProvider } from "../context/DogsContext";

export default function RootLayout() {
  return (
    <DogsProvider>
      <Stack />
    </DogsProvider>
  );
}
