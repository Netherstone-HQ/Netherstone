import "./onboarding.css";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { exit, onBackButtonPress } from "@tauri-apps/api/app";
import { XIcon } from "lucide-react";

import { WindowTitleBar } from "@/components/WindowTitleBar";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/tooltip";
import { openEditorFile } from "@/lib/open-editor-file";
import { IS_PHONE } from "@/components/phone/phone-shell";
import { IS_ANDROID, IS_MOBILE } from "@/lib/platform";
import { cn } from "@/lib/utils";
import { useSettingsStore } from "@/store/settings";
import { useSyncStore } from "@/store/sync";
import { AppearanceStep } from "./AppearanceStep";
import { copy } from "./copy";
import { ReadyStep } from "./ReadyStep";

// With the assistant's setup, which only this step and Settings show.
const AssistantStep = lazy(() =>
  import("./AssistantStep").then((module) => ({ default: module.AssistantStep })),
);
import { SyncStep } from "./SyncStep";
import type { VaultChoice } from "./create-vault";
import { VaultStep } from "./VaultStep";
import { addStartHere } from "./start-here";
import { StepProgress } from "./StepLayout";
import { WelcomeStep } from "./WelcomeStep";

type Step = "welcome" | "vault" | "appearance" | "sync" | "assistant" | "ready";

/** How long the flow takes to fade into the app. Matches .onboarding-leave. */
const LEAVE_MS = 220;

/**
 * The first-run welcome: picks or creates a vault, a theme and, optionally,
 * sync and the assistant, then hands over to the app. Shown until it has been finished once.
 * `onClose` is given when the tour was started again from Settings.
 */
export function Onboarding({
  onDone,
  onClose,
}: {
  onDone: () => void;
  onClose?: () => void;
}) {
  const [step, setStep] = useState<Step>("welcome");
  const [vault, setVault] = useState<VaultChoice | null>(null);
  const [assistantOn, setAssistantOn] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const completeOnboarding = useSettingsStore((s) => s.completeOnboarding);

  const steps: Step[] = ["vault", "appearance", "sync", "assistant", "ready"];

  function next() {
    const index = steps.indexOf(step as Exclude<Step, "welcome">);
    setStep(step === "welcome" ? steps[0] : steps[index + 1]);
  }

  function back() {
    const index = steps.indexOf(step as Exclude<Step, "welcome">);
    setStep(index <= 0 ? "welcome" : steps[index - 1]);
  }

  // Android's Back steps back through the tour, then closes a replayed tour
  // or leaves the app.
  const onSystemBack = useRef(() => {});
  onSystemBack.current = () => {
    if (step !== "welcome") back();
    else if (onClose) onClose();
    else void exit();
  };
  useEffect(() => {
    if (!IS_ANDROID) return;
    const listening = onBackButtonPress(() => onSystemBack.current()).catch(() => null);
    return () => {
      void listening.then((listener) => listener?.unregister());
    };
  }, []);

  async function chooseVault(choice: VaultChoice) {
    const sync = useSyncStore.getState();
    if (sync.vaultPath !== choice.path) await sync.load(choice.path);
    setVault(choice);
    setStep("appearance");
  }

  async function finish(addGuide: boolean) {
    completeOnboarding();
    try {
      const guide =
        vault?.startHerePath ??
        (vault && addGuide ? await addStartHere(vault.path) : null);
      if (guide) await openEditorFile(guide);
    } catch (error) {
      console.error("[Netherstone] Couldn't open Start here:", error);
    }
    setLeaving(true);
    window.setTimeout(onDone, LEAVE_MS);
  }

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col bg-background text-foreground",
        IS_PHONE && "h-dvh pt-safe-top pb-safe-bottom",
        leaving && "onboarding-leave",
      )}
    >
      {/* Phones and tablets have no window to move or close. */}
      {IS_MOBILE ? null : (
        <div className="absolute inset-x-0 top-0 z-10">
          <WindowTitleBar bare />
        </div>
      )}
      {onClose ? (
        <Hint label={copy.common.close} side="bottom">
          <Button
            variant="ghost"
            size={IS_PHONE ? "icon-lg" : "icon-sm"}
            className={cn(
              "tauri-no-drag absolute z-20 text-muted-foreground",
              // On a phone, under the status bar and clear of the step dots.
              IS_PHONE ? "top-safe-top right-4 mt-3" : "top-1.5 left-2",
            )}
            aria-label={copy.common.close}
            onClick={onClose}
          >
            <XIcon />
          </Button>
        </Hint>
      ) : null}

      {step === "welcome" ? (
        <WelcomeStep onStart={next} />
      ) : (
        <div className={cn("flex min-h-0 flex-1 flex-col", !IS_PHONE && "pt-9")}>
          <StepProgress.Provider
            value={{
              index: steps.indexOf(step),
              total: steps.length,
            }}
          >
            {step === "vault" ? (
              <VaultStep onBack={back} onChoose={(choice) => void chooseVault(choice)} />
            ) : step === "appearance" ? (
              <AppearanceStep onBack={back} onNext={next} />
            ) : step === "sync" && vault ? (
              <SyncStep vaultPath={vault.path} onBack={back} onNext={next} />
            ) : step === "assistant" && vault ? (
              <Suspense fallback={null}>
                <AssistantStep
                  vaultPath={vault.path}
                  onBack={back}
                  onNext={(on) => {
                    setAssistantOn(on);
                    next();
                  }}
                />
              </Suspense>
            ) : vault ? (
              <ReadyStep
                vault={vault}
                replay={onClose !== undefined}
                assistantOn={assistantOn}
                onBack={back}
                onFinish={(addGuide) => void finish(addGuide)}
              />
            ) : null}
          </StepProgress.Provider>
        </div>
      )}
    </div>
  );
}

