import { Stack } from 'expo-router';

export default function Layout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // We want full screen game feel, no default headers
        animation: 'fade',  // Smooth fade between screens
      }}
    />
  );
}