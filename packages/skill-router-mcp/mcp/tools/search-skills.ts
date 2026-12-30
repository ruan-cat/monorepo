import type { SkillRouter, SkillSearchResultWithSource } from "../../services/skill-router.ts";

export interface SearchSkillsInput {
	query: string;
	sourceCommitSha?: string;
}

export interface SearchSkillsContext {
	router: SkillRouter;
}

/** Search metadata at one source commit. */
export async function searchSkills(
	input: SearchSkillsInput,
	context: SearchSkillsContext,
): Promise<SkillSearchResultWithSource[]> {
	return context.router.searchSkills(input.query, input.sourceCommitSha);
}

export const handleSearchSkills = searchSkills;
