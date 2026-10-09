import type { ReactionTemplate } from "@/src/types/domain";

export function substrateLabel(template: ReactionTemplate) {
  return template.substrate === "NO3-" ? "NO₃⁻" : "NO₂⁻";
}

export function productLabel(template: ReactionTemplate) {
  return template.product === "ammonia" ? "NH₃" : "环己酮肟";
}
