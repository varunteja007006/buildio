import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@workspace/ui/lib/utils";

const googleSignInButtonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Google standard light colorway: white surface, #DADCE0 border,
        // #3C4043 label. Fixed colors — the brand colorway must not invert
        // with the app theme.
        light:
          "border border-[#dadce0] bg-white text-[#3c4043] hover:bg-[#f8f9fa]",
        // Google standard dark colorway: #131314 surface, #8E918F border,
        // #E3E3E3 label.
        dark: "border border-[#8e918f] bg-[#131314] text-[#e3e3e3] hover:bg-[#2d2f31]",
      },
      size: {
        sm: "h-9 px-3 text-sm [&_svg]:size-[18px]",
        default: "h-10 px-4 text-sm [&_svg]:size-[18px]",
        lg: "h-10 px-6 text-sm [&_svg]:size-5",
      },
    },
    defaultVariants: {
      variant: "light",
      size: "default",
    },
  },
);

/** Official 4-color Google "G" (Google's standard 48×48 button asset paths). */
function GoogleGIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

type GoogleSignInButtonProps = Readonly<{
  /** Exact Google-required text, e.g. "Sign in with Google". */
  label?: string;
  pending?: boolean;
  disabled?: boolean;
  variant?: VariantProps<typeof googleSignInButtonVariants>["variant"];
  size?: VariantProps<typeof googleSignInButtonVariants>["size"];
  className?: string;
  onClick?: () => void;
}>;

export function GoogleSignInButton({
  label = "Sign in with Google",
  pending = false,
  disabled = false,
  variant = "light",
  size = "default",
  className,
  onClick,
}: GoogleSignInButtonProps) {
  return (
    <>
      <button
        type="button"
        data-slot="google-sign-in-button"
        data-variant={variant}
        data-size={size}
        className={cn(googleSignInButtonVariants({ variant, size, className }))}
        aria-busy={pending}
        disabled={disabled || pending}
        onClick={onClick}
      >
        <GoogleGIcon />
        <span>{label}</span>
      </button>
      {pending && (
        <span role="status" className="sr-only">
          Connecting to Google…
        </span>
      )}
    </>
  );
}
