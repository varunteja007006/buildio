export function estimateGameMinutes(players, rounds, timer) {
  if (
    !Number.isInteger(players) ||
    players < 2 ||
    !Number.isInteger(rounds) ||
    rounds < 1 ||
    rounds > 20 ||
    !Number.isInteger(timer) ||
    timer < 30 ||
    timer > 300
  )
    return null;
  return Math.ceil((players * rounds * (timer + 3.5)) / 60);
}
