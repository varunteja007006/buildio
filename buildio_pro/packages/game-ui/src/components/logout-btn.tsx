"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { useConvexAuth } from "convex/react";
import { Power } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useUserStore } from "../lib/store/user.store";

export function LogoutBtn() {
  const { isAuthenticated } = useConvexAuth();
  const { userToken } = useUserStore();
  const { signOut } = useAuthActions();
  const [exiting, setExiting] = useState(false);
  if (!userToken) return null;
  const label = isAuthenticated ? "Sign out" : "Leave guest profile";

  const resetBtn = async () => {
    setExiting(true);
    try {
      if (isAuthenticated) await signOut();
      else localStorage.removeItem("userToken");
      window.location.replace("/");
    } catch {
      toast.error("Could not sign out. Please try again.");
      setExiting(false);
    }
  };

  const buttonClassName = exiting
    ? "cursor-pointer animate-out fade-out slide-out-to-top-32 duration-500 ease-spring"
    : "cursor-pointer animate-in fade-in slide-in-from-top-32 duration-700 ease-spring";
  const buttonStyle = exiting
    ? undefined
    : { animationDelay: "400ms", animationFillMode: "backwards" };

  return (
    <Tooltip>
      <AlertDialog>
        <AlertDialogTrigger
          render={
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  aria-label={label}
                  disabled={exiting}
                  size="icon"
                  className={buttonClassName}
                  style={buttonStyle}
                >
                  <Power />
                </Button>
              }
            />
          }
        />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{label}?</AlertDialogTitle>
            <AlertDialogDescription>
              {isAuthenticated
                ? "Sign in again with Google to get back to your rooms. Any previous guest profile will be restored."
                : "This removes the guest profile from this browser. You may lose access to rooms you joined as a guest."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={resetBtn}>Continue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <TooltipContent>
        <p>{label}</p>
      </TooltipContent>
    </Tooltip>
  );
}
