"use client";

import { billMemberSummaries } from "@workspace/games-convex-backend/convex/lib/billSummaryMath";
import type { BillSummary } from "@workspace/games-convex-backend/convex/lib/billSummaryMath";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";


import { MemberShareHistory } from "@/components/member-share-history";
import { formatMoney } from "@/lib/settlement";

export function TripSummary({
  groupId,
  members,
  summary,
  currency,
}: {
  groupId: string;
  members: { id: string; name: string }[];
  summary: BillSummary;
  currency: string;
}) {
  const summaries = billMemberSummaries(
    summary,
    members.map((m) => m.id),
  );
  const money = (cents: number) => formatMoney(cents, currency);

  return (
    <Card className="gap-3 py-4">
      <CardHeader className="gap-1 px-4">
        <CardTitle>Trip summary</CardTitle>
        <p className="text-2xl font-bold font-mono">
          {money(summary.totalCents)}
        </p>
        <p className="text-sm text-muted-foreground">
          Total spent · {members.length} people · {summary.expenseCount}{" "}
          expenses
        </p>
      </CardHeader>
      <CardContent className="space-y-3 px-4">
        <div className="grid gap-2 sm:grid-cols-2">
          {summaries.map((summary) => (
            <section
              key={summary.memberId}
              className="min-w-0 space-y-2 rounded-lg border p-3"
            >
              <h3 className="font-semibold wrap-anywhere">
                {members.find((m) => m.id === summary.memberId)?.name}
              </h3>
              <div
                className={`flex min-h-16 flex-col justify-center rounded-md border px-3 py-2 ${
                  summary.netCents > 0
                    ? "border-green-300 bg-green-50 text-green-950 dark:border-green-800 dark:bg-green-950/40 dark:text-green-100"
                    : summary.netCents < 0
                      ? "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                      : "border-border bg-muted/50 text-foreground"
                }`}
              >
                {summary.netCents !== 0 && (
                  <p className="text-xs font-medium uppercase tracking-wide">
                    {summary.netCents > 0 ? "Still receives" : "Still owes"}
                  </p>
                )}
                <p className="font-mono text-xl font-bold wrap-anywhere">
                  {summary.netCents === 0
                    ? "Settled"
                    : money(Math.abs(summary.netCents))}
                </p>
              </div>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between gap-2">
                  <dt>Already paid</dt>
                  <dd className="font-mono">{money(summary.paidCents)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Your share</dt>
                  <dd className="font-mono font-semibold">
                    {money(summary.shareCents)}
                  </dd>
                </div>
                {(summary.sentCents > 0 || summary.receivedCents > 0) && (
                  <>
                    <div className="flex justify-between gap-2">
                      <dt>Repayments sent</dt>
                      <dd className="font-mono">{money(summary.sentCents)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Repayments received</dt>
                      <dd className="font-mono">
                        {money(summary.receivedCents)}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
              <Accordion className="text-sm">
                <AccordionItem
                  value={`share-${summary.memberId}`}
                  className="border-0"
                >
                  <AccordionTrigger className="cursor-pointer py-2 hover:no-underline">
                    Why is this my share?
                  </AccordionTrigger>
                  <AccordionContent className="pb-0">
                    <MemberShareHistory
                      groupId={groupId}
                      memberId={summary.memberId}
                      members={members}
                      currency={currency}
                    />
                    {summary.shareCents === 0 && (
                      <p className="mt-2 text-muted-foreground">
                        No cost allocated yet.
                      </p>
                    )}
                    <p className="mt-2 text-xs text-muted-foreground">
                      Leftover cents go to the first selected participants.
                    </p>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </section>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Already paid means expenses paid to shops, restaurants, etc. Your
          share is your actual trip cost. Repayments only change what remains to
          settle.
        </p>
      </CardContent>
    </Card>
  );
}
