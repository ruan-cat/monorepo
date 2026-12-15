import { createHash } from "node:crypto";

export const MAGPIE_ORIGIN = "https://magpie.ruan-cat.com";

export type ModelPurpose = "trigger" | "execution" | "judge";
export type ModelDerivative = "sample" | "tool-transcript" | "evaluation-artifact";
export type MaterialVisibility = "public" | "private" | "unknown";

export interface ModelDispatch {
	channel: typeof MAGPIE_ORIGIN;
	model: string;
	purpose: ModelPurpose;
	derivative: ModelDerivative;
}

export interface MaterialPermission {
	/** Verify identity, ownership and live visibility from a trusted source for each dispatch. */
	verifyVisibility: () => Promise<MaterialVisibility>;
	privateCopy?: {
		digest: string;
		/** Check the independent, revocable grant held outside the target repository. */
		verifyGrant: (dispatch: ModelDispatch & { digest: string }) => Promise<boolean>;
	};
}

export interface ModelCandidate {
	name: string;
	description: string;
}

export interface ModelAttachment {
	path: string;
	content: string;
}

export type ModelQuestion =
	| { kind: "trigger"; id: string; query: string; shouldTrigger: boolean }
	| {
			kind: "execution";
			id: string | number;
			prompt: string;
			expectedOutput: string;
			expectations: readonly string[];
			attachments: readonly ModelAttachment[];
			readOnly?: boolean;
	  };

export interface ModelSample extends ModelCandidate {
	body: string;
	question: ModelQuestion;
	candidates: readonly ModelCandidate[];
	permission: MaterialPermission;
}

export function comparableModelInput(sample: ModelSample) {
	const question = sample.question;
	return question.kind === "trigger"
		? { kind: question.kind, id: question.id, query: question.query, shouldTrigger: question.shouldTrigger }
		: {
				kind: question.kind,
				id: question.id,
				prompt: question.prompt,
				expectedOutput: question.expectedOutput,
				expectations: [...question.expectations],
				attachments: question.attachments.map(({ path, content }) => ({ path, content })),
				readOnly: question.readOnly,
			};
}

export function modelSampleDigest(sample: ModelSample): string {
	return createHash("sha256")
		.update(
			JSON.stringify({
				name: sample.name,
				description: sample.description,
				body: sample.body,
				question: comparableModelInput(sample),
				candidates: sample.candidates.map(({ name, description }) => ({ name, description })),
			}),
		)
		.digest("hex");
}

export function isModelAttachmentPath(path: string): boolean {
	return (
		path.length <= 512 &&
		!/[\\:\u0000-\u001f\u007f]|%(?:2e|2f|5c)/i.test(path) &&
		path.split("/").every((part) => !!part && part === part.trim() && part !== "." && part !== "..") &&
		!/(?:^|\/)(?:\.env(?:\.(?!example$)[^/]+)?|id_(?:rsa|ed25519|ecdsa)|credentials\.json)$/i.test(path)
	);
}

const CREDENTIAL_PATTERNS = [
	/-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/i,
	/\b(?:gh[pousr]_[a-z0-9]{20,}|github_pat_[a-z0-9_]{20,}|sk-(?:ant-|proj-)?[a-z0-9_-]{22,}|AKIA[A-Z0-9]{16})\b/i,
	/\b(?:Bearer|Basic)\s+[a-z0-9._~+\/-]{16,}={0,2}\b/i,
	/(?:api[-_ ]?key|secret(?:[-_ ]?key)?|access[-_ ]?token|password)\s*[\\"']*\s*[=:]\s*[\\"']*([a-z0-9+_./-]{16,})/gi,
];

export function containsSensitiveModelData(value: unknown, secret?: string): boolean {
	if (typeof value === "string") {
		if (secret && value.includes(secret)) return true;
		return CREDENTIAL_PATTERNS.some((pattern) => {
			if (!pattern.global) return pattern.test(value);
			return [...value.matchAll(pattern)].some(
				(match) => !/^(?:example|placeholder|your[-_]|replace[-_]|process\.env\.)/i.test(match[1]),
			);
		});
	}
	if (!value || typeof value !== "object") return false;
	return Object.entries(value).some(
		([key, item]) => containsSensitiveModelData(key, secret) || containsSensitiveModelData(item, secret),
	);
}

export function modelAuthorizer(sample: ModelSample) {
	const initialDigest = modelSampleDigest(sample);
	let allowedVisibility: "public" | "private" | undefined;
	return {
		get visibility() {
			return allowedVisibility;
		},
		async authorize(dispatch: ModelDispatch): Promise<boolean> {
			try {
				if (dispatch.channel !== MAGPIE_ORIGIN || modelSampleDigest(sample) !== initialDigest) return false;
				const visibility = await sample.permission.verifyVisibility();
				if (visibility !== "public" && visibility !== "private") return false;
				if (allowedVisibility && allowedVisibility !== visibility) return false;
				if (visibility === "private") {
					const grant = sample.permission.privateCopy;
					if (grant?.digest !== initialDigest || !(await grant.verifyGrant({ ...dispatch, digest: initialDigest }))) {
						return false;
					}
				}
				if (modelSampleDigest(sample) !== initialDigest) return false;
				allowedVisibility = visibility;
				return true;
			} catch {
				return false;
			}
		},
	};
}
