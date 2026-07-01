import { useEffect } from "react";
import { useAuth as useClerkAuth, useUser } from "@clerk/clerk-expo";
import { useAppUserStore } from "@/store/authStore";
import { setupApiAuth, clearApiAuth, api } from "@/lib/api";

/**
 * Hook principal d'auth — branche Clerk sur l'intercepteur axios
 * et charge + provisionne le profil depuis Neon.
 * Monté une seule fois dans RootLayout via AuthGuard.
 */
export function useAppAuth() {
  const { isSignedIn, isLoaded, getToken } = useClerkAuth();
  const { user: clerkUser } = useUser();
  const { fetchAppUser, clearAppUser, appUser } = useAppUserStore();

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn) {
      // Brancher l'intercepteur axios — chaque requête aura un token frais
      setupApiAuth(getToken);
      fetchAppUser();
    } else {
      clearApiAuth();
      clearAppUser();
    }
  }, [isSignedIn, isLoaded]);

  // Dès que le profil est chargé, vérifier si le wallet LNbits existe.
  // Si lnbitsVaultKey est vide → appeler /provision (crée le wallet silencieusement).
  useEffect(() => {
    if (!appUser) return;
    // Utiliser || (pas ??) : les deux opérandes sont des booleans, jamais null/undefined
    const hasWallet = !!(appUser as any).lnbitsVaultKey || !!(appUser as any).lnbits_vault_key;
    if (!hasWallet) {
      api.post('/api/users/provision').catch((err) => {
        console.warn('[provision]', err?.response?.data?.error ?? err?.message);
      });
    }
  }, [appUser]);

  return { isSignedIn, isLoaded, clerkUser };
}
