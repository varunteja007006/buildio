export type LegalApp = {
  name: string;
  purpose: string;
  data: string;
  storage: string;
  sharing: string;
  retention: string;
  privacyEffectiveDate?: string;
  services: string;
  terms: string;
  google?: boolean | "games";
};

export const LEGAL_APPS = {
  "poker-planner": {
    name: "Poker Planner",
    google: "games",
    purpose:
      "Poker Planner helps teams estimate work together using planning poker rooms and votes.",
    data: "We process display names, room identifiers, participants, stories, estimation votes, and room activity to run shared planning sessions.",
    storage:
      "Guest identity and display preferences are saved in your browser. Room and voting data are stored in Convex. Optional Google sign-in creates a separate profile so you can reopen your rooms on other devices. Guest rooms stay with the guest profile.",
    sharing:
      "Other participants can see the room information and revealed estimates. Keep room links private and avoid putting confidential work details in a room.",
    privacyEffectiveDate: "15 December 2026",
    retention:
      "We clear reactions after one hour. An unfinished story and its votes expire after two hours without voting or anyone connected to the room. Completed stories and votes expire after seven days. Cleanup runs hourly for unfinished stories and reactions and daily for completed stories. Rooms and profiles remain available.",
    services:
      "Convex provides realtime data storage; the website hosting provider delivers the app and may process technical request logs.",
    terms:
      "Estimates are planning aids, not delivery commitments. Hosts are responsible for sharing rooms with the intended team.",
  },
  scribble: {
    name: "Scribble",
    google: "games",
    purpose:
      "Scribble is a multiplayer drawing and guessing game with shared rooms, rounds, and chat.",
    data: "We process display names, room membership, drawings, guesses, chat messages, scores, and game activity to run the game.",
    storage:
      "Guest identity and appearance preferences are stored in your browser. Room and game data are stored in Convex. Optional Google sign-in creates a separate profile so you can reopen your rooms on other devices. Guest rooms stay with the guest profile.",
    sharing:
      "Drawings, guesses, display names, scores, and messages are visible to other people in the room according to the game rules. Room links can be forwarded by participants.",
    privacyEffectiveDate: "15 December 2026",
    retention:
      "We check hourly for chat messages, guesses, and drawing strokes older than 24 hours. We keep the current canvas during play. Starting a new match replaces the last result. Otherwise, daily cleanup removes finished matches and scores after seven days. Rooms, settings, and profiles remain available.",
    services:
      "Convex provides realtime data storage; the website hosting provider delivers the app and may process technical request logs.",
    terms:
      "Keep drawings and chat appropriate for everyone in your room. Do not submit abusive content or content you do not have permission to share.",
  },
  billezy: {
    name: "Billezy",
    google: "games",
    purpose:
      "Billezy helps groups record shared expenses, calculate balances, and track repayments.",
    data: "We process bill groups, participant names, optional payment details, expenses, amounts, splits, and repayment records to calculate group balances.",
    storage:
      "Group records are stored in Convex. Guest history saves group identifiers and names in this browser. Google sign-in saves a separate list of recently opened group links and viewing times in Convex for access across devices.",
    sharing:
      "Anyone with a group link can view group information and edit expenses or repayment records. Only enter payment details that you are comfortable sharing with everyone who may receive the link.",
    retention:
      "Groups are subject to the app's six-month expiry policy. Deleted expenses have app-specific trash controls. Removing a link from either recent list leaves the group intact. Synced links are removed when the group is deleted.",
    services:
      "Convex stores group and expense records; the website hosting provider delivers the app and may process technical request logs.",
    terms:
      "Billezy records balances; it does not move money or guarantee repayment. Check amounts and payees yourself before making payments outside the app.",
  },
  "housie-game": {
    name: "Housie",
    purpose:
      "Housie is a Housie / Tambola number caller that displays randomly called numbers and game progress.",
    data: "The app handles the current number sequence, called numbers, game settings, and appearance preferences to run and resume a game.",
    storage:
      "Solo game state, preferences, and private host controls are saved in browser local storage. Sharing a room or starting autopilot stores its called numbers and draw schedule in Convex. There is no account or Google sign-in flow.",
    sharing:
      "Anyone with a room link can watch its called numbers and autopilot status live and forward the link. Only the host browser can draw, reset, or change autopilot. Keep room links private if needed. Cross-app and external links have their own privacy practices.",
    privacyEffectiveDate: "15 December 2026",
    retention:
      "A daily check deletes shared rooms after seven days without a draw, reset, or autopilot change. Viewing a room does not extend its lifetime. Reset clears called numbers and pauses autopilot while keeping the link. A scheduled draw keeps the room active even if you close the tab. Clearing site storage removes host controls but does not delete the room or pause autopilot.",
    services:
      "Netlify hosts the app and Convex stores shared rooms, streams live updates, and schedules autopilot draws. These providers may process technical connection logs. The number caller does not require a personal profile.",
    terms:
      "This is an entertainment tool. Organizers are responsible for game rules, prizes, and compliance with rules that apply to their activity; the app does not take bets or process prize payments.",
  },
  book: {
    name: "Book",
    google: true,
    purpose:
      "Book is a reading and note workspace for organizing books, topics, folders, favourites, and rich-text notes.",
    data: "We process book information, note content, topics, folders, favourites, and Google account details needed to sign in.",
    storage:
      "Google sign-in is required to open the shared library. Convex stores workspace and authentication data. Browser storage remembers selections and appearance.",
    sharing:
      "The current workspace includes shared backend collections and must not be treated as a private per-user vault. Do not store sensitive or confidential notes. Other users of the deployment may access shared workspace content.",
    retention:
      "Content remains until removed through available controls or by the operator. There is no promised automatic expiry period. Clearing browser preferences does not remove saved notes.",
    services:
      "Convex stores workspace and authentication records. The deployment's website hosting provider may process technical request logs.",
    terms:
      "Only save material you have permission to use. Keep another copy of important notes; this shared workspace is not a confidential document repository or a backup service.",
  },
  "expense-tracker": {
    name: "Expense Tracker",
    purpose:
      "Expense Tracker helps you record expenses and income, manage budgets, import statements, and review spending insights.",
    data: "We process account/profile details, financial entries, categories, budgets, preferences, uploaded statements, extracted transactions, and support requests to provide these features.",
    storage:
      "PostgreSQL stores account and financial records; Valkey/Redis supports sessions; S3-compatible storage holds statement files. Authentication uses session cookies. Browser storage may retain interface preferences.",
    sharing:
      "When you request AI statement extraction, statement content is sent through Vercel AI Gateway to the selected model provider. Treat uploaded statements as sensitive and review extracted results. Transaction data is not obtained from Google sign-in.",
    retention:
      "Records remain until removed with available app controls or by the operator. Removal behavior varies by record type; there is no single automatic deletion period. Ask us about account deletion, retained records, and backups.",
    services:
      "The configured database, Valkey/Redis, S3-compatible storage, website host, Resend for account email, and Vercel AI Gateway/model providers process the information required for their features.",
    terms:
      "This is a tracking tool, not financial, investment, or tax advice. Verify imports, AI extraction, balances, and reports against your original statements. Do not upload other people's financial records without permission.",
    google: true,
  },
  "cortex-ai": {
    name: "Cortex",
    purpose:
      "Cortex lets you chat with documents, retrieve relevant content, build AI agents, and extract structured information.",
    data: "We process account details, workspace membership, documents, extracted text, embeddings, chats, prompts, agent settings, connector credentials, and audit records to provide your workspace features.",
    storage:
      "PostgreSQL stores workspace and authentication records; configured object storage holds uploaded files. Authentication uses session cookies. Browser storage may retain interface preferences.",
    sharing:
      "Prompts, document excerpts, and extraction or embedding inputs are sent through configured AI services, including Vercel AI Gateway and the selected model providers. Connected tools and databases receive requests you configure. Workspace members may see shared content according to their access. Google sign-in identity data is used for authentication, not as document-training material.",
    retention:
      "Mutable records may move to trash before permanent deletion where supported. Audit/version records can be retained separately. Clearing a chat or browser storage does not necessarily delete uploaded files, derived data, or provider records. Ask us about account removal and retained records.",
    services:
      "The configured database, object/upload storage, website host, Vercel AI Gateway/model providers, and external connectors process data needed for the features you use. Provider retention and processing policies also apply.",
    terms:
      "AI responses and extractions may be wrong. Review outputs and tool actions before relying on them. Only upload documents and connect services you are authorized to use; avoid secrets or sensitive material that should not reach the selected providers.",
    google: true,
  },
  "e2e-pms": {
    name: "E2E PMS",
    purpose:
      "E2E PMS is a sourcing demo for requests for quotes, suppliers, contracts, procurement tasks, and typed or spoken workspace commands.",
    data: "We process demo sessions, RFQ drafts and revisions, saved views, submitted commands, transcripts, preferences, and AI audit records. Voice features access the microphone when enabled.",
    storage:
      "SQLite stores demo data locally; the hosted demo also uses Netlify Blobs for drafts, history, saved views, and audit entries. Session cookies support sign-in and browser storage remembers voice preferences. No Google sign-in is currently configured.",
    sharing:
      "The supplied login is a shared demo account, so other people using it may see its records. Browser speech recognition may use the browser vendor's service. AI/Compare transcription sends recorded audio through Vercel AI Gateway to the selected provider; AI commands and draft edits send submitted text and relevant workspace context. Microphone permission can be revoked in browser settings.",
    retention:
      "Submitted commands, draft revisions, transcripts, and audit records can remain in history. Cancelled recordings and drafts before submission are excluded from that history. In-memory demo data can reset; there is no guaranteed preservation period. Contact us to request removal of submitted data.",
    services:
      "Netlify hosting/Blobs, SQLite, the browser's speech service, and Vercel AI Gateway/model providers support the demo. Only use sample data, not real procurement secrets or personal recordings.",
    terms:
      "This is a demonstration, not a live procurement or contracting service. AI approval or draft actions do not create a purchase order or binding supplier contract. Review voice commands and draft changes before applying them.",
  },
  "meal-card-finder": {
    name: "Meal Card Finder",
    purpose:
      "Meal Card Finder searches the Pluxee Meal Card outlet directory by city, outlet name, and PIN code.",
    data: "We process your selected city, outlet search text, PIN codes, and pagination to retrieve matching public merchant listings. We do not ask for a meal card number, payment details, or an account.",
    storage:
      "Search requests pass through the app server. Public city and merchant results may be cached temporarily. The app does not maintain a personal search-history account or use Google sign-in.",
    sharing:
      "City and outlet-name queries may be forwarded to the upstream Pluxee directory. PIN-code searches filter cached merchant listings on the app server. Directions links open external map services with their own policies.",
    retention:
      "Search inputs are handled for the request; public directory caches expire. Website and upstream providers may retain technical request logs under their own policies. Do not put personal information in search text.",
    services:
      "The website host and upstream Pluxee merchant directory process directory requests. External map services are contacted when you open directions.",
    terms:
      "This is an independent directory tool, not Pluxee or a payment service. Listings may be incomplete or outdated. Confirm card acceptance, opening times, and location with the merchant before travelling or paying.",
  },
  portfolio: {
    name: "Varun Teja K",
    purpose:
      "This portfolio presents Varun Teja K's engineering experience, projects, and contact links.",
    data: "Reading the portfolio requires no account. If you contact me through email or another linked service, I receive the information you choose to send and use it to respond.",
    storage:
      "The site may store appearance preferences in your browser. It does not implement Google sign-in or maintain a visitor profile database.",
    sharing:
      "Project, social, map, and email links open external services. Those services process information under their own policies when you visit or contact them.",
    retention:
      "Browser preferences remain until cleared or replaced. Correspondence may be retained to handle your request; contact me to ask about removal. The website host may retain technical request logs.",
    services:
      "The website hosting provider delivers the portfolio. Linked email, social, and project services are separate from this site.",
    terms:
      "Project descriptions and examples are informational. Third-party names and marks belong to their owners. Contact me before reusing original portfolio material beyond what applicable law or an explicit licence permits.",
  },
  eggsy: {
    name: "Eggsy",
    purpose:
      "Eggsy is an egg-count tracker: create a grid, mark eggs as used, and reset the count on your device.",
    data: "The app handles your egg count and checked grid positions to remember progress. It also reads task text from its configured Convex backend. No account or Google sign-in is currently implemented.",
    storage:
      "Egg counts and checked positions are saved locally using AsyncStorage. The current tracker does not upload that grid to Convex. A backend connection is still made to retrieve task text.",
    sharing:
      "There is no in-app profile or shared egg grid. Network providers may process connection metadata for backend requests. More Apps links open external websites in your system browser.",
    retention:
      "Local progress remains until replaced, cleared in the device's app storage settings, or removed with the app. Reset All clears check marks but keeps the grid. Clearing local storage does not remove backend task records.",
    services:
      "Convex serves task text and may process technical connection metadata. The website host delivers these public information pages. Your device stores tracker progress locally.",
    terms:
      "Eggsy is a counting aid, not food-safety, nutrition, or expiry advice. Check food condition and storage guidance yourself. Device data may be lost; the app is not a backup service.",
  },
} satisfies Record<string, LegalApp>;

export type LegalAppId = keyof typeof LEGAL_APPS;
