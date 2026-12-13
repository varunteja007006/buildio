"use client";

import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import { Link as LinkIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { BottleCircle } from "@/components/molecules/bottle-circle";
import { usePartyGame } from "@/hooks/use-party-game";

export function PartyGame() {
  const game = usePartyGame();
  const [shareStatus, setShareStatus] = useState("");

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setShareStatus("Link copied! Send it to plan your next game night.");
    } catch {
      setShareStatus(`Share this game: ${window.location.origin}`);
    }
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="Truth or Dare home">
          <span className="brand-symbol" aria-hidden="true">
            ↗
          </span>
          truth<span className="wordmark-or">or</span>dare
          <span className="brand-period">.</span>
        </Link>
        <button className="share-button" onClick={share}>
          <LinkIcon size={14} />
          Share the fun
        </button>
      </header>
      {shareStatus && (
        <p className="share-status" role="status">
          {shareStatus}
        </p>
      )}
      <main>
        <section className="hero">
          <h1 className="sr-only">Truth or Dare</h1>
          <p>Gather your favourite people. Let the bottle break the ice.</p>
        </section>
        <div className="spinner-stage">
          <BottleCircle
            rotation={game.rotation}
            isSpinning={game.isSpinning}
            round={game.round}
            onSpin={game.spin}
          />
        </div>
      </main>
      <MoreAppsFooter current="truth-or-dare" />
    </div>
  );
}
