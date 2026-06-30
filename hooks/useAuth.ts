import { useEffect } from "react";
import { useAuth as useClerkAuth, useUser } from "@clerk/clerk-expo";
import { useAppUserStore } from "@/store/authStore";
import { setAuthToken } from "@/lib/api";

/**
 * Hook principal d'auth — synchronise le token Clerk avec axios
 * et fetche le profil app depuis Neon.
 * À monter une seule fois au niveau du RootLayout.
 */
export function useAppAuth() {
  const { isSignedIn, isLoaded, getToken } = useClerkAuth();
  const { user: clerkUser } = useUser();
  const { fetchAppUser, clearAppUser } = useAppUserStore();

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn) {
      // Injecter le token Clerk dans les requêtes API puis fetcher le profil
      getToken().then((token: string | null) => {
        setAuthToken(token);
        fetchAppUser();
      });
    } else {
      setAuthToken(null);
      clearAppUser();
    }
  }, [isSignedIn, isLoaded]);

  return { isSignedIn, isLoaded, clerkUser };
}
