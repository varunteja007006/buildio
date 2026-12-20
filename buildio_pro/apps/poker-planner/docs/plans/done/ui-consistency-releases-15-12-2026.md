---
model: gpt-6.3-astra
last-updated: 15-12-2026
user: varun
---

# Poker Planner UI consistency releases

Fix findings in order. Check each change, run the production build/deploy, confirm the live release, and report its result before starting the next item. Preserve existing unrelated edits. No commits or pushes requested.

| Item | Fix                                                                  | Status | Validation / release                                                                                                                                                                              |
| ---- | -------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Match host crowns in member rows and legend                          | done   | ESLint, Prettier, production build/deploy passed; HTTP 200. [Release](https://6b21764f7588d4ac82037cd8--pkrplnr.netlify.app)                                                                      |
| 2    | Use Lucide vote/thinking status icons                                | done   | ESLint, Prettier, production build/deploy passed; HTTP 200. [Release](https://6b2176da9c0750994a46418d--pkrplnr.netlify.app)                                                                      |
| 3    | Match default avatar in header, member list, and profile picker      | done   | Focused ESLint/Prettier, Poker/web typechecks, production build/deploy passed; HTTP 200. [Release](https://6b2177bd6e165bf5b109fe5e--pkrplnr.netlify.app)                                         |
| 4    | Match coffee vote labels in cards and results; label the icon button | done   | ESLint/Prettier, Poker typecheck, production build/deploy passed; HTTP 200. [Release](https://6b2178d61a3955c7fed54f96--pkrplnr.netlify.app)                                                      |
| 5    | Match navbar action button sizes                                     | done   | ESLint/Prettier, production build/deploy passed; HTTP 200. [Release](https://6b217971edf98077e712e8f6--pkrplnr.netlify.app)                                                                       |
| 6    | Match lobby and room Copy button styling                             | done   | Focused ESLint/Prettier, Poker/web typechecks, production build/deploy passed; HTTP 200. [Release](https://6b217a0d5022613f51ef4d2d--pkrplnr.netlify.app)                                         |
| 7    | Standardize room action tooltips                                     | done   | ESLint, Prettier, Poker and web typechecks and production build passed. HTTP 200 and matching production JavaScript. [Release](https://6b217af255d99b2f4310b84f--pkrplnr.netlify.app)             |
| 8    | Right-align room actions after wrapping                              | done   | ESLint, Prettier, Poker typecheck and production build passed. HTTP 200 and matching production JavaScript. [Release](https://6b217c317b238e3ccbec2d5d--pkrplnr.netlify.app)                      |
| 9    | Correct the reaction label to “Side cannons”                         | done   | ESLint, Prettier, Poker typecheck and production build passed. HTTP 200 and corrected wording verified in production JavaScript. [Release](https://6b217cacee24c06c5b06f056--pkrplnr.netlify.app) |

Prefer Poker Planner options on shared components so the releases do not change other apps' defaults. Frontend presentation fixes do not need a backend deployment.
