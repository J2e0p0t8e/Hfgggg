import { useEffect } from "react";
import { useAuth as useClerkAuth, useUser } from "@clerk/clerk-expo";
import { useAppUserStore } from "@/store/authStore";
import { setupApiAuth, clearApiAuth } from "@/lib/api";

/**
 * Hook principal d'auth — branche Clerk sur l'intercepteur axios
 * (token frais à chaque requête) et charge le profil depuis Neon.
 * À monter une seule fois au niveau du RootLayout.
 */
export function useAppAuth() {
  const { isSignedIn, isLoaded, getToken } = useClerkAuth();
  const { user: clerkUser } = useUser();
  const { fetchAppUser, clearAppUser } = useAppUserStore();

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn) {
      // Brancher l'intercepteur axios avec la fonction getToken de Clerk
      // → chaque requête API aura un token frais automatiquement
      setupApiAuth(getToken);
      fetchAppUser();
    } else {
      clearApiAuth();
      clearAppUser();
    }
  }, [isSignedIn, isLoaded]);

  return { isSignedIn, isLoaded, clerkUser };
}
