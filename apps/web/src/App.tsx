import { useEffect, useState } from "react";
import { AuthScreen } from "./account/AuthScreen";
import { SignedIn } from "./account/SignedIn";
import { hasSession, supabase } from "./account/supabase";
import { stopNotices } from "./notices/phone-notices";

export function App() {
  const [signedIn, setSignedIn] = useState(hasSession);
  useEffect(() => {
    const check = () => setSignedIn(hasSession());
    const { data } = supabase.auth.onAuthStateChange(check);
    // A sign-out in another tab can be told before the session is gone from the storage here.
    addEventListener("storage", check);
    return () => {
      data.subscription.unsubscribe();
      removeEventListener("storage", check);
    };
  }, []);
  useEffect(() => {
    // Also when the session has ended by itself.
    if (!signedIn) void stopNotices();
  }, [signedIn]);
  return signedIn ? <SignedIn /> : <AuthScreen />;
}
