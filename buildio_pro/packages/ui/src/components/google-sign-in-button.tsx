"use client";

import Image from "next/image";

import { Button } from "@workspace/ui/components/button";

import darkArtwork from "../assets/google/google-sign-in-dark.png";
import lightArtwork from "../assets/google/google-sign-in-light.png";

export function GoogleSignInButton({
  onClick,
  pending = false,
  disabled = false,
}: Readonly<{
  onClick: () => void;
  pending?: boolean;
  disabled?: boolean;
}>) {
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="h-10 w-[180px] justify-self-center rounded-full p-0 hover:bg-transparent dark:hover:bg-transparent"
        aria-label="Sign in with Google"
        aria-busy={pending}
        disabled={disabled || pending}
        onClick={onClick}
      >
        {/* Unmodified pill artwork from Google's official @2x web bundle. */}
        <Image
          src={lightArtwork}
          alt=""
          width={180}
          height={40}
          unoptimized
          className="dark:hidden"
        />
        <Image
          src={darkArtwork}
          alt=""
          width={180}
          height={40}
          unoptimized
          className="hidden dark:block"
        />
      </Button>
      {pending && (
        <span role="status" className="sr-only">
          Connecting to Google…
        </span>
      )}
    </>
  );
}
