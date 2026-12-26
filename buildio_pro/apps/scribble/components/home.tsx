import { Button } from "@workspace/ui/components/button";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const steps = [
  {
    title: "Make a room",
    description: "Pick a name, set the pace, and invite your favourite people.",
    illustration: "/illustrations/step-room.png",
  },
  {
    title: "Take the pencil",
    description: "Draw the secret prompt before the timer runs out.",
    illustration: "/illustrations/step-pencil.png",
  },
  {
    title: "Call your guess",
    description: "Watch the canvas, type your guess, and celebrate the chaos.",
    illustration: "/illustrations/step-megaphone.png",
  },
];

export default function Home() {
  return (
    <>
      <section className="-mx-2 bg-primary px-5 pt-8 pb-7 text-primary-foreground sm:px-10 sm:pt-12 md:-mx-4 lg:px-14 lg:py-12">
        <div className="grid items-center gap-7 lg:grid-cols-[1fr_1.05fr] lg:gap-2">
          <div className="relative z-10 max-w-xl">
            <h1 className="text-[clamp(2.8rem,6vw,5.5rem)] leading-[0.98] font-black tracking-[-0.055em] text-balance text-primary-foreground">
              Scribble it.
              <br />
              Guess what you see.
            </h1>
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/rooms" />}
              className="mt-10 h-auto min-h-12 max-w-full rounded-full bg-purple-700 px-6 py-3 text-base font-bold whitespace-normal text-white shadow-md hover:bg-purple-800 dark:bg-purple-300 dark:text-zinc-950 dark:hover:bg-purple-200"
            >
              Create or join a room <ArrowRight className="size-4" />
            </Button>
            <p className="mt-3 text-sm text-primary-foreground/75">
              Play as a guest or sign in with Google.
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-[34rem] lg:pr-2">
            <Image
              src="/illustrations/hero-whiteboard.png"
              width={1024}
              height={1024}
              priority
              alt=""
              className="mx-auto w-full max-w-[30rem]"
            />
            <p className="mt-1 text-center text-sm font-medium text-primary-foreground/80">
              The cat is optional. The guesses are not.
            </p>
          </div>
        </div>
      </section>

      <div className="px-2 pb-10 md:px-6">
        <section
          aria-labelledby="how-it-works"
          className="px-2 py-12 sm:px-4 sm:py-16"
        >
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="how-it-works"
              className="text-3xl font-bold tracking-tight sm:text-4xl"
            >
              Three steps to a very silly canvas
            </h2>
          </div>
          <ol className="mt-9 grid gap-8 sm:grid-cols-3 sm:gap-6">
            {steps.map(({ title, description, illustration }) => (
              <li key={title} className="text-center">
                <Image
                  src={illustration}
                  width={112}
                  height={112}
                  alt=""
                  className="mx-auto"
                />
                <h3 className="mt-4 text-xl font-bold">{title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="about-scribble"
          className="mx-auto max-w-3xl border-t border-border px-2 pt-8 text-sm leading-relaxed text-muted-foreground"
        >
          <h2
            id="about-scribble"
            className="text-2xl font-bold text-foreground"
          >
            A shared canvas, wherever your friends are.
          </h2>
          <p className="mt-3">
            Scribble is a real-time drawing and guessing game. Create a room,
            invite friends with its link, then take turns drawing prompts while
            everyone else races to guess. Join as a guest with a display name.
            No account is needed to play.
          </p>
        </section>
      </div>
    </>
  );
}
