"use client";

import { useState, useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { PILL, PILL_ICON } from "./pill";

/* Cookie lock (PRD §3C): readable client-side to restore the voted state
 * after reloads; snapshot form keeps SSR/hydration consistent. */
const subscribeNoop = () => () => undefined;
const readVotedCookie = () =>
  document.cookie
    .split("; ")
    .find((row) => row.startsWith("dq_upvoted="))
    ?.split("=")[1] ?? "";

export function UpvoteButton({
  quoteId,
  initialCount,
}: {
  quoteId: string;
  initialCount: number;
}) {
  const votedId = useSyncExternalStore(subscribeNoop, readVotedCookie, () => "");
  const [count, setCount] = useState(initialCount);
  const [voted, setVoted] = useState(false);
  const [pending, setPending] = useState(false);

  const isVoted = voted || votedId === quoteId;

  const upvote = async () => {
    if (isVoted || pending) return;
    setPending(true);
    try {
      const res = await fetch("/api/upvote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quoteId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { upvotes: number };
        setCount(data.upvotes);
      }
      // 200 sets the lock cookie; 429 means it was already locked — either
      // way this browser has now voted for this quote in this window.
      setVoted(true);
    } catch {
      // Offline — revert silently; the count stays server-authoritative.
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void upvote()}
      disabled={isVoted || pending}
      aria-label={isVoted ? "Already upvoted" : "Upvote quote"}
      className={`${PILL} ${isVoted ? "text-rose-300" : ""} disabled:pointer-events-none`}
    >
      <Heart className={`${PILL_ICON} ${isVoted ? "fill-rose-400 text-rose-400" : ""}`} />
      {count}
    </button>
  );
}
