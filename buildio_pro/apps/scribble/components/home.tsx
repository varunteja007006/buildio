import { Button } from "@workspace/ui/components/button";
import { ArrowRight, Brush, Lightbulb, UsersRound } from "lucide-react";
import Link from "next/link";

const steps = [
  {
    number: "01",
    title: "Make a room",
    description: "Pick a name, set the pace, and invite your favourite people.",
    Icon: UsersRound,
  },
  {
    number: "02",
    title: "Take the pencil",
    description: "Draw the secret prompt before the timer runs out.",
    Icon: Brush,
  },
  {
    number: "03",
    title: "Call your guess",
    description: "Watch the canvas, type your guess, and celebrate the chaos.",
    Icon: Lightbulb,
  },
];

function SketchIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 520 390"
      className="mx-auto w-full max-w-[32rem] drop-shadow-xl"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        x="39"
        y="34"
        width="442"
        height="322"
        rx="28"
        fill="currentColor"
        opacity=".08"
      />
      <rect
        x="54"
        y="20"
        width="412"
        height="322"
        rx="22"
        className="fill-card stroke-border"
        strokeWidth="2"
      />
      <path d="M76 47h368" className="stroke-border" strokeWidth="2" />
      <circle cx="87" cy="34" r="4" fill="#F08A70" />
      <circle cx="101" cy="34" r="4" fill="#E7B84E" />
      <circle cx="115" cy="34" r="4" fill="#65B9A8" />
      <rect x="84" y="72" width="112" height="28" rx="14" fill="#D9F1E9" />
      <text
        x="140"
        y="91"
        textAnchor="middle"
        fill="#176D63"
        fontSize="12"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        DRAW: A CAT
      </text>
      <path
        d="M176 237c5-30 22-50 46-51l-7-38 39 27c18-4 42 2 53 16l30 5-22 20c4 21-3 47-24 60-19 13-62 14-86 3-22-10-34-22-29-42Z"
        stroke="#147E75"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m224 239 2 2m49-2 2 2m-30 15c7 6 15 6 22 0"
        stroke="#147E75"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="m152 252 14-17 12 14m173 12 18-8 1 20-19 5"
        stroke="#F08A70"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M368 115c18-22 52-20 63 2 9 18-5 36-23 38l-12 16-2-17c-25-3-41-20-26-39Z"
        fill="#F7E9B9"
      />
      <text
        x="390"
        y="141"
        textAnchor="middle"
        fill="#675122"
        fontSize="18"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        MEOW?
      </text>
      <path
        d="m131 143 5-12m22 17 11-8m-20-19 1-13"
        stroke="#E7B84E"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="m377 278 4 12m20-4 9 9m-2-25 12 1"
        stroke="#65B9A8"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="m353 336 24-55 24 55-24-11-24 11Z"
        fill="#E7B84E"
        stroke="#C59631"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="px-2 pb-10 md:px-6">
      <section className="relative isolate overflow-hidden rounded-2xl border border-primary/15 bg-secondary/70 px-5 pt-8 pb-7 sm:px-10 sm:pt-12 lg:px-14 lg:py-12">
        <div className="pointer-events-none absolute -top-24 -right-20 -z-10 size-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="grid items-center gap-7 lg:grid-cols-[1fr_1.05fr] lg:gap-2">
          <div className="relative z-10 max-w-xl">
            <p className="text-xs font-extrabold tracking-[0.2em] text-primary uppercase">
              A little pencil, a lot of laughs
            </p>
            <h1 className="mt-3 text-[clamp(2.8rem,6vw,5.5rem)] leading-[0.98] font-black tracking-[-0.055em] text-balance">
              Scribble it.
              <br />
              Guess what you see.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground text-balance sm:text-lg">
              A quick-draw party game for your people. One secret prompt, one
              shared canvas, and plenty of questionable masterpieces.
            </p>
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/rooms" />}
              className="mt-6 h-auto min-h-12 max-w-full rounded-full px-6 py-3 text-base font-bold whitespace-normal shadow-md shadow-primary/15"
            >
              Create or join a room <ArrowRight className="size-4" />
            </Button>
            <p className="mt-3 text-sm text-muted-foreground">
              Play as a guest. Just choose a display name to get started.
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-[34rem] lg:pr-2">
            <SketchIllustration />
            <p className="mt-1 text-center text-sm font-medium text-muted-foreground">
              The cat is optional. The guesses are not.
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="how-it-works"
        className="px-2 py-12 sm:px-4 sm:py-16"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold tracking-[0.18em] text-primary uppercase">
            Easy to start, hard to stop
          </p>
          <h2
            id="how-it-works"
            className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Three steps to a very silly canvas
          </h2>
        </div>
        <ol className="mt-9 grid gap-8 sm:grid-cols-3 sm:gap-6">
          {steps.map(({ number, title, description, Icon }) => (
            <li
              key={number}
              className="rounded-2xl border border-border/70 bg-card/70 p-5 text-center"
            >
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <p className="mt-4 text-xs font-extrabold tracking-widest text-primary">
                {number}
              </p>
              <h3 className="mt-2 text-xl font-bold">{title}</h3>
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
        <h2 id="about-scribble" className="text-2xl font-bold text-foreground">
          A shared canvas, wherever your friends are.
        </h2>
        <p className="mt-3">
          Scribble is a real-time drawing and guessing game. Create a room,
          invite friends with its link, then take turns drawing prompts while
          everyone else races to guess. Join as a guest with a display name. No
          account is needed to play.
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
