import { Button } from "@workspace/ui/components/button";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
  EnvelopeIllustration,
  GiftIllustration,
  Greenery,
  TreeIllustration,
} from "@/components/atoms/festive-art";

export const metadata: Metadata = {
  alternates: { canonical: "https://secret-santa.buildio.pro" },
};

const steps = [
  {
    number: "01",
    title: "Gather your group",
    description:
      "Make a room, send the invitation, and bring your favourite people together.",
    Art: EnvelopeIllustration,
  },
  {
    number: "02",
    title: "Share your wishes",
    description:
      "A little inspiration goes a long way. Add gift ideas and explore everyone’s wishlists.",
    Art: GiftIllustration,
  },
  {
    number: "03",
    title: "Draw a little magic",
    description:
      "Draw names, discover your private match, and make someone’s Christmas.",
    Art: TreeIllustration,
  },
];

export default function Home() {
  return (
    <div className="px-2 pb-8 md:px-8">
      <section className="relative isolate -mx-4 overflow-hidden bg-[var(--santa-cranberry)] text-[var(--santa-ivory)] md:-mx-12">
        <Greenery className="pointer-events-none absolute -right-10 -top-14 w-44 rotate-180 opacity-70 sm:w-64" />
        <div className="relative grid items-center gap-0 px-6 pt-9 pb-4 sm:px-10 sm:pt-12 lg:grid-cols-[1.1fr_1fr] lg:gap-8 lg:px-16 lg:py-16">
          <div className="relative z-10 max-w-xl">
            <h1 className="font-[family-name:var(--santa-display)] text-[clamp(3rem,6vw,5.8rem)] leading-[0.98] tracking-[-0.045em] text-balance">
              Secret Santa
            </h1>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-balance sm:mt-6 sm:text-lg">
              Bring your favourite people together for a gift exchange with a
              little more wonder and a little less organising.
            </p>
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/rooms" />}
              className="mt-6 h-auto min-h-12 max-w-full rounded-full bg-[var(--santa-ivory)] px-6 py-3 text-base font-extrabold whitespace-normal text-[var(--santa-cranberry)] shadow-sm hover:bg-white focus-visible:ring-[var(--santa-ivory)]"
            >
              Create or join a room <ArrowRight className="size-4 shrink-0" />
            </Button>
            <p className="mt-3 text-sm leading-relaxed opacity-90 sm:text-base">
              Friends, family, or your whole team. Everyone’s invited.
            </p>
          </div>
          <div className="pointer-events-none relative mx-auto mt-2 w-full max-w-[19rem] lg:mt-0 lg:max-w-none">
            <TreeIllustration className="mx-auto h-56 w-full sm:h-72 lg:h-[29rem]" />
            <p
              aria-hidden="true"
              className="mb-3 text-center font-[family-name:var(--santa-display)] text-lg italic lg:text-xl"
            >
              Wrapped in a little mystery.
            </p>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-3 bg-[radial-gradient(circle_at_50%_100%,var(--background)_7px,transparent_8px)] bg-[length:22px_14px]"
        />
      </section>

      <section
        aria-labelledby="how-it-works"
        className="px-2 py-12 sm:px-6 sm:py-16"
      >
        <div className="text-center">
          <p className="text-xs font-extrabold tracking-[0.18em] text-primary uppercase">
            The loveliest kind of secret
          </p>
          <h2
            id="how-it-works"
            className="mt-3 font-[family-name:var(--santa-display)] text-3xl tracking-tight sm:text-4xl"
          >
            A little planning. A lot of giving.
          </h2>
        </div>
        <ol className="mt-8 grid gap-8 sm:grid-cols-3 sm:gap-6">
          {steps.map(({ number, title, description, Art }) => (
            <li key={number} className="relative text-center">
              <Art className="mx-auto h-32 w-40" />
              <p className="mt-3 text-xs font-extrabold tracking-widest text-primary">
                {number}
              </p>
              <h3 className="mt-2 font-[family-name:var(--santa-display)] text-2xl">
                {title}
              </h3>
              <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="about-exchange"
        className="mx-auto max-w-3xl border-t border-border px-2 pt-8 text-sm leading-relaxed text-muted-foreground"
      >
        <h2
          id="about-exchange"
          className="font-[family-name:var(--santa-display)] text-2xl text-foreground"
        >
          The details, before you unwrap.
        </h2>
        <p className="mt-3">
          Secret Santa brings your gift exchange into one shared room. Invite
          participants with a room link, add wishlist ideas, and see the group’s
          wishlists. The host can run a random draw or schedule it
          automatically. Everyone gets a private match, and private Santa chats
          let participants exchange messages without revealing who they are.
        </p>
        <p className="mt-3">
          This information page is available without an account. Guest access or
          Google sign-in is only needed to create or join a room.
        </p>
        <nav
          aria-label="Legal and support"
          className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-foreground"
        >
          <Link className="underline underline-offset-4" href="/privacy-policy">
            Privacy policy
          </Link>
          <Link
            className="underline underline-offset-4"
            href="/terms-and-conditions"
          >
            Terms and conditions
          </Link>
          <a
            className="underline underline-offset-4"
            href="mailto:varunteja007006@gmail.com"
          >
            Contact support
          </a>
        </nav>
      </section>
    </div>
  );
}
