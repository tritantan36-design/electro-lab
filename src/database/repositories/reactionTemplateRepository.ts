import { db } from "@/src/database/db";
import type { ReactionTemplate } from "@/src/types/domain";

export async function persistReactionTemplate(template: ReactionTemplate): Promise<void> {
  await db.reactionTemplates.put(template);
}
