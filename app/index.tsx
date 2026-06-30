import { Redirect } from 'expo-router';

// Route racine "/" — redirige vers login par défaut.
// L'AuthGuard dans _layout.tsx gère ensuite la redirection
// vers le dashboard si l'utilisateur est déjà connecté.
export default function Index() {
  return <Redirect href="/(auth)/login" />;
}
