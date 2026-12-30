import type { SkillRouter, SkillSummary } from "../../services/skill-router.ts";

export interface ListSkillsInput {
	sourceCommitSha?: string;
}

export interface SkillToolContext {
	router: SkillRouter;
}

/** List summaries at one source commit. */
export async function listSkills(input: ListSkillsInput = {}, context: SkillToolContext): Promise<SkillSummary[]> {
	return context.router.listSkills(input.sourceCommitSha);
}

export const handleListSkills = listSkills;
