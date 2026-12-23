import { useEffect, useState } from "react";
import { AuthScreen } from "./account/AuthScreen";
import { SignedIn } from "./account/SignedIn";
import { hasSession, supabase } from "./account/supabase";

export function App() {
  const [signedIn, setSignedIn] = useState(hasSession);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(() => setSignedIn(hasSession()));
    return () => data.subscription.unsubscribe();
  }, []);
  return signedIn ? <SignedIn /> : <AuthScreen />;
}
