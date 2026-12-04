// Every word the welcome flow shows, in one place so it can be read and
// edited on its own. The "Start here" shard new vaults get is in
// start-here.md next to this file.

import type { VaultFolderError } from "@/lib/commands/vault";

export const copy = {
  common: {
    back: "Back",
    continue: "Continue",
    skip: "Skip for now",
    /** The close button, shown when the tour is replayed from Settings. */
    close: "Close the welcome tour",
    /** Read out by screen readers on the step dots, e.g. "Step 2 of 5". */
    stepLabel: (step: number, total: number) => `Step ${step} of ${total}`,
  },

  welcome: {
    tagline: "Your knowledge, set in stone.",
    start: "Get started",
  },

  vault: {
    title: "Where should your knowledge live?",
    body: "A vault is a folder on your computer. Each shard in it is a document, saved as a Markdown file that any app can open.",
    phoneBody: "A vault is a folder of shards. Each shard is a document, saved as a Markdown file.",

    keep: {
      title: (name: string) => `Keep using ${name}`,
      description: "Carry on with the vault that's already open.",
    },
    create: {
      title: "Create a new vault",
      description: "Start fresh in a new folder.",
      phoneDescription: "Start fresh in a new folder on this phone.",
      nameLabel: "Name",
      defaultName: "My Vault",
      locationLabel: "Location",
      chooseLocation: "Choose a folder",
      choose: "Choose",
      change: "Change",
      submit: "Create vault",
    },
    open: {
      title: "Open a folder you already have",
      description: "Your files stay exactly where they are.",
    },
    sharedFolder: {
      title: "Use a folder other apps can open",
      description:
        "Keep the vault in your phone's storage, such as Documents. Your phone will ask for access.",
    },
    restore: {
      title: "Restore a synced vault",
      description: "Bring back a vault you synced on another device.",
      signInFirst: "Connect the GitHub account you synced with.",
      loading: "Looking for your synced vaults",
      empty: "No synced vaults on this account yet.",
      retry: "Try again",
      lastSynced: (when: string) => `Last synced ${when}`,
      neverSynced: "Not synced yet",
      locationLabel: "Restore to",
      submit: "Restore vault",
      working: "Downloading your vault",
      failed: "Couldn't download your vault. Try again.",
    },

    errors: {
      "vault-name-empty": "Give your vault a name.",
      "vault-name-invalid":
        'A vault name can\'t contain / \\ : * ? " < > | or end with a dot.',
      "vault-folder-not-empty":
        "There's already a folder with files in it under that name. Pick another name or location.",
      "vault-location-missing":
        "That location doesn't exist anymore. Choose another one.",
      unknown: "Couldn't create the vault. Try again, or pick another location.",
    } satisfies Record<VaultFolderError | "unknown", string>,
  },

  appearance: {
    title: "Choose how it looks",
    body: "You can change this any time in Settings.",
    moreThemes: "More themes",
    fewerThemes: "Fewer themes",
  },

  sync: {
    title: "Take your vault everywhere",
    body: "Sync keeps your vault the same on every device.",
    /** The rest is behind "How sync works", the same dialog as in Settings. */
    note: "A free GitHub account is all you need.",
    turnOn: "Turn on sync",
    working: "Setting up sync",
    done: "Sync is on. Your vault is backed up.",
    alreadyOn: "Sync is already on for this vault.",
    later: "You can turn it on later in Settings.",
  },

  assistant: {
    title: "Set up the AI assistant?",
    body: "It answers questions from your shards and suggests edits you check before they apply.",
    /** The provider rows and the "Free ways to start" line are Settings' own. */
    on: "The assistant is on.",
    model: "Model",
    /** Under the provider rows once the vault is on for AI. */
    vaultOn: (vault: string) =>
      `The assistant and connected AI apps can now use ${vault}. Change this in Settings › AI apps.`,
    later: "You can set it up later in Settings.",
  },

  ready: {
    title: "You're all set",
    bodyRestored: "Your vault is back and keeps syncing.",
    body: "Your vault is ready.",
    tips: {
      search: (shortcut: string) => `Press ${shortcut} to search across shards.`,
      blocks: "Type / in a shard to add headings, lists, tables and more.",
      canvas: "Switch to Canvas, in the bar on the far left, to sketch and draw.",
      /** Only when the assistant is on. */
      assistant: "Open the assistant with the chat button in the top bar.",
    },
    /** The same tips on a phone, each next to the button it names. */
    phoneTips: {
      search: "Search all your shards from the search bar at the top of the main screen.",
      blocks: "Add lists, tables, pictures and more with the Insert button above the keyboard.",
      canvas: "Start a drawing with the drawing button at the bottom of the main screen.",
      /** Only when the assistant is on. */
      assistant: "Open the AI assistant with the sparkle button at the top of a shard.",
    },
    /** Offered for vaults that didn't just get the guide. */
    addGuide: "Add the Start here guide to this vault",
    finish: "Open Netherstone",
  },
};
