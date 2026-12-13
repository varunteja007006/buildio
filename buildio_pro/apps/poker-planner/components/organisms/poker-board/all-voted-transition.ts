type VoteSnapshot = Readonly<{
  complete: boolean;
  voters: ReadonlySet<string>;
}>;

export function completedByNewVote(
  previous: VoteSnapshot | null,
  current: VoteSnapshot,
) {
  return (
    previous !== null &&
    !previous.complete &&
    current.complete &&
    [...current.voters].some((userId) => !previous.voters.has(userId))
  );
}
