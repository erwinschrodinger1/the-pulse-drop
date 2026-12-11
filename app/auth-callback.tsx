import { Redirect } from 'expo-router';

// Google sign-in returns to the-pulse-drop://auth-callback. The browser session
// handles the code; this route only keeps the deep link from hitting "not found".
export default function AuthCallback() {
  return <Redirect href="/" />;
}
