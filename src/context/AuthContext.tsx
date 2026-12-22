import {
  GoogleSignin,
  type SignInResponse,
} from "@react-native-google-signin/google-signin";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import {
  ApiError,
  getCurrentUser,
  setUnauthorizedHandler,
  signInWithGoogle,
} from "../lib/api";
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from "../lib/authStorage";
import type { User } from "../types/user";

type AuthStatus = "loading" | "signedOut" | "signedIn";

type AuthContextValue = {
  user: User | null;
  status: AuthStatus;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
});

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "An unexpected authentication error occurred.";
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [error, setError] = useState<string | null>(null);

  const signOut = useCallback(async () => {
    setUser(null);
    setStatus("signedOut");
    setError(null);

    const [googleResult, storageResult] = await Promise.allSettled([
      GoogleSignin.signOut(),
      clearStoredToken(),
    ]);

    if (storageResult.status === "rejected") {
      setError(getErrorMessage(storageResult.reason));
    } else if (googleResult.status === "rejected") {
      setError(getErrorMessage(googleResult.reason));
    }
  }, []);

  const signIn = useCallback(async () => {
    setError(null);
    try {
      if (!process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID) {
        throw new Error("EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is not configured.");
      }

      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });

      const response: SignInResponse = await GoogleSignin.signIn();
      if (response.type === "cancelled") {
        return;
      }

      const idToken = response.data.idToken;
      if (!idToken) {
        throw new Error("Google sign-in did not return an ID token.");
      }

      const result = await signInWithGoogle(idToken);
      await setStoredToken(result.token);
      setUser(result.user);
      setStatus("signedIn");
    } catch (signInError) {
      setError(getErrorMessage(signInError));
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void signOut();
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [signOut]);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const token = await getStoredToken();
        if (!token) {
          if (active) {
            setStatus("signedOut");
          }
          return;
        }

        const currentUser = await getCurrentUser();
        if (active) {
          setUser(currentUser);
          setStatus("signedIn");
          setError(null);
        }
      } catch (restoreError) {
        if (!active) {
          return;
        }

        if (restoreError instanceof ApiError && restoreError.status === 401) {
          try {
            await clearStoredToken();
          } catch (storageError) {
            if (active) {
              setError(getErrorMessage(storageError));
            }
          }
          if (active) {
            setUser(null);
            setStatus("signedOut");
          }
          return;
        }

        setUser(null);
        setStatus("signedOut");
        setError(getErrorMessage(restoreError));
      }
    };

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({ user, status, error, signIn, signOut }),
    [user, status, error, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
