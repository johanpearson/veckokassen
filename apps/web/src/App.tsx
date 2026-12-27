import { useEffect, useState } from "react";
import { AuthScreen } from "./account/AuthScreen";
import { SignedIn } from "./account/SignedIn";
import { hasSession, supabase } from "./account/supabase";
import { stopNotices } from "./notices/phone-notices";

export function App() {
  const [signedIn, setSignedIn] = useState(hasSession);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(() => setSignedIn(hasSession()));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    // Also when the session has ended by itself.
    if (!signedIn) void stopNotices();
  }, [signedIn]);
  return signedIn ? <SignedIn /> : <AuthScreen />;
}
