"use client";

import { useState } from "react";
import { SingleSelectSheet } from "@/src/ui/shared/InteractionPrimitives";
import type { OximeNmrPeak, StandardCurveType } from "@/src/types/domain";
import type { CurveEditorSourceMode } from "@/src/ui/settings/calibration/CalibrationUiTypes";

export function CalibrationCreationFlow({
  initialType,
  initialPeak,
  onComplete,
  onClose,
}: {
  initialType?: StandardCurveType;
  initialPeak?: OximeNmrPeak;
  onComplete: (selection: { type: StandardCurveType; sourceMode: CurveEditorSourceMode; oximeNmrPeak?: OximeNmrPeak }) => void;
  onClose: () => void;
}) {
  const [type, setType] = useState<StandardCurveType | null>(initialType ?? null);
  const [oximeNmrPeak, setOximeNmrPeak] = useState<OximeNmrPeak | null>(initialPeak ?? null);

  if (!type) {
    return (
      <SingleSelectSheet
        title="选择标准曲线类型"
        options={[
          { value: "ammonia", label: "NH₃", description: "氨吸光度标准曲线" },
          { value: "nitrite", label: "NO₂⁻", description: "亚硝酸根吸光度标准曲线" },
          { value: "oxime", label: "环己酮肟", description: "NMR 相对积分标准曲线" },
        ]}
        value=""
        onSelect={(nextType) => {
          setType(nextType as StandardCurveType);
          return false;
        }}
        onClose={onClose}
      />
    );
  }

  if (type === "oxime" && !oximeNmrPeak) {
    return (
      <SingleSelectSheet
        title="选择 NMR 峰位"
        options={[
          { value: "1.35", label: "1.35 ppm", description: "建立 1.35 ppm 峰位的独立标曲版本" },
          { value: "1.95", label: "1.95 ppm", description: "建立 1.95 ppm 峰位的独立标曲版本" },
        ]}
        value=""
        onSelect={(peak) => {
          setOximeNmrPeak(peak as OximeNmrPeak);
          return false;
        }}
        onClose={onClose}
      />
    );
  }

  return (
    <SingleSelectSheet
      title="创建方式"
      options={[
        { value: "manual", label: "手动输入参数", description: "输入斜率 k 与截距 b" },
        { value: "fitted", label: "标准点拟合", description: "输入标准点，自动计算 k、b 与 R²" },
      ]}
      value=""
      onSelect={(sourceMode) => {
        onComplete({ type, sourceMode: sourceMode as CurveEditorSourceMode, oximeNmrPeak: oximeNmrPeak ?? undefined });
        return false;
      }}
      onClose={onClose}
    />
  );
}
