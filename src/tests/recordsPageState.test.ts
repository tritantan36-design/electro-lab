import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  defaultRecordFilters,
  recordsPageUiReducer,
  type RecordsPageUiState,
} from "@/src/hooks/useRecordsPageState";

function initialState(): RecordsPageUiState {
  return {
    filters: defaultRecordFilters(),
    openSheet: null,
  };
}

describe("records page UI state", () => {
  it("never restores the removed hidden query filter", () => {
    const filters = defaultRecordFilters({
      query: "invisible legacy query",
      materialName: "Bi-CeOx",
      reactionTemplateId: "no3-to-nh3",
      sort: "potentialAsc",
    });
    expect(filters).toMatchObject({
      query: "",
      materialName: "Bi-CeOx",
      reactionTemplateId: "no3-to-nh3",
      sort: "potentialAsc",
    });
  });

  it("owns material, reaction, status and sort in one filter state", () => {
    const patched = recordsPageUiReducer(initialState(), {
      type: "patch-filters",
      patch: {
        materialName: "Cu/N-C",
        reactionTemplateId: "no2-to-nh3",
        quickFilter: "needsReview",
        sort: "feDesc",
      },
    });
    expect(patched.filters).toMatchObject({
      materialName: "Cu/N-C",
      reactionTemplateId: "no2-to-nh3",
      quickFilter: "needsReview",
      sort: "feDesc",
    });
  });

  it("clear resets visible filters and sort while preserving trash mode", () => {
    const populated = recordsPageUiReducer(initialState(), {
      type: "patch-filters",
      patch: {
        materialName: "Bi-CeOx",
        reactionTemplateId: "no3-to-nh3",
        timeFilter: "last30",
        customStart: "2026-07-01",
        customEnd: "2026-07-31",
        sort: "yieldDesc",
        quickFilter: "modified",
        showTrash: true,
      },
    });
    const cleared = recordsPageUiReducer(populated, { type: "clear-filters" });
    expect(cleared.filters).toEqual({
      query: "",
      materialName: "",
      reactionTemplateId: "all",
      timeFilter: "all",
      customStart: "",
      customEnd: "",
      sort: "createdDesc",
      quickFilter: "all",
      showTrash: true,
    });
  });

  it("allows only one Records filter sheet at a time", () => {
    const reaction = recordsPageUiReducer(initialState(), { type: "open-sheet", sheet: "reaction" });
    const customDate = recordsPageUiReducer(reaction, { type: "open-sheet", sheet: "customDate" });
    const closed = recordsPageUiReducer(customDate, { type: "close-sheet" });
    expect(reaction.openSheet).toBe("reaction");
    expect(customDate.openSheet).toBe("customDate");
    expect(closed.openSheet).toBeNull();
  });

  it("keeps delete, derived edit and detail navigation outside the UI hook", () => {
    const hookSource = readFileSync("src/hooks/useRecordsPageState.ts", "utf8");
    const businessHookSource = readFileSync("src/hooks/useElectroLab.ts", "utf8");
    const pageSource = readFileSync("src/ui/pages/RecordsPage.tsx", "utf8");
    const calculateSource = readFileSync("src/ui/pages/CalculatePage.tsx", "utf8");

    expect(hookSource).not.toContain("softDelete");
    expect(hookSource).not.toContain("prepareDerivedRecord");
    expect(hookSource).not.toContain("useRecordDetailNavigation");
    expect(pageSource).toContain("lab.softDelete");
    expect(pageSource).toContain("lab.prepareDerivedRecord");
    expect(pageSource).toContain("useRecordDetailNavigation");
    expect(pageSource).not.toContain("lab.updateRecord");
    expect(pageSource).not.toContain("EditRecordPage");
    expect(businessHookSource).not.toContain("const updateRecord");
    expect(businessHookSource).not.toContain("const duplicateRecord");
    expect(calculateSource).not.toContain("复制本条记录");
  });
});
