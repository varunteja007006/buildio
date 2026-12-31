"use client";

import { GoogleSignInButton } from "@workspace/ui/components/google-sign-in-button";

import { useSession, useSignInSocial } from "@/lib/auth-client";

export const GoogleLoginBtn = ({
  isLoading,
}: Readonly<{
  isLoading?: boolean;
}>) => {
  const signIn = useSignInSocial("google");

  const { data } = useSession();

  if (data?.user) {
    return null;
  }

  return (
    <GoogleSignInButton
      label="Sign in with Google"
      size="lg"
      className="w-full"
      disabled={isLoading}
      onClick={signIn}
    />
  );
};
