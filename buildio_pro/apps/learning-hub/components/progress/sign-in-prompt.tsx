"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { GraduationCap } from "lucide-react";

import { GoogleSignIn } from "@/components/auth/google-sign-in";

/** Shown on the dashboard until the visitor signs in with Google. */
export function SignInPrompt() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <GraduationCap className="size-5 text-primary" aria-hidden="true" />
          Track your progress
        </CardTitle>
        <CardDescription>
          Google sign-in keeps completed modules, last-read positions and your
          streak of finished phases in sync on every device. Only your name,
          email and profile picture are used, and progress rows (module ids and
          timestamps) stay in your own account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <GoogleSignIn label="Sign in with Google" size="lg" />
      </CardContent>
    </Card>
  );
}
