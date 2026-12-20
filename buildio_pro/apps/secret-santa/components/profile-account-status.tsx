import { UserRound } from "lucide-react";

export function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0"
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11a9.4 9.4 0 0 1-4.1 6.2v5.2h6.7c3.9-3.6 6-9 6-15.4Z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.2c-1.8 1.2-4 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.4A20 20 0 0 0 24 44Z"
      />
      <path
        fill="#FBBC05"
        d="M12.8 27.7a12 12 0 0 1 0-7.4v-5.4H5.9a20 20 0 0 0 0 18.2l6.9-5.4Z"
      />
      <path
        fill="#EA4335"
        d="M24 12.1c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 6 29.5 4 24 4A20 20 0 0 0 5.9 14.9l6.9 5.4c1.6-4.7 6-8.2 11.2-8.2Z"
      />
    </svg>
  );
}

export function ProfileAccountStatus({ isGoogle }: { isGoogle: boolean }) {
  const title = isGoogle ? "Signed in with Google" : "Using a guest profile";
  const description = isGoogle
    ? "Sign in with the same Google account on another device to access your rooms and wishlists."
    : "Your guest profile is saved in this browser. Save your account with Google to use it on other devices.";

  return (
    <section
      aria-label="Sign-in method"
      className="grid gap-2 rounded-lg border p-3 sm:p-4"
    >
      <h3 className="text-sm font-semibold">Sign-in method</h3>
      <div className="flex items-start gap-3">
        {isGoogle ? (
          <GoogleMark />
        ) : (
          <UserRound aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        )}
        <div className="grid min-w-0 gap-1">
          <p className="text-sm font-medium">{title}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}
