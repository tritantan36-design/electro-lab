import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ElectrolyteTemplateEditor } from "@/src/ui/settings/ElectrolyteTemplateEditor";

const noop = () => undefined;
const props = { reactionTitle: "NO₂⁻ → 肟", status: "默认母版", isExisting: true, name: "NaOH / NaNO₂（1 M）", text: "1 M NaOH + 0.1 M NaNO₂ + 60 μL CYC", onNameChange: noop, onTextChange: noop, onCancel: noop, onSave: noop, onCopy: noop, onDelete: noop };

describe("electrolyte template editor presentation", () => {
  it("groups existing fields and read-only status, with low frequency actions below save", () => {
    const html = renderToStaticMarkup(<ElectrolyteTemplateEditor {...props} />);
    for (const label of ["默认母版", "母版名称", "电解液配方", props.text, "所属反应固定", "保存不会修改已有实验或历史记录"]) expect(html).toContain(label);
    for (const label of ["基础信息", "配方内容", "电解液文本", "不包含未保存的修改"]) expect(html).not.toContain(label);
    expect(html).toContain('rows="3"');
    expect(html.indexOf("复制母版")).toBeGreaterThan(html.indexOf("保存母版"));
    expect(html.indexOf("删除母版")).toBeGreaterThan(html.indexOf("保存母版"));
    expect(html).toContain('class="secondary-button danger"');
  });
  it("hides copy/delete and saved default status when creating an unsaved template", () => {
    const html = renderToStaticMarkup(<ElectrolyteTemplateEditor {...props} isExisting={false} name="" text="" />);
    expect(html).toContain("保存母版");
    for (const label of ["复制母版", "删除母版", "默认母版", "母版操作"]) expect(html).not.toContain(label);
  });
});
