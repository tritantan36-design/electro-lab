import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { db, ensureSeedData } from "@/src/database/db";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import { SettingsPageContent } from "@/src/ui/settings/SettingsPageContent";
import { appBackController } from "@/src/navigation/backController";
import { FE_RANGE_PREFERENCE_KEY, saveFeRangeThreshold } from "@/src/features/experiments/reliability";
import { experimentInput, insightFixtures } from "./phase7eData";
import "@/app/globals.css";

await db.delete();
await db.open();
await ensureSeedData();
await db.experimentRecords.bulkPut(insightFixtures());
await db.experimentDrafts.put({ ...experimentInput, id: "active", updatedAt: new Date().toISOString() });
saveFeRangeThreshold(2.5);
let currentLab: ReturnType<typeof useElectroLab> | undefined;

const reactionTemplateTest = {
  snapshot: async () => {
    // Compare draft business fields, excluding only its autosave clock.
    const drafts = (await db.experimentDrafts.toArray()).map(({ updatedAt, ...draft }) => { void updatedAt; return draft; });
    return {
      templates: await db.reactionTemplates.toArray(),
      records: await db.experimentRecords.toArray(),
      revisions: await db.experimentRevisions.toArray(),
      curves: await db.standardCurves.toArray(),
      drafts,
      preferences: Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])),
    };
  },
  state: () => ({ input: currentLab!.input, template: currentLab!.template }),
  newExperiment: () => currentLab!.resetInput(),
  back: () => appBackController.handle(async () => { throw new Error("unexpected root exit"); }),
  failNextFeWrite: () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === FE_RANGE_PREFERENCE_KEY) {
        Storage.prototype.setItem = original;
        throw new Error("injected FE preference write failure");
      }
      return original.call(this, key, value);
    };
  },
};
declare global { interface Window { reactionTemplateTest: typeof reactionTemplateTest } }
window.reactionTemplateTest = reactionTemplateTest;

function TemplateTestApp() {
  const lab = useElectroLab();
  const [messages, setMessages] = useState<string[]>([]);
  useEffect(() => { currentLab = lab; }, [lab]);
  if (!lab.ready) return <p>Loading</p>;
  // The production Settings UI and production LabApi are not mocked.
  // Capture the supplied onToast contract without a short global toast lifetime.
  return <>
    <SettingsPageContent lab={lab} onToast={message => setMessages(current => [...current, message])}
      installAvailable={false} installed={false} online={false} onInstall={() => {}} />
    <output aria-label="模板操作消息">{messages.map((message, index) => <span key={index}>{message}</span>)}</output>
  </>;
}
createRoot(document.getElementById("root")!).render(<TemplateTestApp />);
