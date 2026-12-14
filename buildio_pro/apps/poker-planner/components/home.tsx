import { Button } from "@workspace/ui/components/button";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const steps = [
  {
    title: "Get the team together",
    description: "Create a room and share its invite link with your teammates.",
    image: "/images/poker-invite.webp",
  },
  {
    title: "Pick an estimate",
    description:
      "Discuss the story, then have each teammate choose a card privately.",
    image: "/images/poker-vote.webp",
  },
  {
    title: "Reveal and discuss",
    description:
      "The host reveals the votes so the team can compare estimates and talk through the differences.",
    image: "/images/poker-results.webp",
  },
];

export default function Home() {
  return (
    <>
      <section className="poker-hero -mx-2 border-b border-black/10 text-[var(--poker-paper)] md:-mx-4">
        <div className="mx-auto grid max-w-7xl items-center gap-4 px-5 pt-10 pb-6 sm:px-10 md:grid-cols-[1.1fr_1fr] md:gap-6 md:py-12 lg:px-14 lg:py-16">
          <div className="max-w-xl">
            <h1 className="text-[clamp(2.75rem,6vw,5.6rem)] leading-none font-bold tracking-tight text-balance">
              Poker Planner
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-pretty text-[var(--poker-paper)]/90 sm:text-lg">
              Estimate stories together with real-time planning poker. Discuss
              the work, vote privately, and reveal estimates as a team.
            </p>
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/room" />}
              className="mt-7 min-h-12 rounded-full bg-[var(--poker-gold)] px-6 text-base font-bold text-[var(--poker-banner)] shadow-md shadow-black/15 hover:bg-[#f7dba4] focus-visible:border-[var(--poker-paper)] focus-visible:ring-[var(--poker-paper)]"
            >
              Create or join a room <ArrowRight className="size-4" />
            </Button>
          </div>
          <Image
            src="/images/poker-hero.webp"
            alt=""
            width={980}
            height={750}
            sizes="(min-width: 1280px) 34rem, (min-width: 768px) 42vw, (min-width: 640px) 34rem, calc(100vw - 2.5rem)"
            className="mx-auto h-auto w-full max-w-[34rem]"
            loading="eager"
            fetchPriority="high"
          />
        </div>
      </section>

      <section
        aria-labelledby="how-it-works"
        className="mx-auto max-w-6xl px-3 py-12 sm:px-6 sm:py-16"
      >
        <h2
          id="how-it-works"
          className="text-center text-3xl font-bold tracking-tight sm:text-4xl"
        >
          How planning poker works
        </h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-3 sm:gap-6">
          {steps.map(({ title, description, image }) => (
            <li key={title} className="text-center">
              <Image
                src={image}
                alt=""
                width={384}
                height={384}
                sizes="(min-width: 1024px) 10rem, (min-width: 768px) 9rem, (min-width: 640px) 8rem, 9rem"
                className="mx-auto h-auto w-36 sm:w-32 md:w-36 lg:w-40"
              />
              <h3 className="mt-3 text-2xl font-medium">{title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="before-you-start"
        className="mx-auto max-w-3xl border-t border-border px-3 pt-8 pb-4 sm:px-6"
      >
        <h2 id="before-you-start" className="text-2xl font-medium">
          Before you start
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Set up a profile on the rooms page and share your room code with your
          team. Keep the same room for multiple stories, and return to it from
          your recent rooms at your next planning session.
        </p>
      </section>
    </>
  );
}
