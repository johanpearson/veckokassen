import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";
import { expect, test } from "vitest";
import { authErrorText } from "./auth-error";

test("BR-8-C ett konto som finns ger samma fel som andra nekade konton", () => {
  const texts = ["user_already_exists", "email_exists", "email_address_invalid", "signup_disabled"].map((code) =>
    authErrorText("signUp", new AuthApiError("", 422, code)),
  );
  expect(new Set(texts)).toEqual(new Set(["Kontot gick inte att skapa. Kontrollera adressen. Har du redan ett konto kan du logga in."]));
});

test("BR-8-C för många försök och inget nät har egna fel", () => {
  for (const mode of ["signIn", "signUp"] as const) {
    expect(authErrorText(mode, new AuthApiError("", 429, "over_request_rate_limit"))).toMatch(/^Det blev för många försök/);
    expect(authErrorText(mode, new AuthRetryableFetchError("", 0))).toMatch(/^Vi når inte servern/);
  }
});

test("BR-8-C ett okänt fel vid inloggning skyller inte på lösenordet", () => {
  expect(authErrorText("signIn", new AuthApiError("", 500, "unexpected_failure"))).toBe("Det gick inte att logga in. Försök igen om en stund.");
});
