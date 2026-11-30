import { describe, expect, test } from "vitest";
import packageJson from "../package.json";

describe("peer 依赖 vercel 可选化元数据", () => {
	test("peerDependencies.vercel 存在且保留版本下限", () => {
		expect(packageJson.peerDependencies).toBeDefined();
		expect(packageJson.peerDependencies?.vercel).toBe(">=50.5.0");
	});

	test("peerDependenciesMeta.vercel.optional === true", () => {
		expect(packageJson.peerDependenciesMeta).toBeDefined();
		expect(packageJson.peerDependenciesMeta?.vercel).toBeDefined();
		expect(packageJson.peerDependenciesMeta?.vercel?.optional).toBe(true);
	});
});
