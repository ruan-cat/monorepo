var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) =>
	function __init() {
		if (err) throw err[0];
		try {
			return (fn && (res = (0, fn[__getOwnPropNames(fn)[0]])((fn = 0))), res);
		} catch (e) {
			throw ((err = [e]), e);
		}
	};
var __export = (target, all) => {
	for (var name in all) __defProp(target, name, { get: all[name], enumerable: true });
};

// scripts/lib/paths.ts
import os from "node:os";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
function skillRoot() {
	const here = path.dirname(fileURLToPath(import.meta.url));
	let cur = here;
	for (let i = 0; i < 8; i++) {
		if (existsSync(path.join(cur, "SKILL.md"))) {
			return cur;
		}
		const parent = path.dirname(cur);
		if (parent === cur) break;
		cur = parent;
	}
	return path.resolve(here, "..", "..", "..");
}
function defaultDataHome() {
	const platform = os.platform();
	if (platform === "darwin") {
		return path.join(os.homedir(), "Library", "Application Support", "bilibili-video-analysis");
	}
	if (process.env.XDG_DATA_HOME) {
		return path.join(process.env.XDG_DATA_HOME, "bilibili-video-analysis");
	}
	return path.join(os.homedir(), ".local", "share", "bilibili-video-analysis");
}
function defaultCacheHome() {
	const platform = os.platform();
	if (platform === "darwin") {
		return path.join(os.homedir(), "Library", "Caches", "bilibili-video-analysis");
	}
	if (process.env.XDG_CACHE_HOME) {
		return path.join(process.env.XDG_CACHE_HOME, "bilibili-video-analysis");
	}
	return path.join(os.homedir(), ".cache", "bilibili-video-analysis");
}
function dataHome() {
	return process.env.BILIBILI_SKILL_DATA_DIR || defaultDataHome();
}
function cacheHome() {
	return process.env.BILIBILI_SKILL_CACHE_DIR || defaultCacheHome();
}
var dataPaths, cachePaths, runtimePaths;
var init_paths = __esm({
	"scripts/lib/paths.ts"() {
		"use strict";
		dataPaths = {
			/** ASR Python 隔离 venv */
			asrVenv: () => path.join(dataHome(), "runtime", "python", "venv"),
			/** ASR Python 隔离 venv 里的 python 可执行 */
			asrVenvPython: () => {
				const venv = dataPaths.asrVenv();
				if (process.platform === "win32") {
					return path.join(venv, "Scripts", "python.exe");
				}
				return path.join(venv, "bin", "python");
			},
			/** ASR FunASR 模型缓存 */
			asrModels: () => path.join(dataHome(), "models", "asr"),
			/** Skill 运行时 state 文件 (setup status / venv version / model revision) */
			state: () => path.join(dataHome(), "state"),
			/** state 文件具体路径 */
			stateFile: () => path.join(dataHome(), "state", "runtime.json"),
		};
		cachePaths = {
			/** B 站原始下载 (mp4 / audio m4s) */
			media: () => path.join(cacheHome(), "media"),
			/** 提取的 frames (jpg) */
			frames: () => path.join(cacheHome(), "frames"),
			/** ASR transcript 缓存 (含 cid 隔离) */
			asrCache: () => path.join(cacheHome(), "asr"),
			/** ASR 下载、音频抽取与模型推理的中间文件。 */
			asrWork: () => path.join(cacheHome(), "asr", "work"),
			/** 临时文件 (download in progress) */
			tmp: () => path.join(cacheHome(), "tmp"),
		};
		runtimePaths = {
			/** Python 脚本: dev 跟 build 都期望在 <skillRoot>/runtime/python/ */
			python: () => path.join(skillRoot(), "runtime", "python"),
			/** 主 pipeline */
			pipeline: () => path.join(runtimePaths.python(), "pipeline.py"),
			/** ASR runner */
			asrRunner: () => path.join(runtimePaths.python(), "asr-runner.py"),
			/** Python 依赖 lock */
			requirementsLock: () => path.join(runtimePaths.python(), "requirements.lock"),
			/** 固定 ASR 环境与模型版本的运行清单。 */
			manifest: () => path.join(runtimePaths.python(), "runtime-manifest.json"),
			/** 经用户授权后下载模型的脚本。 */
			prepareModels: () => path.join(runtimePaths.python(), "prepare-models.py"),
		};
	},
});

// scripts/lib/asr-runtime.ts
import { existsSync as existsSync3, readFileSync as readFileSync2 } from "node:fs";
function readJson(file) {
	try {
		return JSON.parse(readFileSync2(file, "utf8"));
	} catch {
		return void 0;
	}
}
function readAsrManifest(file = runtimePaths.manifest()) {
	return readJson(file);
}
function readAsrRuntimeState(file = dataPaths.stateFile()) {
	return readJson(file);
}
function inspectAsrRuntime(options = {}) {
	const manifestFile = options.manifestFile ?? runtimePaths.manifest();
	const stateFile = options.stateFile ?? dataPaths.stateFile();
	const venvPython = options.venvPython ?? dataPaths.asrVenvPython();
	const modelsDir = options.modelsDir ?? dataPaths.asrModels();
	const manifest = readAsrManifest(manifestFile);
	const state = readAsrRuntimeState(stateFile);
	const modelVersionsMatch =
		manifest && state
			? manifest.models.every((expected) => {
					const actual = state.models?.[expected.key];
					return actual?.id === expected.id && actual.revision === expected.revision;
				})
			: void 0;
	const checks = {
		isolatedVenv: existsSync3(venvPython) ? "ok" : "missing",
		manifest: manifest ? "ok" : "missing",
		runtimeState: state ? "ok" : "missing",
		fsmnVadModel: state?.models?.fsmnVad && existsSync3(state.models.fsmnVad.path) ? "ok" : "missing",
		senseVoiceModel: state?.models?.senseVoice && existsSync3(state.models.senseVoice.path) ? "ok" : "missing",
		modelVersions: modelVersionsMatch === true ? "ok" : modelVersionsMatch === false ? "error" : "missing",
		runtimeVersion:
			manifest &&
			state &&
			manifest.runtimeManifestVersion === state.runtimeManifestVersion &&
			manifest.asrEnvironmentVersion === state.asrEnvironmentVersion
				? "ok"
				: state
					? "error"
					: "missing",
	};
	return {
		ready: Object.values(checks).every((value) => value === "ok"),
		checks,
		details: {
			venvPython,
			manifest: manifestFile,
			state: stateFile,
			models: modelsDir,
		},
		state,
	};
}
var init_asr_runtime = __esm({
	"scripts/lib/asr-runtime.ts"() {
		"use strict";
		init_paths();
	},
});

// scripts/lib/python-version.ts
function parsePythonMajorMinor(versionText) {
	const match = versionText.match(/Python (\d+)\.(\d+)/);
	if (!match) return void 0;
	return {
		major: Number(match[1]),
		minor: Number(match[2]),
		version: `${match[1]}.${match[2]}`,
	};
}
function isAsrPythonSupported(versionText) {
	const parsed = parsePythonMajorMinor(versionText);
	if (!parsed) return false;
	return parsed.major > 3 || (parsed.major === 3 && parsed.minor >= 10);
}
var ASR_PYTHON_MIN_VERSION;
var init_python_version = __esm({
	"scripts/lib/python-version.ts"() {
		"use strict";
		ASR_PYTHON_MIN_VERSION = "3.10";
	},
});

// scripts/cli/commands/doctor.ts
var doctor_exports = {};
__export(doctor_exports, {
	checkAsr: () => checkAsr,
	checkCore: () => checkCore,
	checkMedia: () => checkMedia,
	runDoctorCommand: () => runDoctorCommand,
});
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import os2 from "node:os";
async function commandCheck(command, args) {
	try {
		const { stdout, stderr } = await execFileAsync(command, args, { timeout: 15e3, windowsHide: true });
		return { state: "ok", detail: (stdout || stderr).trim().split("\n")[0] ?? "ok" };
	} catch (error) {
		const err = error;
		return { state: err.code === "ENOENT" ? "missing" : "error", detail: err.message };
	}
}
async function checkCore() {
	const major = Number(process.versions.node.split(".")[0]);
	const checks = { node: major >= 20 ? "ok" : "error" };
	const details = { node: `Node ${process.versions.node}; \u9700\u8981 >=20` };
	try {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), 5e3);
		const response = await fetch("https://api.bilibili.com/", { method: "HEAD", signal: controller.signal });
		clearTimeout(timer);
		checks.bilibiliNetwork = response.status < 500 ? "ok" : "error";
		details.bilibiliNetwork = `HTTP ${response.status}`;
	} catch (error) {
		checks.bilibiliNetwork = "error";
		details.bilibiliNetwork = error.message;
	}
	return {
		capability: "core",
		checks,
		status: Object.values(checks).every((value) => value === "ok") ? "ok" : "unavailable",
		details,
	};
}
async function checkMedia() {
	const ffmpeg = await commandCheck("ffmpeg", ["-version"]);
	const ffprobe = await commandCheck("ffprobe", ["-version"]);
	const checks = { ffmpeg: ffmpeg.state, ffprobe: ffprobe.state };
	return {
		capability: "media",
		checks,
		status: Object.values(checks).every((value) => value === "ok") ? "ok" : "unavailable",
		details: { ffmpeg: ffmpeg.detail, ffprobe: ffprobe.detail },
	};
}
function asrSystemPythonCandidates() {
	const fromEnv = process.env.BILIBILI_SKILL_SYSTEM_PYTHON;
	const commands = process.platform === "win32" ? ["python3.12", "python3", "python", "py"] : ["python3", "python"];
	return [fromEnv, ...commands].filter(Boolean);
}
async function checkAsr() {
	let python = { state: "missing", detail: "\u672A\u627E\u5230 Python >= 3.10" };
	let usedCommand = "";
	for (const systemCommand of asrSystemPythonCandidates()) {
		const found = await commandCheck(systemCommand, ["--version"]);
		if (found.state === "ok" && isAsrPythonSupported(found.detail)) {
			python = found;
			usedCommand = systemCommand;
			break;
		}
		if (found.state === "ok") python = { state: "error", detail: found.detail };
	}
	if (usedCommand) python = { ...python, detail: `${usedCommand}: ${python.detail}` };
	const media = await checkMedia();
	const runtime = inspectAsrRuntime();
	const venvImport =
		runtime.checks.isolatedVenv === "ok"
			? await commandCheck(dataPaths.asrVenvPython(), [
					"-c",
					"import funasr, modelscope, torch, torchaudio; from funasr import AutoModel; print(funasr.__version__)",
				])
			: { state: "missing", detail: "\u9694\u79BB\u73AF\u5883\u5C1A\u672A\u521B\u5EFA" };
	const checks = {
		python: python.state,
		ffmpeg: media.checks.ffmpeg ?? "missing",
		ffprobe: media.checks.ffprobe ?? "missing",
		...runtime.checks,
		funasrImport: venvImport.state,
	};
	return {
		capability: "asr",
		checks,
		status: Object.values(checks).every((value) => value === "ok") ? "ok" : "unavailable",
		details: {
			python: `${python.detail}; \u9700\u8981 >=${ASR_PYTHON_MIN_VERSION}`,
			funasrImport: venvImport.detail,
			...runtime.details,
		},
	};
}
function parseArgs(args) {
	let json = false;
	let capability = "all";
	for (let index = 0; index < args.length; index++) {
		const arg = args[index];
		if (arg === "--json") json = true;
		else if (arg === "--capability") {
			const value = args[++index];
			if (value !== "core" && value !== "media" && value !== "asr")
				throw new Error("--capability \u5FC5\u987B\u662F core\u3001media \u6216 asr");
			capability = value;
		} else if (arg === "--help" || arg === "-h") {
			process.stdout.write(DOCTOR_USAGE);
		} else throw new Error(`\u672A\u77E5\u53C2\u6570: ${arg}`);
	}
	return { json, capability };
}
async function runDoctorCommand(args) {
	let options;
	try {
		options = parseArgs(args);
	} catch (error) {
		process.stderr.write(`${error.message}
${DOCTOR_USAGE}`);
		return 2;
	}
	const results = [];
	if (options.capability === "all" || options.capability === "core") results.push(await checkCore());
	if (options.capability === "all" || options.capability === "media") results.push(await checkMedia());
	if (options.capability === "all" || options.capability === "asr") results.push(await checkAsr());
	if (options.json) {
		process.stdout.write(
			JSON.stringify(
				{ nodeVersion: process.versions.node, platform: os2.platform(), arch: os2.arch(), capabilities: results },
				null,
				2,
			) + "\n",
		);
	} else {
		for (const result of results) {
			process.stdout.write(`[${result.capability.toUpperCase()}] ${result.status}
`);
			for (const [name, state] of Object.entries(result.checks))
				process.stdout.write(`  ${state === "ok" ? "\u2713" : "\u2717"} ${name}: ${state}
`);
		}
	}
	return 0;
}
var execFileAsync, DOCTOR_USAGE;
var init_doctor = __esm({
	"scripts/cli/commands/doctor.ts"() {
		"use strict";
		init_paths();
		init_asr_runtime();
		init_python_version();
		execFileAsync = promisify(execFile);
		DOCTOR_USAGE = `Usage: doctor [--json] [--capability <core|media|asr>]
`;
	},
});

// node_modules/zod/v3/external.js
var external_exports = {};
__export(external_exports, {
	BRAND: () => BRAND,
	DIRTY: () => DIRTY,
	EMPTY_PATH: () => EMPTY_PATH,
	INVALID: () => INVALID,
	NEVER: () => NEVER,
	OK: () => OK,
	ParseStatus: () => ParseStatus,
	Schema: () => ZodType,
	ZodAny: () => ZodAny,
	ZodArray: () => ZodArray,
	ZodBigInt: () => ZodBigInt,
	ZodBoolean: () => ZodBoolean,
	ZodBranded: () => ZodBranded,
	ZodCatch: () => ZodCatch,
	ZodDate: () => ZodDate,
	ZodDefault: () => ZodDefault,
	ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
	ZodEffects: () => ZodEffects,
	ZodEnum: () => ZodEnum,
	ZodError: () => ZodError,
	ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
	ZodFunction: () => ZodFunction,
	ZodIntersection: () => ZodIntersection,
	ZodIssueCode: () => ZodIssueCode,
	ZodLazy: () => ZodLazy,
	ZodLiteral: () => ZodLiteral,
	ZodMap: () => ZodMap,
	ZodNaN: () => ZodNaN,
	ZodNativeEnum: () => ZodNativeEnum,
	ZodNever: () => ZodNever,
	ZodNull: () => ZodNull,
	ZodNullable: () => ZodNullable,
	ZodNumber: () => ZodNumber,
	ZodObject: () => ZodObject,
	ZodOptional: () => ZodOptional,
	ZodParsedType: () => ZodParsedType,
	ZodPipeline: () => ZodPipeline,
	ZodPromise: () => ZodPromise,
	ZodReadonly: () => ZodReadonly,
	ZodRecord: () => ZodRecord,
	ZodSchema: () => ZodType,
	ZodSet: () => ZodSet,
	ZodString: () => ZodString,
	ZodSymbol: () => ZodSymbol,
	ZodTransformer: () => ZodEffects,
	ZodTuple: () => ZodTuple,
	ZodType: () => ZodType,
	ZodUndefined: () => ZodUndefined,
	ZodUnion: () => ZodUnion,
	ZodUnknown: () => ZodUnknown,
	ZodVoid: () => ZodVoid,
	addIssueToContext: () => addIssueToContext,
	any: () => anyType,
	array: () => arrayType,
	bigint: () => bigIntType,
	boolean: () => booleanType,
	coerce: () => coerce,
	custom: () => custom,
	date: () => dateType,
	datetimeRegex: () => datetimeRegex,
	defaultErrorMap: () => en_default,
	discriminatedUnion: () => discriminatedUnionType,
	effect: () => effectsType,
	enum: () => enumType,
	function: () => functionType,
	getErrorMap: () => getErrorMap,
	getParsedType: () => getParsedType,
	instanceof: () => instanceOfType,
	intersection: () => intersectionType,
	isAborted: () => isAborted,
	isAsync: () => isAsync,
	isDirty: () => isDirty,
	isValid: () => isValid,
	late: () => late,
	lazy: () => lazyType,
	literal: () => literalType,
	makeIssue: () => makeIssue,
	map: () => mapType,
	nan: () => nanType,
	nativeEnum: () => nativeEnumType,
	never: () => neverType,
	null: () => nullType,
	nullable: () => nullableType,
	number: () => numberType,
	object: () => objectType,
	objectUtil: () => objectUtil,
	oboolean: () => oboolean,
	onumber: () => onumber,
	optional: () => optionalType,
	ostring: () => ostring,
	pipeline: () => pipelineType,
	preprocess: () => preprocessType,
	promise: () => promiseType,
	quotelessJson: () => quotelessJson,
	record: () => recordType,
	set: () => setType,
	setErrorMap: () => setErrorMap,
	strictObject: () => strictObjectType,
	string: () => stringType,
	symbol: () => symbolType,
	transformer: () => effectsType,
	tuple: () => tupleType,
	undefined: () => undefinedType,
	union: () => unionType,
	unknown: () => unknownType,
	util: () => util,
	void: () => voidType,
});

// node_modules/zod/v3/helpers/util.js
var util;
(function (util2) {
	util2.assertEqual = (_) => {};
	function assertIs(_arg) {}
	util2.assertIs = assertIs;
	function assertNever(_x) {
		throw new Error();
	}
	util2.assertNever = assertNever;
	util2.arrayToEnum = (items) => {
		const obj = {};
		for (const item of items) {
			obj[item] = item;
		}
		return obj;
	};
	util2.getValidEnumValues = (obj) => {
		const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
		const filtered = {};
		for (const k of validKeys) {
			filtered[k] = obj[k];
		}
		return util2.objectValues(filtered);
	};
	util2.objectValues = (obj) => {
		return util2.objectKeys(obj).map(function (e) {
			return obj[e];
		});
	};
	util2.objectKeys =
		typeof Object.keys === "function"
			? (obj) => Object.keys(obj)
			: (object) => {
					const keys = [];
					for (const key in object) {
						if (Object.prototype.hasOwnProperty.call(object, key)) {
							keys.push(key);
						}
					}
					return keys;
				};
	util2.find = (arr, checker) => {
		for (const item of arr) {
			if (checker(item)) return item;
		}
		return void 0;
	};
	util2.isInteger =
		typeof Number.isInteger === "function"
			? (val) => Number.isInteger(val)
			: (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
	function joinValues(array, separator = " | ") {
		return array.map((val) => (typeof val === "string" ? `'${val}'` : val)).join(separator);
	}
	util2.joinValues = joinValues;
	util2.jsonStringifyReplacer = (_, value) => {
		if (typeof value === "bigint") {
			return value.toString();
		}
		return value;
	};
})(util || (util = {}));
var objectUtil;
(function (objectUtil2) {
	objectUtil2.mergeShapes = (first, second) => {
		return {
			...first,
			...second,
			// second overwrites first
		};
	};
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
	"string",
	"nan",
	"number",
	"integer",
	"float",
	"boolean",
	"date",
	"bigint",
	"symbol",
	"function",
	"undefined",
	"null",
	"array",
	"object",
	"unknown",
	"promise",
	"void",
	"never",
	"map",
	"set",
]);
var getParsedType = (data) => {
	const t = typeof data;
	switch (t) {
		case "undefined":
			return ZodParsedType.undefined;
		case "string":
			return ZodParsedType.string;
		case "number":
			return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
		case "boolean":
			return ZodParsedType.boolean;
		case "function":
			return ZodParsedType.function;
		case "bigint":
			return ZodParsedType.bigint;
		case "symbol":
			return ZodParsedType.symbol;
		case "object":
			if (Array.isArray(data)) {
				return ZodParsedType.array;
			}
			if (data === null) {
				return ZodParsedType.null;
			}
			if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
				return ZodParsedType.promise;
			}
			if (typeof Map !== "undefined" && data instanceof Map) {
				return ZodParsedType.map;
			}
			if (typeof Set !== "undefined" && data instanceof Set) {
				return ZodParsedType.set;
			}
			if (typeof Date !== "undefined" && data instanceof Date) {
				return ZodParsedType.date;
			}
			return ZodParsedType.object;
		default:
			return ZodParsedType.unknown;
	}
};

// node_modules/zod/v3/ZodError.js
var ZodIssueCode = util.arrayToEnum([
	"invalid_type",
	"invalid_literal",
	"custom",
	"invalid_union",
	"invalid_union_discriminator",
	"invalid_enum_value",
	"unrecognized_keys",
	"invalid_arguments",
	"invalid_return_type",
	"invalid_date",
	"invalid_string",
	"too_small",
	"too_big",
	"invalid_intersection_types",
	"not_multiple_of",
	"not_finite",
]);
var quotelessJson = (obj) => {
	const json = JSON.stringify(obj, null, 2);
	return json.replace(/"([^"]+)":/g, "$1:");
};
var ZodError = class _ZodError extends Error {
	get errors() {
		return this.issues;
	}
	constructor(issues) {
		super();
		this.issues = [];
		this.addIssue = (sub) => {
			this.issues = [...this.issues, sub];
		};
		this.addIssues = (subs = []) => {
			this.issues = [...this.issues, ...subs];
		};
		const actualProto = new.target.prototype;
		if (Object.setPrototypeOf) {
			Object.setPrototypeOf(this, actualProto);
		} else {
			this.__proto__ = actualProto;
		}
		this.name = "ZodError";
		this.issues = issues;
	}
	format(_mapper) {
		const mapper =
			_mapper ||
			function (issue) {
				return issue.message;
			};
		const fieldErrors = { _errors: [] };
		const processError = (error) => {
			for (const issue of error.issues) {
				if (issue.code === "invalid_union") {
					issue.unionErrors.map(processError);
				} else if (issue.code === "invalid_return_type") {
					processError(issue.returnTypeError);
				} else if (issue.code === "invalid_arguments") {
					processError(issue.argumentsError);
				} else if (issue.path.length === 0) {
					fieldErrors._errors.push(mapper(issue));
				} else {
					let curr = fieldErrors;
					let i = 0;
					while (i < issue.path.length) {
						const el = issue.path[i];
						const terminal = i === issue.path.length - 1;
						if (!terminal) {
							curr[el] = curr[el] || { _errors: [] };
						} else {
							curr[el] = curr[el] || { _errors: [] };
							curr[el]._errors.push(mapper(issue));
						}
						curr = curr[el];
						i++;
					}
				}
			}
		};
		processError(this);
		return fieldErrors;
	}
	static assert(value) {
		if (!(value instanceof _ZodError)) {
			throw new Error(`Not a ZodError: ${value}`);
		}
	}
	toString() {
		return this.message;
	}
	get message() {
		return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
	}
	get isEmpty() {
		return this.issues.length === 0;
	}
	flatten(mapper = (issue) => issue.message) {
		const fieldErrors = {};
		const formErrors = [];
		for (const sub of this.issues) {
			if (sub.path.length > 0) {
				const firstEl = sub.path[0];
				fieldErrors[firstEl] = fieldErrors[firstEl] || [];
				fieldErrors[firstEl].push(mapper(sub));
			} else {
				formErrors.push(mapper(sub));
			}
		}
		return { formErrors, fieldErrors };
	}
	get formErrors() {
		return this.flatten();
	}
};
ZodError.create = (issues) => {
	const error = new ZodError(issues);
	return error;
};

// node_modules/zod/v3/locales/en.js
var errorMap = (issue, _ctx) => {
	let message;
	switch (issue.code) {
		case ZodIssueCode.invalid_type:
			if (issue.received === ZodParsedType.undefined) {
				message = "Required";
			} else {
				message = `Expected ${issue.expected}, received ${issue.received}`;
			}
			break;
		case ZodIssueCode.invalid_literal:
			message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
			break;
		case ZodIssueCode.unrecognized_keys:
			message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
			break;
		case ZodIssueCode.invalid_union:
			message = `Invalid input`;
			break;
		case ZodIssueCode.invalid_union_discriminator:
			message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
			break;
		case ZodIssueCode.invalid_enum_value:
			message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
			break;
		case ZodIssueCode.invalid_arguments:
			message = `Invalid function arguments`;
			break;
		case ZodIssueCode.invalid_return_type:
			message = `Invalid function return type`;
			break;
		case ZodIssueCode.invalid_date:
			message = `Invalid date`;
			break;
		case ZodIssueCode.invalid_string:
			if (typeof issue.validation === "object") {
				if ("includes" in issue.validation) {
					message = `Invalid input: must include "${issue.validation.includes}"`;
					if (typeof issue.validation.position === "number") {
						message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
					}
				} else if ("startsWith" in issue.validation) {
					message = `Invalid input: must start with "${issue.validation.startsWith}"`;
				} else if ("endsWith" in issue.validation) {
					message = `Invalid input: must end with "${issue.validation.endsWith}"`;
				} else {
					util.assertNever(issue.validation);
				}
			} else if (issue.validation !== "regex") {
				message = `Invalid ${issue.validation}`;
			} else {
				message = "Invalid";
			}
			break;
		case ZodIssueCode.too_small:
			if (issue.type === "array")
				message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
			else if (issue.type === "string")
				message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
			else if (issue.type === "number")
				message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
			else if (issue.type === "bigint")
				message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
			else if (issue.type === "date")
				message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
			else message = "Invalid input";
			break;
		case ZodIssueCode.too_big:
			if (issue.type === "array")
				message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
			else if (issue.type === "string")
				message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
			else if (issue.type === "number")
				message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
			else if (issue.type === "bigint")
				message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
			else if (issue.type === "date")
				message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
			else message = "Invalid input";
			break;
		case ZodIssueCode.custom:
			message = `Invalid input`;
			break;
		case ZodIssueCode.invalid_intersection_types:
			message = `Intersection results could not be merged`;
			break;
		case ZodIssueCode.not_multiple_of:
			message = `Number must be a multiple of ${issue.multipleOf}`;
			break;
		case ZodIssueCode.not_finite:
			message = "Number must be finite";
			break;
		default:
			message = _ctx.defaultError;
			util.assertNever(issue);
	}
	return { message };
};
var en_default = errorMap;

// node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
	overrideErrorMap = map;
}
function getErrorMap() {
	return overrideErrorMap;
}

// node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = (params) => {
	const { data, path: path4, errorMaps, issueData } = params;
	const fullPath = [...path4, ...(issueData.path || [])];
	const fullIssue = {
		...issueData,
		path: fullPath,
	};
	if (issueData.message !== void 0) {
		return {
			...issueData,
			path: fullPath,
			message: issueData.message,
		};
	}
	let errorMessage = "";
	const maps = errorMaps
		.filter((m) => !!m)
		.slice()
		.reverse();
	for (const map of maps) {
		errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
	}
	return {
		...issueData,
		path: fullPath,
		message: errorMessage,
	};
};
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
	const overrideMap = getErrorMap();
	const issue = makeIssue({
		issueData,
		data: ctx.data,
		path: ctx.path,
		errorMaps: [
			ctx.common.contextualErrorMap,
			// contextual error map is first priority
			ctx.schemaErrorMap,
			// then schema-bound map if available
			overrideMap,
			// then global override map
			overrideMap === en_default ? void 0 : en_default,
			// then global default map
		].filter((x) => !!x),
	});
	ctx.common.issues.push(issue);
}
var ParseStatus = class _ParseStatus {
	constructor() {
		this.value = "valid";
	}
	dirty() {
		if (this.value === "valid") this.value = "dirty";
	}
	abort() {
		if (this.value !== "aborted") this.value = "aborted";
	}
	static mergeArray(status, results) {
		const arrayValue = [];
		for (const s of results) {
			if (s.status === "aborted") return INVALID;
			if (s.status === "dirty") status.dirty();
			arrayValue.push(s.value);
		}
		return { status: status.value, value: arrayValue };
	}
	static async mergeObjectAsync(status, pairs) {
		const syncPairs = [];
		for (const pair of pairs) {
			const key = await pair.key;
			const value = await pair.value;
			syncPairs.push({
				key,
				value,
			});
		}
		return _ParseStatus.mergeObjectSync(status, syncPairs);
	}
	static mergeObjectSync(status, pairs) {
		const finalObject = {};
		for (const pair of pairs) {
			const { key, value } = pair;
			if (key.status === "aborted") return INVALID;
			if (value.status === "aborted") return INVALID;
			if (key.status === "dirty") status.dirty();
			if (value.status === "dirty") status.dirty();
			if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
				finalObject[key.value] = value.value;
			}
		}
		return { status: status.value, value: finalObject };
	}
};
var INVALID = Object.freeze({
	status: "aborted",
});
var DIRTY = (value) => ({ status: "dirty", value });
var OK = (value) => ({ status: "valid", value });
var isAborted = (x) => x.status === "aborted";
var isDirty = (x) => x.status === "dirty";
var isValid = (x) => x.status === "valid";
var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

// node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function (errorUtil2) {
	errorUtil2.errToObj = (message) => (typeof message === "string" ? { message } : message || {});
	errorUtil2.toString = (message) => (typeof message === "string" ? message : message?.message);
})(errorUtil || (errorUtil = {}));

// node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
	constructor(parent, value, path4, key) {
		this._cachedPath = [];
		this.parent = parent;
		this.data = value;
		this._path = path4;
		this._key = key;
	}
	get path() {
		if (!this._cachedPath.length) {
			if (Array.isArray(this._key)) {
				this._cachedPath.push(...this._path, ...this._key);
			} else {
				this._cachedPath.push(...this._path, this._key);
			}
		}
		return this._cachedPath;
	}
};
var handleResult = (ctx, result) => {
	if (isValid(result)) {
		return { success: true, data: result.value };
	} else {
		if (!ctx.common.issues.length) {
			throw new Error("Validation failed but no issues detected.");
		}
		return {
			success: false,
			get error() {
				if (this._error) return this._error;
				const error = new ZodError(ctx.common.issues);
				this._error = error;
				return this._error;
			},
		};
	}
};
function processCreateParams(params) {
	if (!params) return {};
	const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
	if (errorMap2 && (invalid_type_error || required_error)) {
		throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
	}
	if (errorMap2) return { errorMap: errorMap2, description };
	const customMap = (iss, ctx) => {
		const { message } = params;
		if (iss.code === "invalid_enum_value") {
			return { message: message ?? ctx.defaultError };
		}
		if (typeof ctx.data === "undefined") {
			return { message: message ?? required_error ?? ctx.defaultError };
		}
		if (iss.code !== "invalid_type") return { message: ctx.defaultError };
		return { message: message ?? invalid_type_error ?? ctx.defaultError };
	};
	return { errorMap: customMap, description };
}
var ZodType = class {
	get description() {
		return this._def.description;
	}
	_getType(input) {
		return getParsedType(input.data);
	}
	_getOrReturnCtx(input, ctx) {
		return (
			ctx || {
				common: input.parent.common,
				data: input.data,
				parsedType: getParsedType(input.data),
				schemaErrorMap: this._def.errorMap,
				path: input.path,
				parent: input.parent,
			}
		);
	}
	_processInputParams(input) {
		return {
			status: new ParseStatus(),
			ctx: {
				common: input.parent.common,
				data: input.data,
				parsedType: getParsedType(input.data),
				schemaErrorMap: this._def.errorMap,
				path: input.path,
				parent: input.parent,
			},
		};
	}
	_parseSync(input) {
		const result = this._parse(input);
		if (isAsync(result)) {
			throw new Error("Synchronous parse encountered promise.");
		}
		return result;
	}
	_parseAsync(input) {
		const result = this._parse(input);
		return Promise.resolve(result);
	}
	parse(data, params) {
		const result = this.safeParse(data, params);
		if (result.success) return result.data;
		throw result.error;
	}
	safeParse(data, params) {
		const ctx = {
			common: {
				issues: [],
				async: params?.async ?? false,
				contextualErrorMap: params?.errorMap,
			},
			path: params?.path || [],
			schemaErrorMap: this._def.errorMap,
			parent: null,
			data,
			parsedType: getParsedType(data),
		};
		const result = this._parseSync({ data, path: ctx.path, parent: ctx });
		return handleResult(ctx, result);
	}
	"~validate"(data) {
		const ctx = {
			common: {
				issues: [],
				async: !!this["~standard"].async,
			},
			path: [],
			schemaErrorMap: this._def.errorMap,
			parent: null,
			data,
			parsedType: getParsedType(data),
		};
		if (!this["~standard"].async) {
			try {
				const result = this._parseSync({ data, path: [], parent: ctx });
				return isValid(result)
					? {
							value: result.value,
						}
					: {
							issues: ctx.common.issues,
						};
			} catch (err) {
				if (err?.message?.toLowerCase()?.includes("encountered")) {
					this["~standard"].async = true;
				}
				ctx.common = {
					issues: [],
					async: true,
				};
			}
		}
		return this._parseAsync({ data, path: [], parent: ctx }).then((result) =>
			isValid(result)
				? {
						value: result.value,
					}
				: {
						issues: ctx.common.issues,
					},
		);
	}
	async parseAsync(data, params) {
		const result = await this.safeParseAsync(data, params);
		if (result.success) return result.data;
		throw result.error;
	}
	async safeParseAsync(data, params) {
		const ctx = {
			common: {
				issues: [],
				contextualErrorMap: params?.errorMap,
				async: true,
			},
			path: params?.path || [],
			schemaErrorMap: this._def.errorMap,
			parent: null,
			data,
			parsedType: getParsedType(data),
		};
		const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
		const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
		return handleResult(ctx, result);
	}
	refine(check, message) {
		const getIssueProperties = (val) => {
			if (typeof message === "string" || typeof message === "undefined") {
				return { message };
			} else if (typeof message === "function") {
				return message(val);
			} else {
				return message;
			}
		};
		return this._refinement((val, ctx) => {
			const result = check(val);
			const setError = () =>
				ctx.addIssue({
					code: ZodIssueCode.custom,
					...getIssueProperties(val),
				});
			if (typeof Promise !== "undefined" && result instanceof Promise) {
				return result.then((data) => {
					if (!data) {
						setError();
						return false;
					} else {
						return true;
					}
				});
			}
			if (!result) {
				setError();
				return false;
			} else {
				return true;
			}
		});
	}
	refinement(check, refinementData) {
		return this._refinement((val, ctx) => {
			if (!check(val)) {
				ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
				return false;
			} else {
				return true;
			}
		});
	}
	_refinement(refinement) {
		return new ZodEffects({
			schema: this,
			typeName: ZodFirstPartyTypeKind.ZodEffects,
			effect: { type: "refinement", refinement },
		});
	}
	superRefine(refinement) {
		return this._refinement(refinement);
	}
	constructor(def) {
		this.spa = this.safeParseAsync;
		this._def = def;
		this.parse = this.parse.bind(this);
		this.safeParse = this.safeParse.bind(this);
		this.parseAsync = this.parseAsync.bind(this);
		this.safeParseAsync = this.safeParseAsync.bind(this);
		this.spa = this.spa.bind(this);
		this.refine = this.refine.bind(this);
		this.refinement = this.refinement.bind(this);
		this.superRefine = this.superRefine.bind(this);
		this.optional = this.optional.bind(this);
		this.nullable = this.nullable.bind(this);
		this.nullish = this.nullish.bind(this);
		this.array = this.array.bind(this);
		this.promise = this.promise.bind(this);
		this.or = this.or.bind(this);
		this.and = this.and.bind(this);
		this.transform = this.transform.bind(this);
		this.brand = this.brand.bind(this);
		this.default = this.default.bind(this);
		this.catch = this.catch.bind(this);
		this.describe = this.describe.bind(this);
		this.pipe = this.pipe.bind(this);
		this.readonly = this.readonly.bind(this);
		this.isNullable = this.isNullable.bind(this);
		this.isOptional = this.isOptional.bind(this);
		this["~standard"] = {
			version: 1,
			vendor: "zod",
			validate: (data) => this["~validate"](data),
		};
	}
	optional() {
		return ZodOptional.create(this, this._def);
	}
	nullable() {
		return ZodNullable.create(this, this._def);
	}
	nullish() {
		return this.nullable().optional();
	}
	array() {
		return ZodArray.create(this);
	}
	promise() {
		return ZodPromise.create(this, this._def);
	}
	or(option) {
		return ZodUnion.create([this, option], this._def);
	}
	and(incoming) {
		return ZodIntersection.create(this, incoming, this._def);
	}
	transform(transform) {
		return new ZodEffects({
			...processCreateParams(this._def),
			schema: this,
			typeName: ZodFirstPartyTypeKind.ZodEffects,
			effect: { type: "transform", transform },
		});
	}
	default(def) {
		const defaultValueFunc = typeof def === "function" ? def : () => def;
		return new ZodDefault({
			...processCreateParams(this._def),
			innerType: this,
			defaultValue: defaultValueFunc,
			typeName: ZodFirstPartyTypeKind.ZodDefault,
		});
	}
	brand() {
		return new ZodBranded({
			typeName: ZodFirstPartyTypeKind.ZodBranded,
			type: this,
			...processCreateParams(this._def),
		});
	}
	catch(def) {
		const catchValueFunc = typeof def === "function" ? def : () => def;
		return new ZodCatch({
			...processCreateParams(this._def),
			innerType: this,
			catchValue: catchValueFunc,
			typeName: ZodFirstPartyTypeKind.ZodCatch,
		});
	}
	describe(description) {
		const This = this.constructor;
		return new This({
			...this._def,
			description,
		});
	}
	pipe(target) {
		return ZodPipeline.create(this, target);
	}
	readonly() {
		return ZodReadonly.create(this);
	}
	isOptional() {
		return this.safeParse(void 0).success;
	}
	isNullable() {
		return this.safeParse(null).success;
	}
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex =
	/^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex =
	/^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex =
	/^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex =
	/^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex =
	/^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
	let secondsRegexSource = `[0-5]\\d`;
	if (args.precision) {
		secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
	} else if (args.precision == null) {
		secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
	}
	const secondsQuantifier = args.precision ? "+" : "?";
	return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
	return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
	let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
	const opts = [];
	opts.push(args.local ? `Z?` : `Z`);
	if (args.offset) opts.push(`([+-]\\d{2}:?\\d{2})`);
	regex = `${regex}(${opts.join("|")})`;
	return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
	if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
		return true;
	}
	if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
		return true;
	}
	return false;
}
function isValidJWT(jwt, alg) {
	if (!jwtRegex.test(jwt)) return false;
	try {
		const [header] = jwt.split(".");
		if (!header) return false;
		const base64 = header
			.replace(/-/g, "+")
			.replace(/_/g, "/")
			.padEnd(header.length + ((4 - (header.length % 4)) % 4), "=");
		const decoded = JSON.parse(atob(base64));
		if (typeof decoded !== "object" || decoded === null) return false;
		if ("typ" in decoded && decoded?.typ !== "JWT") return false;
		if (!decoded.alg) return false;
		if (alg && decoded.alg !== alg) return false;
		return true;
	} catch {
		return false;
	}
}
function isValidCidr(ip, version) {
	if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
		return true;
	}
	if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
		return true;
	}
	return false;
}
var ZodString = class _ZodString extends ZodType {
	_parse(input) {
		if (this._def.coerce) {
			input.data = String(input.data);
		}
		const parsedType = this._getType(input);
		if (parsedType !== ZodParsedType.string) {
			const ctx2 = this._getOrReturnCtx(input);
			addIssueToContext(ctx2, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.string,
				received: ctx2.parsedType,
			});
			return INVALID;
		}
		const status = new ParseStatus();
		let ctx = void 0;
		for (const check of this._def.checks) {
			if (check.kind === "min") {
				if (input.data.length < check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_small,
						minimum: check.value,
						type: "string",
						inclusive: true,
						exact: false,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "max") {
				if (input.data.length > check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_big,
						maximum: check.value,
						type: "string",
						inclusive: true,
						exact: false,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "length") {
				const tooBig = input.data.length > check.value;
				const tooSmall = input.data.length < check.value;
				if (tooBig || tooSmall) {
					ctx = this._getOrReturnCtx(input, ctx);
					if (tooBig) {
						addIssueToContext(ctx, {
							code: ZodIssueCode.too_big,
							maximum: check.value,
							type: "string",
							inclusive: true,
							exact: true,
							message: check.message,
						});
					} else if (tooSmall) {
						addIssueToContext(ctx, {
							code: ZodIssueCode.too_small,
							minimum: check.value,
							type: "string",
							inclusive: true,
							exact: true,
							message: check.message,
						});
					}
					status.dirty();
				}
			} else if (check.kind === "email") {
				if (!emailRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "email",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "emoji") {
				if (!emojiRegex) {
					emojiRegex = new RegExp(_emojiRegex, "u");
				}
				if (!emojiRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "emoji",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "uuid") {
				if (!uuidRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "uuid",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "nanoid") {
				if (!nanoidRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "nanoid",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "cuid") {
				if (!cuidRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "cuid",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "cuid2") {
				if (!cuid2Regex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "cuid2",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "ulid") {
				if (!ulidRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "ulid",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "url") {
				try {
					new URL(input.data);
				} catch {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "url",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "regex") {
				check.regex.lastIndex = 0;
				const testResult = check.regex.test(input.data);
				if (!testResult) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "regex",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "trim") {
				input.data = input.data.trim();
			} else if (check.kind === "includes") {
				if (!input.data.includes(check.value, check.position)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: { includes: check.value, position: check.position },
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "toLowerCase") {
				input.data = input.data.toLowerCase();
			} else if (check.kind === "toUpperCase") {
				input.data = input.data.toUpperCase();
			} else if (check.kind === "startsWith") {
				if (!input.data.startsWith(check.value)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: { startsWith: check.value },
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "endsWith") {
				if (!input.data.endsWith(check.value)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: { endsWith: check.value },
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "datetime") {
				const regex = datetimeRegex(check);
				if (!regex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: "datetime",
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "date") {
				const regex = dateRegex;
				if (!regex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: "date",
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "time") {
				const regex = timeRegex(check);
				if (!regex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: "time",
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "duration") {
				if (!durationRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "duration",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "ip") {
				if (!isValidIP(input.data, check.version)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "ip",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "jwt") {
				if (!isValidJWT(input.data, check.alg)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "jwt",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "cidr") {
				if (!isValidCidr(input.data, check.version)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "cidr",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "base64") {
				if (!base64Regex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "base64",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "base64url") {
				if (!base64urlRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "base64url",
						code: ZodIssueCode.invalid_string,
						message: check.message,
					});
					status.dirty();
				}
			} else {
				util.assertNever(check);
			}
		}
		return { status: status.value, value: input.data };
	}
	_regex(regex, validation, message) {
		return this.refinement((data) => regex.test(data), {
			validation,
			code: ZodIssueCode.invalid_string,
			...errorUtil.errToObj(message),
		});
	}
	_addCheck(check) {
		return new _ZodString({
			...this._def,
			checks: [...this._def.checks, check],
		});
	}
	email(message) {
		return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
	}
	url(message) {
		return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
	}
	emoji(message) {
		return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
	}
	uuid(message) {
		return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
	}
	nanoid(message) {
		return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
	}
	cuid(message) {
		return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
	}
	cuid2(message) {
		return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
	}
	ulid(message) {
		return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
	}
	base64(message) {
		return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
	}
	base64url(message) {
		return this._addCheck({
			kind: "base64url",
			...errorUtil.errToObj(message),
		});
	}
	jwt(options) {
		return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
	}
	ip(options) {
		return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
	}
	cidr(options) {
		return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
	}
	datetime(options) {
		if (typeof options === "string") {
			return this._addCheck({
				kind: "datetime",
				precision: null,
				offset: false,
				local: false,
				message: options,
			});
		}
		return this._addCheck({
			kind: "datetime",
			precision: typeof options?.precision === "undefined" ? null : options?.precision,
			offset: options?.offset ?? false,
			local: options?.local ?? false,
			...errorUtil.errToObj(options?.message),
		});
	}
	date(message) {
		return this._addCheck({ kind: "date", message });
	}
	time(options) {
		if (typeof options === "string") {
			return this._addCheck({
				kind: "time",
				precision: null,
				message: options,
			});
		}
		return this._addCheck({
			kind: "time",
			precision: typeof options?.precision === "undefined" ? null : options?.precision,
			...errorUtil.errToObj(options?.message),
		});
	}
	duration(message) {
		return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
	}
	regex(regex, message) {
		return this._addCheck({
			kind: "regex",
			regex,
			...errorUtil.errToObj(message),
		});
	}
	includes(value, options) {
		return this._addCheck({
			kind: "includes",
			value,
			position: options?.position,
			...errorUtil.errToObj(options?.message),
		});
	}
	startsWith(value, message) {
		return this._addCheck({
			kind: "startsWith",
			value,
			...errorUtil.errToObj(message),
		});
	}
	endsWith(value, message) {
		return this._addCheck({
			kind: "endsWith",
			value,
			...errorUtil.errToObj(message),
		});
	}
	min(minLength, message) {
		return this._addCheck({
			kind: "min",
			value: minLength,
			...errorUtil.errToObj(message),
		});
	}
	max(maxLength, message) {
		return this._addCheck({
			kind: "max",
			value: maxLength,
			...errorUtil.errToObj(message),
		});
	}
	length(len, message) {
		return this._addCheck({
			kind: "length",
			value: len,
			...errorUtil.errToObj(message),
		});
	}
	/**
	 * Equivalent to `.min(1)`
	 */
	nonempty(message) {
		return this.min(1, errorUtil.errToObj(message));
	}
	trim() {
		return new _ZodString({
			...this._def,
			checks: [...this._def.checks, { kind: "trim" }],
		});
	}
	toLowerCase() {
		return new _ZodString({
			...this._def,
			checks: [...this._def.checks, { kind: "toLowerCase" }],
		});
	}
	toUpperCase() {
		return new _ZodString({
			...this._def,
			checks: [...this._def.checks, { kind: "toUpperCase" }],
		});
	}
	get isDatetime() {
		return !!this._def.checks.find((ch) => ch.kind === "datetime");
	}
	get isDate() {
		return !!this._def.checks.find((ch) => ch.kind === "date");
	}
	get isTime() {
		return !!this._def.checks.find((ch) => ch.kind === "time");
	}
	get isDuration() {
		return !!this._def.checks.find((ch) => ch.kind === "duration");
	}
	get isEmail() {
		return !!this._def.checks.find((ch) => ch.kind === "email");
	}
	get isURL() {
		return !!this._def.checks.find((ch) => ch.kind === "url");
	}
	get isEmoji() {
		return !!this._def.checks.find((ch) => ch.kind === "emoji");
	}
	get isUUID() {
		return !!this._def.checks.find((ch) => ch.kind === "uuid");
	}
	get isNANOID() {
		return !!this._def.checks.find((ch) => ch.kind === "nanoid");
	}
	get isCUID() {
		return !!this._def.checks.find((ch) => ch.kind === "cuid");
	}
	get isCUID2() {
		return !!this._def.checks.find((ch) => ch.kind === "cuid2");
	}
	get isULID() {
		return !!this._def.checks.find((ch) => ch.kind === "ulid");
	}
	get isIP() {
		return !!this._def.checks.find((ch) => ch.kind === "ip");
	}
	get isCIDR() {
		return !!this._def.checks.find((ch) => ch.kind === "cidr");
	}
	get isBase64() {
		return !!this._def.checks.find((ch) => ch.kind === "base64");
	}
	get isBase64url() {
		return !!this._def.checks.find((ch) => ch.kind === "base64url");
	}
	get minLength() {
		let min = null;
		for (const ch of this._def.checks) {
			if (ch.kind === "min") {
				if (min === null || ch.value > min) min = ch.value;
			}
		}
		return min;
	}
	get maxLength() {
		let max = null;
		for (const ch of this._def.checks) {
			if (ch.kind === "max") {
				if (max === null || ch.value < max) max = ch.value;
			}
		}
		return max;
	}
};
ZodString.create = (params) => {
	return new ZodString({
		checks: [],
		typeName: ZodFirstPartyTypeKind.ZodString,
		coerce: params?.coerce ?? false,
		...processCreateParams(params),
	});
};
function floatSafeRemainder(val, step) {
	const valDecCount = (val.toString().split(".")[1] || "").length;
	const stepDecCount = (step.toString().split(".")[1] || "").length;
	const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
	const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
	const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
	return (valInt % stepInt) / 10 ** decCount;
}
var ZodNumber = class _ZodNumber extends ZodType {
	constructor() {
		super(...arguments);
		this.min = this.gte;
		this.max = this.lte;
		this.step = this.multipleOf;
	}
	_parse(input) {
		if (this._def.coerce) {
			input.data = Number(input.data);
		}
		const parsedType = this._getType(input);
		if (parsedType !== ZodParsedType.number) {
			const ctx2 = this._getOrReturnCtx(input);
			addIssueToContext(ctx2, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.number,
				received: ctx2.parsedType,
			});
			return INVALID;
		}
		let ctx = void 0;
		const status = new ParseStatus();
		for (const check of this._def.checks) {
			if (check.kind === "int") {
				if (!util.isInteger(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_type,
						expected: "integer",
						received: "float",
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "min") {
				const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
				if (tooSmall) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_small,
						minimum: check.value,
						type: "number",
						inclusive: check.inclusive,
						exact: false,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "max") {
				const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
				if (tooBig) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_big,
						maximum: check.value,
						type: "number",
						inclusive: check.inclusive,
						exact: false,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "multipleOf") {
				if (floatSafeRemainder(input.data, check.value) !== 0) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.not_multiple_of,
						multipleOf: check.value,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "finite") {
				if (!Number.isFinite(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.not_finite,
						message: check.message,
					});
					status.dirty();
				}
			} else {
				util.assertNever(check);
			}
		}
		return { status: status.value, value: input.data };
	}
	gte(value, message) {
		return this.setLimit("min", value, true, errorUtil.toString(message));
	}
	gt(value, message) {
		return this.setLimit("min", value, false, errorUtil.toString(message));
	}
	lte(value, message) {
		return this.setLimit("max", value, true, errorUtil.toString(message));
	}
	lt(value, message) {
		return this.setLimit("max", value, false, errorUtil.toString(message));
	}
	setLimit(kind, value, inclusive, message) {
		return new _ZodNumber({
			...this._def,
			checks: [
				...this._def.checks,
				{
					kind,
					value,
					inclusive,
					message: errorUtil.toString(message),
				},
			],
		});
	}
	_addCheck(check) {
		return new _ZodNumber({
			...this._def,
			checks: [...this._def.checks, check],
		});
	}
	int(message) {
		return this._addCheck({
			kind: "int",
			message: errorUtil.toString(message),
		});
	}
	positive(message) {
		return this._addCheck({
			kind: "min",
			value: 0,
			inclusive: false,
			message: errorUtil.toString(message),
		});
	}
	negative(message) {
		return this._addCheck({
			kind: "max",
			value: 0,
			inclusive: false,
			message: errorUtil.toString(message),
		});
	}
	nonpositive(message) {
		return this._addCheck({
			kind: "max",
			value: 0,
			inclusive: true,
			message: errorUtil.toString(message),
		});
	}
	nonnegative(message) {
		return this._addCheck({
			kind: "min",
			value: 0,
			inclusive: true,
			message: errorUtil.toString(message),
		});
	}
	multipleOf(value, message) {
		return this._addCheck({
			kind: "multipleOf",
			value,
			message: errorUtil.toString(message),
		});
	}
	finite(message) {
		return this._addCheck({
			kind: "finite",
			message: errorUtil.toString(message),
		});
	}
	safe(message) {
		return this._addCheck({
			kind: "min",
			inclusive: true,
			value: Number.MIN_SAFE_INTEGER,
			message: errorUtil.toString(message),
		})._addCheck({
			kind: "max",
			inclusive: true,
			value: Number.MAX_SAFE_INTEGER,
			message: errorUtil.toString(message),
		});
	}
	get minValue() {
		let min = null;
		for (const ch of this._def.checks) {
			if (ch.kind === "min") {
				if (min === null || ch.value > min) min = ch.value;
			}
		}
		return min;
	}
	get maxValue() {
		let max = null;
		for (const ch of this._def.checks) {
			if (ch.kind === "max") {
				if (max === null || ch.value < max) max = ch.value;
			}
		}
		return max;
	}
	get isInt() {
		return !!this._def.checks.find((ch) => ch.kind === "int" || (ch.kind === "multipleOf" && util.isInteger(ch.value)));
	}
	get isFinite() {
		let max = null;
		let min = null;
		for (const ch of this._def.checks) {
			if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
				return true;
			} else if (ch.kind === "min") {
				if (min === null || ch.value > min) min = ch.value;
			} else if (ch.kind === "max") {
				if (max === null || ch.value < max) max = ch.value;
			}
		}
		return Number.isFinite(min) && Number.isFinite(max);
	}
};
ZodNumber.create = (params) => {
	return new ZodNumber({
		checks: [],
		typeName: ZodFirstPartyTypeKind.ZodNumber,
		coerce: params?.coerce || false,
		...processCreateParams(params),
	});
};
var ZodBigInt = class _ZodBigInt extends ZodType {
	constructor() {
		super(...arguments);
		this.min = this.gte;
		this.max = this.lte;
	}
	_parse(input) {
		if (this._def.coerce) {
			try {
				input.data = BigInt(input.data);
			} catch {
				return this._getInvalidInput(input);
			}
		}
		const parsedType = this._getType(input);
		if (parsedType !== ZodParsedType.bigint) {
			return this._getInvalidInput(input);
		}
		let ctx = void 0;
		const status = new ParseStatus();
		for (const check of this._def.checks) {
			if (check.kind === "min") {
				const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
				if (tooSmall) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_small,
						type: "bigint",
						minimum: check.value,
						inclusive: check.inclusive,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "max") {
				const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
				if (tooBig) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_big,
						type: "bigint",
						maximum: check.value,
						inclusive: check.inclusive,
						message: check.message,
					});
					status.dirty();
				}
			} else if (check.kind === "multipleOf") {
				if (input.data % check.value !== BigInt(0)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.not_multiple_of,
						multipleOf: check.value,
						message: check.message,
					});
					status.dirty();
				}
			} else {
				util.assertNever(check);
			}
		}
		return { status: status.value, value: input.data };
	}
	_getInvalidInput(input) {
		const ctx = this._getOrReturnCtx(input);
		addIssueToContext(ctx, {
			code: ZodIssueCode.invalid_type,
			expected: ZodParsedType.bigint,
			received: ctx.parsedType,
		});
		return INVALID;
	}
	gte(value, message) {
		return this.setLimit("min", value, true, errorUtil.toString(message));
	}
	gt(value, message) {
		return this.setLimit("min", value, false, errorUtil.toString(message));
	}
	lte(value, message) {
		return this.setLimit("max", value, true, errorUtil.toString(message));
	}
	lt(value, message) {
		return this.setLimit("max", value, false, errorUtil.toString(message));
	}
	setLimit(kind, value, inclusive, message) {
		return new _ZodBigInt({
			...this._def,
			checks: [
				...this._def.checks,
				{
					kind,
					value,
					inclusive,
					message: errorUtil.toString(message),
				},
			],
		});
	}
	_addCheck(check) {
		return new _ZodBigInt({
			...this._def,
			checks: [...this._def.checks, check],
		});
	}
	positive(message) {
		return this._addCheck({
			kind: "min",
			value: BigInt(0),
			inclusive: false,
			message: errorUtil.toString(message),
		});
	}
	negative(message) {
		return this._addCheck({
			kind: "max",
			value: BigInt(0),
			inclusive: false,
			message: errorUtil.toString(message),
		});
	}
	nonpositive(message) {
		return this._addCheck({
			kind: "max",
			value: BigInt(0),
			inclusive: true,
			message: errorUtil.toString(message),
		});
	}
	nonnegative(message) {
		return this._addCheck({
			kind: "min",
			value: BigInt(0),
			inclusive: true,
			message: errorUtil.toString(message),
		});
	}
	multipleOf(value, message) {
		return this._addCheck({
			kind: "multipleOf",
			value,
			message: errorUtil.toString(message),
		});
	}
	get minValue() {
		let min = null;
		for (const ch of this._def.checks) {
			if (ch.kind === "min") {
				if (min === null || ch.value > min) min = ch.value;
			}
		}
		return min;
	}
	get maxValue() {
		let max = null;
		for (const ch of this._def.checks) {
			if (ch.kind === "max") {
				if (max === null || ch.value < max) max = ch.value;
			}
		}
		return max;
	}
};
ZodBigInt.create = (params) => {
	return new ZodBigInt({
		checks: [],
		typeName: ZodFirstPartyTypeKind.ZodBigInt,
		coerce: params?.coerce ?? false,
		...processCreateParams(params),
	});
};
var ZodBoolean = class extends ZodType {
	_parse(input) {
		if (this._def.coerce) {
			input.data = Boolean(input.data);
		}
		const parsedType = this._getType(input);
		if (parsedType !== ZodParsedType.boolean) {
			const ctx = this._getOrReturnCtx(input);
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.boolean,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		return OK(input.data);
	}
};
ZodBoolean.create = (params) => {
	return new ZodBoolean({
		typeName: ZodFirstPartyTypeKind.ZodBoolean,
		coerce: params?.coerce || false,
		...processCreateParams(params),
	});
};
var ZodDate = class _ZodDate extends ZodType {
	_parse(input) {
		if (this._def.coerce) {
			input.data = new Date(input.data);
		}
		const parsedType = this._getType(input);
		if (parsedType !== ZodParsedType.date) {
			const ctx2 = this._getOrReturnCtx(input);
			addIssueToContext(ctx2, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.date,
				received: ctx2.parsedType,
			});
			return INVALID;
		}
		if (Number.isNaN(input.data.getTime())) {
			const ctx2 = this._getOrReturnCtx(input);
			addIssueToContext(ctx2, {
				code: ZodIssueCode.invalid_date,
			});
			return INVALID;
		}
		const status = new ParseStatus();
		let ctx = void 0;
		for (const check of this._def.checks) {
			if (check.kind === "min") {
				if (input.data.getTime() < check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_small,
						message: check.message,
						inclusive: true,
						exact: false,
						minimum: check.value,
						type: "date",
					});
					status.dirty();
				}
			} else if (check.kind === "max") {
				if (input.data.getTime() > check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_big,
						message: check.message,
						inclusive: true,
						exact: false,
						maximum: check.value,
						type: "date",
					});
					status.dirty();
				}
			} else {
				util.assertNever(check);
			}
		}
		return {
			status: status.value,
			value: new Date(input.data.getTime()),
		};
	}
	_addCheck(check) {
		return new _ZodDate({
			...this._def,
			checks: [...this._def.checks, check],
		});
	}
	min(minDate, message) {
		return this._addCheck({
			kind: "min",
			value: minDate.getTime(),
			message: errorUtil.toString(message),
		});
	}
	max(maxDate, message) {
		return this._addCheck({
			kind: "max",
			value: maxDate.getTime(),
			message: errorUtil.toString(message),
		});
	}
	get minDate() {
		let min = null;
		for (const ch of this._def.checks) {
			if (ch.kind === "min") {
				if (min === null || ch.value > min) min = ch.value;
			}
		}
		return min != null ? new Date(min) : null;
	}
	get maxDate() {
		let max = null;
		for (const ch of this._def.checks) {
			if (ch.kind === "max") {
				if (max === null || ch.value < max) max = ch.value;
			}
		}
		return max != null ? new Date(max) : null;
	}
};
ZodDate.create = (params) => {
	return new ZodDate({
		checks: [],
		coerce: params?.coerce || false,
		typeName: ZodFirstPartyTypeKind.ZodDate,
		...processCreateParams(params),
	});
};
var ZodSymbol = class extends ZodType {
	_parse(input) {
		const parsedType = this._getType(input);
		if (parsedType !== ZodParsedType.symbol) {
			const ctx = this._getOrReturnCtx(input);
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.symbol,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		return OK(input.data);
	}
};
ZodSymbol.create = (params) => {
	return new ZodSymbol({
		typeName: ZodFirstPartyTypeKind.ZodSymbol,
		...processCreateParams(params),
	});
};
var ZodUndefined = class extends ZodType {
	_parse(input) {
		const parsedType = this._getType(input);
		if (parsedType !== ZodParsedType.undefined) {
			const ctx = this._getOrReturnCtx(input);
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.undefined,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		return OK(input.data);
	}
};
ZodUndefined.create = (params) => {
	return new ZodUndefined({
		typeName: ZodFirstPartyTypeKind.ZodUndefined,
		...processCreateParams(params),
	});
};
var ZodNull = class extends ZodType {
	_parse(input) {
		const parsedType = this._getType(input);
		if (parsedType !== ZodParsedType.null) {
			const ctx = this._getOrReturnCtx(input);
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.null,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		return OK(input.data);
	}
};
ZodNull.create = (params) => {
	return new ZodNull({
		typeName: ZodFirstPartyTypeKind.ZodNull,
		...processCreateParams(params),
	});
};
var ZodAny = class extends ZodType {
	constructor() {
		super(...arguments);
		this._any = true;
	}
	_parse(input) {
		return OK(input.data);
	}
};
ZodAny.create = (params) => {
	return new ZodAny({
		typeName: ZodFirstPartyTypeKind.ZodAny,
		...processCreateParams(params),
	});
};
var ZodUnknown = class extends ZodType {
	constructor() {
		super(...arguments);
		this._unknown = true;
	}
	_parse(input) {
		return OK(input.data);
	}
};
ZodUnknown.create = (params) => {
	return new ZodUnknown({
		typeName: ZodFirstPartyTypeKind.ZodUnknown,
		...processCreateParams(params),
	});
};
var ZodNever = class extends ZodType {
	_parse(input) {
		const ctx = this._getOrReturnCtx(input);
		addIssueToContext(ctx, {
			code: ZodIssueCode.invalid_type,
			expected: ZodParsedType.never,
			received: ctx.parsedType,
		});
		return INVALID;
	}
};
ZodNever.create = (params) => {
	return new ZodNever({
		typeName: ZodFirstPartyTypeKind.ZodNever,
		...processCreateParams(params),
	});
};
var ZodVoid = class extends ZodType {
	_parse(input) {
		const parsedType = this._getType(input);
		if (parsedType !== ZodParsedType.undefined) {
			const ctx = this._getOrReturnCtx(input);
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.void,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		return OK(input.data);
	}
};
ZodVoid.create = (params) => {
	return new ZodVoid({
		typeName: ZodFirstPartyTypeKind.ZodVoid,
		...processCreateParams(params),
	});
};
var ZodArray = class _ZodArray extends ZodType {
	_parse(input) {
		const { ctx, status } = this._processInputParams(input);
		const def = this._def;
		if (ctx.parsedType !== ZodParsedType.array) {
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.array,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		if (def.exactLength !== null) {
			const tooBig = ctx.data.length > def.exactLength.value;
			const tooSmall = ctx.data.length < def.exactLength.value;
			if (tooBig || tooSmall) {
				addIssueToContext(ctx, {
					code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
					minimum: tooSmall ? def.exactLength.value : void 0,
					maximum: tooBig ? def.exactLength.value : void 0,
					type: "array",
					inclusive: true,
					exact: true,
					message: def.exactLength.message,
				});
				status.dirty();
			}
		}
		if (def.minLength !== null) {
			if (ctx.data.length < def.minLength.value) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.too_small,
					minimum: def.minLength.value,
					type: "array",
					inclusive: true,
					exact: false,
					message: def.minLength.message,
				});
				status.dirty();
			}
		}
		if (def.maxLength !== null) {
			if (ctx.data.length > def.maxLength.value) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.too_big,
					maximum: def.maxLength.value,
					type: "array",
					inclusive: true,
					exact: false,
					message: def.maxLength.message,
				});
				status.dirty();
			}
		}
		if (ctx.common.async) {
			return Promise.all(
				[...ctx.data].map((item, i) => {
					return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
				}),
			).then((result2) => {
				return ParseStatus.mergeArray(status, result2);
			});
		}
		const result = [...ctx.data].map((item, i) => {
			return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
		});
		return ParseStatus.mergeArray(status, result);
	}
	get element() {
		return this._def.type;
	}
	min(minLength, message) {
		return new _ZodArray({
			...this._def,
			minLength: { value: minLength, message: errorUtil.toString(message) },
		});
	}
	max(maxLength, message) {
		return new _ZodArray({
			...this._def,
			maxLength: { value: maxLength, message: errorUtil.toString(message) },
		});
	}
	length(len, message) {
		return new _ZodArray({
			...this._def,
			exactLength: { value: len, message: errorUtil.toString(message) },
		});
	}
	nonempty(message) {
		return this.min(1, message);
	}
};
ZodArray.create = (schema, params) => {
	return new ZodArray({
		type: schema,
		minLength: null,
		maxLength: null,
		exactLength: null,
		typeName: ZodFirstPartyTypeKind.ZodArray,
		...processCreateParams(params),
	});
};
function deepPartialify(schema) {
	if (schema instanceof ZodObject) {
		const newShape = {};
		for (const key in schema.shape) {
			const fieldSchema = schema.shape[key];
			newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
		}
		return new ZodObject({
			...schema._def,
			shape: () => newShape,
		});
	} else if (schema instanceof ZodArray) {
		return new ZodArray({
			...schema._def,
			type: deepPartialify(schema.element),
		});
	} else if (schema instanceof ZodOptional) {
		return ZodOptional.create(deepPartialify(schema.unwrap()));
	} else if (schema instanceof ZodNullable) {
		return ZodNullable.create(deepPartialify(schema.unwrap()));
	} else if (schema instanceof ZodTuple) {
		return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
	} else {
		return schema;
	}
}
var ZodObject = class _ZodObject extends ZodType {
	constructor() {
		super(...arguments);
		this._cached = null;
		this.nonstrict = this.passthrough;
		this.augment = this.extend;
	}
	_getCached() {
		if (this._cached !== null) return this._cached;
		const shape = this._def.shape();
		const keys = util.objectKeys(shape);
		this._cached = { shape, keys };
		return this._cached;
	}
	_parse(input) {
		const parsedType = this._getType(input);
		if (parsedType !== ZodParsedType.object) {
			const ctx2 = this._getOrReturnCtx(input);
			addIssueToContext(ctx2, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.object,
				received: ctx2.parsedType,
			});
			return INVALID;
		}
		const { status, ctx } = this._processInputParams(input);
		const { shape, keys: shapeKeys } = this._getCached();
		const extraKeys = [];
		if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
			for (const key in ctx.data) {
				if (!shapeKeys.includes(key)) {
					extraKeys.push(key);
				}
			}
		}
		const pairs = [];
		for (const key of shapeKeys) {
			const keyValidator = shape[key];
			const value = ctx.data[key];
			pairs.push({
				key: { status: "valid", value: key },
				value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
				alwaysSet: key in ctx.data,
			});
		}
		if (this._def.catchall instanceof ZodNever) {
			const unknownKeys = this._def.unknownKeys;
			if (unknownKeys === "passthrough") {
				for (const key of extraKeys) {
					pairs.push({
						key: { status: "valid", value: key },
						value: { status: "valid", value: ctx.data[key] },
					});
				}
			} else if (unknownKeys === "strict") {
				if (extraKeys.length > 0) {
					addIssueToContext(ctx, {
						code: ZodIssueCode.unrecognized_keys,
						keys: extraKeys,
					});
					status.dirty();
				}
			} else if (unknownKeys === "strip") {
			} else {
				throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
			}
		} else {
			const catchall = this._def.catchall;
			for (const key of extraKeys) {
				const value = ctx.data[key];
				pairs.push({
					key: { status: "valid", value: key },
					value: catchall._parse(
						new ParseInputLazyPath(ctx, value, ctx.path, key),
						//, ctx.child(key), value, getParsedType(value)
					),
					alwaysSet: key in ctx.data,
				});
			}
		}
		if (ctx.common.async) {
			return Promise.resolve()
				.then(async () => {
					const syncPairs = [];
					for (const pair of pairs) {
						const key = await pair.key;
						const value = await pair.value;
						syncPairs.push({
							key,
							value,
							alwaysSet: pair.alwaysSet,
						});
					}
					return syncPairs;
				})
				.then((syncPairs) => {
					return ParseStatus.mergeObjectSync(status, syncPairs);
				});
		} else {
			return ParseStatus.mergeObjectSync(status, pairs);
		}
	}
	get shape() {
		return this._def.shape();
	}
	strict(message) {
		errorUtil.errToObj;
		return new _ZodObject({
			...this._def,
			unknownKeys: "strict",
			...(message !== void 0
				? {
						errorMap: (issue, ctx) => {
							const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
							if (issue.code === "unrecognized_keys")
								return {
									message: errorUtil.errToObj(message).message ?? defaultError,
								};
							return {
								message: defaultError,
							};
						},
					}
				: {}),
		});
	}
	strip() {
		return new _ZodObject({
			...this._def,
			unknownKeys: "strip",
		});
	}
	passthrough() {
		return new _ZodObject({
			...this._def,
			unknownKeys: "passthrough",
		});
	}
	// const AugmentFactory =
	//   <Def extends ZodObjectDef>(def: Def) =>
	//   <Augmentation extends ZodRawShape>(
	//     augmentation: Augmentation
	//   ): ZodObject<
	//     extendShape<ReturnType<Def["shape"]>, Augmentation>,
	//     Def["unknownKeys"],
	//     Def["catchall"]
	//   > => {
	//     return new ZodObject({
	//       ...def,
	//       shape: () => ({
	//         ...def.shape(),
	//         ...augmentation,
	//       }),
	//     }) as any;
	//   };
	extend(augmentation) {
		return new _ZodObject({
			...this._def,
			shape: () => ({
				...this._def.shape(),
				...augmentation,
			}),
		});
	}
	/**
	 * Prior to zod@1.0.12 there was a bug in the
	 * inferred type of merged objects. Please
	 * upgrade if you are experiencing issues.
	 */
	merge(merging) {
		const merged = new _ZodObject({
			unknownKeys: merging._def.unknownKeys,
			catchall: merging._def.catchall,
			shape: () => ({
				...this._def.shape(),
				...merging._def.shape(),
			}),
			typeName: ZodFirstPartyTypeKind.ZodObject,
		});
		return merged;
	}
	// merge<
	//   Incoming extends AnyZodObject,
	//   Augmentation extends Incoming["shape"],
	//   NewOutput extends {
	//     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
	//       ? Augmentation[k]["_output"]
	//       : k extends keyof Output
	//       ? Output[k]
	//       : never;
	//   },
	//   NewInput extends {
	//     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
	//       ? Augmentation[k]["_input"]
	//       : k extends keyof Input
	//       ? Input[k]
	//       : never;
	//   }
	// >(
	//   merging: Incoming
	// ): ZodObject<
	//   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
	//   Incoming["_def"]["unknownKeys"],
	//   Incoming["_def"]["catchall"],
	//   NewOutput,
	//   NewInput
	// > {
	//   const merged: any = new ZodObject({
	//     unknownKeys: merging._def.unknownKeys,
	//     catchall: merging._def.catchall,
	//     shape: () =>
	//       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
	//     typeName: ZodFirstPartyTypeKind.ZodObject,
	//   }) as any;
	//   return merged;
	// }
	setKey(key, schema) {
		return this.augment({ [key]: schema });
	}
	// merge<Incoming extends AnyZodObject>(
	//   merging: Incoming
	// ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
	// ZodObject<
	//   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
	//   Incoming["_def"]["unknownKeys"],
	//   Incoming["_def"]["catchall"]
	// > {
	//   // const mergedShape = objectUtil.mergeShapes(
	//   //   this._def.shape(),
	//   //   merging._def.shape()
	//   // );
	//   const merged: any = new ZodObject({
	//     unknownKeys: merging._def.unknownKeys,
	//     catchall: merging._def.catchall,
	//     shape: () =>
	//       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
	//     typeName: ZodFirstPartyTypeKind.ZodObject,
	//   }) as any;
	//   return merged;
	// }
	catchall(index) {
		return new _ZodObject({
			...this._def,
			catchall: index,
		});
	}
	pick(mask) {
		const shape = {};
		for (const key of util.objectKeys(mask)) {
			if (mask[key] && this.shape[key]) {
				shape[key] = this.shape[key];
			}
		}
		return new _ZodObject({
			...this._def,
			shape: () => shape,
		});
	}
	omit(mask) {
		const shape = {};
		for (const key of util.objectKeys(this.shape)) {
			if (!mask[key]) {
				shape[key] = this.shape[key];
			}
		}
		return new _ZodObject({
			...this._def,
			shape: () => shape,
		});
	}
	/**
	 * @deprecated
	 */
	deepPartial() {
		return deepPartialify(this);
	}
	partial(mask) {
		const newShape = {};
		for (const key of util.objectKeys(this.shape)) {
			const fieldSchema = this.shape[key];
			if (mask && !mask[key]) {
				newShape[key] = fieldSchema;
			} else {
				newShape[key] = fieldSchema.optional();
			}
		}
		return new _ZodObject({
			...this._def,
			shape: () => newShape,
		});
	}
	required(mask) {
		const newShape = {};
		for (const key of util.objectKeys(this.shape)) {
			if (mask && !mask[key]) {
				newShape[key] = this.shape[key];
			} else {
				const fieldSchema = this.shape[key];
				let newField = fieldSchema;
				while (newField instanceof ZodOptional) {
					newField = newField._def.innerType;
				}
				newShape[key] = newField;
			}
		}
		return new _ZodObject({
			...this._def,
			shape: () => newShape,
		});
	}
	keyof() {
		return createZodEnum(util.objectKeys(this.shape));
	}
};
ZodObject.create = (shape, params) => {
	return new ZodObject({
		shape: () => shape,
		unknownKeys: "strip",
		catchall: ZodNever.create(),
		typeName: ZodFirstPartyTypeKind.ZodObject,
		...processCreateParams(params),
	});
};
ZodObject.strictCreate = (shape, params) => {
	return new ZodObject({
		shape: () => shape,
		unknownKeys: "strict",
		catchall: ZodNever.create(),
		typeName: ZodFirstPartyTypeKind.ZodObject,
		...processCreateParams(params),
	});
};
ZodObject.lazycreate = (shape, params) => {
	return new ZodObject({
		shape,
		unknownKeys: "strip",
		catchall: ZodNever.create(),
		typeName: ZodFirstPartyTypeKind.ZodObject,
		...processCreateParams(params),
	});
};
var ZodUnion = class extends ZodType {
	_parse(input) {
		const { ctx } = this._processInputParams(input);
		const options = this._def.options;
		function handleResults(results) {
			for (const result of results) {
				if (result.result.status === "valid") {
					return result.result;
				}
			}
			for (const result of results) {
				if (result.result.status === "dirty") {
					ctx.common.issues.push(...result.ctx.common.issues);
					return result.result;
				}
			}
			const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_union,
				unionErrors,
			});
			return INVALID;
		}
		if (ctx.common.async) {
			return Promise.all(
				options.map(async (option) => {
					const childCtx = {
						...ctx,
						common: {
							...ctx.common,
							issues: [],
						},
						parent: null,
					};
					return {
						result: await option._parseAsync({
							data: ctx.data,
							path: ctx.path,
							parent: childCtx,
						}),
						ctx: childCtx,
					};
				}),
			).then(handleResults);
		} else {
			let dirty = void 0;
			const issues = [];
			for (const option of options) {
				const childCtx = {
					...ctx,
					common: {
						...ctx.common,
						issues: [],
					},
					parent: null,
				};
				const result = option._parseSync({
					data: ctx.data,
					path: ctx.path,
					parent: childCtx,
				});
				if (result.status === "valid") {
					return result;
				} else if (result.status === "dirty" && !dirty) {
					dirty = { result, ctx: childCtx };
				}
				if (childCtx.common.issues.length) {
					issues.push(childCtx.common.issues);
				}
			}
			if (dirty) {
				ctx.common.issues.push(...dirty.ctx.common.issues);
				return dirty.result;
			}
			const unionErrors = issues.map((issues2) => new ZodError(issues2));
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_union,
				unionErrors,
			});
			return INVALID;
		}
	}
	get options() {
		return this._def.options;
	}
};
ZodUnion.create = (types, params) => {
	return new ZodUnion({
		options: types,
		typeName: ZodFirstPartyTypeKind.ZodUnion,
		...processCreateParams(params),
	});
};
var getDiscriminator = (type) => {
	if (type instanceof ZodLazy) {
		return getDiscriminator(type.schema);
	} else if (type instanceof ZodEffects) {
		return getDiscriminator(type.innerType());
	} else if (type instanceof ZodLiteral) {
		return [type.value];
	} else if (type instanceof ZodEnum) {
		return type.options;
	} else if (type instanceof ZodNativeEnum) {
		return util.objectValues(type.enum);
	} else if (type instanceof ZodDefault) {
		return getDiscriminator(type._def.innerType);
	} else if (type instanceof ZodUndefined) {
		return [void 0];
	} else if (type instanceof ZodNull) {
		return [null];
	} else if (type instanceof ZodOptional) {
		return [void 0, ...getDiscriminator(type.unwrap())];
	} else if (type instanceof ZodNullable) {
		return [null, ...getDiscriminator(type.unwrap())];
	} else if (type instanceof ZodBranded) {
		return getDiscriminator(type.unwrap());
	} else if (type instanceof ZodReadonly) {
		return getDiscriminator(type.unwrap());
	} else if (type instanceof ZodCatch) {
		return getDiscriminator(type._def.innerType);
	} else {
		return [];
	}
};
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
	_parse(input) {
		const { ctx } = this._processInputParams(input);
		if (ctx.parsedType !== ZodParsedType.object) {
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.object,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		const discriminator = this.discriminator;
		const discriminatorValue = ctx.data[discriminator];
		const option = this.optionsMap.get(discriminatorValue);
		if (!option) {
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_union_discriminator,
				options: Array.from(this.optionsMap.keys()),
				path: [discriminator],
			});
			return INVALID;
		}
		if (ctx.common.async) {
			return option._parseAsync({
				data: ctx.data,
				path: ctx.path,
				parent: ctx,
			});
		} else {
			return option._parseSync({
				data: ctx.data,
				path: ctx.path,
				parent: ctx,
			});
		}
	}
	get discriminator() {
		return this._def.discriminator;
	}
	get options() {
		return this._def.options;
	}
	get optionsMap() {
		return this._def.optionsMap;
	}
	/**
	 * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
	 * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
	 * have a different value for each object in the union.
	 * @param discriminator the name of the discriminator property
	 * @param types an array of object schemas
	 * @param params
	 */
	static create(discriminator, options, params) {
		const optionsMap = /* @__PURE__ */ new Map();
		for (const type of options) {
			const discriminatorValues = getDiscriminator(type.shape[discriminator]);
			if (!discriminatorValues.length) {
				throw new Error(
					`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`,
				);
			}
			for (const value of discriminatorValues) {
				if (optionsMap.has(value)) {
					throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
				}
				optionsMap.set(value, type);
			}
		}
		return new _ZodDiscriminatedUnion({
			typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
			discriminator,
			options,
			optionsMap,
			...processCreateParams(params),
		});
	}
};
function mergeValues(a, b) {
	const aType = getParsedType(a);
	const bType = getParsedType(b);
	if (a === b) {
		return { valid: true, data: a };
	} else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
		const bKeys = util.objectKeys(b);
		const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
		const newObj = { ...a, ...b };
		for (const key of sharedKeys) {
			const sharedValue = mergeValues(a[key], b[key]);
			if (!sharedValue.valid) {
				return { valid: false };
			}
			newObj[key] = sharedValue.data;
		}
		return { valid: true, data: newObj };
	} else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
		if (a.length !== b.length) {
			return { valid: false };
		}
		const newArray = [];
		for (let index = 0; index < a.length; index++) {
			const itemA = a[index];
			const itemB = b[index];
			const sharedValue = mergeValues(itemA, itemB);
			if (!sharedValue.valid) {
				return { valid: false };
			}
			newArray.push(sharedValue.data);
		}
		return { valid: true, data: newArray };
	} else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
		return { valid: true, data: a };
	} else {
		return { valid: false };
	}
}
var ZodIntersection = class extends ZodType {
	_parse(input) {
		const { status, ctx } = this._processInputParams(input);
		const handleParsed = (parsedLeft, parsedRight) => {
			if (isAborted(parsedLeft) || isAborted(parsedRight)) {
				return INVALID;
			}
			const merged = mergeValues(parsedLeft.value, parsedRight.value);
			if (!merged.valid) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_intersection_types,
				});
				return INVALID;
			}
			if (isDirty(parsedLeft) || isDirty(parsedRight)) {
				status.dirty();
			}
			return { status: status.value, value: merged.data };
		};
		if (ctx.common.async) {
			return Promise.all([
				this._def.left._parseAsync({
					data: ctx.data,
					path: ctx.path,
					parent: ctx,
				}),
				this._def.right._parseAsync({
					data: ctx.data,
					path: ctx.path,
					parent: ctx,
				}),
			]).then(([left, right]) => handleParsed(left, right));
		} else {
			return handleParsed(
				this._def.left._parseSync({
					data: ctx.data,
					path: ctx.path,
					parent: ctx,
				}),
				this._def.right._parseSync({
					data: ctx.data,
					path: ctx.path,
					parent: ctx,
				}),
			);
		}
	}
};
ZodIntersection.create = (left, right, params) => {
	return new ZodIntersection({
		left,
		right,
		typeName: ZodFirstPartyTypeKind.ZodIntersection,
		...processCreateParams(params),
	});
};
var ZodTuple = class _ZodTuple extends ZodType {
	_parse(input) {
		const { status, ctx } = this._processInputParams(input);
		if (ctx.parsedType !== ZodParsedType.array) {
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.array,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		if (ctx.data.length < this._def.items.length) {
			addIssueToContext(ctx, {
				code: ZodIssueCode.too_small,
				minimum: this._def.items.length,
				inclusive: true,
				exact: false,
				type: "array",
			});
			return INVALID;
		}
		const rest = this._def.rest;
		if (!rest && ctx.data.length > this._def.items.length) {
			addIssueToContext(ctx, {
				code: ZodIssueCode.too_big,
				maximum: this._def.items.length,
				inclusive: true,
				exact: false,
				type: "array",
			});
			status.dirty();
		}
		const items = [...ctx.data]
			.map((item, itemIndex) => {
				const schema = this._def.items[itemIndex] || this._def.rest;
				if (!schema) return null;
				return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
			})
			.filter((x) => !!x);
		if (ctx.common.async) {
			return Promise.all(items).then((results) => {
				return ParseStatus.mergeArray(status, results);
			});
		} else {
			return ParseStatus.mergeArray(status, items);
		}
	}
	get items() {
		return this._def.items;
	}
	rest(rest) {
		return new _ZodTuple({
			...this._def,
			rest,
		});
	}
};
ZodTuple.create = (schemas, params) => {
	if (!Array.isArray(schemas)) {
		throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
	}
	return new ZodTuple({
		items: schemas,
		typeName: ZodFirstPartyTypeKind.ZodTuple,
		rest: null,
		...processCreateParams(params),
	});
};
var ZodRecord = class _ZodRecord extends ZodType {
	get keySchema() {
		return this._def.keyType;
	}
	get valueSchema() {
		return this._def.valueType;
	}
	_parse(input) {
		const { status, ctx } = this._processInputParams(input);
		if (ctx.parsedType !== ZodParsedType.object) {
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.object,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		const pairs = [];
		const keyType = this._def.keyType;
		const valueType = this._def.valueType;
		for (const key in ctx.data) {
			pairs.push({
				key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
				value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
				alwaysSet: key in ctx.data,
			});
		}
		if (ctx.common.async) {
			return ParseStatus.mergeObjectAsync(status, pairs);
		} else {
			return ParseStatus.mergeObjectSync(status, pairs);
		}
	}
	get element() {
		return this._def.valueType;
	}
	static create(first, second, third) {
		if (second instanceof ZodType) {
			return new _ZodRecord({
				keyType: first,
				valueType: second,
				typeName: ZodFirstPartyTypeKind.ZodRecord,
				...processCreateParams(third),
			});
		}
		return new _ZodRecord({
			keyType: ZodString.create(),
			valueType: first,
			typeName: ZodFirstPartyTypeKind.ZodRecord,
			...processCreateParams(second),
		});
	}
};
var ZodMap = class extends ZodType {
	get keySchema() {
		return this._def.keyType;
	}
	get valueSchema() {
		return this._def.valueType;
	}
	_parse(input) {
		const { status, ctx } = this._processInputParams(input);
		if (ctx.parsedType !== ZodParsedType.map) {
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.map,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		const keyType = this._def.keyType;
		const valueType = this._def.valueType;
		const pairs = [...ctx.data.entries()].map(([key, value], index) => {
			return {
				key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
				value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"])),
			};
		});
		if (ctx.common.async) {
			const finalMap = /* @__PURE__ */ new Map();
			return Promise.resolve().then(async () => {
				for (const pair of pairs) {
					const key = await pair.key;
					const value = await pair.value;
					if (key.status === "aborted" || value.status === "aborted") {
						return INVALID;
					}
					if (key.status === "dirty" || value.status === "dirty") {
						status.dirty();
					}
					finalMap.set(key.value, value.value);
				}
				return { status: status.value, value: finalMap };
			});
		} else {
			const finalMap = /* @__PURE__ */ new Map();
			for (const pair of pairs) {
				const key = pair.key;
				const value = pair.value;
				if (key.status === "aborted" || value.status === "aborted") {
					return INVALID;
				}
				if (key.status === "dirty" || value.status === "dirty") {
					status.dirty();
				}
				finalMap.set(key.value, value.value);
			}
			return { status: status.value, value: finalMap };
		}
	}
};
ZodMap.create = (keyType, valueType, params) => {
	return new ZodMap({
		valueType,
		keyType,
		typeName: ZodFirstPartyTypeKind.ZodMap,
		...processCreateParams(params),
	});
};
var ZodSet = class _ZodSet extends ZodType {
	_parse(input) {
		const { status, ctx } = this._processInputParams(input);
		if (ctx.parsedType !== ZodParsedType.set) {
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.set,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		const def = this._def;
		if (def.minSize !== null) {
			if (ctx.data.size < def.minSize.value) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.too_small,
					minimum: def.minSize.value,
					type: "set",
					inclusive: true,
					exact: false,
					message: def.minSize.message,
				});
				status.dirty();
			}
		}
		if (def.maxSize !== null) {
			if (ctx.data.size > def.maxSize.value) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.too_big,
					maximum: def.maxSize.value,
					type: "set",
					inclusive: true,
					exact: false,
					message: def.maxSize.message,
				});
				status.dirty();
			}
		}
		const valueType = this._def.valueType;
		function finalizeSet(elements2) {
			const parsedSet = /* @__PURE__ */ new Set();
			for (const element of elements2) {
				if (element.status === "aborted") return INVALID;
				if (element.status === "dirty") status.dirty();
				parsedSet.add(element.value);
			}
			return { status: status.value, value: parsedSet };
		}
		const elements = [...ctx.data.values()].map((item, i) =>
			valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)),
		);
		if (ctx.common.async) {
			return Promise.all(elements).then((elements2) => finalizeSet(elements2));
		} else {
			return finalizeSet(elements);
		}
	}
	min(minSize, message) {
		return new _ZodSet({
			...this._def,
			minSize: { value: minSize, message: errorUtil.toString(message) },
		});
	}
	max(maxSize, message) {
		return new _ZodSet({
			...this._def,
			maxSize: { value: maxSize, message: errorUtil.toString(message) },
		});
	}
	size(size, message) {
		return this.min(size, message).max(size, message);
	}
	nonempty(message) {
		return this.min(1, message);
	}
};
ZodSet.create = (valueType, params) => {
	return new ZodSet({
		valueType,
		minSize: null,
		maxSize: null,
		typeName: ZodFirstPartyTypeKind.ZodSet,
		...processCreateParams(params),
	});
};
var ZodFunction = class _ZodFunction extends ZodType {
	constructor() {
		super(...arguments);
		this.validate = this.implement;
	}
	_parse(input) {
		const { ctx } = this._processInputParams(input);
		if (ctx.parsedType !== ZodParsedType.function) {
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.function,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		function makeArgsIssue(args, error) {
			return makeIssue({
				data: args,
				path: ctx.path,
				errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
				issueData: {
					code: ZodIssueCode.invalid_arguments,
					argumentsError: error,
				},
			});
		}
		function makeReturnsIssue(returns, error) {
			return makeIssue({
				data: returns,
				path: ctx.path,
				errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
				issueData: {
					code: ZodIssueCode.invalid_return_type,
					returnTypeError: error,
				},
			});
		}
		const params = { errorMap: ctx.common.contextualErrorMap };
		const fn = ctx.data;
		if (this._def.returns instanceof ZodPromise) {
			const me = this;
			return OK(async function (...args) {
				const error = new ZodError([]);
				const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
					error.addIssue(makeArgsIssue(args, e));
					throw error;
				});
				const result = await Reflect.apply(fn, this, parsedArgs);
				const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
					error.addIssue(makeReturnsIssue(result, e));
					throw error;
				});
				return parsedReturns;
			});
		} else {
			const me = this;
			return OK(function (...args) {
				const parsedArgs = me._def.args.safeParse(args, params);
				if (!parsedArgs.success) {
					throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
				}
				const result = Reflect.apply(fn, this, parsedArgs.data);
				const parsedReturns = me._def.returns.safeParse(result, params);
				if (!parsedReturns.success) {
					throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
				}
				return parsedReturns.data;
			});
		}
	}
	parameters() {
		return this._def.args;
	}
	returnType() {
		return this._def.returns;
	}
	args(...items) {
		return new _ZodFunction({
			...this._def,
			args: ZodTuple.create(items).rest(ZodUnknown.create()),
		});
	}
	returns(returnType) {
		return new _ZodFunction({
			...this._def,
			returns: returnType,
		});
	}
	implement(func) {
		const validatedFunc = this.parse(func);
		return validatedFunc;
	}
	strictImplement(func) {
		const validatedFunc = this.parse(func);
		return validatedFunc;
	}
	static create(args, returns, params) {
		return new _ZodFunction({
			args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
			returns: returns || ZodUnknown.create(),
			typeName: ZodFirstPartyTypeKind.ZodFunction,
			...processCreateParams(params),
		});
	}
};
var ZodLazy = class extends ZodType {
	get schema() {
		return this._def.getter();
	}
	_parse(input) {
		const { ctx } = this._processInputParams(input);
		const lazySchema = this._def.getter();
		return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
	}
};
ZodLazy.create = (getter, params) => {
	return new ZodLazy({
		getter,
		typeName: ZodFirstPartyTypeKind.ZodLazy,
		...processCreateParams(params),
	});
};
var ZodLiteral = class extends ZodType {
	_parse(input) {
		if (input.data !== this._def.value) {
			const ctx = this._getOrReturnCtx(input);
			addIssueToContext(ctx, {
				received: ctx.data,
				code: ZodIssueCode.invalid_literal,
				expected: this._def.value,
			});
			return INVALID;
		}
		return { status: "valid", value: input.data };
	}
	get value() {
		return this._def.value;
	}
};
ZodLiteral.create = (value, params) => {
	return new ZodLiteral({
		value,
		typeName: ZodFirstPartyTypeKind.ZodLiteral,
		...processCreateParams(params),
	});
};
function createZodEnum(values, params) {
	return new ZodEnum({
		values,
		typeName: ZodFirstPartyTypeKind.ZodEnum,
		...processCreateParams(params),
	});
}
var ZodEnum = class _ZodEnum extends ZodType {
	_parse(input) {
		if (typeof input.data !== "string") {
			const ctx = this._getOrReturnCtx(input);
			const expectedValues = this._def.values;
			addIssueToContext(ctx, {
				expected: util.joinValues(expectedValues),
				received: ctx.parsedType,
				code: ZodIssueCode.invalid_type,
			});
			return INVALID;
		}
		if (!this._cache) {
			this._cache = new Set(this._def.values);
		}
		if (!this._cache.has(input.data)) {
			const ctx = this._getOrReturnCtx(input);
			const expectedValues = this._def.values;
			addIssueToContext(ctx, {
				received: ctx.data,
				code: ZodIssueCode.invalid_enum_value,
				options: expectedValues,
			});
			return INVALID;
		}
		return OK(input.data);
	}
	get options() {
		return this._def.values;
	}
	get enum() {
		const enumValues = {};
		for (const val of this._def.values) {
			enumValues[val] = val;
		}
		return enumValues;
	}
	get Values() {
		const enumValues = {};
		for (const val of this._def.values) {
			enumValues[val] = val;
		}
		return enumValues;
	}
	get Enum() {
		const enumValues = {};
		for (const val of this._def.values) {
			enumValues[val] = val;
		}
		return enumValues;
	}
	extract(values, newDef = this._def) {
		return _ZodEnum.create(values, {
			...this._def,
			...newDef,
		});
	}
	exclude(values, newDef = this._def) {
		return _ZodEnum.create(
			this.options.filter((opt) => !values.includes(opt)),
			{
				...this._def,
				...newDef,
			},
		);
	}
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
	_parse(input) {
		const nativeEnumValues = util.getValidEnumValues(this._def.values);
		const ctx = this._getOrReturnCtx(input);
		if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
			const expectedValues = util.objectValues(nativeEnumValues);
			addIssueToContext(ctx, {
				expected: util.joinValues(expectedValues),
				received: ctx.parsedType,
				code: ZodIssueCode.invalid_type,
			});
			return INVALID;
		}
		if (!this._cache) {
			this._cache = new Set(util.getValidEnumValues(this._def.values));
		}
		if (!this._cache.has(input.data)) {
			const expectedValues = util.objectValues(nativeEnumValues);
			addIssueToContext(ctx, {
				received: ctx.data,
				code: ZodIssueCode.invalid_enum_value,
				options: expectedValues,
			});
			return INVALID;
		}
		return OK(input.data);
	}
	get enum() {
		return this._def.values;
	}
};
ZodNativeEnum.create = (values, params) => {
	return new ZodNativeEnum({
		values,
		typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
		...processCreateParams(params),
	});
};
var ZodPromise = class extends ZodType {
	unwrap() {
		return this._def.type;
	}
	_parse(input) {
		const { ctx } = this._processInputParams(input);
		if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.promise,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
		return OK(
			promisified.then((data) => {
				return this._def.type.parseAsync(data, {
					path: ctx.path,
					errorMap: ctx.common.contextualErrorMap,
				});
			}),
		);
	}
};
ZodPromise.create = (schema, params) => {
	return new ZodPromise({
		type: schema,
		typeName: ZodFirstPartyTypeKind.ZodPromise,
		...processCreateParams(params),
	});
};
var ZodEffects = class extends ZodType {
	innerType() {
		return this._def.schema;
	}
	sourceType() {
		return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects
			? this._def.schema.sourceType()
			: this._def.schema;
	}
	_parse(input) {
		const { status, ctx } = this._processInputParams(input);
		const effect = this._def.effect || null;
		const checkCtx = {
			addIssue: (arg) => {
				addIssueToContext(ctx, arg);
				if (arg.fatal) {
					status.abort();
				} else {
					status.dirty();
				}
			},
			get path() {
				return ctx.path;
			},
		};
		checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
		if (effect.type === "preprocess") {
			const processed = effect.transform(ctx.data, checkCtx);
			if (ctx.common.async) {
				return Promise.resolve(processed).then(async (processed2) => {
					if (status.value === "aborted") return INVALID;
					const result = await this._def.schema._parseAsync({
						data: processed2,
						path: ctx.path,
						parent: ctx,
					});
					if (result.status === "aborted") return INVALID;
					if (result.status === "dirty") return DIRTY(result.value);
					if (status.value === "dirty") return DIRTY(result.value);
					return result;
				});
			} else {
				if (status.value === "aborted") return INVALID;
				const result = this._def.schema._parseSync({
					data: processed,
					path: ctx.path,
					parent: ctx,
				});
				if (result.status === "aborted") return INVALID;
				if (result.status === "dirty") return DIRTY(result.value);
				if (status.value === "dirty") return DIRTY(result.value);
				return result;
			}
		}
		if (effect.type === "refinement") {
			const executeRefinement = (acc) => {
				const result = effect.refinement(acc, checkCtx);
				if (ctx.common.async) {
					return Promise.resolve(result);
				}
				if (result instanceof Promise) {
					throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
				}
				return acc;
			};
			if (ctx.common.async === false) {
				const inner = this._def.schema._parseSync({
					data: ctx.data,
					path: ctx.path,
					parent: ctx,
				});
				if (inner.status === "aborted") return INVALID;
				if (inner.status === "dirty") status.dirty();
				executeRefinement(inner.value);
				return { status: status.value, value: inner.value };
			} else {
				return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
					if (inner.status === "aborted") return INVALID;
					if (inner.status === "dirty") status.dirty();
					return executeRefinement(inner.value).then(() => {
						return { status: status.value, value: inner.value };
					});
				});
			}
		}
		if (effect.type === "transform") {
			if (ctx.common.async === false) {
				const base = this._def.schema._parseSync({
					data: ctx.data,
					path: ctx.path,
					parent: ctx,
				});
				if (!isValid(base)) return INVALID;
				const result = effect.transform(base.value, checkCtx);
				if (result instanceof Promise) {
					throw new Error(
						`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`,
					);
				}
				return { status: status.value, value: result };
			} else {
				return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
					if (!isValid(base)) return INVALID;
					return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
						status: status.value,
						value: result,
					}));
				});
			}
		}
		util.assertNever(effect);
	}
};
ZodEffects.create = (schema, effect, params) => {
	return new ZodEffects({
		schema,
		typeName: ZodFirstPartyTypeKind.ZodEffects,
		effect,
		...processCreateParams(params),
	});
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
	return new ZodEffects({
		schema,
		effect: { type: "preprocess", transform: preprocess },
		typeName: ZodFirstPartyTypeKind.ZodEffects,
		...processCreateParams(params),
	});
};
var ZodOptional = class extends ZodType {
	_parse(input) {
		const parsedType = this._getType(input);
		if (parsedType === ZodParsedType.undefined) {
			return OK(void 0);
		}
		return this._def.innerType._parse(input);
	}
	unwrap() {
		return this._def.innerType;
	}
};
ZodOptional.create = (type, params) => {
	return new ZodOptional({
		innerType: type,
		typeName: ZodFirstPartyTypeKind.ZodOptional,
		...processCreateParams(params),
	});
};
var ZodNullable = class extends ZodType {
	_parse(input) {
		const parsedType = this._getType(input);
		if (parsedType === ZodParsedType.null) {
			return OK(null);
		}
		return this._def.innerType._parse(input);
	}
	unwrap() {
		return this._def.innerType;
	}
};
ZodNullable.create = (type, params) => {
	return new ZodNullable({
		innerType: type,
		typeName: ZodFirstPartyTypeKind.ZodNullable,
		...processCreateParams(params),
	});
};
var ZodDefault = class extends ZodType {
	_parse(input) {
		const { ctx } = this._processInputParams(input);
		let data = ctx.data;
		if (ctx.parsedType === ZodParsedType.undefined) {
			data = this._def.defaultValue();
		}
		return this._def.innerType._parse({
			data,
			path: ctx.path,
			parent: ctx,
		});
	}
	removeDefault() {
		return this._def.innerType;
	}
};
ZodDefault.create = (type, params) => {
	return new ZodDefault({
		innerType: type,
		typeName: ZodFirstPartyTypeKind.ZodDefault,
		defaultValue: typeof params.default === "function" ? params.default : () => params.default,
		...processCreateParams(params),
	});
};
var ZodCatch = class extends ZodType {
	_parse(input) {
		const { ctx } = this._processInputParams(input);
		const newCtx = {
			...ctx,
			common: {
				...ctx.common,
				issues: [],
			},
		};
		const result = this._def.innerType._parse({
			data: newCtx.data,
			path: newCtx.path,
			parent: {
				...newCtx,
			},
		});
		if (isAsync(result)) {
			return result.then((result2) => {
				return {
					status: "valid",
					value:
						result2.status === "valid"
							? result2.value
							: this._def.catchValue({
									get error() {
										return new ZodError(newCtx.common.issues);
									},
									input: newCtx.data,
								}),
				};
			});
		} else {
			return {
				status: "valid",
				value:
					result.status === "valid"
						? result.value
						: this._def.catchValue({
								get error() {
									return new ZodError(newCtx.common.issues);
								},
								input: newCtx.data,
							}),
			};
		}
	}
	removeCatch() {
		return this._def.innerType;
	}
};
ZodCatch.create = (type, params) => {
	return new ZodCatch({
		innerType: type,
		typeName: ZodFirstPartyTypeKind.ZodCatch,
		catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
		...processCreateParams(params),
	});
};
var ZodNaN = class extends ZodType {
	_parse(input) {
		const parsedType = this._getType(input);
		if (parsedType !== ZodParsedType.nan) {
			const ctx = this._getOrReturnCtx(input);
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.nan,
				received: ctx.parsedType,
			});
			return INVALID;
		}
		return { status: "valid", value: input.data };
	}
};
ZodNaN.create = (params) => {
	return new ZodNaN({
		typeName: ZodFirstPartyTypeKind.ZodNaN,
		...processCreateParams(params),
	});
};
var BRAND = /* @__PURE__ */ Symbol("zod_brand");
var ZodBranded = class extends ZodType {
	_parse(input) {
		const { ctx } = this._processInputParams(input);
		const data = ctx.data;
		return this._def.type._parse({
			data,
			path: ctx.path,
			parent: ctx,
		});
	}
	unwrap() {
		return this._def.type;
	}
};
var ZodPipeline = class _ZodPipeline extends ZodType {
	_parse(input) {
		const { status, ctx } = this._processInputParams(input);
		if (ctx.common.async) {
			const handleAsync = async () => {
				const inResult = await this._def.in._parseAsync({
					data: ctx.data,
					path: ctx.path,
					parent: ctx,
				});
				if (inResult.status === "aborted") return INVALID;
				if (inResult.status === "dirty") {
					status.dirty();
					return DIRTY(inResult.value);
				} else {
					return this._def.out._parseAsync({
						data: inResult.value,
						path: ctx.path,
						parent: ctx,
					});
				}
			};
			return handleAsync();
		} else {
			const inResult = this._def.in._parseSync({
				data: ctx.data,
				path: ctx.path,
				parent: ctx,
			});
			if (inResult.status === "aborted") return INVALID;
			if (inResult.status === "dirty") {
				status.dirty();
				return {
					status: "dirty",
					value: inResult.value,
				};
			} else {
				return this._def.out._parseSync({
					data: inResult.value,
					path: ctx.path,
					parent: ctx,
				});
			}
		}
	}
	static create(a, b) {
		return new _ZodPipeline({
			in: a,
			out: b,
			typeName: ZodFirstPartyTypeKind.ZodPipeline,
		});
	}
};
var ZodReadonly = class extends ZodType {
	_parse(input) {
		const result = this._def.innerType._parse(input);
		const freeze = (data) => {
			if (isValid(data)) {
				data.value = Object.freeze(data.value);
			}
			return data;
		};
		return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
	}
	unwrap() {
		return this._def.innerType;
	}
};
ZodReadonly.create = (type, params) => {
	return new ZodReadonly({
		innerType: type,
		typeName: ZodFirstPartyTypeKind.ZodReadonly,
		...processCreateParams(params),
	});
};
function cleanParams(params, data) {
	const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
	const p2 = typeof p === "string" ? { message: p } : p;
	return p2;
}
function custom(check, _params = {}, fatal) {
	if (check)
		return ZodAny.create().superRefine((data, ctx) => {
			const r = check(data);
			if (r instanceof Promise) {
				return r.then((r2) => {
					if (!r2) {
						const params = cleanParams(_params, data);
						const _fatal = params.fatal ?? fatal ?? true;
						ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
					}
				});
			}
			if (!r) {
				const params = cleanParams(_params, data);
				const _fatal = params.fatal ?? fatal ?? true;
				ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
			}
			return;
		});
	return ZodAny.create();
}
var late = {
	object: ZodObject.lazycreate,
};
var ZodFirstPartyTypeKind;
(function (ZodFirstPartyTypeKind2) {
	ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
	ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
	ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
	ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
	ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
	ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
	ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
	ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
	ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
	ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
	ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
	ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
	ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
	ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
	ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
	ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
	ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
	ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
	ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
	ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
	ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
	ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
	ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
	ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
	ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
	ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
	ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
	ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
	ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
	ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
	ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
	ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
	ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
	ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
	ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
	ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = (
	cls,
	params = {
		message: `Input not instance of ${cls.name}`,
	},
) => custom((data) => data instanceof cls, params);
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = () => stringType().optional();
var onumber = () => numberType().optional();
var oboolean = () => booleanType().optional();
var coerce = {
	string: (arg) => ZodString.create({ ...arg, coerce: true }),
	number: (arg) => ZodNumber.create({ ...arg, coerce: true }),
	boolean: (arg) =>
		ZodBoolean.create({
			...arg,
			coerce: true,
		}),
	bigint: (arg) => ZodBigInt.create({ ...arg, coerce: true }),
	date: (arg) => ZodDate.create({ ...arg, coerce: true }),
};
var NEVER = INVALID;

// scripts/models/common.ts
var EntityIdSchema = external_exports.string().min(1);
var MediaTimeSecondsSchema = external_exports.number().nonnegative();
var UnixTimeSecondsSchema = external_exports.number().int().nonnegative();
var IsoDateTimeSchema = external_exports.string().datetime({ offset: true });
var ExtraMetadataSchema = external_exports.record(external_exports.unknown());
var PublicUserRefSchema = external_exports.object({
	/** 平台公开用户 ID，例如 B站 mid；接口未返回时允许缺省。 */
	userId: external_exports.string().min(1).optional(),
	/** 用户公开显示名称。 */
	name: external_exports.string().min(1).optional(),
	/** 用户公开头像地址；仅作为展示/溯源信息，不作为身份判断依据。 */
	avatarUrl: external_exports.string().url().optional(),
	/** 公开徽章/身份文本；只有确有分析价值且接口返回时才填写。 */
	badge: external_exports.string().optional(),
});
var MediaRangeSchema = external_exports
	.object({
		/** 区间起点，单位：秒。 */
		startSeconds: MediaTimeSecondsSchema,
		/** 区间终点，单位：秒。 */
		endSeconds: MediaTimeSecondsSchema,
	})
	.refine((value) => value.endSeconds >= value.startSeconds, {
		message: "endSeconds \u5FC5\u987B\u5927\u4E8E\u7B49\u4E8E startSeconds",
	});

// scripts/models/acquisition.ts
var DataKindSchema = external_exports.enum([
	"metadata",
	"cover",
	"transcript",
	"video",
	"audio",
	"frames",
	"timeline",
	"danmaku",
	"comments",
	"replies",
	/** M7 新增: 主题发现阶段的视频搜索候选列表 (V2 topic_research 阶段一). */
	"video_candidates",
	/** M8 新增: 当前热门页面快照的视频候选列表 (平台热门机制, 非全站排名). */
	"popular_video_candidates",
	/** M8 新增: 给定种子视频的平台关联推荐候选列表 (批次 C 接入). */
	"related_video_candidates",
	/** M8 新增: 平台当前热搜词列表 (批次 B 接入); 是主题词, 不是视频. */
	"hot_search_topics",
]);
var AcquisitionStateSchema = external_exports.enum([
	"not_requested",
	"pending",
	"success",
	"partial",
	"missing",
	"failed",
]);
var AcquisitionRecordSchema = external_exports.object({
	/** 本条记录对应的数据类别。 */
	dataKind: DataKindSchema,
	/** 本次采集最终状态。 */
	status: AcquisitionStateSchema,
	/** 实际采用的数据来源，例如 bilibili_web_api / yt-dlp / funasr / playwright。 */
	source: external_exports.string().optional(),
	/** 本次采集开始时间；用于排查耗时与缓存新鲜度。 */
	requestedAt: IsoDateTimeSchema.optional(),
	/** 本次采集结束时间。 */
	completedAt: IsoDateTimeSchema.optional(),
	/** 已成功得到的记录数，对 comments/frames/danmaku 等集合数据尤其有用。 */
	itemCount: external_exports.number().int().nonnegative().optional(),
	/** 程序可判断的原因码，例如 api_limit、no_subtitle、login_required。 */
	reasonCode: external_exports.string().optional(),
	/** 给人和 LLM 阅读的原因说明，不建议在业务代码中依赖该文本做判断。 */
	message: external_exports.string().optional(),
	/** 部分成功或存在不确定性时记录证据缺口，避免后续分析默认为完整数据。 */
	warnings: external_exports.array(external_exports.string()).default([]),
	/** 与采集过程有关但尚未稳定建模的补充字段，例如 HTTP 状态或重试次数。 */
	metadata: ExtraMetadataSchema.optional(),
});
var RuntimeCommandSchema = external_exports.object({
	/** 要执行的程序，通常是当前 Node.js 绝对路径。 */
	executable: external_exports.string().min(1),
	/** 已拆分的参数，避免路径空格和 shell 转义问题。 */
	args: external_exports.array(external_exports.string()),
});
var SetupHintSchema = external_exports.object({
	/** 哪类能力缺失, 跟 doctor 的 capability 对齐 */
	capability: external_exports.enum(["media", "asr"]),
	/** 简短原因 (跟 acquisition.reasonCode 互补) */
	reason: external_exports.string().min(1),
	/** 只检测当前能力，不修改机器。 */
	doctorCommand: RuntimeCommandSchema,
	/** 展示安装步骤、空间、时间与网络成本，不修改机器。 */
	planCommand: RuntimeCommandSchema,
	/** 真正修改环境；Agent 必须先取得用户明确授权。 */
	applyCommand: RuntimeCommandSchema,
});

// scripts/models/video.ts
var VideoRefSchema = external_exports
	.object({
		/** B 站 BV 号, 公开视频唯一标识. */
		bvid: external_exports.string().min(1),
		/** 可选分P cid. */
		cid: external_exports.string().optional(),
	})
	.strict();

// scripts/metadata/model.ts
var VideoPageSchema = external_exports.object({
	/** 分P序号，从 1 开始。 */
	page: external_exports.number().int().positive(),
	/** B站内容 ID；字幕、弹幕、播放流等能力通常需要 cid。 */
	cid: external_exports.string().min(1),
	/** Skill 标准化后的分P显示标题。 */
	title: external_exports.string(),
	/** 该分P时长，单位：秒。 */
	durationSeconds: external_exports.number().nonnegative(),
	/** B站接口中的原始 part 文本；保留它便于和平台显示/接口回查对应。 */
	part: external_exports.string().optional(),
	/** 分P级暂未稳定建模的原始字段，例如尺寸、来源类型等。 */
	metadata: ExtraMetadataSchema.optional(),
});
var VideoStatsSchema = external_exports.object({
	/** 播放量。 */
	viewCount: external_exports.number().int().nonnegative().optional(),
	/** 点赞数。 */
	likeCount: external_exports.number().int().nonnegative().optional(),
	/** 投币数。 */
	coinCount: external_exports.number().int().nonnegative().optional(),
	/** 收藏数。 */
	favoriteCount: external_exports.number().int().nonnegative().optional(),
	/** 分享数。 */
	shareCount: external_exports.number().int().nonnegative().optional(),
	/** 评论数。 */
	commentCount: external_exports.number().int().nonnegative().optional(),
	/** 弹幕数。 */
	danmakuCount: external_exports.number().int().nonnegative().optional(),
});
var VideoMetadataSchema = external_exports.object({
	/** B站 BV 号，是 Skill 首选的视频稳定标识。 */
	bvid: external_exports.string().min(1),
	/** B站 AV 数字 ID；转换为字符串保存，避免 JS 大整数边界和跨语言差异。 */
	aid: external_exports.string().optional(),
	/** 标准化后的视频来源 URL，通常去掉无关跟踪参数。 */
	sourceUrl: external_exports.string().url().optional(),
	/** 视频主标题。 */
	title: external_exports.string(),
	/** 视频简介/描述原文。 */
	description: external_exports.string().optional(),
	/** UP 主的最小公开引用。 */
	author: PublicUserRefSchema.optional(),
	/** 发布时间，Unix 秒。 */
	publishedAt: UnixTimeSecondsSchema.optional(),
	/** 整个视频总时长，单位：秒。 */
	durationSeconds: external_exports.number().nonnegative().optional(),
	/** 视频封面地址。 */
	coverUrl: external_exports.string().url().optional(),
	/** 视频标签名列表；标签接口不可用时允许为空。 */
	tags: external_exports.array(external_exports.string()).default([]),
	/** 播放、点赞、评论等公开统计。 */
	stats: VideoStatsSchema.optional(),
	/**
	 * B站可能是多P视频，字幕、弹幕、帧都应落到具体 cid。
	 * 单P视频 pages 通常只有一项。
	 */
	pages: external_exports.array(VideoPageSchema).default([]),
	/** 暂未提升为正式字段的来源元信息，例如分区、创建时间、版权类型等。 */
	metadata: ExtraMetadataSchema.optional(),
});

// scripts/bilibili/errors.ts
var BilibiliError = class extends Error {
	/** 便于 Tool/Agent 程序化判断的稳定错误码。 */
	code;
	/** 是否值得在相同参数下稍后重试。 */
	retryable;
	/** HTTP 状态码；只有网络请求已经返回响应时才有。 */
	httpStatus;
	/** B站 JSON envelope 中的业务 code；HTTP 200 也可能返回非 0 code。 */
	apiCode;
	constructor(options) {
		super(options.message, { cause: options.cause });
		this.name = "BilibiliError";
		this.code = options.code;
		this.retryable = options.retryable ?? false;
		this.httpStatus = options.httpStatus;
		this.apiCode = options.apiCode;
	}
};
function toBilibiliError(error) {
	if (error instanceof BilibiliError) {
		return error;
	}
	if (error instanceof Error) {
		return new BilibiliError({
			code: "unexpected_error",
			message: error.message,
			cause: error,
		});
	}
	return new BilibiliError({
		code: "unexpected_error",
		message: String(error),
		cause: error,
	});
}

// scripts/bilibili/raw-schemas.ts
var BilibiliApiEnvelopeSchema = external_exports
	.object({
		/** 0 通常表示成功;非 0 交由 Client 转成结构化错误. */
		code: external_exports.number().int(),
		/** 接口返回的人类可读消息. */
		message: external_exports.string().optional(),
		/** 部分接口会使用 msg 字段,保留兼容. */
		msg: external_exports.string().optional(),
		/** 具体业务数据;由调用方继续使用专用 Schema 校验. */
		data: external_exports.unknown().optional(),
	})
	.passthrough();

// scripts/bilibili/client.ts
function bilibiliCookieFromEnv() {
	const full = process.env.BILIBILI_COOKIE;
	if (full && String(full).trim()) return String(full).trim();
	const sess = process.env.SESSDATA;
	if (!sess || !String(sess).trim()) return undefined;
	return `SESSDATA=${String(sess).trim()}`;
}
var BilibiliClient = class {
	baseUrl;
	timeoutMs;
	userAgent;
	cookie;
	fetchImpl;
	constructor(options = {}) {
		this.baseUrl = options.baseUrl ?? "https://api.bilibili.com/";
		this.timeoutMs = options.timeoutMs ?? 15e3;
		this.userAgent =
			options.userAgent ??
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/136 Safari/537.36";
		this.cookie = options.cookie ?? bilibiliCookieFromEnv();
		this.fetchImpl = options.fetchImpl ?? fetch;
	}
	async getApiData(path4, query, schema) {
		const url = new URL(path4, this.baseUrl);
		for (const [key, value] of Object.entries(query)) {
			if (value !== void 0) {
				url.searchParams.set(key, String(value));
			}
		}
		const raw = await this.fetchJson(url);
		const envelopeResult = BilibiliApiEnvelopeSchema.safeParse(raw);
		if (!envelopeResult.success) {
			throw new BilibiliError({
				code: "invalid_api_envelope",
				message: "B\u7AD9\u63A5\u53E3\u8FD4\u56DE\u7ED3\u6784\u65E0\u6CD5\u8BC6\u522B",
				cause: envelopeResult.error,
			});
		}
		const envelope = envelopeResult.data;
		if (envelope.code !== 0) {
			throw new BilibiliError({
				code: "bilibili_api_error",
				message:
					envelope.message ?? envelope.msg ?? `B\u7AD9\u63A5\u53E3\u8FD4\u56DE\u9519\u8BEF code=${envelope.code}`,
				apiCode: envelope.code,
				retryable: envelope.code === -412 || envelope.code === -509,
			});
		}
		const parsed = schema.safeParse(envelope.data);
		if (!parsed.success) {
			throw new BilibiliError({
				code: "invalid_api_data",
				message:
					"B\u7AD9\u63A5\u53E3 data \u5B57\u6BB5\u4E0E\u5F53\u524D\u9002\u914D\u5668\u9884\u671F\u4E0D\u4E00\u81F4",
				cause: parsed.error,
			});
		}
		return parsed.data;
	}
	async getBinary(path4, query) {
		const url = this.buildUrl(path4, query);
		return this.fetchResponse(
			url,
			async (response) => new Uint8Array(await response.arrayBuffer()),
			"application/octet-stream, */*",
		);
	}
	async getJsonFromUrl(url, schema) {
		return this.fetchResponse(new URL(url), async (response) => {
			let raw;
			try {
				raw = await response.json();
			} catch (error) {
				throw new BilibiliError({
					code: "invalid_json",
					message: "B\u7AD9\u5B57\u5E55\u6B63\u6587\u6CA1\u6709\u8FD4\u56DE\u6709\u6548 JSON",
					httpStatus: response.status,
					cause: error,
				});
			}
			const parsed = schema.safeParse(raw);
			if (!parsed.success) {
				throw new BilibiliError({
					code: "invalid_subtitle_body",
					message:
						"B\u7AD9\u5B57\u5E55\u6B63\u6587\u7ED3\u6784\u4E0E\u5F53\u524D\u9002\u914D\u5668\u9884\u671F\u4E0D\u4E00\u81F4",
					cause: parsed.error,
				});
			}
			return parsed.data;
		});
	}
	async resolveFinalUrl(url) {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), this.timeoutMs);
		try {
			const response = await this.fetchImpl(url, {
				method: "GET",
				redirect: "follow",
				signal: controller.signal,
				headers: this.buildHeaders(),
			});
			if (!response.ok) {
				throw new BilibiliError({
					code: "short_url_http_error",
					message: `B\u7AD9\u77ED\u94FE\u89E3\u6790\u5931\u8D25\uFF0CHTTP ${response.status}`,
					httpStatus: response.status,
					retryable: response.status >= 500 || response.status === 429,
				});
			}
			return response.url || url;
		} catch (error) {
			if (error instanceof BilibiliError) throw error;
			if (error instanceof DOMException && error.name === "AbortError") {
				throw new BilibiliError({
					code: "request_timeout",
					message: `B\u7AD9\u77ED\u94FE\u89E3\u6790\u8D85\u65F6\uFF08${this.timeoutMs}ms\uFF09`,
					retryable: true,
					cause: error,
				});
			}
			throw new BilibiliError({
				code: "network_error",
				message: error instanceof Error ? error.message : String(error),
				retryable: true,
				cause: error,
			});
		} finally {
			clearTimeout(timer);
		}
	}
	async fetchJson(url) {
		return this.fetchResponse(url, async (response) => {
			try {
				return await response.json();
			} catch (error) {
				throw new BilibiliError({
					code: "invalid_json",
					message: "B\u7AD9\u63A5\u53E3\u6CA1\u6709\u8FD4\u56DE\u6709\u6548 JSON",
					httpStatus: response.status,
					cause: error,
				});
			}
		});
	}
	buildUrl(path4, query) {
		const url = new URL(path4, this.baseUrl);
		for (const [key, value] of Object.entries(query)) {
			if (value !== void 0) {
				url.searchParams.set(key, String(value));
			}
		}
		return url;
	}
	async fetchResponse(url, readBody, accept) {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), this.timeoutMs);
		try {
			const response = await this.fetchImpl(url, {
				method: "GET",
				signal: controller.signal,
				headers: this.buildHeaders(accept),
			});
			if (!response.ok) {
				throw new BilibiliError({
					code: "http_error",
					message: `B\u7AD9\u63A5\u53E3\u8BF7\u6C42\u5931\u8D25\uFF0CHTTP ${response.status}`,
					httpStatus: response.status,
					// 412 是B站风控拦截: retryable=true 只表示稍后重试可能有意义,
					// 调用方 (Agent) 不应立即连续重试 (M7 §6.5).
					retryable: response.status >= 500 || response.status === 429 || response.status === 412,
				});
			}
			return await readBody(response);
		} catch (error) {
			if (error instanceof BilibiliError) throw error;
			if (error instanceof DOMException && error.name === "AbortError") {
				throw new BilibiliError({
					code: "request_timeout",
					message: `B\u7AD9\u63A5\u53E3\u8BF7\u6C42\u8D85\u65F6\uFF08${this.timeoutMs}ms\uFF09`,
					retryable: true,
					cause: error,
				});
			}
			throw new BilibiliError({
				code: "network_error",
				message: error instanceof Error ? error.message : String(error),
				retryable: true,
				cause: error,
			});
		} finally {
			clearTimeout(timer);
		}
	}
	buildHeaders(accept = "application/json, text/plain, */*") {
		const headers = {
			accept,
			"user-agent": this.userAgent,
			referer: "https://www.bilibili.com/",
		};
		if (this.cookie) {
			headers.cookie = this.cookie;
		}
		return headers;
	}
};

// scripts/metadata/bilibili-raw-schema.ts
var RawVideoOwnerSchema = external_exports
	.object({
		/** B站 mid. */
		mid: external_exports.union([external_exports.number(), external_exports.string()]),
		/** UP 主昵称. */
		name: external_exports.string(),
		/** 头像 URL. */
		face: external_exports.string().optional(),
	})
	.passthrough();
var RawVideoStatSchema = external_exports
	.object({
		/** 播放量. */
		view: external_exports.number().int().nonnegative().optional(),
		/** 弹幕数. */
		danmaku: external_exports.number().int().nonnegative().optional(),
		/** 评论数. */
		reply: external_exports.number().int().nonnegative().optional(),
		/** 收藏数. */
		favorite: external_exports.number().int().nonnegative().optional(),
		/** 投币数. */
		coin: external_exports.number().int().nonnegative().optional(),
		/** 分享数. */
		share: external_exports.number().int().nonnegative().optional(),
		/** 点赞数. */
		like: external_exports.number().int().nonnegative().optional(),
	})
	.passthrough();
var RawVideoPageSchema = external_exports
	.object({
		/** 分P cid. */
		cid: external_exports.union([external_exports.number(), external_exports.string()]),
		/** 分P序号. */
		page: external_exports.number().int().positive(),
		/** B站显示的分P标题. */
		part: external_exports.string().optional(),
		/** 分P时长,秒. */
		duration: external_exports.number().nonnegative(),
		/** 来源类型,例如 vupload;仅作为扩展元数据保留. */
		from: external_exports.string().optional(),
		/** 老视频可能存在的 vid. */
		vid: external_exports.string().optional(),
		/** 某些来源页可能带外链. */
		weblink: external_exports.string().optional(),
		/** 视频尺寸信息;V1 暂不标准化,只保留原始对象. */
		dimension: external_exports.unknown().optional(),
	})
	.passthrough();
var RawVideoViewDataSchema = external_exports
	.object({
		/** BV 号. */
		bvid: external_exports.string().min(1),
		/** AV 数字 ID. */
		aid: external_exports.union([external_exports.number(), external_exports.string()]),
		/** 默认/首个 cid. */
		cid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 视频主标题. */
		title: external_exports.string(),
		/** 视频简介. */
		desc: external_exports.string().optional(),
		/** 封面地址. */
		pic: external_exports.string().optional(),
		/** 发布时间,Unix 秒. */
		pubdate: external_exports.number().int().nonnegative().optional(),
		/** 稿件创建时间,Unix 秒. */
		ctime: external_exports.number().int().nonnegative().optional(),
		/** 视频总时长,秒. */
		duration: external_exports.number().nonnegative().optional(),
		/** 视频分区 ID. */
		tid: external_exports.number().int().optional(),
		/** 视频分区名称. */
		tname: external_exports.string().optional(),
		/** B站原始版权类型. */
		copyright: external_exports.number().int().optional(),
		/** 平台报告的分P数量. */
		videos: external_exports.number().int().positive().optional(),
		/** UP 主信息. */
		owner: RawVideoOwnerSchema.optional(),
		/** 公开统计信息. */
		stat: RawVideoStatSchema.optional(),
		/** 多P页面列表. */
		pages: external_exports.array(RawVideoPageSchema).optional(),
	})
	.passthrough();
var RawTagSchema = external_exports
	.object({
		/** 标签 ID. */
		tag_id: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 标签显示名称. */
		tag_name: external_exports.string().min(1),
	})
	.passthrough();
var RawTagListSchema = external_exports.array(RawTagSchema);

// scripts/metadata/bilibili-adapter.ts
async function fetchVideoMetadata(client, input, options = {}) {
	const query = input.kind === "bvid" ? { bvid: input.bvid } : { aid: input.aid };
	const view = await client.getApiData("/x/web-interface/view", query, RawVideoViewDataSchema);
	const warnings = [];
	let tags = [];
	if (options.includeTags ?? true) {
		try {
			tags = await client.getApiData("/x/tag/archive/tags", query, RawTagListSchema);
		} catch (error) {
			warnings.push(
				`\u6807\u7B7E\u83B7\u53D6\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}
	const metadata = normalizeVideoMetadata(view, input.canonicalUrl, tags);
	return { metadata, warnings };
}
function normalizeVideoMetadata(view, sourceUrl, tags = []) {
	const rawPages = view.pages ?? [];
	const pages =
		rawPages.length > 0
			? rawPages.map((page) => ({
					page: page.page,
					cid: String(page.cid),
					// B站 part 是最接近“分P显示标题”的字段；若缺失则生成一个稳定兜底标题。
					title: page.part?.trim() || `${view.title} P${page.page}`,
					durationSeconds: page.duration,
					part: page.part,
					metadata: {
						from: page.from,
						vid: page.vid,
						weblink: page.weblink,
						dimension: page.dimension,
					},
				}))
			: view.cid !== void 0
				? [
						{
							page: 1,
							cid: String(view.cid),
							title: view.title,
							durationSeconds: view.duration ?? 0,
							part: view.title,
							metadata: {},
						},
					]
				: [];
	return VideoMetadataSchema.parse({
		bvid: view.bvid,
		aid: String(view.aid),
		sourceUrl,
		title: view.title,
		description: view.desc,
		author: view.owner
			? {
					userId: String(view.owner.mid),
					name: view.owner.name,
					avatarUrl: view.owner.face,
				}
			: void 0,
		publishedAt: view.pubdate,
		durationSeconds: view.duration,
		coverUrl: view.pic,
		tags: tags.map((tag) => tag.tag_name),
		stats: view.stat
			? {
					viewCount: view.stat.view,
					likeCount: view.stat.like,
					coinCount: view.stat.coin,
					favoriteCount: view.stat.favorite,
					shareCount: view.stat.share,
					commentCount: view.stat.reply,
					danmakuCount: view.stat.danmaku,
				}
			: void 0,
		pages,
		metadata: {
			categoryId: view.tid,
			categoryName: view.tname,
			copyright: view.copyright,
			createdAt: view.ctime,
			videosReported: view.videos,
		},
	});
}

// scripts/bilibili/url.ts
var BVID_PATTERN = /^BV[0-9A-Za-z]{10}$/;
var AVID_PATTERN = /^av(\d+)$/i;
function parseRequestedPage(url) {
	const rawPage = url.searchParams.get("p");
	if (rawPage === null) {
		return void 0;
	}
	if (!/^[1-9]\d*$/.test(rawPage)) {
		throw new BilibiliError({
			code: "invalid_video_page",
			message: `\u5206P\u53C2\u6570 p \u5FC5\u987B\u662F\u4ECE 1 \u5F00\u59CB\u7684\u6574\u6570\uFF0C\u6536\u5230\uFF1A${rawPage}`,
		});
	}
	const requestedPage = Number(rawPage);
	if (!Number.isSafeInteger(requestedPage)) {
		throw new BilibiliError({
			code: "invalid_video_page",
			message: `\u5206P\u53C2\u6570 p \u8D85\u51FA\u5B89\u5168\u6574\u6570\u8303\u56F4\uFF0C\u6536\u5230\uFF1A${rawPage}`,
		});
	}
	return requestedPage;
}
function makeCanonicalUrl(videoToken, requestedPage) {
	const base = `https://www.bilibili.com/video/${videoToken}/`;
	return requestedPage === void 0 ? base : `${base}?p=${requestedPage}`;
}
function parseBilibiliVideoInput(input) {
	const raw = input.trim();
	if (!raw) {
		throw new BilibiliError({
			code: "empty_video_input",
			message: "\u89C6\u9891\u8F93\u5165\u4E0D\u80FD\u4E3A\u7A7A",
		});
	}
	if (BVID_PATTERN.test(raw)) {
		return {
			kind: "bvid",
			bvid: raw,
			canonicalUrl: `https://www.bilibili.com/video/${raw}/`,
			originalInput: input,
		};
	}
	const avMatch = raw.match(AVID_PATTERN);
	if (avMatch?.[1]) {
		return {
			kind: "aid",
			aid: avMatch[1],
			canonicalUrl: `https://www.bilibili.com/video/av${avMatch[1]}/`,
			originalInput: input,
		};
	}
	let url;
	try {
		url = new URL(raw);
	} catch (error) {
		throw new BilibiliError({
			code: "invalid_video_input",
			message:
				"\u8F93\u5165\u4E0D\u7B26\u5408\u5F53\u524D\u652F\u6301\u7684 B\u7AD9\u89C6\u9891 URL\u3001BV\u53F7\u6216 av\u53F7\u683C\u5F0F\uFF1B\u5C1A\u672A\u5411B\u7AD9\u53D1\u8D77\u8BF7\u6C42",
			cause: error,
		});
	}
	const host = url.hostname.toLowerCase();
	if (host === "b23.tv" || host.endsWith(".b23.tv")) {
		return {
			kind: "short_url",
			url: url.toString(),
			originalInput: input,
		};
	}
	if (!(host === "bilibili.com" || host.endsWith(".bilibili.com"))) {
		throw new BilibiliError({
			code: "unsupported_video_host",
			message: `\u5F53\u524D\u53EA\u652F\u6301 B\u7AD9\u57DF\u540D\uFF0C\u6536\u5230\uFF1A${host}`,
		});
	}
	const parts = url.pathname.split("/").filter(Boolean);
	const videoIndex = parts.findIndex((part) => part.toLowerCase() === "video");
	const videoToken = videoIndex >= 0 ? parts[videoIndex + 1] : void 0;
	const requestedPage = parseRequestedPage(url);
	if (videoToken && BVID_PATTERN.test(videoToken)) {
		return {
			kind: "bvid",
			bvid: videoToken,
			canonicalUrl: makeCanonicalUrl(videoToken, requestedPage),
			requestedPage,
			originalInput: input,
		};
	}
	const avUrlMatch = videoToken?.match(AVID_PATTERN);
	if (avUrlMatch?.[1]) {
		return {
			kind: "aid",
			aid: avUrlMatch[1],
			canonicalUrl: makeCanonicalUrl(`av${avUrlMatch[1]}`, requestedPage),
			requestedPage,
			originalInput: input,
		};
	}
	throw new BilibiliError({
		code: "unsupported_bilibili_url",
		message: "B\u7AD9 URL \u4E2D\u6CA1\u6709\u8BC6\u522B\u5230 BV/AV \u89C6\u9891\u6807\u8BC6",
	});
}
async function resolveBilibiliVideoInput(input, client) {
	const parsed = parseBilibiliVideoInput(input);
	if (parsed.kind !== "short_url") {
		return parsed;
	}
	const finalUrl = await client.resolveFinalUrl(parsed.url);
	const resolved = parseBilibiliVideoInput(finalUrl);
	if (resolved.kind === "short_url") {
		throw new BilibiliError({
			code: "short_url_not_resolved",
			message:
				"B\u7AD9\u77ED\u94FE\u91CD\u5B9A\u5411\u540E\u4ECD\u672A\u5F97\u5230\u53EF\u8BC6\u522B\u7684\u89C6\u9891 URL",
		});
	}
	return resolved;
}

// scripts/metadata/get.ts
var GetMetadataInputSchema = external_exports.object({
	/** B站视频 URL、BV号或 av号。 */
	video: external_exports.string().min(1),
	/** 是否额外获取视频标签；默认 true。标签失败只会导致 partial，不会让核心 metadata 失败。 */
	includeTags: external_exports.boolean().default(true),
});
var MetadataToolErrorSchema = external_exports.object({
	/** 稳定程序错误码。 */
	code: external_exports.string().min(1),
	/** 给人和 Agent 阅读的错误说明。 */
	message: external_exports.string().min(1),
	/** 是否建议稍后重试。 */
	retryable: external_exports.boolean(),
	/** 可选 HTTP 状态。 */
	httpStatus: external_exports.number().int().optional(),
	/** 可选 B站业务 code。 */
	apiCode: external_exports.number().int().optional(),
});
var GetMetadataOutputSchema = external_exports
	.object({
		/** Tool 是否得到可用的核心 metadata。 */
		success: external_exports.boolean(),
		/** 成功时返回规范化视频身份；视频级结果不携带 cid。 */
		video: VideoRefSchema.optional(),
		/** 成功/部分成功时返回标准化元信息。 */
		metadata: VideoMetadataSchema.optional(),
		/** 无论成功失败都必须返回本次 metadata 采集记录。 */
		acquisition: AcquisitionRecordSchema,
		/** 失败时的结构化错误；成功时为空。 */
		error: MetadataToolErrorSchema.optional(),
	})
	.superRefine((output, context) => {
		if (output.success && (!output.video || !output.metadata)) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["metadata"],
				message: "\u5143\u4FE1\u606F\u6210\u529F\u7ED3\u679C\u5FC5\u987B\u5305\u542B video \u548C metadata",
			});
		}
		if (output.video && output.metadata && output.video.bvid !== output.metadata.bvid) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["video", "bvid"],
				message: "video.bvid \u5FC5\u987B\u4E0E metadata.bvid \u4E00\u81F4",
			});
		}
		if (!output.success && !output.error) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["error"],
				message: "\u5143\u4FE1\u606F\u5931\u8D25\u7ED3\u679C\u5FC5\u987B\u5305\u542B error",
			});
		}
	});
async function getBilibiliMetadata(rawInput, dependencies = {}) {
	const input = GetMetadataInputSchema.parse(rawInput);
	const client = dependencies.client ?? new BilibiliClient();
	const requestedAt = /* @__PURE__ */ new Date().toISOString();
	try {
		const videoInput = await resolveBilibiliVideoInput(input.video, client);
		const { metadata, warnings } = await fetchVideoMetadata(client, videoInput, {
			includeTags: input.includeTags,
		});
		const completedAt = /* @__PURE__ */ new Date().toISOString();
		const acquisition = AcquisitionRecordSchema.parse({
			dataKind: "metadata",
			status: warnings.length > 0 ? "partial" : "success",
			source: "bilibili_web_api",
			requestedAt,
			completedAt,
			itemCount: 1,
			message:
				warnings.length > 0
					? "\u89C6\u9891\u6838\u5FC3\u5143\u4FE1\u606F\u83B7\u53D6\u6210\u529F\uFF0C\u4F46\u5B58\u5728\u975E\u6838\u5FC3\u5B57\u6BB5\u7F3A\u53E3"
					: "\u89C6\u9891\u5143\u4FE1\u606F\u83B7\u53D6\u6210\u529F",
			warnings,
		});
		return GetMetadataOutputSchema.parse({
			success: true,
			video: { bvid: metadata.bvid },
			metadata,
			acquisition,
		});
	} catch (error) {
		const normalized = toBilibiliError(error);
		const completedAt = /* @__PURE__ */ new Date().toISOString();
		const acquisition = AcquisitionRecordSchema.parse({
			dataKind: "metadata",
			status: "failed",
			source: "bilibili_web_api",
			requestedAt,
			completedAt,
			reasonCode: normalized.code,
			message: normalized.message,
			warnings: [],
			metadata: {
				httpStatus: normalized.httpStatus,
				apiCode: normalized.apiCode,
				retryable: normalized.retryable,
			},
		});
		return GetMetadataOutputSchema.parse({
			success: false,
			acquisition,
			error: {
				code: normalized.code,
				message: normalized.message,
				retryable: normalized.retryable,
				httpStatus: normalized.httpStatus,
				apiCode: normalized.apiCode,
			},
		});
	}
}

// scripts/subtitle/model.ts
var TranscriptSourceSchema = external_exports.enum(["official", "official_ai", "asr"]);
var TranscriptSegmentSchema = external_exports
	.object({
		/** 字幕片段唯一 ID。 */
		id: EntityIdSchema,
		/** 片段开始位置，单位：秒。 */
		startSeconds: MediaTimeSecondsSchema,
		/** 片段结束位置，单位：秒。 */
		endSeconds: MediaTimeSecondsSchema,
		/** 字幕/转写原始文本。 */
		text: external_exports.string(),
		/** ASR 场景可用；官方字幕通常没有可信的逐段置信度。 */
		confidence: external_exports.number().min(0).max(1).optional(),
		/** 预留说话人分离结果，V1 不要求实现。 */
		speaker: external_exports.string().optional(),
		/** 片段级原始/扩展字段。 */
		metadata: ExtraMetadataSchema.optional(),
	})
	.refine((segment) => segment.endSeconds >= segment.startSeconds, {
		message: "\u5B57\u5E55\u7247\u6BB5 endSeconds \u5FC5\u987B\u5927\u4E8E\u7B49\u4E8E startSeconds",
	});
var TranscriptSchema = external_exports.object({
	/** 字幕来源：官方人工、官方AI或本地/外部 ASR。 */
	source: TranscriptSourceSchema,
	/** BCP-47/常见语言标识，例如 zh-CN；V1 不做强枚举。 */
	language: external_exports.string().min(1).default("zh-CN"),
	/** 多P视频中，该 transcript 对应的 cid；单P也建议填。 */
	cid: external_exports.string().optional(),
	/** ASR/字幕提供方，例如 bilibili / FunASR。 */
	provider: external_exports.string().optional(),
	/** 按时间排序的字幕片段集合。 */
	segments: external_exports.array(TranscriptSegmentSchema),
	/**
	 * 是否覆盖完整目标视频/分P。
	 * 例如 overview 只转写前 10 分钟时必须为 false，防止生成“全片”结论。
	 */
	complete: external_exports.boolean().default(true),
	/** 字幕级补充信息，例如原始语言代码、模型版本、采集页码等。 */
	metadata: ExtraMetadataSchema.optional(),
});
var TranscriptProcessingWarningSchema = external_exports.object({
	/** 稳定原因码，例如 empty_segment_dropped、segments_reordered。 */
	code: external_exports.string().min(1),
	/** 对问题和处理方式的中文说明。 */
	message: external_exports.string().min(1),
	/** 受影响的原始字幕片段 ID；没有具体片段时可以为空。 */
	segmentIds: external_exports.array(EntityIdSchema).default([]),
});
var TranscriptCleaningStatsSchema = external_exports.object({
	/** 清理前的原始有效/无效字幕片段总数。 */
	inputSegmentCount: external_exports.number().int().nonnegative(),
	/** 清理后返回给 Agent 的字幕片段数。 */
	outputSegmentCount: external_exports.number().int().nonnegative(),
	/** 因清理后为空而丢弃的片段数。 */
	emptySegmentCount: external_exports.number().int().nonnegative(),
	/** 被并入相邻完全相同字幕的片段数。 */
	duplicateSegmentCount: external_exports.number().int().nonnegative(),
});
var TranscriptChunkSchema = external_exports
	.object({
		/** 稳定文本块 ID，供 Agent 分页读取和回查来源。 */
		id: EntityIdSchema,
		/** 文本块所属分P cid；不得跨 cid 合并。 */
		cid: external_exports.string().min(1).optional(),
		/** 文本块开始位置，单位：秒。 */
		startSeconds: MediaTimeSecondsSchema,
		/** 文本块结束位置，单位：秒。 */
		endSeconds: MediaTimeSecondsSchema,
		/** 仅做格式清理和保守去重后的连续字幕原文。 */
		text: external_exports.string().min(1),
		/**
		 * 本块覆盖的全部原始字幕 ID。
		 * 即使相邻重复字幕被合并，也必须保留每个来源 ID，保证后续可以完整回查。
		 */
		segmentIds: external_exports.array(EntityIdSchema).min(1),
		/** 文本块级补充信息，例如清理后的字幕单元数量。 */
		metadata: ExtraMetadataSchema.optional(),
	})
	.refine((chunk) => chunk.endSeconds >= chunk.startSeconds, {
		message: "\u5B57\u5E55\u6587\u672C\u5757 endSeconds \u5FC5\u987B\u5927\u4E8E\u7B49\u4E8E startSeconds",
	});
var TranscriptPreprocessingStatsSchema = external_exports.object({
	/** 输入的原始字幕片段数。 */
	inputSegmentCount: external_exports.number().int().nonnegative(),
	/** 因清理后为空而丢弃的片段数。 */
	emptySegmentCount: external_exports.number().int().nonnegative(),
	/** 被并入相邻相同文本、但来源 ID 仍保留的重复片段数。 */
	duplicateSegmentCount: external_exports.number().int().nonnegative(),
	/** 清洗和保守去重后参与分段的字幕单元数。 */
	cleanedUnitCount: external_exports.number().int().nonnegative(),
	/** 最终生成的技术性文本块数。 */
	chunkCount: external_exports.number().int().nonnegative(),
	/** 最终文本块能够回指的非空原始字幕片段数。 */
	mappedSegmentCount: external_exports.number().int().nonnegative(),
});
var PreparedTranscriptSchema = external_exports
	.object({
		/** 与原始 Transcript 相同的字幕来源。 */
		source: TranscriptSourceSchema,
		/** 与原始 Transcript 相同的语言。 */
		language: external_exports.string().min(1),
		/** 当前预处理结果所属分P cid。 */
		cid: external_exports.string().min(1).optional(),
		/** 原始 Transcript 是否声明覆盖完整目标分P。 */
		sourceComplete: external_exports.boolean(),
		/** 所有非空原始字幕是否都能通过 chunk.segmentIds 回查。 */
		coverageComplete: external_exports.boolean(),
		/** 只有来源完整、技术处理覆盖完整且至少存在一个可用文本块时才为 true。 */
		complete: external_exports.boolean(),
		/** 按时间排序的技术性文本块。 */
		chunks: external_exports.array(TranscriptChunkSchema),
		/** 清洗和分段过程中发现的问题。 */
		warnings: external_exports.array(TranscriptProcessingWarningSchema).default([]),
		/** 便于测试覆盖率和排查数据损失的处理统计。 */
		stats: TranscriptPreprocessingStatsSchema,
		/** 预处理版本与实际规则配置，便于结果复现。 */
		metadata: ExtraMetadataSchema.optional(),
	})
	.superRefine((prepared, context) => {
		const expectedComplete = prepared.sourceComplete && prepared.coverageComplete && prepared.chunks.length > 0;
		if (prepared.complete !== expectedComplete) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["complete"],
				message:
					"complete \u5FC5\u987B\u4E0E\u6765\u6E90\u5B8C\u6574\u6027\u3001\u6620\u5C04\u5B8C\u6574\u6027\u548C\u53EF\u7528\u6587\u672C\u5757\u4FDD\u6301\u4E00\u81F4",
			});
		}
		if (prepared.stats.chunkCount !== prepared.chunks.length) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["stats", "chunkCount"],
				message: "chunkCount \u5FC5\u987B\u7B49\u4E8E\u5B9E\u9645 chunks \u6570\u91CF",
			});
		}
		const mappedSegmentCount = new Set(prepared.chunks.flatMap((chunk) => chunk.segmentIds)).size;
		if (prepared.stats.mappedSegmentCount !== mappedSegmentCount) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["stats", "mappedSegmentCount"],
				message:
					"mappedSegmentCount \u5FC5\u987B\u7B49\u4E8E chunks \u5B9E\u9645\u6620\u5C04\u7684\u552F\u4E00\u5B57\u5E55 ID \u6570\u91CF",
			});
		}
		const chunkIds = prepared.chunks.map((chunk) => chunk.id);
		if (new Set(chunkIds).size !== chunkIds.length) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["chunks"],
				message: "PreparedTranscript \u4E2D\u7684 chunk ID \u5FC5\u987B\u552F\u4E00",
			});
		}
		for (let index = 0; index < prepared.chunks.length; index += 1) {
			const chunk = prepared.chunks[index];
			if (!chunk) continue;
			if (chunk.cid !== prepared.cid) {
				context.addIssue({
					code: external_exports.ZodIssueCode.custom,
					path: ["chunks", index, "cid"],
					message: "chunk cid \u5FC5\u987B\u4E0E PreparedTranscript cid \u4E00\u81F4",
				});
			}
			const previous = prepared.chunks[index - 1];
			if (previous && chunk.startSeconds < previous.startSeconds) {
				context.addIssue({
					code: external_exports.ZodIssueCode.custom,
					path: ["chunks", index, "startSeconds"],
					message: "PreparedTranscript chunks \u5FC5\u987B\u6309\u5F00\u59CB\u65F6\u95F4\u6392\u5E8F",
				});
			}
		}
	});

// scripts/subtitle/bilibili-raw-schema.ts
var RawSubtitleTrackSchema = external_exports
	.object({
		/** 字幕轨数字 ID;按字符串保存以避开 JavaScript 安全整数边界. */
		id: external_exports.string().min(1),
		/** B站原始语言代码,例如 zh-CN、ai-zh. */
		lan: external_exports.string().min(1),
		/** B站显示的完整语言名称. */
		lanDoc: external_exports.string().optional(),
		/** B站显示的短语言名称. */
		lanDocBrief: external_exports.string().optional(),
		/** 字幕正文原始地址;可能仍是播放器使用的加密地址. */
		subtitleUrl: external_exports.string().optional(),
		/** 0 表示人工官方字幕,1 表示平台 AI 字幕. */
		type: external_exports.number().int().optional(),
		/** 平台 AI 字幕状态;仅保留用于排查,不参与来源判断. */
		aiStatus: external_exports.number().int().optional(),
		/** 0 表示 SRT/JSON 字幕,1 表示 ASS 字幕. */
		format: external_exports.number().int().optional(),
	})
	.passthrough();
var RawSubtitleViewSchema = external_exports.object({
	/** 播放器当前语言偏好. */
	lan: external_exports.string().optional(),
	/** 当前语言的显示名称. */
	lanDoc: external_exports.string().optional(),
	/** 视频可用字幕轨. */
	subtitles: external_exports.array(RawSubtitleTrackSchema),
});
var RawSubtitleBodySchema = external_exports
	.object({
		/** B站字幕片段原始数组. */
		body: external_exports.array(external_exports.unknown()),
	})
	.passthrough();
var RawSubtitleBodyItemSchema = external_exports
	.object({
		/** 片段开始秒数. */
		from: external_exports.number().nonnegative(),
		/** 片段结束秒数. */
		to: external_exports.number().nonnegative(),
		/** 字幕原文. */
		content: external_exports.string(),
	})
	.passthrough()
	.refine((item) => item.to >= item.from, {
		message: "\u5B57\u5E55\u6B63\u6587 to \u5FC5\u987B\u5927\u4E8E\u7B49\u4E8E from",
	});

// scripts/subtitle/bilibili-adapter.ts
var textDecoder = new TextDecoder();
function readVarint(bytes, offset) {
	let value = 0n;
	let shift = 0n;
	for (let index = offset; index < bytes.length && index < offset + 10; index += 1) {
		const byte = bytes[index];
		if (byte === void 0) break;
		value |= BigInt(byte & 127) << shift;
		if ((byte & 128) === 0) return [value, index + 1];
		shift += 7n;
	}
	throw new BilibiliError({
		code: "invalid_subtitle_view",
		message: "B\u7AD9\u5B57\u5E55\u8F68\u54CD\u5E94\u5305\u542B\u65E0\u6CD5\u89E3\u6790\u7684\u6574\u6570",
	});
}
function readWireFields(bytes) {
	const fields = [];
	let offset = 0;
	while (offset < bytes.length) {
		const [key, afterKey] = readVarint(bytes, offset);
		offset = afterKey;
		const fieldNumber = Number(key >> 3n);
		const wireType = Number(key & 0x07n);
		if (fieldNumber <= 0) {
			throw new BilibiliError({
				code: "invalid_subtitle_view",
				message: "B\u7AD9\u5B57\u5E55\u8F68\u54CD\u5E94\u5305\u542B\u975E\u6CD5\u5B57\u6BB5\u7F16\u53F7",
			});
		}
		if (wireType === 0) {
			const [value, nextOffset] = readVarint(bytes, offset);
			fields.push({ fieldNumber, wireType, value });
			offset = nextOffset;
			continue;
		}
		if (wireType === 2) {
			const [rawLength, afterLength] = readVarint(bytes, offset);
			if (rawLength > BigInt(Number.MAX_SAFE_INTEGER)) {
				throw new BilibiliError({
					code: "invalid_subtitle_view",
					message:
						"B\u7AD9\u5B57\u5E55\u8F68\u54CD\u5E94\u5B57\u6BB5\u957F\u5EA6\u8D85\u51FA\u53EF\u5904\u7406\u8303\u56F4",
				});
			}
			const end = afterLength + Number(rawLength);
			if (end > bytes.length) {
				throw new BilibiliError({
					code: "invalid_subtitle_view",
					message: "B\u7AD9\u5B57\u5E55\u8F68\u54CD\u5E94\u5B57\u6BB5\u957F\u5EA6\u4E0D\u5B8C\u6574",
				});
			}
			fields.push({ fieldNumber, wireType, value: bytes.slice(afterLength, end) });
			offset = end;
			continue;
		}
		if (wireType === 1 || wireType === 5) {
			const byteLength = wireType === 1 ? 8 : 4;
			const end = offset + byteLength;
			if (end > bytes.length) {
				throw new BilibiliError({
					code: "invalid_subtitle_view",
					message: "B\u7AD9\u5B57\u5E55\u8F68\u54CD\u5E94\u56FA\u5B9A\u957F\u5EA6\u5B57\u6BB5\u4E0D\u5B8C\u6574",
				});
			}
			offset = end;
			continue;
		}
		throw new BilibiliError({
			code: "invalid_subtitle_view",
			message: `B\u7AD9\u5B57\u5E55\u8F68\u54CD\u5E94\u4F7F\u7528\u4E86\u4E0D\u652F\u6301\u7684 wire type=${wireType}`,
		});
	}
	return fields;
}
function bytesField(fields, fieldNumber) {
	const field = fields.find((item) => item.fieldNumber === fieldNumber && item.wireType === 2);
	return field?.value instanceof Uint8Array ? field.value : void 0;
}
function stringField(fields, fieldNumber) {
	const bytes = bytesField(fields, fieldNumber);
	return bytes ? textDecoder.decode(bytes) : void 0;
}
function integerField(fields, fieldNumber) {
	const field = fields.find((item) => item.fieldNumber === fieldNumber && item.wireType === 0);
	return typeof field?.value === "bigint" ? field.value : void 0;
}
function decodeSubtitleViewReply(bytes) {
	try {
		const replyFields = readWireFields(bytes);
		const videoSubtitleBytes = bytesField(replyFields, 1);
		if (!videoSubtitleBytes) {
			return RawSubtitleViewSchema.parse({ subtitles: [] });
		}
		const videoFields = readWireFields(videoSubtitleBytes);
		const rawTracks = videoFields
			.filter((field) => field.fieldNumber === 3 && field.wireType === 2)
			.map((field, index) => {
				if (!(field.value instanceof Uint8Array)) {
					throw new BilibiliError({
						code: "invalid_subtitle_view",
						message: "B\u7AD9\u5B57\u5E55\u8F68\u5B57\u6BB5\u4E0D\u662F\u6709\u6548\u4E8C\u8FDB\u5236\u6D88\u606F",
					});
				}
				const trackFields = readWireFields(field.value);
				const id = stringField(trackFields, 2) ?? integerField(trackFields, 1)?.toString() ?? `track-${index + 1}`;
				return {
					id,
					lan: stringField(trackFields, 3) ?? "unknown",
					lanDoc: stringField(trackFields, 4),
					subtitleUrl: stringField(trackFields, 5),
					type: integerField(trackFields, 7) === void 0 ? void 0 : Number(integerField(trackFields, 7)),
					lanDocBrief: stringField(trackFields, 8),
					aiStatus: integerField(trackFields, 10) === void 0 ? void 0 : Number(integerField(trackFields, 10)),
					format: integerField(trackFields, 13) === void 0 ? void 0 : Number(integerField(trackFields, 13)),
				};
			});
		return RawSubtitleViewSchema.parse({
			lan: stringField(videoFields, 1),
			lanDoc: stringField(videoFields, 2),
			subtitles: rawTracks,
		});
	} catch (error) {
		if (error instanceof BilibiliError) throw error;
		throw new BilibiliError({
			code: "invalid_subtitle_view",
			message: "B\u7AD9\u5B57\u5E55\u8F68\u54CD\u5E94\u65E0\u6CD5\u6309\u5F53\u524D\u534F\u8BAE\u89E3\u6790",
			cause: error,
		});
	}
}
function normalizeSubtitleLanguage(rawLanguage) {
	const withoutAiPrefix = rawLanguage.toLowerCase().startsWith("ai-") ? rawLanguage.slice(3) : rawLanguage;
	return withoutAiPrefix.replaceAll("_", "-") || "unknown";
}
var encryptedSubtitleUrlKeys = [
	['nP](wOFRvU.+<fjS{jn-!$D|Dz&",zT`', "=CFxYRn{.y|uVyO$uh&sikph?N.ilF/`"],
	['Bn"q~|albg@]Go~ACgyDvKnd+)_D}^&J?', "Cu~L!xs~f^&r@'vh=q]q{eeng*sEg^kp#J"],
];
function xorText(value, key) {
	let output = "";
	for (let index = 0; index < value.length; index += 1) {
		output += String.fromCharCode(value.charCodeAt(index) ^ key.charCodeAt(index % key.length));
	}
	return output;
}
function assertTrustedSubtitleUrl(url) {
	const trustedHost = url.hostname === "aisubtitle.hdslb.com" || /^i\d+\.hdslb\.com$/u.test(url.hostname);
	if (url.protocol !== "https:" || !trustedHost || url.username || url.password) {
		throw new BilibiliError({
			code: "untrusted_subtitle_url",
			message:
				"B\u7AD9\u8FD4\u56DE\u7684\u5B57\u5E55\u6B63\u6587\u5730\u5740\u4E0D\u5C5E\u4E8E\u5141\u8BB8\u8BBF\u95EE\u7684\u5E73\u53F0\u57DF\u540D",
		});
	}
}
function resolveSubtitleDownloadUrl(rawUrl) {
	const normalizedRaw = rawUrl.startsWith("//") ? `https:${rawUrl}` : rawUrl;
	const parsed = new URL(normalizedRaw);
	if (parsed.hostname === "subtitle.bilibili.com") {
		const encodedPath = parsed.pathname.slice(1);
		let decodedPath;
		for (const [prefix, rawKey] of encryptedSubtitleUrlKeys) {
			const candidate = xorText(decodeURIComponent(encodedPath), `${rawKey}bilibili`);
			if (candidate.startsWith(prefix)) {
				decodedPath = candidate.slice(prefix.length);
				break;
			}
		}
		if (!decodedPath?.startsWith("/")) {
			throw new BilibiliError({
				code: "unsupported_subtitle_url",
				message:
					"B\u7AD9\u5B57\u5E55\u6B63\u6587\u5730\u5740\u4F7F\u7528\u4E86\u5F53\u524D\u9002\u914D\u5668\u65E0\u6CD5\u8BC6\u522B\u7684\u8F6C\u6362\u65B9\u5F0F",
			});
		}
		const converted = new URL(`https://aisubtitle.hdslb.com${decodedPath}`);
		converted.search = parsed.search;
		assertTrustedSubtitleUrl(converted);
		return converted.toString();
	}
	assertTrustedSubtitleUrl(parsed);
	return parsed.toString();
}
async function discoverOfficialSubtitleTracks(client, input) {
	const bytes = await client.getBinary("/x/v2/subtitle/web/view", {
		oid: input.cid,
		pid: input.aid,
		type: 1,
		context_ext: JSON.stringify({ video_type: 1 }),
	});
	const raw = decodeSubtitleViewReply(bytes);
	const warnings = [];
	const tracks = raw.subtitles.map((track) => {
		let downloadUrl;
		if (track.subtitleUrl) {
			try {
				downloadUrl = resolveSubtitleDownloadUrl(track.subtitleUrl);
			} catch (error) {
				warnings.push(
					`\u5B57\u5E55\u8F68 ${track.id} \u7684\u6B63\u6587\u5730\u5740\u4E0D\u53EF\u7528\uFF1A${error instanceof Error ? error.message : String(error)}`,
				);
			}
		}
		return {
			id: track.id,
			language: normalizeSubtitleLanguage(track.lan),
			languageAliases: Array.from(
				/* @__PURE__ */ new Set([normalizeSubtitleLanguage(track.lan).toLowerCase(), track.lan.toLowerCase()]),
			),
			languageLabel: track.lanDocBrief ?? track.lanDoc,
			source: track.type === 1 ? "official_ai" : "official",
			format: track.format === 1 ? "ass" : "srt",
			accessible: downloadUrl !== void 0,
			downloadUrl,
			metadata: {
				sourceLanguageCode: track.lan,
				aiStatus: track.aiStatus,
			},
		};
	});
	return {
		preferredLanguage: raw.lan ? normalizeSubtitleLanguage(raw.lan) : void 0,
		tracks,
		warnings,
	};
}
async function fetchOfficialSubtitleBody(client, track) {
	if (!track.downloadUrl) {
		throw new BilibiliError({
			code: "subtitle_body_unavailable",
			message: "\u6240\u9009\u5B57\u5E55\u8F68\u6CA1\u6709\u53EF\u7528\u7684\u6B63\u6587\u5730\u5740",
		});
	}
	if (track.format !== "srt") {
		throw new BilibiliError({
			code: "unsupported_subtitle_format",
			message: `\u5F53\u524D M1.1 \u5C1A\u4E0D\u652F\u6301 ${track.format.toUpperCase()} \u5B57\u5E55\u6B63\u6587`,
		});
	}
	const trustedUrl = resolveSubtitleDownloadUrl(track.downloadUrl);
	return client.getJsonFromUrl(trustedUrl, RawSubtitleBodySchema);
}
function normalizeOfficialSubtitleBody(body, track, cid) {
	const warnings = [];
	const segments = body.body
		.flatMap((rawItem, index) => {
			const parsed = RawSubtitleBodyItemSchema.safeParse(rawItem);
			if (!parsed.success || parsed.data.content.trim().length === 0) {
				warnings.push(`\u5B57\u5E55\u6B63\u6587\u7B2C ${index + 1} \u6761\u65E0\u6548\uFF0C\u5DF2\u8DF3\u8FC7`);
				return [];
			}
			return [
				{
					id: `subtitle:${cid}:${track.id}:${index + 1}`,
					startSeconds: parsed.data.from,
					endSeconds: parsed.data.to,
					text: parsed.data.content,
					metadata: {
						sourceIndex: index,
					},
				},
			];
		})
		.sort((left, right) => left.startSeconds - right.startSeconds);
	if (body.body.length > 0 && segments.length === 0) {
		throw new BilibiliError({
			code: "invalid_subtitle_body",
			message:
				"B\u7AD9\u5B57\u5E55\u6B63\u6587\u5B58\u5728\u6570\u636E\uFF0C\u4F46\u6CA1\u6709\u53EF\u7528\u7684\u65F6\u95F4\u7247\u6BB5",
		});
	}
	const transcript = TranscriptSchema.parse({
		source: track.source,
		language: track.language,
		cid,
		provider: "bilibili",
		segments,
		complete: warnings.length === 0,
		metadata: {
			subtitleTrackId: track.id,
			languageLabel: track.languageLabel,
			format: track.format,
			...track.metadata,
		},
	});
	return { transcript, warnings };
}

// scripts/subtitle/preprocessing.ts
var TranscriptCleaningOptionsSchema = external_exports.object({
	/**
	 * 相邻相同文本允许合并的最大时间间隔,单位:秒.
	 * 超过该间隔时保留为两次独立表达,避免误删真正的重复发言.
	 */
	duplicateMaxGapSeconds: external_exports.number().nonnegative().default(0.75),
});
function normalizeTranscriptText(text) {
	return text
		.replace(/\r\n?/gu, "\n")
		.replace(/[\t\f\v ]+/gu, " ")
		.replace(/ *\n+ */gu, " ")
		.trim();
}
function cleanTranscriptSegments(transcript, rawOptions = {}) {
	const options = TranscriptCleaningOptionsSchema.parse(rawOptions);
	const validatedTranscript = TranscriptSchema.parse(transcript);
	const indexedSegments = validatedTranscript.segments.map((segment, index) => ({ segment, index }));
	const sortedSegments = [...indexedSegments].sort(
		(left, right) =>
			left.segment.startSeconds - right.segment.startSeconds ||
			left.segment.endSeconds - right.segment.endSeconds ||
			left.index - right.index,
	);
	const warnings = [];
	if (sortedSegments.some((item, index) => item.index !== index)) {
		warnings.push({
			code: "segments_reordered",
			message:
				"\u8F93\u5165\u5B57\u5E55\u672A\u6309\u65F6\u95F4\u6392\u5E8F,\u9884\u5904\u7406\u5DF2\u5728\u526F\u672C\u4E2D\u91CD\u65B0\u6392\u5E8F",
			segmentIds: sortedSegments.map((item) => item.segment.id),
		});
	}
	const emptySegmentIds = [];
	const duplicateSegmentIds = [];
	const units = [];
	for (const { segment } of sortedSegments) {
		const text = normalizeTranscriptText(segment.text);
		if (text.length === 0) {
			emptySegmentIds.push(segment.id);
			continue;
		}
		const previous = units.at(-1);
		const gapSeconds = previous ? segment.startSeconds - previous.endSeconds : Number.POSITIVE_INFINITY;
		const sameSpeaker = previous?.speaker === segment.speaker;
		const canMergeDuplicate =
			previous !== void 0 && previous.text === text && sameSpeaker && gapSeconds <= options.duplicateMaxGapSeconds;
		if (canMergeDuplicate) {
			previous.startSeconds = Math.min(previous.startSeconds, segment.startSeconds);
			previous.endSeconds = Math.max(previous.endSeconds, segment.endSeconds);
			previous.segmentIds.push(segment.id);
			duplicateSegmentIds.push(segment.id);
			continue;
		}
		units.push({
			text,
			startSeconds: segment.startSeconds,
			endSeconds: segment.endSeconds,
			segmentIds: [segment.id],
			speaker: segment.speaker,
		});
	}
	if (emptySegmentIds.length > 0) {
		warnings.push({
			code: "empty_segments_dropped",
			message: `\u5DF2\u4E22\u5F03 ${emptySegmentIds.length} \u6761\u6E05\u6D17\u540E\u4E3A\u7A7A\u7684\u5B57\u5E55\u7247\u6BB5`,
			segmentIds: emptySegmentIds,
		});
	}
	if (duplicateSegmentIds.length > 0) {
		warnings.push({
			code: "adjacent_duplicates_merged",
			message: `\u5DF2\u5408\u5E76 ${duplicateSegmentIds.length} \u6761\u65F6\u95F4\u76F8\u90BB\u4E14\u6587\u672C\u5B8C\u5168\u76F8\u540C\u7684\u5B57\u5E55,\u6765\u6E90 ID \u5DF2\u4FDD\u7559`,
			segmentIds: duplicateSegmentIds,
		});
	}
	return {
		units,
		warnings,
		emptySegmentCount: emptySegmentIds.length,
		duplicateSegmentCount: duplicateSegmentIds.length,
	};
}
function cleanTranscript(transcript, rawOptions = {}) {
	const source = TranscriptSchema.parse(transcript);
	const cleaned = cleanTranscriptSegments(source, rawOptions);
	const segmentById = new Map(source.segments.map((segment) => [segment.id, segment]));
	const segments = cleaned.units.map((unit) => {
		const primaryId = unit.segmentIds[0];
		const primary = primaryId ? segmentById.get(primaryId) : void 0;
		if (!primaryId || !primary) {
			throw new Error(
				"\u5B57\u5E55\u6E05\u7406\u7ED3\u679C\u7F3A\u5C11\u53EF\u56DE\u67E5\u7684\u6765\u6E90\u7247\u6BB5",
			);
		}
		return TranscriptSegmentSchema.parse({
			id: primaryId,
			startSeconds: unit.startSeconds,
			endSeconds: unit.endSeconds,
			text: unit.text,
			confidence: primary.confidence,
			speaker: unit.speaker,
			metadata: {
				...(primary.metadata ?? {}),
				sourceSegmentIds: unit.segmentIds,
			},
		});
	});
	const stats = TranscriptCleaningStatsSchema.parse({
		inputSegmentCount: source.segments.length,
		outputSegmentCount: segments.length,
		emptySegmentCount: cleaned.emptySegmentCount,
		duplicateSegmentCount: cleaned.duplicateSegmentCount,
	});
	return {
		transcript: TranscriptSchema.parse({
			...source,
			segments,
			metadata: {
				...(source.metadata ?? {}),
				cleaningMethod: "deterministic_v1",
			},
		}),
		warnings: cleaned.warnings,
		stats,
	};
}
var TranscriptChunkingOptionsSchema = external_exports
	.object({
		/** 达到该字符数后,强标点可以结束当前文本块. */
		minCharacters: external_exports.number().int().positive().default(48),
		/** 文本块目标最大字符数;单条原字幕已经超长时不会截断原文. */
		maxCharacters: external_exports.number().int().positive().default(220),
		/** 文本块目标最大时长,单位:秒. */
		maxDurationSeconds: external_exports.number().positive().default(45),
		/** 相邻字幕超过该间隔时结束当前文本块,单位:秒. */
		maxGapSeconds: external_exports.number().nonnegative().default(2),
		/** 是否在达到最小长度后使用句末强标点结束文本块. */
		breakOnStrongPunctuation: external_exports.boolean().default(true),
	})
	.refine((options) => options.maxCharacters >= options.minCharacters, {
		message: "maxCharacters \u5FC5\u987B\u5927\u4E8E\u7B49\u4E8E minCharacters",
		path: ["maxCharacters"],
	});

// scripts/subtitle/asr/runner.ts
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync as mkdirSync2 } from "node:fs";
import { join as join2 } from "node:path";

// scripts/models/task.ts
var TaskIntentSchema = external_exports.enum([
	"content_learn",
	"visual_decode",
	"audience_insight",
	"market_research",
	/** M7 (V2) 新增: 从主题或问题出发，先发现候选视频再研究多个视频。 */
	"topic_research",
	"overview",
]);
var TaskDepthSchema = external_exports.enum(["quick", "standard", "deep"]);
var ClarificationSchema = external_exports.object({
	/** true 表示当前请求不应直接进入重型执行。 */
	needed: external_exports.boolean(),
	/** 需要澄清时给用户的一条简短问题；不需要时为 null。 */
	question: external_exports.string().nullable().default(null),
	/** 为什么需要澄清，主要用于调试和路由评估。 */
	reason: external_exports.string().nullable().default(null),
});
var FallbackRuleSchema = external_exports.object({
	/** 触发降级/替代路径的自然语言条件。 */
	if: external_exports.string().min(1),
	/** 条件满足后建议执行的动作。 */
	then: external_exports.string().min(1),
});
var DataPlanSchema = external_exports.object({
	/** 完成当前任务必须获取的数据种类。 */
	required: external_exports.array(DataKindSchema).default([]),
	/** 能提升结果但不是任务成立必要条件的数据种类。 */
	optional: external_exports.array(DataKindSchema).default([]),
	/** 这里保留开放字符串，以兼容 full_comments / market_research_data 等策略性禁用项。 */
	avoid_by_default: external_exports.array(external_exports.string()).default([]),
	/** 必要数据不可用时的候选降级路径。 */
	fallbacks: external_exports.array(FallbackRuleSchema).default([]),
});
var TaskPlanSchema = external_exports.object({
	/** 用户本次真正要完成的自然语言目标；应尽量保留原意。 */
	objective: external_exports.string().min(1),
	/** 澄清型请求允许暂时为 null。 */
	primary_intent: TaskIntentSchema.nullable(),
	/** 只有确实改变数据或分析方式时才增加辅助 Intent。 */
	secondary_intents: external_exports.array(TaskIntentSchema).default([]),
	/** Focus 是开放集合，不做 enum，允许 LLM 为新场景生成新标签。 */
	focus: external_exports.array(external_exports.string().min(1)).default([]),
	/** 尚未确认目标时 depth 可为空。 */
	depth: TaskDepthSchema.nullable(),
	/** 澄清决策。 */
	clarification: ClarificationSchema,
	/** 完成当前任务所需的数据计划。 */
	data_plan: DataPlanSchema,
	/** 记录非显而易见的路由理由，便于测试和后续优化。 */
	routing_notes: external_exports.array(external_exports.string()).default([]),
});

// scripts/models/frame.ts
var FrameReasonSchema = external_exports.enum([
	"interval",
	"scene_change",
	"visual_change",
	"ppt_change",
	"danmaku_peak",
	"semantic_anchor",
	"cover",
	"manual",
	"timestamp",
	// M5 mode=timestamp 显式指定时间点
]);
var FrameSchema = external_exports.object({
	/** Skill 内部帧 ID。 */
	id: EntityIdSchema,
	/** 所属分P cid。 */
	cid: external_exports.string().optional(),
	/** 该帧在分P时间轴上的位置，单位：秒。 */
	timestampSeconds: MediaTimeSecondsSchema,
	/**
	 * 使用 URI 而不是只存本地 path，未来可兼容 file://、对象存储、
	 * Agent workspace 文件引用等不同存储方式。
	 */
	uri: external_exports.string().min(1),
	/** 为什么抽取这张帧，用于可解释性与成本分析。 */
	reason: FrameReasonSchema,
	/** 对 reason 的人类可读补充，例如“弹幕峰值前后 2 秒”。 */
	reasonDetail: external_exports.string().optional(),
	/** 图像宽度，单位像素。 */
	width: external_exports.number().int().positive().optional(),
	/** 图像高度，单位像素。 */
	height: external_exports.number().int().positive().optional(),
	/** 可选感知哈希，用于相似帧去重，避免把近似画面重复交给多模态模型。 */
	perceptualHash: external_exports.string().optional(),
	/** 帧级补充信息，例如编码格式、原始截图参数等。 */
	metadata: ExtraMetadataSchema.optional(),
});
var _VisualSegmentSchema_Deprecated = external_exports.object({
	/** 视觉段唯一 ID。 */
	id: EntityIdSchema,
	/** 所属分P cid。 */
	cid: external_exports.string().optional(),
	/** 该视觉段覆盖的时间范围。 */
	range: MediaRangeSchema,
	/** 例如 ppt、screen_recording、talking_head、broll；保持开放字符串便于扩展。 */
	kind: external_exports.string().min(1),
	/** 对该段视觉内容的简短客观描述；不是深度分析结论。 */
	summary: external_exports.string().optional(),
	/** 可代表该视觉段的 Frame ID 列表。 */
	frameIds: external_exports.array(EntityIdSchema).default([]),
	/** 段级补充信息。 */
	metadata: ExtraMetadataSchema.optional(),
});

// scripts/models/danmaku.ts
var DanmakuModeSchema = external_exports.enum([
	"normal",
	// 1/2/3 普通滚动
	"bottom",
	// 4 底端
	"top",
	// 5 顶端
	"reverse",
	// 6 逆向
	"advanced",
	// 7 高级
	"code",
	// 8 代码
	"bas",
	// 9 BAS
]);
function normalizeDanmakuMode(raw) {
	switch (raw) {
		case 1:
		case 2:
		case 3:
			return "normal";
		case 4:
			return "bottom";
		case 5:
			return "top";
		case 6:
			return "reverse";
		case 7:
			return "advanced";
		case 8:
			return "code";
		case 9:
			return "bas";
		default:
			return "normal";
	}
}
var DanmakuPoolSchema = external_exports.enum(["normal", "subtitle", "special"]);
function normalizeDanmakuPool(raw) {
	switch (raw) {
		case 0:
			return "normal";
		case 1:
			return "subtitle";
		case 2:
			return "special";
		default:
			return "normal";
	}
}
var DanmakuSegmentSchema = external_exports
	.object({
		/** 稳定 ID: d-{sendSeconds}-{id}, 跨段不重复. */
		id: EntityIdSchema,
		/** 视频内弹幕出现时间 (秒, 跟 M1 Transcript 同一坐标系). */
		startSeconds: MediaTimeSecondsSchema,
		/** 弹幕是瞬时, 等于 startSeconds. 保留字段便于跟 Transcript 对齐. */
		endSeconds: MediaTimeSecondsSchema,
		/** 弹幕文本 utf-8. */
		text: external_exports.string(),
		/** B 站弹幕模式, 标准化为 enum (未知 mode 走 "normal" 兜底). */
		mode: DanmakuModeSchema,
		/** 弹幕颜色, 标准化为 hex "#RRGGBB". */
		color: external_exports.string().regex(/^#[0-9A-Fa-f]{6}$/),
		/** 发送者 mid 的 HASH, 用于脱敏后的反向关联 (D17 边界). */
		midHash: external_exports.string().optional(),
		/** 弹幕发送时间 (ISO 8601), 来自 ctime. */
		sendTime: external_exports.string().optional(),
		/** 平台智能屏蔽权重。该字段可能超过 10，只保留原值，不解释其业务含义。 */
		weight: external_exports.number().int().nonnegative().optional(),
		/** 弹幕池. */
		pool: DanmakuPoolSchema,
		/** 段级原始/扩展字段, 例如 mode/fontSize 等 B 站特有. */
		metadata: ExtraMetadataSchema.optional(),
	})
	.refine((segment) => segment.endSeconds >= segment.startSeconds, {
		message: "\u5F39\u5E55 endSeconds \u5FC5\u987B\u5927\u4E8E\u7B49\u4E8E startSeconds",
	});
var DanmakuSchema = external_exports.object({
	/** 固定 "bilibili_danmaku". */
	source: external_exports.literal("bilibili_danmaku"),
	/** BCP-47/常见语言标识, 默认 zh-CN (B 站弹幕默认中文). */
	language: external_exports.string().min(1).default("zh-CN"),
	/** 多P视频中, 该 danmaku 对应的 cid. */
	cid: external_exports.string().optional(),
	/** B 站提供方, 固定 "bilibili_player_api". */
	provider: external_exports.string().optional(),
	/** 按时间排序的弹幕瞬时事件集合. */
	segments: external_exports.array(DanmakuSegmentSchema),
	/** 总弹幕数 (含被过滤的 mode). */
	total: external_exports.number().int().nonnegative(),
	/** 拉取的段数 (6min/段, 默认全段). */
	segmentCount: external_exports.number().int().nonnegative(),
	/** 是否覆盖完整视频 (没截断). */
	complete: external_exports.boolean().default(true),
	metadata: ExtraMetadataSchema.optional(),
});

// scripts/models/comment.ts
var CommentSchema = external_exports.lazy(() =>
	external_exports.object({
		/** 评论/回复唯一 ID。 */
		id: EntityIdSchema,
		/** 根评论 ID；根评论自身可不填。 */
		rootId: EntityIdSchema.optional(),
		/** 直接父评论 ID，用于恢复真实对话关系。 */
		parentId: EntityIdSchema.optional(),
		/** B站评论对象目标 ID，按实际接口能力填。 */
		oid: external_exports.string().optional(),
		/** 评论用户的最小公开引用。 */
		user: PublicUserRefSchema.optional(),
		/** 评论原始文本，不在采集层改写或总结。 */
		content: external_exports.string(),
		/** 点赞数量；只能作为热度特征之一。 */
		likeCount: external_exports.number().int().nonnegative().optional(),
		/** 来源平台报告的回复数量。 */
		replyCount: external_exports.number().int().nonnegative().optional(),
		/** 发布时间，Unix 秒。 */
		publishedAt: UnixTimeSecondsSchema.optional(),
		/** 平台楼层号。 */
		floor: external_exports.number().int().nonnegative().optional(),
		/** 是否置顶。 */
		isPinned: external_exports.boolean().optional(),
		/**
		 * 非常重要：replies 为空并不代表“没有更多回复”。
		 * 当公开接口只返回部分回复、分页没走完、浏览器 fallback 失败时应为 false。
		 * 分析层做“共识/频率”判断时必须知道这个证据缺口。
		 */
		repliesComplete: external_exports.boolean().default(false),
		/** 已获取的子回复；递归使用同一个 Comment 模型。 */
		replies: external_exports.array(CommentSchema).default([]),
		/** 暂未稳定建模的来源字段。 */
		metadata: ExtraMetadataSchema.optional(),
	}),
);
var CommentCollectionSchema = external_exports.object({
	/** 当前已经获取到的根评论集合。 */
	comments: external_exports.array(CommentSchema),
	/** 当前目标范围内是否已完整获取。 */
	complete: external_exports.boolean().default(false),
	/**
	 * 保存本次排序/抽样策略，避免后续把“热评样本”误认为全体评论。
	 * 例如：stratified_time_popularity_random。
	 */
	samplingStrategy: external_exports.string().optional(),
	/** 平台报告的评论总量；不等于 comments.length，尤其在采样场景下。 */
	totalReported: external_exports.number().int().nonnegative().optional(),
	/** 集合级的来源、分页、抽样等补充信息。 */
	metadata: ExtraMetadataSchema.optional(),
});

// scripts/models/discovery.ts
var SearchOrderSchema = external_exports.enum([
	/** 综合排序 (平台默认). */
	"relevance",
	/** 最新发布. */
	"latest",
	/** 播放最多. */
	"views",
	/** 弹幕最多. */
	"danmaku",
	/** 收藏最多. */
	"favorites",
]);
var SearchDurationFilterSchema = external_exports.enum([
	/** 10 分钟以下. */
	"under_10m",
	/** 10 到 30 分钟. */
	"10_to_30m",
	/** 30 到 60 分钟. */
	"30_to_60m",
	/** 60 分钟以上. */
	"over_60m",
]);
var VideoCandidateStatsSchema = external_exports.object({
	/** 播放量; 只是来源快照值, 不代表实时数据. */
	viewCount: external_exports.number().int().nonnegative().optional(),
	/** 弹幕数. */
	danmakuCount: external_exports.number().int().nonnegative().optional(),
	/** 收藏数. */
	favoriteCount: external_exports.number().int().nonnegative().optional(),
	/** 点赞数; M8 起热门/关联推荐来源可提供, 搜索来源不返回. */
	likeCount: external_exports.number().int().nonnegative().optional(),
	/** 评论数; M8 起热门/关联推荐来源可提供, 搜索来源不返回. */
	replyCount: external_exports.number().int().nonnegative().optional(),
	/** 投币数; M8 起热门/关联推荐来源可提供, 搜索来源不返回. */
	coinCount: external_exports.number().int().nonnegative().optional(),
	/** 分享数; M8 起热门/关联推荐来源可提供, 搜索来源不返回. */
	shareCount: external_exports.number().int().nonnegative().optional(),
});
var CandidateCategorySchema = external_exports.object({
	/** 平台分区 ID; 原始接口不稳定, 只作回查线索. */
	id: external_exports.number().int().optional(),
	/** 平台分区名称, 例如"网络游戏". */
	name: external_exports.string().min(1).optional(),
});
var VideoCandidateSchema = external_exports.object({
	/** 规范化视频引用; bvid 由适配层从 bvid/arcurl 提取并校验. */
	video: VideoRefSchema,
	/** 清理平台高亮标记后的标题. */
	title: external_exports.string().min(1),
	/** 清理高亮标记后的简介摘要; 平台未返回时缺省. */
	description: external_exports.string().optional(),
	/** 作者最小公开引用. */
	author: PublicUserRefSchema.optional(),
	/** 发布时间, Unix 秒. */
	publishedAt: UnixTimeSecondsSchema.optional(),
	/** 视频时长, 秒. */
	durationSeconds: external_exports.number().nonnegative().optional(),
	/** 封面地址; 适配层会把协议相对地址规范化为 https. */
	coverUrl: external_exports.string().url().optional(),
	/** 候选条目中可用的标签名列表; 平台未返回时为空 (搜索来源有, 热门/关联来源无). */
	tags: external_exports.array(external_exports.string()).default([]),
	/** 来源确实返回的公开统计. */
	stats: VideoCandidateStatsSchema.optional(),
	/** 当前来源列表中的原始位置, 从 1 开始; 只用于回查该列表, 不表示排名. */
	position: external_exports.number().int().positive(),
	/** 规范化视频地址 (https://www.bilibili.com/video/<bvid>/). */
	sourceUrl: external_exports.string().url().optional(),
	/** 平台分区最小信息; M8 起热门/关联来源可提供, 搜索来源缺省. */
	category: CandidateCategorySchema.optional(),
	/**
	 * 平台返回的推荐/热门理由文本, 例如"百万播放".
	 * M8 新增: 只是平台标签, 不是 Tool 对内容质量的判断; 平台未返回或为空时缺省.
	 */
	discoveryReason: external_exports.string().min(1).optional(),
});
var SearchPageInfoSchema = external_exports.object({
	/** 当前页码, 从 1 开始. */
	page: external_exports.number().int().positive(),
	/** 请求的每页数量. */
	pageSize: external_exports.number().int().positive(),
	/**
	 * 本页平台原始返回的条目数量 (确定性整理前, 含被跳过的非视频/缺 BV 条目).
	 * 只用于满页判断与 hasNextPage 估计; 有效候选数量请直接使用 candidates.length.
	 */
	returnedCount: external_exports.number().int().nonnegative(),
	/**
	 * 是否可能还有下一页.
	 * B 站搜索接口没有显式 is_end 字段, 这里是保守估计:
	 * 本页原始返回满页且未越过平台报告总数时才为 true.
	 * 供 Agent 决定是否继续翻页, 不构成"必须翻完"的承诺.
	 */
	hasNextPage: external_exports.boolean(),
});
var ExecutedVideoSearchQuerySchema = external_exports.object({
	/** 实际使用的单个搜索词. */
	keyword: external_exports.string().min(1),
	/** 实际排序. */
	order: SearchOrderSchema,
	/** 页码. */
	page: external_exports.number().int().positive(),
	/** 每页数量. */
	pageSize: external_exports.number().int().positive(),
	/** 时长筛选. */
	duration: SearchDurationFilterSchema.optional(),
});
var HotSearchTopicSchema = external_exports.object({
	/** 实际可交给 search-videos 的搜索词. */
	keyword: external_exports.string().min(1),
	/** 平台展示名称; 与 keyword 可能不同 (例如赛事条目带"vs"包装), 平台未区分时缺省. */
	displayName: external_exports.string().min(1).optional(),
	/** 当前热搜列表中的原始位置, 从 1 开始; 只用于回查该列表, 不表示需求强度排名. */
	position: external_exports.number().int().positive(),
	/** 平台本次快照报告的热度值; 只能描述本次快照, 不做跨时间比较. */
	heatScore: external_exports.number().int().nonnegative().optional(),
	/** 平台返回的热度层级标签；来源未提供时缺省。 */
	heatLevel: external_exports.string().min(1).optional(),
	/** 平台明确返回的商业/投放标记; 缺失表示平台未声明, 不等于"自然热度". */
	isCommercial: external_exports.boolean().optional(),
	/** 平台展示图标地址; 适配层会把协议相对地址规范化, 空字符串视为缺省. */
	iconUrl: external_exports.string().url().optional(),
});

// scripts/subtitle/asr/cache.ts
import { existsSync as existsSync2, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
init_paths();
var CACHE_SCHEMA_VERSION = 2;
var TRANSCRIPT_CACHE_DIR = join(cachePaths.asrCache(), "transcript");
var CachedEntrySchema = external_exports.object({
	schemaVersion: external_exports.literal(CACHE_SCHEMA_VERSION),
	cachedAt: external_exports.string(),
	bvid: external_exports.string().min(1),
	/** : 跨分P 隔离 key. */
	cid: external_exports.string().min(1),
	transcript: TranscriptSchema,
	acquisition: AcquisitionRecordSchema,
	asrProvider: external_exports.literal("funasr"),
});
function transcriptCachePath(bvid, cid, cacheDir = TRANSCRIPT_CACHE_DIR) {
	if (!bvid || !bvid.trim()) {
		throw new Error("bvid \u4E0D\u80FD\u4E3A\u7A7A");
	}
	if (!cid || !cid.trim()) {
		throw new Error(
			"cid \u4E0D\u80FD\u4E3A\u7A7A (\u7F13\u5B58 key \u5FC5\u987B\u542B cid \u907F\u514D\u8DE8\u5206P \u6C61\u67D3)",
		);
	}
	return join(cacheDir, `${bvid}_${cid}.transcript.json`);
}
function readTranscriptCache(bvid, cid, cacheDir) {
	const path4 = transcriptCachePath(bvid, cid, cacheDir);
	if (!existsSync2(path4)) return null;
	let raw;
	try {
		raw = readFileSync(path4, "utf-8");
	} catch {
		return null;
	}
	let parsed;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return null;
	}
	const result = CachedEntrySchema.safeParse(parsed);
	if (!result.success) return null;
	return result.data;
}
function writeTranscriptCache(bvid, cid, transcript, acquisition, cacheDir) {
	const path4 = transcriptCachePath(bvid, cid, cacheDir);
	const dir = cacheDir ?? TRANSCRIPT_CACHE_DIR;
	if (!existsSync2(dir)) {
		mkdirSync(dir, { recursive: true });
	}
	if (transcript.cid && transcript.cid !== cid) {
		throw new Error(`cid \u4E0D\u4E00\u81F4: cache key \u7528 ${cid}, \u4F46 transcript.cid=${transcript.cid}`);
	}
	const entry = CachedEntrySchema.parse({
		schemaVersion: CACHE_SCHEMA_VERSION,
		cachedAt: /* @__PURE__ */ new Date().toISOString(),
		bvid,
		cid,
		transcript,
		acquisition,
		asrProvider: "funasr",
	});
	writeFileSync(path4, JSON.stringify(entry, null, 2), "utf-8");
}

// scripts/subtitle/asr/runner.ts
init_paths();
init_asr_runtime();
var PIPELINE_SCRIPT = runtimePaths.pipeline();
var PYTHON = process.env.BILIBILI_SKILL_PYTHON ?? dataPaths.asrVenvPython();
var CACHE_DIR_OVERRIDE = process.env.BILIBILI_SKILL_CACHE_DIR;
var DEFAULT_ASR_TIMEOUT_MS = 10 * 6e4;
function getAsrTimeoutMs() {
	const raw = process.env.BILIBILI_SKILL_ASR_TIMEOUT_MS;
	if (!raw) return DEFAULT_ASR_TIMEOUT_MS;
	const parsed = Number.parseInt(raw, 10);
	if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_ASR_TIMEOUT_MS;
	return parsed;
}
var AsrPipelineOutputSchema = external_exports.discriminatedUnion("success", [
	external_exports.object({
		success: external_exports.literal(true),
		transcript: TranscriptSchema,
		acquisition: external_exports.object({
			/** 整段回退或过滤过短语音时，保留可用但不完整的 Transcript。 */
			status: external_exports.enum(["success", "partial"]),
			source: external_exports.literal("funasr"),
			warnings: external_exports.array(external_exports.string()).default([]),
		}),
	}),
	external_exports.object({
		success: external_exports.literal(false),
		transcript: external_exports.null(),
		acquisition: external_exports.object({
			status: external_exports.enum(["missing", "failed"]),
			source: external_exports.literal("funasr"),
			reasonCode: external_exports.string(),
			message: external_exports.string(),
			warnings: external_exports.array(external_exports.string()).default([]),
		}),
	}),
]);
async function runAsrTranscript(input) {
	const params = RunAsrTranscriptInputSchema.parse(input);
	const startedAt = /* @__PURE__ */ new Date().toISOString();
	if (!params.cid) {
		const acquisition2 = AcquisitionRecordSchema.parse({
			dataKind: "transcript",
			status: "failed",
			source: "funasr",
			requestedAt: startedAt,
			completedAt: /* @__PURE__ */ new Date().toISOString(),
			reasonCode: "asr_cid_required",
			message: "ASR \u5DE5\u5177\u5FC5\u987B\u63A5\u6536 cid \u624D\u80FD\u4FDD\u8BC1 Evidence Identity ()",
			metadata: {
				bvId: params.bvid,
				pipelinePhase: "cache_miss",
			},
		});
		return {
			transcript: TranscriptSchema.parse({
				source: "asr",
				language: "zh-CN",
				segments: [],
				complete: false,
			}),
			acquisition: acquisition2,
		};
	}
	const cached = readTranscriptCache(
		params.bvid,
		params.cid,
		CACHE_DIR_OVERRIDE ? join2(CACHE_DIR_OVERRIDE, "transcript") : void 0,
	);
	if (cached) {
		const ageMs = Date.now() - Date.parse(cached.cachedAt);
		const transcript2 = TranscriptSchema.parse(cached.transcript);
		const acquisition2 = AcquisitionRecordSchema.parse({
			dataKind: "transcript",
			// 透传 cache 里的 status (可能是 partial, 不强制 success)
			// cache hit 不会改变 ASR Pipeline 当初跑出来的结果可信度
			status: cached.acquisition.status,
			source: "funasr",
			requestedAt: startedAt,
			completedAt: /* @__PURE__ */ new Date().toISOString(),
			itemCount: transcript2.segments.length,
			warnings: [...cached.acquisition.warnings, `cache_hit: age=${Math.round(ageMs / 1e3)}s`],
			metadata: {
				bvId: params.bvid,
				pipelinePhase: "cache",
				cacheHit: true,
				cachedAt: cached.cachedAt,
				cacheAgeMs: ageMs,
				asrProvider: cached.asrProvider,
			},
		});
		return { transcript: transcript2, acquisition: acquisition2 };
	}
	const pyCheck = spawnSync(PYTHON, ["--version"], { stdio: "ignore" });
	if (pyCheck.error || pyCheck.status !== 0) {
		const reason = pyCheck.error?.message ?? `exit ${pyCheck.status}`;
		const acquisition2 = AcquisitionRecordSchema.parse({
			dataKind: "transcript",
			status: "failed",
			source: "funasr",
			requestedAt: startedAt,
			completedAt: /* @__PURE__ */ new Date().toISOString(),
			reasonCode: "asr_python_not_found",
			message: `Python \u89E3\u91CA\u5668\u4E0D\u53EF\u7528 (${PYTHON}): ${reason}`,
			metadata: { bvId: params.bvid, pipelinePhase: "python_check" },
		});
		return {
			transcript: TranscriptSchema.parse({ source: "asr", language: "zh-CN", segments: [], complete: false }),
			acquisition: acquisition2,
		};
	}
	const runtime = inspectAsrRuntime();
	if (!runtime.ready || !runtime.state) {
		const acquisition2 = AcquisitionRecordSchema.parse({
			dataKind: "transcript",
			status: "failed",
			source: "funasr",
			requestedAt: startedAt,
			completedAt: /* @__PURE__ */ new Date().toISOString(),
			reasonCode: "asr_runtime_unavailable",
			message:
				"ASR \u9694\u79BB\u73AF\u5883\u6216\u56FA\u5B9A\u7248\u672C\u6A21\u578B\u5C1A\u672A\u51C6\u5907\u5B8C\u6210\uFF0C\u8BF7\u5148\u6267\u884C setup asr\u3002",
			metadata: { bvId: params.bvid, pipelinePhase: "runtime_check", checks: runtime.checks },
		});
		return {
			transcript: TranscriptSchema.parse({ source: "asr", language: "zh-CN", segments: [], complete: false }),
			acquisition: acquisition2,
		};
	}
	const result = await runPipelineWithTimeout(params.bvid, params.cid, runtime.state);
	if (!result.success) {
		const acquisition2 = AcquisitionRecordSchema.parse({
			dataKind: "transcript",
			status: result.acquisition.status,
			source: "funasr",
			requestedAt: startedAt,
			completedAt: /* @__PURE__ */ new Date().toISOString(),
			reasonCode: result.acquisition.reasonCode,
			message: result.acquisition.message,
			warnings: result.acquisition.warnings,
			metadata: {
				bvId: params.bvid,
				pipelinePhase: "asr",
			},
		});
		return {
			transcript: TranscriptSchema.parse({
				source: "asr",
				language: "zh-CN",
				segments: [],
				complete: false,
			}),
			acquisition: acquisition2,
		};
	}
	const transcript = TranscriptSchema.parse({
		...result.transcript,
		source: "asr",
	});
	const acquisition = AcquisitionRecordSchema.parse({
		dataKind: "transcript",
		status: result.acquisition.status,
		// 透传 pipeline 状态 (success / partial / missing)
		source: "funasr",
		requestedAt: startedAt,
		completedAt: /* @__PURE__ */ new Date().toISOString(),
		itemCount: transcript.segments.length,
		warnings: result.acquisition.warnings,
		metadata: {
			bvId: params.bvid,
			pipelinePhase: "asr",
		},
	});
	try {
		if (params.cid) {
			writeTranscriptCache(
				params.bvid,
				params.cid,
				transcript,
				acquisition,
				CACHE_DIR_OVERRIDE ? join2(CACHE_DIR_OVERRIDE, "transcript") : void 0,
			);
		}
	} catch (e) {
		acquisition.warnings.push(`cache_write_failed: ${e.message}`);
	}
	return { transcript, acquisition };
}
var RunAsrTranscriptInputSchema = external_exports.object({
	bvid: external_exports.string().min(1),
	cid: external_exports.string().min(1).optional(),
});
function runPipelineWithTimeout(bvid, cid, runtimeState) {
	return new Promise((resolveOuter, rejectOuter) => {
		let timedOut = false;
		let stdout = "";
		let stderr = "";
		let settled = false;
		let forceKillTimer;
		const workDir = cachePaths.asrWork();
		mkdirSync2(workDir, { recursive: true });
		const useProcessGroup = process.platform !== "win32";
		const child = spawn(PYTHON, [PIPELINE_SCRIPT, bvid, ...(cid ? [cid] : [])], {
			cwd: workDir,
			detached: useProcessGroup,
			stdio: ["ignore", "pipe", "pipe"],
			env: {
				...process.env,
				PYTHONIOENCODING: "utf-8",
				BILIBILI_SKILL_VAD_MODEL_DIR: runtimeState.models.fsmnVad.path,
				BILIBILI_SKILL_SENSEVOICE_MODEL_DIR: runtimeState.models.senseVoice.path,
			},
		});
		const terminatePipeline = (signal) => {
			if (useProcessGroup && child.pid) {
				try {
					process.kill(-child.pid, signal);
					return;
				} catch {}
			}
			child.kill(signal);
		};
		const timer = setTimeout(() => {
			timedOut = true;
			terminatePipeline("SIGTERM");
			forceKillTimer = setTimeout(() => terminatePipeline("SIGKILL"), 5e3);
		}, getAsrTimeoutMs());
		const clearTerminationTimers = () => {
			clearTimeout(timer);
			if (forceKillTimer) clearTimeout(forceKillTimer);
		};
		child.stdout?.on("data", (chunk) => {
			stdout += chunk.toString("utf-8");
		});
		child.stderr?.on("data", (chunk) => {
			stderr += chunk.toString("utf-8");
		});
		child.on("error", (err) => {
			if (settled) return;
			settled = true;
			clearTerminationTimers();
			rejectOuter(
				new Error(`spawn ${PYTHON} \u5931\u8D25: ${err.message} (Python \u89E3\u91CA\u5668\u662F\u5426\u53EF\u7528?)`),
			);
		});
		child.on("close", (code) => {
			if (settled) return;
			settled = true;
			clearTerminationTimers();
			const spawnResult = {
				success: code === 0,
				exitCode: code ?? -1,
				stdout,
				stderr,
				timedOut,
			};
			resolveOuter(parsePipelineOutput(spawnResult, bvid));
		});
	});
}
function parsePipelineOutput(spawnResult, bvid) {
	if (spawnResult.timedOut) {
		return {
			success: false,
			transcript: null,
			acquisition: {
				status: "failed",
				source: "funasr",
				reasonCode: "asr_timeout",
				message: `ASR \u6D41\u6C34\u7EBF\u8D85\u65F6 (${getAsrTimeoutMs() / 1e3}s)`,
				warnings: [],
			},
		};
	}
	const stdoutJson = extractJson(spawnResult.stdout);
	if (!stdoutJson) {
		return {
			success: false,
			transcript: null,
			acquisition: {
				status: "failed",
				source: "funasr",
				reasonCode: "asr_pipeline_unparseable",
				message: `ASR \u6D41\u6C34\u7EBF\u672A\u8F93\u51FA JSON (exit ${spawnResult.exitCode}). stderr: ${spawnResult.stderr.slice(-500)}`,
				warnings: [],
			},
		};
	}
	let parsed;
	try {
		parsed = AsrPipelineOutputSchema.parse(JSON.parse(stdoutJson));
	} catch (e) {
		return {
			success: false,
			transcript: null,
			acquisition: {
				status: "failed",
				source: "funasr",
				reasonCode: "asr_pipeline_invalid_schema",
				message: `ASR \u6D41\u6C34\u7EBF JSON \u4E0D\u7B26\u5408 schema: ${e.message}. JSON: ${stdoutJson.slice(0, 300)}`,
				warnings: [],
			},
		};
	}
	return parsed;
}
function extractJson(stdout) {
	const trimmed = stdout.trim();
	if (!trimmed) return null;
	const lines = trimmed.split("\n").filter((l) => l.trim());
	const last = lines[lines.length - 1];
	if (last && last.startsWith("{") && last.endsWith("}")) {
		return last;
	}
	return null;
}

// scripts/lib/setup-hint.ts
init_paths();
import path2 from "node:path";
function makeSetupHint(capability, reason) {
	const cli = path2.join(skillRoot(), "scripts", "cli.mjs");
	const command = (args) => ({ executable: process.execPath, args: [cli, ...args] });
	return {
		capability,
		reason,
		doctorCommand: command(["doctor", "--json", "--capability", capability]),
		planCommand: command(["setup", capability, "--plan"]),
		applyCommand: command(["setup", capability, "--apply"]),
	};
}

// scripts/subtitle/get.ts
var GetSubtitleInputSchema = external_exports.object({
	/** B站视频 URL、BV号或 av号。 */
	video: external_exports.string().min(1),
	/** 可选的底层分P cid；普通调用优先使用自然分P编号。 */
	cid: external_exports.string().min(1).optional(),
	/** 用户自然指定的分P编号，从 1 开始；也可以由视频 URL 的 p 参数提供。 */
	page: external_exports.number().int().positive().optional(),
	/** 可选目标语言；既支持标准化代码，也兼容 B站原始语言代码。 */
	language: external_exports.string().min(1).optional(),
});
var SubtitleTrackSummarySchema = external_exports.object({
	/** 字幕轨 ID。 */
	id: external_exports.string().min(1),
	/** 标准化语言代码。 */
	language: external_exports.string().min(1),
	/** 平台显示的语言名称。 */
	languageLabel: external_exports.string().optional(),
	/** 人工官方字幕或平台 AI 字幕。 */
	source: TranscriptSourceSchema.exclude(["asr"]),
	/** 当前轨道正文格式。 */
	format: external_exports.enum(["srt", "ass"]),
	/** 当前是否有可请求的正文地址。 */
	accessible: external_exports.boolean(),
});
var SubtitleToolErrorSchema = external_exports.object({
	/** 稳定程序错误码。 */
	code: external_exports.string().min(1),
	/** 给用户和 Agent 阅读的错误说明。 */
	message: external_exports.string().min(1),
	/** 是否建议原参数稍后重试。 */
	retryable: external_exports.boolean(),
	/** 可选 HTTP 状态码。 */
	httpStatus: external_exports.number().int().optional(),
	/** 可选 B站业务错误码。 */
	apiCode: external_exports.number().int().optional(),
});
var SubtitlePageChoiceSchema = VideoPageSchema.pick({
	page: true,
	cid: true,
	title: true,
	durationSeconds: true,
});
var SubtitleFallbackSchema = external_exports.object({
	/** 下一条可选策略：提取音频后进行自动语音识别。 */
	strategy: external_exports.literal("audio_to_asr"),
	/** 为什么建议 Agent 考虑该策略。 */
	reason: external_exports.string().min(1),
});
var SubtitleProcessingSchema = external_exports.object({
	/**
	 * 当前处理方式:
	 * - `deterministic_v1`: M1 官方字幕 + 确定性清理
	 * - `asr_fallback`: M2 Level 3 ASR 转写 (无 deterministic 清洗)
	 */
	method: external_exports.enum(["deterministic_v1", "asr_fallback"]),
	/** 空白、排序和相邻完全重复字幕处理说明。 */
	warnings: external_exports.array(TranscriptProcessingWarningSchema).default([]),
	/** 清理前后的数量变化 (ASR 时 input=output=segments.length, empty/duplicate=0). */
	stats: TranscriptCleaningStatsSchema,
});
var GetSubtitleOutputSchema = external_exports
	.object({
		/** 是否已经得到可用 Transcript；partial 也属于可用。 */
		success: external_exports.boolean(),
		/** 比 success 更细的结果分类。 */
		outcome: external_exports.enum(["success", "missing", "selection_required", "failed"]),
		/** 能确定视频身份时返回；成功或 missing 时通常包含 cid。 */
		video: VideoRefSchema.optional(),
		/** 获取成功时直接返回给 Agent 的干净字幕。 */
		transcript: TranscriptSchema.optional(),
		/** 本次官方字幕采集记录。 */
		acquisition: AcquisitionRecordSchema,
		/** 已发现的轨道摘要，便于 Agent 处理语言选择。 */
		availableTracks: external_exports.array(SubtitleTrackSummarySchema).default([]),
		/** 成功时返回确定性清理的统计与说明。 */
		processing: SubtitleProcessingSchema.optional(),
		/** 多P未选定时返回可选列表。 */
		pageChoices: external_exports.array(SubtitlePageChoiceSchema).optional(),
		/** 无可用官方字幕时的后续建议。 */
		fallback: SubtitleFallbackSchema.optional(),
		/** 程序失败时的结构化错误。 */
		error: SubtitleToolErrorSchema.optional(),
		/**
		 * 环境准备提示: 当 ASR 缺失 (e.g. venv 没创建 / Python 不可用) 时,
		 * Tool 不会自己装, 而是返回 setupHint 让 Agent 调 setup 命令.
		 * 跟 doc §十三 "Tool 永远不自动安装" 原则对齐.
		 */
		setupHint: SetupHintSchema.optional(),
	})
	.superRefine((output, context) => {
		if (output.success !== (output.outcome === "success")) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["success"],
				message: "success \u5FC5\u987B\u4E0E outcome=success \u4FDD\u6301\u4E00\u81F4",
			});
		}
		if (output.success && (!output.video || !output.transcript || !output.processing)) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["transcript"],
				message: "\u5B57\u5E55\u6210\u529F\u7ED3\u679C\u5FC5\u987B\u5305\u542B video\u3001transcript \u548C processing",
			});
		}
		if (
			output.success &&
			output.video &&
			output.transcript &&
			(!output.video.cid || output.video.cid !== output.transcript.cid)
		) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["video", "cid"],
				message:
					"\u5B57\u5E55\u6210\u529F\u7ED3\u679C\u7684 video.cid \u5FC5\u987B\u5B58\u5728\u5E76\u4E0E transcript.cid \u4E00\u81F4",
			});
		}
		if (output.outcome === "selection_required" && !output.pageChoices?.length) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["pageChoices"],
				message: "\u591AP\u5F85\u9009\u62E9\u7ED3\u679C\u5FC5\u987B\u5305\u542B pageChoices",
			});
		}
	});
function summarizeTrack(track) {
	return SubtitleTrackSummarySchema.parse({
		id: track.id,
		language: track.language,
		languageLabel: track.languageLabel,
		source: track.source,
		format: track.format,
		accessible: track.accessible,
	});
}
function makeAcquisition(options) {
	return AcquisitionRecordSchema.parse({
		dataKind: "transcript",
		status: options.status,
		source: options.source ?? "bilibili_player_api",
		requestedAt: options.requestedAt,
		completedAt: /* @__PURE__ */ new Date().toISOString(),
		reasonCode: options.reasonCode,
		message: options.message,
		itemCount: options.itemCount,
		warnings: options.warnings ?? [],
		metadata: options.metadata,
	});
}
function selectCid(metadata, explicitCid, requestedPage) {
	const pages = metadata.pages;
	if (explicitCid) {
		const matchedPage = pages.find((page) => page.cid === explicitCid);
		if (!matchedPage) {
			return {
				kind: "failed",
				error: new BilibiliError({
					code: "unknown_cid",
					message: `cid=${explicitCid} \u4E0D\u5C5E\u4E8E\u5F53\u524D\u89C6\u9891\u7684\u5206P\u5217\u8868`,
				}),
			};
		}
		if (requestedPage !== void 0 && matchedPage.page !== requestedPage) {
			return {
				kind: "failed",
				error: new BilibiliError({
					code: "conflicting_page_selection",
					message: `cid=${explicitCid} \u5BF9\u5E94\u7B2C ${matchedPage.page}P\uFF0C\u4E0E\u6307\u5B9A\u7684\u7B2C ${requestedPage}P \u4E0D\u4E00\u81F4`,
				}),
			};
		}
		return { kind: "selected", cid: explicitCid };
	}
	if (requestedPage !== void 0) {
		const matchedPage = pages.find((page) => page.page === requestedPage);
		if (!matchedPage) {
			return {
				kind: "failed",
				error: new BilibiliError({
					code: "unknown_page",
					message: `\u7B2C ${requestedPage}P \u4E0D\u5C5E\u4E8E\u5F53\u524D\u89C6\u9891\uFF0C\u53EF\u9009\u8303\u56F4\u4E3A 1-${pages.length}`,
				}),
			};
		}
		return { kind: "selected", cid: matchedPage.cid };
	}
	if (pages.length === 1 && pages[0]) {
		return { kind: "selected", cid: pages[0].cid };
	}
	if (pages.length > 1) {
		return { kind: "selection_required" };
	}
	return {
		kind: "failed",
		error: new BilibiliError({
			code: "cid_unavailable",
			message: "\u89C6\u9891\u5143\u4FE1\u606F\u6CA1\u6709\u53EF\u7528\u4E8E\u53D1\u73B0\u5B57\u5E55\u7684 cid",
		}),
	};
}
function trackMatchesLanguage(track, language) {
	const normalized = normalizeSubtitleLanguage(language).toLowerCase();
	const requested = language.toLowerCase();
	return track.languageAliases.includes(normalized) || track.languageAliases.includes(requested);
}
function selectTrack(tracks, requestedLanguage, preferredLanguage) {
	const supported = tracks.filter((track) => track.accessible && track.format === "srt");
	if (requestedLanguage) {
		return supported.find((track) => trackMatchesLanguage(track, requestedLanguage));
	}
	if (preferredLanguage) {
		const preferred = supported.find((track) => trackMatchesLanguage(track, preferredLanguage));
		if (preferred) return preferred;
	}
	return supported[0];
}
async function getBilibiliSubtitle(rawInput, dependencies = {}) {
	const input = GetSubtitleInputSchema.parse(rawInput);
	const client = dependencies.client ?? new BilibiliClient();
	const runAsr = dependencies.runAsr ?? runAsrTranscript;
	const requestedAt = /* @__PURE__ */ new Date().toISOString();
	let resolvedInput;
	try {
		resolvedInput = await resolveBilibiliVideoInput(input.video, client);
	} catch (error) {
		const normalized = toBilibiliError(error);
		const message = `\u89E3\u6790\u5B57\u5E55\u6240\u9700\u89C6\u9891\u8F93\u5165\u5931\u8D25\uFF1A${normalized.message}`;
		const acquisition = makeAcquisition({
			status: "failed",
			source: "bilibili_web_api",
			requestedAt,
			reasonCode: normalized.code,
			message,
			metadata: {
				retryable: normalized.retryable,
				httpStatus: normalized.httpStatus,
				apiCode: normalized.apiCode,
			},
		});
		return GetSubtitleOutputSchema.parse({
			success: false,
			outcome: "failed",
			acquisition,
			availableTracks: [],
			error: {
				code: normalized.code,
				message,
				retryable: normalized.retryable,
				httpStatus: normalized.httpStatus,
				apiCode: normalized.apiCode,
			},
		});
	}
	if (input.page !== void 0 && resolvedInput.requestedPage !== void 0 && input.page !== resolvedInput.requestedPage) {
		const error = new BilibiliError({
			code: "conflicting_page_selection",
			message: `\u547D\u4EE4\u6307\u5B9A\u7B2C ${input.page}P\uFF0C\u4F46\u89C6\u9891 URL \u6307\u5B9A\u7B2C ${resolvedInput.requestedPage}P`,
		});
		const acquisition = makeAcquisition({
			status: "failed",
			requestedAt,
			reasonCode: error.code,
			message: error.message,
		});
		return GetSubtitleOutputSchema.parse({
			success: false,
			outcome: "failed",
			acquisition,
			availableTracks: [],
			error: { code: error.code, message: error.message, retryable: false },
		});
	}
	const requestedPage = input.page ?? resolvedInput.requestedPage;
	const metadataResult = await getBilibiliMetadata(
		{ video: resolvedInput.canonicalUrl, includeTags: false },
		{ client },
	);
	if (!metadataResult.success || !metadataResult.metadata || !metadataResult.video) {
		const metadataError = metadataResult.error;
		const message = metadataError
			? `\u83B7\u53D6\u5B57\u5E55\u6240\u9700\u89C6\u9891\u4FE1\u606F\u5931\u8D25\uFF1A${metadataError.message}`
			: "\u83B7\u53D6\u5B57\u5E55\u6240\u9700\u89C6\u9891\u4FE1\u606F\u5931\u8D25";
		const acquisition = makeAcquisition({
			status: "failed",
			source: "bilibili_web_api",
			requestedAt,
			reasonCode: metadataError?.code ?? "metadata_prerequisite_failed",
			message,
			metadata: {
				retryable: metadataError?.retryable ?? false,
				httpStatus: metadataError?.httpStatus,
				apiCode: metadataError?.apiCode,
			},
		});
		return GetSubtitleOutputSchema.parse({
			success: false,
			outcome: "failed",
			acquisition,
			availableTracks: [],
			error: {
				code: metadataError?.code ?? "metadata_prerequisite_failed",
				message,
				retryable: metadataError?.retryable ?? false,
				httpStatus: metadataError?.httpStatus,
				apiCode: metadataError?.apiCode,
			},
		});
	}
	const metadata = VideoMetadataSchema.parse(metadataResult.metadata);
	const baseVideo = VideoRefSchema.parse({ bvid: metadata.bvid });
	const cidResult = selectCid(metadata, input.cid, requestedPage);
	if (cidResult.kind === "selection_required") {
		const acquisition = makeAcquisition({
			status: "not_requested",
			requestedAt,
			reasonCode: "subtitle_cid_required",
			message:
				"\u591AP\u89C6\u9891\u5C1A\u672A\u9009\u62E9\u76EE\u6807\u5206P\uFF0C\u672A\u53D1\u8D77\u5B98\u65B9\u5B57\u5E55\u8BF7\u6C42",
		});
		return GetSubtitleOutputSchema.parse({
			success: false,
			outcome: "selection_required",
			video: baseVideo,
			acquisition,
			availableTracks: [],
			pageChoices: metadata.pages,
		});
	}
	if (cidResult.kind === "failed") {
		const error = cidResult.error;
		const acquisition = makeAcquisition({
			status: "failed",
			requestedAt,
			reasonCode: error.code,
			message: error.message,
		});
		return GetSubtitleOutputSchema.parse({
			success: false,
			outcome: "failed",
			video: baseVideo,
			acquisition,
			availableTracks: [],
			error: { code: error.code, message: error.message, retryable: error.retryable },
		});
	}
	const cid = cidResult.cid;
	const video = VideoRefSchema.parse({ bvid: metadata.bvid, cid });
	let availableTracks = [];
	try {
		const aid = metadata.aid;
		if (!aid) {
			throw new BilibiliError({
				code: "aid_unavailable",
				message: "\u89C6\u9891\u5143\u4FE1\u606F\u7F3A\u5C11\u5B57\u5E55\u63A5\u53E3\u6240\u9700\u7684 aid",
			});
		}
		const forceAsr = process.env.BILIBILI_SKILL_FORCE_ASR === "1";
		if (forceAsr) {
			return await tryAsrFallback({
				bvid: metadata.bvid,
				cid,
				video,
				availableTracks: [],
				discoveryWarnings: ["level1_skipped_by_BILIBILI_SKILL_FORCE_ASR=1"],
				requestedAt,
				originalReasonCode: "no_official_subtitle",
				originalMessage:
					"BILIBILI_SKILL_FORCE_ASR=1 \u8DF3\u8FC7 Level 1 \u5B98\u65B9\u5B57\u5E55, \u76F4\u63A5\u5C1D\u8BD5 Level 3 ASR",
				runAsr,
			});
		}
		let subtitleAbsenceMessage =
			"\u5B57\u5E55\u8F68\u63A5\u53E3\u8FDE\u7EED\u4E24\u6B21\u672A\u89C2\u5BDF\u5230\u8BE5\u5206P\u7684\u53EF\u7528\u5B98\u65B9\u5B57\u5E55";
		let discovery = await discoverOfficialSubtitleTracks(client, { aid, cid });
		if (discovery.tracks.length === 0) {
			try {
				const rechecked = await discoverOfficialSubtitleTracks(client, { aid, cid });
				if (rechecked.tracks.length > 0) {
					discovery = {
						...rechecked,
						warnings: [
							"\u5B57\u5E55\u8F68\u63A5\u53E3\u9996\u6B21\u8FD4\u56DE\u7A7A\u7ED3\u679C\uFF0C\u6709\u9650\u590D\u6838\u540E\u6062\u590D\uFF1B\u672C\u6B21\u5B57\u5E55\u6765\u6E90\u5B58\u5728\u77ED\u6682\u6CE2\u52A8",
							...discovery.warnings,
							...rechecked.warnings,
						],
					};
				} else {
					discovery = {
						...rechecked,
						warnings: [
							"\u5B57\u5E55\u8F68\u63A5\u53E3\u8FDE\u7EED\u4E24\u6B21\u8FD4\u56DE\u7A7A\u7ED3\u679C\uFF1B\u5F53\u524D\u672A\u89C2\u5BDF\u5230\u5B98\u65B9\u5B57\u5E55\uFF0C\u4F46\u533F\u540D\u63A5\u53E3\u5B58\u5728\u5076\u53D1\u7A7A\u8F68\u73B0\u8C61",
							...discovery.warnings,
							...rechecked.warnings,
						],
					};
				}
			} catch (error) {
				const recheckError = toBilibiliError(error);
				subtitleAbsenceMessage =
					"\u5B57\u5E55\u8F68\u63A5\u53E3\u9996\u6B21\u8FD4\u56DE\u7A7A\u7ED3\u679C\uFF0C\u8865\u5145\u590D\u6838\u5931\u8D25\uFF0C\u5F53\u524D\u65E0\u6CD5\u786E\u8BA4\u8BE5\u5206P\u662F\u5426\u786E\u5B9E\u6CA1\u6709\u5B98\u65B9\u5B57\u5E55";
				discovery = {
					...discovery,
					warnings: [
						`\u5B57\u5E55\u8F68\u63A5\u53E3\u9996\u6B21\u8FD4\u56DE\u7A7A\u7ED3\u679C\uFF0C\u6709\u9650\u590D\u6838\u5931\u8D25\uFF08${recheckError.code}\uFF09\uFF1B\u5F53\u524D\u65E0\u6CD5\u786E\u8BA4\u5B98\u65B9\u5B57\u5E55\u662F\u5426\u786E\u5B9E\u7F3A\u5931`,
						...discovery.warnings,
					],
				};
			}
		}
		availableTracks = discovery.tracks.map(summarizeTrack);
		if (discovery.tracks.length === 0) {
			return await tryAsrFallback({
				bvid: metadata.bvid,
				cid,
				video,
				availableTracks,
				discoveryWarnings: discovery.warnings,
				requestedAt,
				originalReasonCode: "no_official_subtitle",
				originalMessage: subtitleAbsenceMessage,
				runAsr,
			});
		}
		const selectedTrack = selectTrack(discovery.tracks, input.language, discovery.preferredLanguage);
		if (!selectedTrack) {
			const reasonCode = input.language ? "subtitle_language_not_found" : "subtitle_tracks_unavailable";
			const message = input.language
				? `\u6CA1\u6709\u627E\u5230\u53EF\u4E0B\u8F7D\u7684 ${input.language} \u5B98\u65B9\u5B57\u5E55`
				: "\u53D1\u73B0\u4E86\u5B57\u5E55\u8F68\uFF0C\u4F46\u6CA1\u6709\u5F53\u524D\u7248\u672C\u53EF\u4E0B\u8F7D\u548C\u89E3\u6790\u7684\u6B63\u6587";
			const acquisition2 = makeAcquisition({
				status: input.language ? "missing" : "failed",
				requestedAt,
				reasonCode,
				message,
				itemCount: 0,
				warnings: discovery.warnings,
				metadata: { cid, requestedLanguage: input.language },
			});
			const outcome = input.language ? "missing" : "failed";
			return GetSubtitleOutputSchema.parse({
				success: false,
				outcome,
				video,
				acquisition: acquisition2,
				availableTracks,
				fallback: input.language
					? {
							strategy: "audio_to_asr",
							reason:
								"\u5982\u76EE\u6807\u8BED\u8A00\u6587\u672C\u662F\u5FC5\u9700\u6570\u636E\uFF0C\u53EF\u7531 Agent \u8BC4\u4F30\u81EA\u52A8\u8BED\u97F3\u8BC6\u522B\u6210\u672C",
						}
					: void 0,
				error: outcome === "failed" ? { code: reasonCode, message, retryable: false } : void 0,
			});
		}
		const body = await fetchOfficialSubtitleBody(client, selectedTrack);
		const normalized = normalizeOfficialSubtitleBody(body, selectedTrack, cid);
		if (normalized.transcript.segments.length === 0) {
			const warnings = [...discovery.warnings, ...normalized.warnings];
			const acquisition2 = makeAcquisition({
				status: "missing",
				requestedAt,
				reasonCode: "empty_subtitle_body",
				message:
					"\u5B98\u65B9\u5B57\u5E55\u8F68\u5B58\u5728\uFF0C\u4F46\u6B63\u6587\u6CA1\u6709\u5B57\u5E55\u7247\u6BB5",
				itemCount: 0,
				warnings,
				metadata: { cid, subtitleTrackId: selectedTrack.id },
			});
			return GetSubtitleOutputSchema.parse({
				success: false,
				outcome: "missing",
				video,
				acquisition: acquisition2,
				availableTracks,
				fallback: {
					strategy: "audio_to_asr",
					reason:
						"\u5B98\u65B9\u5B57\u5E55\u6B63\u6587\u4E3A\u7A7A\uFF0C\u5982\u6587\u672C\u662F\u5FC5\u9700\u6570\u636E\uFF0C\u53EF\u7531 Agent \u51B3\u5B9A\u662F\u5426\u6539\u7528\u81EA\u52A8\u8BED\u97F3\u8BC6\u522B",
				},
			});
		}
		const cleaned = cleanTranscript(normalized.transcript);
		const sourceWarnings = [...discovery.warnings, ...normalized.warnings];
		const acquisition = makeAcquisition({
			status: sourceWarnings.length > 0 ? "partial" : "success",
			requestedAt,
			message:
				sourceWarnings.length > 0
					? "\u5B98\u65B9\u5B57\u5E55\u83B7\u53D6\u6210\u529F\uFF0C\u4F46\u6765\u6E90\u5B58\u5728\u88AB\u8DF3\u8FC7\u6216\u4E0D\u53EF\u7528\u7684\u6570\u636E"
					: "\u5B98\u65B9\u5B57\u5E55\u83B7\u53D6\u6210\u529F\u5E76\u5DF2\u5B8C\u6210\u786E\u5B9A\u6027\u6E05\u7406",
			itemCount: cleaned.transcript.segments.length,
			warnings: sourceWarnings,
			metadata: {
				cid,
				requestedPage,
				subtitleTrackId: selectedTrack.id,
				language: cleaned.transcript.language,
				source: cleaned.transcript.source,
			},
		});
		return GetSubtitleOutputSchema.parse({
			success: true,
			outcome: "success",
			video,
			transcript: cleaned.transcript,
			processing: {
				method: "deterministic_v1",
				warnings: cleaned.warnings,
				stats: cleaned.stats,
			},
			acquisition,
			availableTracks,
		});
	} catch (error) {
		const normalized = toBilibiliError(error);
		const acquisition = makeAcquisition({
			status: "failed",
			requestedAt,
			reasonCode: normalized.code,
			message: normalized.message,
			metadata: {
				cid,
				httpStatus: normalized.httpStatus,
				apiCode: normalized.apiCode,
				retryable: normalized.retryable,
			},
		});
		return GetSubtitleOutputSchema.parse({
			success: false,
			outcome: "failed",
			video,
			acquisition,
			availableTracks,
			error: {
				code: normalized.code,
				message: normalized.message,
				retryable: normalized.retryable,
				httpStatus: normalized.httpStatus,
				apiCode: normalized.apiCode,
			},
		});
	}
}
async function tryAsrFallback(input) {
	try {
		const asrResult = await input.runAsr({ bvid: input.bvid, cid: input.cid });
		if (asrResult.acquisition.status === "success" || asrResult.acquisition.status === "partial") {
			const isPartial = asrResult.acquisition.status === "partial";
			const acquisition2 = makeAcquisition({
				status: asrResult.acquisition.status,
				source: "funasr",
				requestedAt: input.requestedAt,
				message: isPartial
					? "Level 1 \u5B98\u65B9\u5B57\u5E55\u7F3A\u5931, \u901A\u8FC7 Level 3 ASR fallback \u83B7\u5F97\u90E8\u5206 Transcript"
					: "Level 1 \u5B98\u65B9\u5B57\u5E55\u7F3A\u5931, \u901A\u8FC7 Level 3 ASR fallback \u83B7\u5F97 Transcript",
				itemCount: asrResult.transcript.segments.length,
				warnings: [...input.discoveryWarnings, ...asrResult.acquisition.warnings],
				metadata: {
					cid: input.cid,
					fallbackFrom: input.originalReasonCode,
					asrProvider: asrResult.acquisition.source,
					asrSource: asrResult.transcript.source,
				},
			});
			return GetSubtitleOutputSchema.parse({
				success: true,
				outcome: "success",
				video: input.video,
				transcript: asrResult.transcript,
				processing: {
					method: "asr_fallback",
					warnings: [],
					stats: {
						inputSegmentCount: asrResult.transcript.segments.length,
						outputSegmentCount: asrResult.transcript.segments.length,
						emptySegmentCount: 0,
						duplicateSegmentCount: 0,
					},
				},
				acquisition: acquisition2,
				availableTracks: input.availableTracks,
			});
		}
		const acquisition = makeAcquisition({
			status: "missing",
			source: "bilibili_player_api",
			requestedAt: input.requestedAt,
			reasonCode: input.originalReasonCode,
			message: input.originalMessage,
			itemCount: 0,
			warnings: [
				...input.discoveryWarnings,
				`asr_unavailable: ${asrResult.acquisition.reasonCode ?? "unknown"} - ${asrResult.acquisition.message ?? ""}`,
			],
			metadata: {
				cid: input.cid,
				asrAttempted: true,
				asrReasonCode: asrResult.acquisition.reasonCode,
			},
		});
		return GetSubtitleOutputSchema.parse({
			success: false,
			outcome: "missing",
			video: input.video,
			acquisition,
			availableTracks: input.availableTracks,
			fallback: {
				strategy: "audio_to_asr",
				reason:
					"Level 1 \u5B98\u65B9\u5B57\u5E55\u7F3A\u5931, Level 3 ASR \u4E5F\u672A\u80FD\u751F\u6210\u53EF\u7528 Transcript",
			},
			// 跟 doc §十三: Tool 永远不自己装, 给 Agent setupHint 调 setup 命令
			setupHint: ["asr_python_not_found", "asr_runtime_unavailable"].includes(asrResult.acquisition.reasonCode ?? "")
				? makeSetupHint(
						"asr",
						"\u672C\u5730 ASR \u9694\u79BB\u73AF\u5883\u6216\u56FA\u5B9A\u7248\u672C\u6A21\u578B\u5C1A\u672A\u51C6\u5907\u5B8C\u6210",
					)
				: void 0,
		});
	} catch (error) {
		const acquisition = makeAcquisition({
			status: "missing",
			source: "bilibili_player_api",
			requestedAt: input.requestedAt,
			reasonCode: input.originalReasonCode,
			message: input.originalMessage,
			itemCount: 0,
			warnings: [...input.discoveryWarnings, `asr_runner_exception: ${error.message}`],
			metadata: { cid: input.cid, asrAttempted: true, asrError: true },
		});
		return GetSubtitleOutputSchema.parse({
			success: false,
			outcome: "missing",
			video: input.video,
			acquisition,
			availableTracks: input.availableTracks,
			fallback: {
				strategy: "audio_to_asr",
				reason: "Level 1 \u5B98\u65B9\u5B57\u5E55\u7F3A\u5931, ASR \u5305\u88C5\u5668\u5F02\u5E38",
			},
		});
	}
}

// scripts/bilibili/protobuf.ts
var TEXT_DECODER = new TextDecoder();
function readVarint2(bytes, offset) {
	let value = 0n;
	let shift = 0n;
	for (let index = offset; index < bytes.length && index < offset + 10; index += 1) {
		const byte = bytes[index];
		if (byte === void 0) break;
		value |= BigInt(byte & 127) << shift;
		if ((byte & 128) === 0) return [value, index + 1];
		shift += 7n;
	}
	throw new Error(
		`protobuf varint \u89E3\u6790\u5931\u8D25: offset=${offset}, \u5B57\u8282\u4E0D\u8DB3\u6216\u8D85\u8FC7 10 \u5B57\u8282`,
	);
}
function readWireFields2(bytes) {
	const fields = [];
	let offset = 0;
	while (offset < bytes.length) {
		const [key, afterKey] = readVarint2(bytes, offset);
		offset = afterKey;
		const fieldNumber = Number(key >> 3n);
		const wireType = Number(key & 0x07n);
		if (fieldNumber <= 0) {
			throw new Error(`protobuf \u975E\u6CD5\u5B57\u6BB5\u7F16\u53F7: ${fieldNumber} at offset=${offset}`);
		}
		if (wireType === 2) {
			const [len, afterLen] = readVarint2(bytes, offset);
			offset = afterLen;
			const numLen = Number(len);
			if (numLen < 0 || offset + numLen > bytes.length) {
				throw new Error(
					`protobuf \u957F\u5EA6\u5B57\u6BB5\u8D8A\u754C: field=${fieldNumber}, len=${numLen}, available=${bytes.length - offset}`,
				);
			}
			const value = bytes.slice(offset, offset + numLen);
			offset += numLen;
			fields.push({ fieldNumber, wireType, value });
		} else if (wireType === 0 || wireType === 1 || wireType === 5) {
			const [value, afterValue] = readVarint2(bytes, offset);
			offset = afterValue;
			fields.push({ fieldNumber, wireType, value });
		} else {
			throw new Error(`protobuf \u4E0D\u652F\u6301\u7684 wire type: ${wireType} (field ${fieldNumber})`);
		}
	}
	return fields;
}
function bytesField2(fields, fieldNumber) {
	const field = fields.find((f) => f.fieldNumber === fieldNumber && f.wireType === 2);
	if (field === void 0) return void 0;
	if (typeof field.value === "bigint") {
		throw new Error(
			`protobuf \u5B57\u6BB5 ${fieldNumber} wire type \u9519: \u671F\u5F85 length-delimited, \u62FF\u5230 varint`,
		);
	}
	return field.value;
}
function stringField2(fields, fieldNumber) {
	const bytes = bytesField2(fields, fieldNumber);
	if (bytes === void 0) return void 0;
	return TEXT_DECODER.decode(bytes);
}
function integerField2(fields, fieldNumber) {
	const field = fields.find((f) => f.fieldNumber === fieldNumber && (f.wireType === 0 || f.wireType === 5));
	if (field === void 0) return void 0;
	if (typeof field.value !== "bigint") {
		throw new Error(
			`protobuf \u5B57\u6BB5 ${fieldNumber} wire type \u9519: \u671F\u5F85 varint/32-bit, \u62FF\u5230 length-delimited`,
		);
	}
	return field.value;
}

// scripts/danmaku/bilibili-raw-schema.ts
var RawDanmakuElemSchema = external_exports
	.object({
		id: external_exports.bigint().optional(),
		progress: external_exports.bigint().optional(),
		mode: external_exports.bigint().optional(),
		fontsize: external_exports.bigint().optional(),
		color: external_exports.bigint().optional(),
		midHash: external_exports.string().optional(),
		content: external_exports.string().optional(),
		ctime: external_exports.bigint().optional(),
		weight: external_exports.bigint().optional(),
		action: external_exports.string().optional(),
		pool: external_exports.bigint().optional(),
		idStr: external_exports.string().optional(),
		attr: external_exports.bigint().optional(),
		animation: external_exports.string().optional(),
	})
	.passthrough();
var RawDanmakuReplySchema = external_exports.object({
	elems: external_exports.array(RawDanmakuElemSchema),
});
function decodeDanmakuReply(bytes) {
	const topFields = readWireFields2(bytes);
	const elems = [];
	for (const f of topFields) {
		if (f.fieldNumber !== 1 || f.wireType !== 2) continue;
		const elemBytes = f.value;
		const fields = readWireFields2(elemBytes);
		elems.push(parseDanmakuElem(fields));
	}
	return { elems };
}
function parseDanmakuElem(fields) {
	return {
		id: integerField2(fields, 1),
		progress: integerField2(fields, 2),
		mode: integerField2(fields, 3),
		fontsize: integerField2(fields, 4),
		color: integerField2(fields, 5),
		midHash: stringField2(fields, 6),
		content: stringField2(fields, 7),
		ctime: integerField2(fields, 8),
		weight: integerField2(fields, 9),
		action: stringField2(fields, 10),
		pool: integerField2(fields, 11),
		idStr: stringField2(fields, 12),
		attr: integerField2(fields, 13),
		animation: stringField2(fields, 14),
	};
}
function danmakuElemAsNumbers(elem) {
	return {
		id: elem.id === void 0 ? void 0 : integerFieldAsNumberFromBig(elem.id),
		progressMs: elem.progress === void 0 ? void 0 : integerFieldAsNumberFromBig(elem.progress),
		mode: elem.mode === void 0 ? void 0 : integerFieldAsNumberFromBig(elem.mode),
		fontsize: elem.fontsize === void 0 ? void 0 : integerFieldAsNumberFromBig(elem.fontsize),
		color: elem.color === void 0 ? void 0 : integerFieldAsNumberFromBig(elem.color),
		ctimeSec: elem.ctime === void 0 ? void 0 : integerFieldAsNumberFromBig(elem.ctime),
		weight: elem.weight === void 0 ? void 0 : integerFieldAsNumberFromBig(elem.weight),
		pool: elem.pool === void 0 ? void 0 : integerFieldAsNumberFromBig(elem.pool),
		attr: elem.attr === void 0 ? void 0 : integerFieldAsNumberFromBig(elem.attr),
	};
}
function integerFieldAsNumberFromBig(value) {
	if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) {
		return void 0;
	}
	return Number(value);
}

// scripts/danmaku/bilibili-adapter.ts
var SEGMENT_DURATION_SECONDS = 360;
var DEFAULT_MAX_SEGMENTS = 12;
var SEGMENT_ITEM_LIMIT = 6e3;
async function discoverDanmakuSegments(client, input) {
	const maxSegments = input.maxSegments ?? DEFAULT_MAX_SEGMENTS;
	const duration = Math.max(0, input.durationSeconds ?? 0);
	const totalSegments = Math.max(1, Math.ceil(duration / SEGMENT_DURATION_SECONDS));
	const segmentsToFetch = Math.min(maxSegments, totalSegments);
	const truncated = segmentsToFetch < totalSegments;
	const allElems = [];
	const warnings = [];
	let successfulSegments = 0;
	let itemTruncatedSegments = 0;
	for (let segmentIndex = 1; segmentIndex <= segmentsToFetch; segmentIndex += 1) {
		try {
			const bytes = await client.getBinary("/x/v2/dm/web/seg.so", {
				type: 1,
				oid: input.cid,
				pid: input.aid,
				segment_index: segmentIndex,
			});
			const raw = decodeDanmakuReplyFromBytes(bytes);
			if (raw.elems.length > SEGMENT_ITEM_LIMIT) {
				warnings.push(
					`segment ${segmentIndex}: \u8D85\u8FC7 ${SEGMENT_ITEM_LIMIT} \u6761, \u5DF2\u622A\u65AD (\u5B9E\u9645 ${raw.elems.length})`,
				);
				itemTruncatedSegments += 1;
				allElems.push(...raw.elems.slice(0, SEGMENT_ITEM_LIMIT));
			} else {
				allElems.push(...raw.elems);
			}
			successfulSegments += 1;
		} catch (e) {
			warnings.push(`segment ${segmentIndex}: \u62C9\u53D6\u5931\u8D25 - ${e.message}`);
		}
	}
	if (truncated) {
		warnings.push(
			`\u89C6\u9891\u65F6\u957F ${duration}s \u5BF9\u5E94 ${totalSegments} \u6BB5, \u5DF2\u622A\u65AD\u5230 ${segmentsToFetch} \u6BB5 (maxSegments=${maxSegments})`,
		);
	}
	const normalized = normalizeDanmakuReply(
		{
			elems: allElems,
		},
		String(input.cid),
		segmentsToFetch,
		totalSegments,
		truncated,
		successfulSegments,
		itemTruncatedSegments,
	);
	if (itemTruncatedSegments > 0) {
		warnings.push(
			`${itemTruncatedSegments} \u4E2A\u6BB5\u5185\u90E8 item \u88AB SEGMENT_ITEM_LIMIT (${SEGMENT_ITEM_LIMIT}) \u622A\u65AD, \u5B8C\u6574\u5EA6\u4E0B\u964D`,
		);
	}
	const droppedInvalidCount = Number(normalized.metadata?.droppedInvalidCount ?? 0);
	if (droppedInvalidCount > 0) {
		warnings.push(
			`\u6709 ${droppedInvalidCount} \u6761\u5F39\u5E55\u7F3A\u5C11\u64AD\u653E\u65F6\u95F4\uFF0C\u5DF2\u4E22\u5F03\uFF1B\u6570\u636E\u8986\u76D6\u4E0D\u5B8C\u6574`,
		);
	}
	return {
		danmaku: DanmakuSchema.parse(normalized),
		warnings,
	};
}
function decodeDanmakuReplyFromBytes(bytes) {
	return decodeDanmakuReply(bytes);
}
function normalizeDanmakuReply(
	raw,
	cid,
	segmentsFetched,
	totalSegments,
	truncated,
	successfulSegments,
	itemTruncatedSegments = 0,
) {
	const segments = [];
	let droppedInvalidCount = 0;
	for (const rawElem of raw.elems) {
		const nums = danmakuElemAsNumbers(rawElem);
		if (nums.progressMs === void 0) {
			droppedInvalidCount += 1;
			continue;
		}
		const startSeconds = Math.round(nums.progressMs) / 1e3;
		const sendTime = nums.ctimeSec !== void 0 ? new Date(nums.ctimeSec * 1e3).toISOString() : void 0;
		const id =
			nums.id !== void 0 && sendTime !== void 0 ? `d-${nums.ctimeSec}-${nums.id}` : `d-unknown-${segments.length}`;
		segments.push({
			id,
			startSeconds,
			endSeconds: startSeconds,
			text: rawElem.content ?? "",
			mode: normalizeDanmakuMode(nums.mode),
			color: rgb888ToHex(nums.color ?? 16777215),
			midHash: rawElem.midHash,
			sendTime,
			weight: nums.weight,
			pool: normalizeDanmakuPool(nums.pool),
			metadata: {
				fontSize: nums.fontsize,
				attr: nums.attr,
				...(rawElem.action ? { action: rawElem.action } : {}),
				...(rawElem.idStr ? { idStr: rawElem.idStr } : {}),
			},
		});
	}
	segments.sort((a, b) => a.startSeconds - b.startSeconds);
	const succeeded = successfulSegments ?? segmentsFetched;
	const itemTruncated = itemTruncatedSegments > 0;
	const hasInvalidDrops = droppedInvalidCount > 0;
	return {
		source: "bilibili_danmaku",
		language: "zh-CN",
		cid,
		provider: "bilibili_player_api",
		segments,
		total: segments.length,
		segmentCount: segmentsFetched,
		complete: !truncated && !itemTruncated && !hasInvalidDrops && succeeded === totalSegments,
		metadata: {
			totalSegments,
			successfulSegments: succeeded,
			truncated,
			itemTruncatedSegments,
			droppedInvalidCount,
		},
	};
}
function rgb888ToHex(value) {
	const v = value & 16777215;
	const r = (v >> 16) & 255;
	const g = (v >> 8) & 255;
	const b = v & 255;
	const hex = (n) => n.toString(16).padStart(2, "0").toUpperCase();
	return `#${hex(r)}${hex(g)}${hex(b)}`;
}

// scripts/danmaku/get.ts
var GetDanmakuInputSchema = external_exports.object({
	/** B 站视频 URL / BV 号 / av 号. */
	video: external_exports.string().min(1),
	/** 可选底层分P cid; 普通调用优先用自然分P编号. */
	cid: external_exports.string().min(1).optional(),
	/** 用户自然指定的分P编号, 从 1 开始. */
	page: external_exports.number().int().positive().optional(),
	/** 可选最大段数 (6min/段), 默认 12 (覆盖 72min 视频). */
	maxSegments: external_exports.number().int().positive().max(50).optional(),
});
var DanmakuToolErrorSchema = external_exports.object({
	/** 稳定程序错误码. */
	code: external_exports.string().min(1),
	/** 给用户和 Agent 阅读的错误说明. */
	message: external_exports.string().min(1),
	/** 是否建议原参数稍后重试. */
	retryable: external_exports.boolean(),
	/** 可选 B 站业务错误码. */
	apiCode: external_exports.number().int().optional(),
});
var DanmakuPageChoiceSchema = VideoPageSchema.pick({
	page: true,
	cid: true,
	title: true,
	durationSeconds: true,
});
var GetDanmakuOutputSchema = external_exports.object({
	success: external_exports.boolean(),
	/** 比 success 更细的分类. */
	outcome: external_exports.enum(["success", "selection_required", "failed"]),
	/** 能确定视频身份时返回; 成功或 failed 时通常包含 cid. */
	video: VideoRefSchema.optional(),
	/** 获取成功时返回完整弹幕. */
	danmaku: DanmakuSchema.optional(),
	/** 本次弹幕采集记录. */
	acquisition: AcquisitionRecordSchema,
	/** 多P未选定时返回可选列表. */
	pageChoices: external_exports.array(DanmakuPageChoiceSchema).optional(),
	/** 失败时的结构化错误. */
	error: DanmakuToolErrorSchema.optional(),
});
async function getBilibiliDanmaku(rawInput, dependencies = {}) {
	const input = GetDanmakuInputSchema.parse(rawInput);
	const client = dependencies.client ?? new BilibiliClient();
	const requestedAt = /* @__PURE__ */ new Date().toISOString();
	let resolvedInput;
	try {
		resolvedInput = await resolveBilibiliVideoInput(input.video, client);
	} catch (error) {
		const normalized = toBilibiliError(error);
		return GetDanmakuOutputSchema.parse({
			success: false,
			outcome: "failed",
			acquisition: makeAcquisition2({
				status: "failed",
				requestedAt,
				source: "bilibili_web_api",
				reasonCode: normalized.code,
				message: `\u89E3\u6790\u5F39\u5E55\u6240\u9700\u89C6\u9891\u8F93\u5165\u5931\u8D25: ${normalized.message}`,
				metadata: { retryable: normalized.retryable },
			}),
			error: {
				code: normalized.code,
				message: normalized.message,
				retryable: normalized.retryable,
			},
		});
	}
	if (input.page !== void 0 && resolvedInput.requestedPage !== void 0 && input.page !== resolvedInput.requestedPage) {
		return GetDanmakuOutputSchema.parse({
			success: false,
			outcome: "failed",
			acquisition: makeAcquisition2({
				status: "failed",
				requestedAt,
				reasonCode: "conflicting_page_selection",
				message: `\u547D\u4EE4\u6307\u5B9A\u7B2C ${input.page}P, \u4F46\u89C6\u9891 URL \u6307\u5B9A\u7B2C ${resolvedInput.requestedPage}P`,
			}),
			error: {
				code: "conflicting_page_selection",
				message: `\u547D\u4EE4\u6307\u5B9A\u7B2C ${input.page}P, \u4F46\u89C6\u9891 URL \u6307\u5B9A\u7B2C ${resolvedInput.requestedPage}P`,
				retryable: false,
			},
		});
	}
	const requestedPage = input.page ?? resolvedInput.requestedPage;
	const metadataResult = await getBilibiliMetadata(
		{ video: resolvedInput.canonicalUrl, includeTags: false },
		{ client },
	);
	if (!metadataResult.success || !metadataResult.metadata || !metadataResult.video) {
		const metadataError = metadataResult.error;
		const message = metadataError
			? `\u83B7\u53D6\u5F39\u5E55\u6240\u9700\u89C6\u9891\u4FE1\u606F\u5931\u8D25: ${metadataError.message}`
			: "\u83B7\u53D6\u5F39\u5E55\u6240\u9700\u89C6\u9891\u4FE1\u606F\u5931\u8D25";
		return GetDanmakuOutputSchema.parse({
			success: false,
			outcome: "failed",
			acquisition: makeAcquisition2({
				status: "failed",
				source: "bilibili_web_api",
				requestedAt,
				reasonCode: metadataError?.code ?? "metadata_prerequisite_failed",
				message,
				metadata: { retryable: metadataError?.retryable ?? false },
			}),
			error: {
				code: metadataError?.code ?? "metadata_prerequisite_failed",
				message,
				retryable: metadataError?.retryable ?? false,
			},
		});
	}
	const metadata = VideoMetadataSchema.parse(metadataResult.metadata);
	const aid = metadata.aid;
	if (!aid) {
		return GetDanmakuOutputSchema.parse({
			success: false,
			outcome: "failed",
			acquisition: makeAcquisition2({
				status: "failed",
				requestedAt,
				reasonCode: "aid_unavailable",
				message: "\u89C6\u9891\u5143\u4FE1\u606F\u7F3A\u5C11\u5F39\u5E55\u63A5\u53E3\u6240\u9700\u7684 aid",
			}),
			error: {
				code: "aid_unavailable",
				message: "\u89C6\u9891\u5143\u4FE1\u606F\u7F3A\u5C11\u5F39\u5E55\u63A5\u53E3\u6240\u9700\u7684 aid",
				retryable: false,
			},
		});
	}
	const pageChoice = selectPage(metadata, input.cid, requestedPage);
	if (pageChoice.kind === "selection_required") {
		return GetDanmakuOutputSchema.parse({
			success: false,
			outcome: "selection_required",
			video: VideoRefSchema.parse({ bvid: metadata.bvid }),
			acquisition: makeAcquisition2({
				status: "not_requested",
				requestedAt,
				reasonCode: "danmaku_cid_required",
				message:
					"\u591AP\u89C6\u9891\u5C1A\u672A\u9009\u62E9\u76EE\u6807\u5206P, \u672A\u53D1\u8D77\u5F39\u5E55\u8BF7\u6C42",
			}),
			pageChoices: metadata.pages,
		});
	}
	if (pageChoice.kind === "failed") {
		return GetDanmakuOutputSchema.parse({
			success: false,
			outcome: "failed",
			video: VideoRefSchema.parse({ bvid: metadata.bvid }),
			acquisition: makeAcquisition2({
				status: "failed",
				requestedAt,
				reasonCode: pageChoice.error.code,
				message: pageChoice.error.message,
			}),
			error: {
				code: pageChoice.error.code,
				message: pageChoice.error.message,
				retryable: pageChoice.error.retryable,
			},
		});
	}
	const cid = pageChoice.cid;
	const video = VideoRefSchema.parse({ bvid: metadata.bvid, cid });
	const durationSeconds = metadata.pages.find((p) => p.cid === cid)?.durationSeconds;
	try {
		const result = await discoverDanmakuSegments(client, {
			aid: Number(aid),
			// metadata.aid 是 string (跨语言安全), 接口要 number
			cid: Number(cid),
			durationSeconds,
			maxSegments: input.maxSegments,
		});
		const danmaku = DanmakuSchema.parse(result.danmaku);
		const acquisition = makeAcquisition2({
			status: danmaku.complete && result.warnings.length === 0 ? "success" : "partial",
			source: "bilibili_player_api",
			requestedAt,
			message:
				!danmaku.complete || result.warnings.length > 0
					? "\u5F39\u5E55\u83B7\u53D6\u6210\u529F, \u4F46\u90E8\u5206\u6BB5\u62C9\u53D6\u5931\u8D25\u6216\u88AB\u622A\u65AD"
					: "\u5F39\u5E55\u83B7\u53D6\u6210\u529F",
			itemCount: danmaku.segments.length,
			warnings: result.warnings,
			metadata: {
				aid: Number(aid),
				cid,
				segmentCount: danmaku.segmentCount,
				complete: danmaku.complete,
			},
		});
		return GetDanmakuOutputSchema.parse({
			success: true,
			outcome: "success",
			video,
			danmaku,
			acquisition,
		});
	} catch (error) {
		const normalized = toBilibiliError(error);
		return GetDanmakuOutputSchema.parse({
			success: false,
			outcome: "failed",
			video,
			acquisition: makeAcquisition2({
				status: "failed",
				source: "bilibili_player_api",
				requestedAt,
				reasonCode: normalized.code,
				message: `\u5F39\u5E55\u62C9\u53D6\u5931\u8D25: ${normalized.message}`,
				metadata: {
					aid: Number(aid),
					cid,
					retryable: normalized.retryable,
					httpStatus: normalized.httpStatus,
					apiCode: normalized.apiCode,
				},
			}),
			error: {
				code: normalized.code,
				message: normalized.message,
				retryable: normalized.retryable,
				apiCode: normalized.apiCode,
			},
		});
	}
}
function selectPage(metadata, explicitCid, requestedPage) {
	const pages = metadata.pages;
	if (explicitCid !== void 0) {
		const matched = pages.find((p) => p.cid === explicitCid);
		if (!matched) {
			return {
				kind: "failed",
				error: new BilibiliError({
					code: "unknown_cid",
					message: `cid=${explicitCid} \u4E0D\u5C5E\u4E8E\u5F53\u524D\u89C6\u9891\u7684\u5206P\u5217\u8868`,
				}),
			};
		}
		if (requestedPage !== void 0 && matched.page !== requestedPage) {
			return {
				kind: "failed",
				error: new BilibiliError({
					code: "conflicting_page_selection",
					message: `cid=${explicitCid} \u5BF9\u5E94\u7B2C ${matched.page}P, \u4E0E\u6307\u5B9A\u7684\u7B2C ${requestedPage}P \u4E0D\u4E00\u81F4`,
				}),
			};
		}
		return { kind: "selected", cid: matched.cid };
	}
	if (requestedPage !== void 0) {
		const matched = pages.find((p) => p.page === requestedPage);
		if (!matched) {
			return {
				kind: "failed",
				error: new BilibiliError({
					code: "unknown_page",
					message: `\u7B2C ${requestedPage}P \u4E0D\u5C5E\u4E8E\u5F53\u524D\u89C6\u9891, \u53EF\u9009\u8303\u56F4\u4E3A 1-${pages.length}`,
				}),
			};
		}
		return { kind: "selected", cid: matched.cid };
	}
	if (pages.length === 1 && pages[0]) {
		return { kind: "selected", cid: pages[0].cid };
	}
	if (pages.length > 1) {
		return { kind: "selection_required" };
	}
	return {
		kind: "failed",
		error: new BilibiliError({
			code: "cid_unavailable",
			message: "\u89C6\u9891\u5143\u4FE1\u606F\u6CA1\u6709\u53EF\u7528\u4E8E\u62C9\u53D6\u5F39\u5E55\u7684 cid",
		}),
	};
}
function makeAcquisition2(options) {
	return AcquisitionRecordSchema.parse({
		dataKind: "danmaku",
		// M1 已预留的 kind
		status: options.status,
		source: options.source ?? "bilibili_player_api",
		requestedAt: options.requestedAt,
		completedAt: /* @__PURE__ */ new Date().toISOString(),
		reasonCode: options.reasonCode,
		message: options.message,
		itemCount: options.itemCount,
		warnings: options.warnings ?? [],
		metadata: options.metadata,
	});
}

// scripts/comments/bilibili-raw-schema.ts
var RawMemberSchema = external_exports.object({
	mid: external_exports.string().optional(),
	mid_str: external_exports.string().optional(),
	uname: external_exports.string().optional(),
	avatar: external_exports.string().optional(),
	level_info: external_exports
		.object({
			current_level: external_exports.number().int().optional(),
		})
		.optional(),
	vip: external_exports
		.object({
			vipType: external_exports.number().int().optional(),
			vipStatus: external_exports.number().int().optional(),
		})
		.optional(),
	following: external_exports.boolean().optional(),
});
var RawContentSchema = external_exports.object({
	message: external_exports.string().default(""),
	emote: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
	members: external_exports.array(external_exports.unknown()).optional(),
	jump_url: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
	max_line: external_exports.number().int().optional(),
});
var RawCommentSchema = external_exports.lazy(() =>
	external_exports.object({
		rpid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		rpid_str: external_exports.string().optional(),
		oid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		type: external_exports.number().int().optional(),
		mid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		mid_str: external_exports.string().optional(),
		root: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		parent: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		dialog: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		root_str: external_exports.string().optional(),
		parent_str: external_exports.string().optional(),
		dialog_str: external_exports.string().optional(),
		count: external_exports.number().int().optional(),
		rcount: external_exports.number().int().optional(),
		like: external_exports.number().int().optional(),
		floor: external_exports.number().int().optional(),
		state: external_exports.number().int().optional(),
		fansgrade: external_exports.number().int().optional(),
		attr: external_exports.number().int().optional(),
		ctime: external_exports.number().int().optional(),
		member: RawMemberSchema.optional(),
		content: RawContentSchema.optional(),
		replies: external_exports.array(RawCommentSchema.nullish()).nullish(),
		reply_control: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
		up_action: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
		folder: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
		show_follow: external_exports.boolean().optional(),
		invisible: external_exports.boolean().optional(),
		assist: external_exports.number().int().optional(),
		card_label: external_exports.array(external_exports.unknown()).optional(),
	}),
);
var CursorSchema = external_exports.object({
	is_begin: external_exports.boolean().optional(),
	prev: external_exports.number().int().optional(),
	next: external_exports.number().int().optional(),
	is_end: external_exports.boolean().optional(),
	pagination_reply: external_exports
		.object({
			next_offset: external_exports.string().optional(),
		})
		.optional(),
	session_id: external_exports.string().optional(),
	mode: external_exports.number().int().optional(),
	mode_text: external_exports.string().optional(),
	all_count: external_exports.number().int().optional(),
	support_mode: external_exports.array(external_exports.number().int()).optional(),
	name: external_exports.string().optional(),
});
var RawMainRepliesResponseSchema = external_exports.object({
	code: external_exports.number().int(),
	message: external_exports.string().optional(),
	ttl: external_exports.number().int().optional(),
	data: external_exports
		.object({
			cursor: CursorSchema.optional(),
			replies: external_exports.array(RawCommentSchema.nullish()).nullish().default([]),
			// hots 顶级热评列表 (跟 replies 类似结构, 但排序不同)
			hots: external_exports.array(RawCommentSchema.nullish()).optional(),
			// upper 置顶 + notice 公告 + top 置顶信息, 业务层按需用
			upper: external_exports
				.object({ mid: external_exports.union([external_exports.number(), external_exports.string()]).optional() })
				.optional(),
			top: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
			notice: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
			config: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
			control: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
		})
		.optional(),
});
var RawReplyThreadResponseSchema = external_exports.object({
	code: external_exports.number().int(),
	message: external_exports.string().optional(),
	ttl: external_exports.number().int().optional(),
	data: external_exports
		.object({
			page: external_exports
				.object({
					num: external_exports.number().int().optional(),
					size: external_exports.number().int().optional(),
					count: external_exports.number().int().optional(),
				})
				.optional(),
			// reply 接口有时也会返 cursor.is_end 标记最后一页, 优先用它.
			// 大多数 B 站 reply 接口实际不返 cursor, 这种情况下 lastPageReached 严格保守 (false).
			cursor: external_exports
				.object({
					is_end: external_exports.boolean().optional(),
					pagination_str: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
				})
				.optional(),
			upper: external_exports
				.object({ mid: external_exports.union([external_exports.number(), external_exports.string()]).optional() })
				.optional(),
			replies: external_exports.array(RawCommentSchema.nullish()).nullish().default([]),
			// 根评论对象 (API 顺手返的, 业务层可参考)
			root: RawCommentSchema.optional(),
			config: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
			control: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
		})
		.optional(),
});
function decodeMainReplies(rawJson) {
	return RawMainRepliesResponseSchema.parse(rawJson);
}
function decodeReplyThread(rawJson) {
	return RawReplyThreadResponseSchema.parse(rawJson);
}
var CommentState = {
	Normal: 0,
	Folded: 1,
	UpPinned: 2,
	Hot: 6,
	Deleted: 8,
};
function isUpPinned(state) {
	if (state === void 0) return void 0;
	return state === CommentState.UpPinned;
}

// scripts/comments/bilibili-adapter.ts
function rpidToId(rpid) {
	if (rpid === void 0) return void 0;
	if (typeof rpid === "string") return rpid;
	return String(rpid);
}
function parentIdFromRaw(value) {
	const id = rpidToId(value);
	if (id === void 0 || id === "0") return void 0;
	return id;
}
function userFromRaw(raw) {
	if (!raw) return void 0;
	const mid = rpidToId(raw.mid) ?? raw.mid_str;
	if (!mid) return void 0;
	return PublicUserRefSchema.parse({
		userId: mid,
		name: raw.uname,
		avatarUrl: raw.avatar,
		// B 站 level_info 数字 (0-6) 当作公开徽章 (压缩成字符串)
		badge: raw.level_info?.current_level !== void 0 ? `level_${raw.level_info.current_level}` : void 0,
	});
}
function commentFromRaw(raw, oid, repliesComplete) {
	const message = raw.content?.message ?? "";
	const isDeleted = message === "";
	const text = isDeleted ? "[\u5DF2\u5220\u9664]" : message;
	const input = {
		id: rpidToId(raw.rpid) ?? raw.rpid_str ?? "0",
		rootId: parentIdFromRaw(raw.root),
		parentId: parentIdFromRaw(raw.parent),
		oid,
		user: userFromRaw(raw.member),
		content: text,
		likeCount: raw.like,
		replyCount: raw.rcount,
		publishedAt: raw.ctime,
		floor: raw.floor,
		isPinned: isUpPinned(raw.state),
		repliesComplete: repliesComplete && !isDeleted,
		replies: (raw.replies ?? [])
			.filter((r) => r != null)
			.map((r) =>
				commentFromRaw(
					r,
					oid,
					/*repliesComplete*/
					false,
				),
			),
		metadata: {
			state: raw.state,
			attr: raw.attr,
			mid: raw.mid ?? raw.mid_str,
			dialog: raw.dialog,
			...(isDeleted ? { deleted: true } : {}),
		},
	};
	return CommentSchema.parse(input);
}
function normalizeMainReplies(raw, oid) {
	const replies = (raw.data?.replies ?? []).filter((r) => r != null);
	const comments = replies.map((r) =>
		commentFromRaw(
			r,
			oid,
			/*repliesComplete*/
			false,
		),
	);
	const cursor = raw.data?.cursor;
	return {
		comments,
		nextCursor: cursor?.pagination_reply?.next_offset,
		// 严格 === true 才认为 complete. cursor 缺失 / API 字段变化 / 风控触发
		// 等情况不再错误地默认 complete=true, 避免 Agent 误判 Coverage 后写错总体结论.
		complete: cursor?.is_end === true,
		allCount: cursor?.all_count,
		mode: cursor?.mode ?? 3,
	};
}
function normalizeReplyThread(raw, rootRpid, options = {}) {
	const replies = (raw.data?.replies ?? []).filter((r) => r != null);
	const pageNum = raw.data?.page?.num ?? 1;
	const pageSize = raw.data?.page?.size ?? 20;
	const pageCount = raw.data?.page?.count ?? replies.length;
	const lastPageReached = options.topLevelRepliesLastPageReached ?? raw.data?.cursor?.is_end === true;
	return {
		// 顶层 reply 列表完整性由 NormalizedReplyThread 表达,
		// 每条 reply 自己的 repliesComplete 永远为 false (B 站 reply 接口嵌套的 replies
		// 字段是 0-3 热门预览, 不是完整子树).
		replies: replies.map((r) =>
			commentFromRaw(
				r,
				options.aid !== void 0 ? String(options.aid) : "",
				/*repliesComplete*/
				false,
			),
		),
		page: {
			num: pageNum,
			size: pageSize,
			count: pageCount,
		},
		rootId: rpidToId(raw.data?.root?.rpid) ?? raw.data?.root?.rpid_str ?? rootRpid,
		totalReported: pageCount,
		lastPageReached,
		hasMore: !lastPageReached,
		...(lastPageReached ? {} : { nextPage: pageNum + 1 }),
	};
}
var DEFAULT_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/136 Safari/537.36";
var DEFAULT_BASE = "https://api.bilibili.com/";
async function getMainRepliesPage(ctx, params) {
	const signed = await ctx.signer.signRequest(void 0, {
		type: 1,
		oid: params.aid,
		mode: params.mode ?? 3,
		...(params.next !== void 0 ? { pagination_str: JSON.stringify({ offset: params.next }) } : {}),
		ps: params.ps ?? 20,
	});
	const baseUrl = ctx.baseUrl ?? DEFAULT_BASE;
	const url = `${baseUrl}x/v2/reply/wbi/main?${signed}`;
	return await fetchAndParse(ctx, url, decodeMainReplies);
}
async function getReplyRepliesPage(ctx, params) {
	const signed = await ctx.signer.signRequest(void 0, {
		type: 1,
		oid: params.aid,
		root: params.root,
		pn: params.pn ?? 1,
		ps: params.ps ?? 20,
	});
	const baseUrl = ctx.baseUrl ?? DEFAULT_BASE;
	const url = `${baseUrl}x/v2/reply/reply?${signed}`;
	return await fetchAndParse(ctx, url, decodeReplyThread);
}
async function fetchAndParse(ctx, url, decoder) {
	const r = await (ctx.fetchImpl ?? fetch)(url, {
		headers: {
			"User-Agent": ctx.userAgent ?? DEFAULT_UA,
			...(ctx.cookie ? { cookie: ctx.cookie } : {}),
			Referer: "https://www.bilibili.com/",
		},
	});
	if (!r.ok) {
		throw new BilibiliError({
			code: "comments_http_error",
			message: `${url} HTTP ${r.status}`,
			httpStatus: r.status,
		});
	}
	const json = await r.json();
	const decoded = decoder(json);
	if (decoded.code !== 0) {
		throw new BilibiliError({
			code: "comments_api_error",
			message: `B \u7AD9\u8BC4\u8BBA\u63A5\u53E3\u8FD4 code=${decoded.code}: ${decoded.message ?? "\u672A\u77E5\u9519\u8BEF"}`,
			apiCode: decoded.code,
		});
	}
	return decoded;
}
function wrapMainRepliesAsCollection(normalized, sortLabel) {
	return CommentCollectionSchema.parse({
		comments: normalized.comments,
		complete: normalized.complete,
		samplingStrategy: `wbi_main_${sortLabel}_single_page`,
		totalReported: normalized.allCount,
		metadata: {
			nextCursor: normalized.nextCursor,
			mode: normalized.mode,
		},
	});
}

// scripts/bilibili/wbi.ts
import crypto from "node:crypto";
var MIXIN_KEY_ENCODING_TAB = Object.freeze([
	46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41,
	13, 37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34,
	44, 52,
]);
var WBI_CHR_FILTER = /[!'()*]/g;
var WBI_KEYS_TIMEOUT_MS = 15e3;
function getMixinKey(imgKey, subKey) {
	const orig = imgKey + subKey;
	if (orig.length < 64) {
		throw new BilibiliError({
			code: "wbi_key_too_short",
			message: `img_key + sub_key \u957F\u5EA6 ${orig.length} \u4E0D\u8DB3 64, \u65E0\u6CD5\u751F\u6210 mixin_key`,
		});
	}
	let result = "";
	for (const idx of MIXIN_KEY_ENCODING_TAB) {
		result += orig[idx] ?? "";
	}
	return result.slice(0, 32);
}
function md5Hex(input) {
	return crypto.createHash("md5").update(input, "utf8").digest("hex");
}
function encodeWbi(params, imgKey, subKey) {
	const mixinKey = getMixinKey(imgKey, subKey);
	const wts = Math.floor(Date.now() / 1e3);
	const filtered = {};
	for (const [k, v] of Object.entries(params)) {
		if (v === void 0) continue;
		filtered[k] = String(v).replace(WBI_CHR_FILTER, "");
	}
	filtered.wts = String(wts);
	const query = Object.keys(filtered)
		.sort()
		.map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(filtered[k] ?? "")}`)
		.join("&");
	const wRid = md5Hex(query + mixinKey);
	return `${query}&w_rid=${wRid}`;
}
var WbiImgSchema = external_exports.object({
	img_url: external_exports.string(),
	sub_url: external_exports.string(),
});
var NavWbiResponseSchema = external_exports.object({
	code: external_exports.number(),
	data: external_exports
		.object({
			wbi_img: WbiImgSchema.optional(),
			isLogin: external_exports.boolean().optional(),
		})
		.optional(),
});
function extractWbiKeysFromImgUrls(imgUrl, subUrl) {
	return {
		imgKey: imgUrl.slice(imgUrl.lastIndexOf("/") + 1, imgUrl.lastIndexOf(".")),
		subKey: subUrl.slice(subUrl.lastIndexOf("/") + 1, subUrl.lastIndexOf(".")),
	};
}
var WbiSigner = class {
	cached = null;
	cacheTtlMs;
	fetchImpl;
	userAgent;
	cookie;
	constructor(options = {}) {
		this.cacheTtlMs = options.cacheTtlMs ?? 60 * 60 * 1e3;
		this.fetchImpl = options.fetchImpl ?? fetch;
		this.userAgent =
			options.userAgent ??
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/136 Safari/537.36";
		this.cookie = options.cookie;
	}
	/**
	 * 拿当前 wbi keys (缓存优先, 过期再拉).
	 */
	async getKeys(_client) {
		const now = Date.now();
		if (this.cached !== null && this.cached.expiresAt > now) {
			return { imgKey: this.cached.imgKey, subKey: this.cached.subKey };
		}
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), WBI_KEYS_TIMEOUT_MS);
		let r;
		try {
			r = await this.fetchImpl("https://api.bilibili.com/x/web-interface/nav", {
				signal: controller.signal,
				headers: {
					"User-Agent": this.userAgent,
					...(this.cookie ? { cookie: this.cookie } : {}),
				},
			});
		} finally {
			clearTimeout(timer);
		}
		if (!r.ok) {
			throw new BilibiliError({
				code: "wbi_keys_http_error",
				message: `x/web-interface/nav HTTP ${r.status}`,
				httpStatus: r.status,
				// 密钥获取是环境性问题, 稍后重试可能恢复.
				retryable: true,
			});
		}
		const raw = await r.json();
		const nav = NavWbiResponseSchema.safeParse(raw);
		if (!nav.success) {
			throw new BilibiliError({
				code: "wbi_keys_parse_error",
				message: "x/web-interface/nav \u8FD4 JSON \u8DDF schema \u4E0D\u5339\u914D",
				retryable: true,
				cause: nav.error,
			});
		}
		const wbiImg = nav.data.data?.wbi_img;
		if (!wbiImg) {
			throw new BilibiliError({
				code: "wbi_keys_unavailable",
				message: "x/web-interface/nav \u8FD4 wbi_img \u7F3A\u5931, \u62FF\u4E0D\u5230 WBI \u7B7E\u540D\u5BC6\u94A5",
				apiCode: nav.data.code,
				retryable: true,
			});
		}
		const keys = extractWbiKeysFromImgUrls(wbiImg.img_url, wbiImg.sub_url);
		this.cached = {
			imgKey: keys.imgKey,
			subKey: keys.subKey,
			expiresAt: now + this.cacheTtlMs,
		};
		return keys;
	}
	/**
	 * 一次完成: 拿 keys + 签名.
	 */
	async signRequest(client, params) {
		const { imgKey, subKey } = await this.getKeys(client);
		return encodeWbi(params, imgKey, subKey);
	}
	/** 清缓存 (测试用 + 强制刷新). */
	reset() {
		this.cached = null;
	}
};

// scripts/comments/get.ts
var GetCommentsInputSchema = external_exports.object({
	video: external_exports.string().min(1),
	/**
	 * 排序: 3 = 热度 (默认), 2 = 时间.
	 * 对应 B 站 x/v2/reply/wbi/main 的 mode 参数.
	 */
	sort: external_exports.union([external_exports.literal(2), external_exports.literal(3)]).optional(),
	/**
	 * 游标: 首次 undefined, 后续用上一次返回的 nextCursor.
	 * 对应 B 站 pagination_reply.next_offset 字符串.
	 */
	cursor: external_exports.string().min(1).optional(),
	/** 每页 1-30, 默认 20. */
	pageSize: external_exports.number().int().min(1).max(30).optional(),
});
var CommentsToolErrorSchema = external_exports.object({
	code: external_exports.string().min(1),
	message: external_exports.string().min(1),
	retryable: external_exports.boolean(),
	apiCode: external_exports.number().int().optional(),
});
var GetCommentsOutputSchema = external_exports.object({
	success: external_exports.boolean(),
	outcome: external_exports.enum(["success", "failed"]),
	video: external_exports.object({ bvid: external_exports.string() }).optional(),
	collection: CommentCollectionSchema.optional(),
	/** 下一页游标 (B 站 pagination_reply.next_offset). undefined = 没更多. */
	nextCursor: external_exports.string().optional(),
	acquisition: AcquisitionRecordSchema,
	error: CommentsToolErrorSchema.optional(),
});
async function getBilibiliComments(rawInput, dependencies = {}) {
	const input = GetCommentsInputSchema.parse(rawInput);
	const client = dependencies.client ?? new BilibiliClient();
	const signer = dependencies.signer ?? new WbiSigner({ cookie: dependencies.cookie });
	const requestedAt = /* @__PURE__ */ new Date().toISOString();
	let resolvedInput;
	try {
		resolvedInput = await resolveBilibiliVideoInput(input.video, client);
	} catch (error) {
		const normalized = toBilibiliError(error);
		return GetCommentsOutputSchema.parse({
			success: false,
			outcome: "failed",
			acquisition: makeAcquisition3({
				status: "failed",
				source: "bilibili_web_api",
				requestedAt,
				reasonCode: normalized.code,
				message: `\u89E3\u6790\u8BC4\u8BBA\u6240\u9700\u89C6\u9891\u8F93\u5165\u5931\u8D25: ${normalized.message}`,
				metadata: { retryable: normalized.retryable },
			}),
			error: {
				code: normalized.code,
				message: normalized.message,
				retryable: normalized.retryable,
			},
		});
	}
	const metadataResult = await getBilibiliMetadata(
		{ video: resolvedInput.canonicalUrl, includeTags: false },
		{ client },
	);
	if (!metadataResult.success || !metadataResult.metadata || !metadataResult.video) {
		const metadataError = metadataResult.error;
		const message = metadataError
			? `\u83B7\u53D6\u8BC4\u8BBA\u6240\u9700\u89C6\u9891\u4FE1\u606F\u5931\u8D25: ${metadataError.message}`
			: "\u83B7\u53D6\u8BC4\u8BBA\u6240\u9700\u89C6\u9891\u4FE1\u606F\u5931\u8D25";
		return GetCommentsOutputSchema.parse({
			success: false,
			outcome: "failed",
			acquisition: makeAcquisition3({
				status: "failed",
				source: "bilibili_web_api",
				requestedAt,
				reasonCode: metadataError?.code ?? "metadata_prerequisite_failed",
				message,
				metadata: { retryable: metadataError?.retryable ?? false },
			}),
			error: {
				code: metadataError?.code ?? "metadata_prerequisite_failed",
				message,
				retryable: metadataError?.retryable ?? false,
			},
		});
	}
	const metadata = VideoMetadataSchema.parse(metadataResult.metadata);
	const aid = metadata.aid;
	if (!aid) {
		return GetCommentsOutputSchema.parse({
			success: false,
			outcome: "failed",
			acquisition: makeAcquisition3({
				status: "failed",
				requestedAt,
				reasonCode: "aid_unavailable",
				message: "\u89C6\u9891\u5143\u4FE1\u606F\u7F3A\u5C11\u8BC4\u8BBA\u63A5\u53E3\u6240\u9700\u7684 aid",
			}),
			error: {
				code: "aid_unavailable",
				message: "\u89C6\u9891\u5143\u4FE1\u606F\u7F3A\u5C11\u8BC4\u8BBA\u63A5\u53E3\u6240\u9700\u7684 aid",
				retryable: false,
			},
		});
	}
	const video = { bvid: metadata.bvid };
	try {
		const raw = await getMainRepliesPage(
			{ signer, fetchImpl: void 0, cookie: dependencies.cookie },
			{
				aid: Number(aid),
				mode: input.sort ?? 3,
				next: input.cursor,
				ps: input.pageSize ?? 20,
			},
		);
		const normalized = normalizeMainReplies(raw, String(aid));
		const sortLabel = input.sort === 2 ? "time" : "hot";
		const collection = wrapMainRepliesAsCollection(normalized, sortLabel);
		const warnings = [];
		if (collection.totalReported && collection.totalReported > collection.comments.length) {
			warnings.push(
				`totalReported=${collection.totalReported} \u5927\u4E8E\u672C\u6B21\u8FD4\u56DE ${collection.comments.length} \u6761, \u7528 nextCursor \u7EE7\u7EED\u7FFB\u9875`,
			);
		}
		const acquisition = makeAcquisition3({
			status: "success",
			source: "bilibili_web_api",
			requestedAt,
			message:
				warnings.length > 0
					? "\u8BC4\u8BBA\u83B7\u53D6\u6210\u529F, \u4F46\u8FD8\u6709\u66F4\u591A\u9875"
					: "\u8BC4\u8BBA\u83B7\u53D6\u6210\u529F",
			itemCount: collection.comments.length,
			warnings,
			metadata: {
				aid: Number(aid),
				sort: input.sort ?? 3,
				pageSize: input.pageSize ?? 20,
				complete: normalized.complete,
				allCount: normalized.allCount,
			},
		});
		return GetCommentsOutputSchema.parse({
			success: true,
			outcome: "success",
			video,
			collection,
			nextCursor: normalized.nextCursor,
			acquisition,
		});
	} catch (error) {
		const normalized = toBilibiliError(error);
		return GetCommentsOutputSchema.parse({
			success: false,
			outcome: "failed",
			video,
			acquisition: makeAcquisition3({
				status: "failed",
				source: "bilibili_web_api",
				requestedAt,
				reasonCode: normalized.code,
				message: `\u8BC4\u8BBA\u62C9\u53D6\u5931\u8D25: ${normalized.message}`,
				metadata: {
					aid: Number(aid),
					retryable: normalized.retryable,
					httpStatus: normalized.httpStatus,
					apiCode: normalized.apiCode,
				},
			}),
			error: {
				code: normalized.code,
				message: normalized.message,
				retryable: normalized.retryable,
				apiCode: normalized.apiCode,
			},
		});
	}
}
function makeAcquisition3(options) {
	return AcquisitionRecordSchema.parse({
		dataKind: "comments",
		status: options.status,
		source: options.source ?? "bilibili_web_api",
		requestedAt: options.requestedAt,
		completedAt: /* @__PURE__ */ new Date().toISOString(),
		reasonCode: options.reasonCode,
		message: options.message,
		itemCount: options.itemCount,
		warnings: options.warnings ?? [],
		metadata: options.metadata,
	});
}

// scripts/comments/get-replies.ts
var GetCommentRepliesInputSchema = external_exports.object({
	video: external_exports.string().min(1),
	/** 根评论 rpid. 必填 (这是"拉哪条根评论的回复"的核心参数). */
	root: external_exports.string().min(1),
	/**
	 * 回复页码 (B 站 pn). 改: 重命名 replyPage 避免跟其它 Tool 的 "page=分P" 冲突.
	 * 默认 1.
	 */
	replyPage: external_exports.number().int().positive().optional(),
	/** 每页 1-49, 默认 20 (B 站 reply 接口限制). */
	pageSize: external_exports.number().int().min(1).max(49).optional(),
});
var CommentRepliesToolErrorSchema = external_exports.object({
	code: external_exports.string().min(1),
	message: external_exports.string().min(1),
	retryable: external_exports.boolean(),
	apiCode: external_exports.number().int().optional(),
});
var GetCommentRepliesOutputSchema = external_exports.object({
	success: external_exports.boolean(),
	outcome: external_exports.enum(["success", "failed"]),
	/** video 只含 bvid, 不绑 cid. */
	video: external_exports.object({ bvid: external_exports.string() }).optional(),
	/** 根评论 rpid. */
	root: external_exports.string().optional(),
	/** 完整回复数组. 顶层 reply.repliesComplete 反映本页是否完整. */
	replies: external_exports.array(CommentSchema).optional(),
	/** 翻页信息. */
	page: external_exports
		.object({
			num: external_exports.number().int(),
			size: external_exports.number().int(),
			count: external_exports.number().int(),
		})
		.optional(),
	/** B 站报告的回复总数 (= page.count). */
	totalReported: external_exports.number().int().optional(),
	/** Whether Bilibili reports that the returned page is the last page. */
	lastPageReached: external_exports.boolean().optional(),
	/**
	 * 新增 hasMore, 跟 lastPageReached 互补. Agent 写代码时更直观.
	 */
	hasMore: external_exports.boolean().optional(),
	/** 下一页页码; lastPageReached=true 时 undefined. */
	nextReplyPage: external_exports.number().int().optional(),
	/** True only when page 1 contains the whole reported thread. Deprecated. */
	complete: external_exports.boolean().optional(),
	acquisition: AcquisitionRecordSchema,
	error: CommentRepliesToolErrorSchema.optional(),
});
function isReplyThreadComplete(thread) {
	return thread.page.num === 1 && thread.lastPageReached && thread.replies.length >= thread.totalReported;
}
async function getBilibiliCommentReplies(rawInput, dependencies = {}) {
	const input = GetCommentRepliesInputSchema.parse(rawInput);
	const client = dependencies.client ?? new BilibiliClient();
	const signer = dependencies.signer ?? new WbiSigner({ cookie: dependencies.cookie });
	const requestedAt = /* @__PURE__ */ new Date().toISOString();
	let resolvedInput;
	try {
		resolvedInput = await resolveBilibiliVideoInput(input.video, client);
	} catch (error) {
		const normalized = toBilibiliError(error);
		return GetCommentRepliesOutputSchema.parse({
			success: false,
			outcome: "failed",
			root: input.root,
			acquisition: makeAcquisition4({
				status: "failed",
				source: "bilibili_web_api",
				requestedAt,
				reasonCode: normalized.code,
				message: `\u89E3\u6790\u56DE\u590D\u6240\u9700\u89C6\u9891\u8F93\u5165\u5931\u8D25: ${normalized.message}`,
				metadata: { retryable: normalized.retryable },
			}),
			error: errorToError(normalized),
		});
	}
	const metadataResult = await getBilibiliMetadata(
		{ video: resolvedInput.canonicalUrl, includeTags: false },
		{ client },
	);
	if (!metadataResult.success || !metadataResult.metadata) {
		const metadataError = metadataResult.error;
		return GetCommentRepliesOutputSchema.parse({
			success: false,
			outcome: "failed",
			root: input.root,
			acquisition: makeAcquisition4({
				status: "failed",
				source: "bilibili_web_api",
				requestedAt,
				reasonCode: metadataError?.code ?? "metadata_prerequisite_failed",
				message: `\u83B7\u53D6\u56DE\u590D\u6240\u9700\u89C6\u9891\u4FE1\u606F\u5931\u8D25: ${metadataError?.message ?? "\u672A\u77E5"}`,
				metadata: { retryable: metadataError?.retryable ?? false },
			}),
			error: errorToError(
				metadataError ?? {
					code: "metadata_prerequisite_failed",
					message: "metadata \u7F3A\u5931",
					retryable: false,
				},
			),
		});
	}
	const metadata = metadataResult.metadata;
	const aid = metadata.aid;
	if (!aid) {
		return GetCommentRepliesOutputSchema.parse({
			success: false,
			outcome: "failed",
			root: input.root,
			acquisition: makeAcquisition4({
				status: "failed",
				requestedAt,
				reasonCode: "aid_unavailable",
				message: "\u89C6\u9891\u5143\u4FE1\u606F\u7F3A\u5C11\u56DE\u590D\u63A5\u53E3\u6240\u9700\u7684 aid",
			}),
			error: {
				code: "aid_unavailable",
				message: "\u89C6\u9891\u5143\u4FE1\u606F\u7F3A\u5C11\u56DE\u590D\u63A5\u53E3\u6240\u9700\u7684 aid",
				retryable: false,
			},
		});
	}
	const video = { bvid: metadata.bvid };
	try {
		const raw = await getReplyRepliesPage(
			{ signer, fetchImpl: void 0, cookie: dependencies.cookie },
			{
				aid: Number(aid),
				root: input.root,
				pn: input.replyPage ?? 1,
				ps: input.pageSize ?? 20,
			},
		);
		const normalized = normalizeReplyThread(raw, input.root, { aid });
		const complete = isReplyThreadComplete(normalized);
		const acquisition = makeAcquisition4({
			status: "success",
			source: "bilibili_web_api",
			requestedAt,
			// 用 lastPageReached 替代 complete (B 站 cursor.is_end 严格判定)
			message: normalized.lastPageReached
				? "\u56DE\u590D\u6811\u5DF2\u5230\u6700\u540E\u4E00\u9875 (cursor.is_end=true)"
				: "\u56DE\u590D\u6811\u8FD8\u6709\u66F4\u591A\u9875 (cursor.is_end\u2260true), Agent \u9700\u7D2F\u79EF\u591A\u9875\u5224\u65AD Traversal Coverage",
			itemCount: normalized.replies.length,
			metadata: {
				aid: Number(aid),
				root: input.root,
				replyPage: input.replyPage ?? 1,
				pageSize: input.pageSize ?? 20,
				totalReported: normalized.totalReported,
				lastPageReached: normalized.lastPageReached,
				hasMore: normalized.hasMore,
			},
		});
		return GetCommentRepliesOutputSchema.parse({
			success: true,
			outcome: "success",
			video,
			root: input.root,
			replies: normalized.replies,
			page: normalized.page,
			totalReported: normalized.totalReported,
			lastPageReached: normalized.lastPageReached,
			hasMore: normalized.hasMore,
			// 兼容老 fixture / 旧 Agent (deprecated, 后续 V1+ 移除)
			complete,
			...(normalized.nextPage !== void 0 ? { nextReplyPage: normalized.nextPage } : {}),
			acquisition,
		});
	} catch (error) {
		const normalized = toBilibiliError(error);
		return GetCommentRepliesOutputSchema.parse({
			success: false,
			outcome: "failed",
			video,
			root: input.root,
			acquisition: makeAcquisition4({
				status: "failed",
				source: "bilibili_web_api",
				requestedAt,
				reasonCode: normalized.code,
				message: `\u56DE\u590D\u6811\u62C9\u53D6\u5931\u8D25: ${normalized.message}`,
				metadata: {
					aid: Number(aid),
					root: input.root,
					replyPage: input.replyPage ?? 1,
					retryable: normalized.retryable,
					httpStatus: normalized.httpStatus,
					apiCode: normalized.apiCode,
				},
			}),
			error: errorToError(normalized),
		});
	}
}
function errorToError(e) {
	return {
		code: e.code,
		message: e.message,
		retryable: e.retryable,
		apiCode: e.apiCode,
	};
}
function makeAcquisition4(options) {
	return AcquisitionRecordSchema.parse({
		// replies Tool 跟根评论 comments Tool 区别: 这里返回子回复, 用 replies 标识
		dataKind: "replies",
		status: options.status,
		source: options.source ?? "bilibili_web_api",
		requestedAt: options.requestedAt,
		completedAt: /* @__PURE__ */ new Date().toISOString(),
		reasonCode: options.reasonCode,
		message: options.message,
		itemCount: options.itemCount,
		warnings: options.warnings ?? [],
		metadata: options.metadata,
	});
}

// scripts/visual/get.ts
import { mkdir as mkdir2 } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { dirname, join as join3 } from "node:path";
import { Readable } from "node:stream";

// scripts/bilibili/playurl.ts
var SegmentBaseSchema = external_exports.object({
	Initialization: external_exports.string().optional(),
	initialization: external_exports.string().optional(),
	indexRange: external_exports.string().optional(),
	index_range: external_exports.string().optional(),
});
var PlayUrlDashSchema = external_exports.object({
	code: external_exports.number(),
	message: external_exports.string().default(""),
	ttl: external_exports.number().optional(),
	data: external_exports.object({
		from: external_exports.string().optional(),
		result: external_exports.string().optional(),
		message: external_exports.string().optional(),
		quality: external_exports.number(),
		format: external_exports.string().optional(),
		timelength: external_exports.number().optional(),
		accept_format: external_exports.string().optional(),
		accept_description: external_exports.array(external_exports.string()).optional(),
		accept_quality: external_exports.array(external_exports.number()).optional(),
		video_codecid: external_exports.number().optional(),
		seek_param: external_exports.string().optional(),
		seek_type: external_exports.string().optional(),
		dash: external_exports
			.object({
				duration: external_exports.number(),
				minBufferTime: external_exports.number().optional(),
				min_period: external_exports.number().optional(),
				video: external_exports.array(
					external_exports
						.object({
							id: external_exports.number(),
							baseUrl: external_exports.string().optional(),
							base_url: external_exports.string().optional(),
							mimeType: external_exports.string().optional(),
							codecs: external_exports.string().optional(),
							width: external_exports.number().optional(),
							height: external_exports.number().optional(),
							frameRate: external_exports.string().optional(),
							sar: external_exports.string().optional(),
							startWithSap: external_exports.number().optional(),
							segment_base: SegmentBaseSchema.optional(),
							SegmentBase: SegmentBaseSchema.optional(),
							codecid: external_exports.number().optional(),
							bandwidth: external_exports.number().optional(),
						})
						.refine((v) => v.baseUrl !== void 0 || v.base_url !== void 0, {
							message: "video \u6D41\u5FC5\u987B\u6709 baseUrl \u6216 base_url",
						}),
				),
				audio: external_exports
					.array(
						external_exports
							.object({
								id: external_exports.number(),
								baseUrl: external_exports.string().optional(),
								base_url: external_exports.string().optional(),
								mimeType: external_exports.string().optional(),
								codecs: external_exports.string().optional(),
								segment_base: SegmentBaseSchema.optional(),
								SegmentBase: SegmentBaseSchema.optional(),
								bandwidth: external_exports.number().optional(),
							})
							.refine((v) => v.baseUrl !== void 0 || v.base_url !== void 0, {
								message: "audio \u6D41\u5FC5\u987B\u6709 baseUrl \u6216 base_url",
							}),
					)
					.default([]),
				dolby: external_exports.unknown().optional(),
				flac: external_exports.unknown().optional(),
			})
			.optional(),
		durl: external_exports
			.array(
				external_exports.object({
					order: external_exports.number().optional(),
					length: external_exports.number().optional(),
					size: external_exports.number().optional(),
					url: external_exports.string(),
					backup_url: external_exports
						.union([external_exports.string(), external_exports.array(external_exports.string())])
						.nullable()
						.optional(),
					ahead: external_exports.string().optional(),
					vhead: external_exports.string().optional(),
				}),
			)
			.optional(),
		play_view_business_info: external_exports.unknown().optional(),
	}),
});
var QualityCode = {
	ultra_fast: 6,
	// 240P 极速 (仅 mp4)
	fluent: 16,
	// 360P 流畅
	standard: 32,
	// 480P 清晰 (匿名 fallback)
	hd: 64,
	// 720P 高清 (WEB 默认, 匿名稳定, M5 默认)
	hd_60: 74,
	// 720P60 高帧率 (登录)
	full_hd: 80,
	// 1080P 高清 (登录, typography/UI 推荐)
	full_hd_high: 112,
	// 1080P+ 高码率 (大会员)
	full_hd_60: 116,
	// 1080P60 高帧率 (大会员)
	four_k: 120,
	// 4K 超高清 (大会员, fourk=1)
	eight_k: 127,
	// 8K 极清 (极少视频)
};
async function resolvePlayUrl(client, options, wbiSigner = new WbiSigner()) {
	const quality = options.quality ?? QualityCode.hd;
	const dash = options.dash ?? true;
	const fourk = options.fourk ?? false;
	const fnver = options.fnver ?? 0;
	const params = {
		avid: options.aid,
		cid: options.cid,
		qn: quality,
		fnval: dash ? 16 : 1,
		fnver,
		fourk: fourk ? 1 : 0,
		platform: "html5",
		high_quality: 1,
	};
	const signedQuery = await wbiSigner.signRequest(client, params);
	const baseUrl = client.baseUrl ?? "https://api.bilibili.com/";
	const url = new URL(`/x/player/wbi/playurl?${signedQuery}`, baseUrl);
	const fetchImpl = options.fetchImpl ?? fetch;
	const userAgent =
		options.userAgent ??
		client.userAgent ??
		"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/136 Safari/537.36";
	let response;
	try {
		response = await fetchImpl(url, {
			headers: {
				"User-Agent": userAgent,
				...(options.cookie ? { cookie: options.cookie } : {}),
			},
		});
	} catch (e) {
		throw new BilibiliError({
			code: "playurl_http_error",
			message: `playurl \u8BF7\u6C42\u7F51\u7EDC\u9519\u8BEF: ${e.message}`,
			retryable: true,
			cause: e,
		});
	}
	if (!response.ok) {
		throw new BilibiliError({
			code: "playurl_http_error",
			message: `playurl HTTP ${response.status}`,
			httpStatus: response.status,
			retryable: response.status >= 500 || response.status === 429,
		});
	}
	let raw;
	try {
		raw = await response.json();
	} catch (e) {
		throw new BilibiliError({
			code: "playurl_parse_error",
			message: `playurl \u8FD4 JSON \u89E3\u6790\u5931\u8D25: ${e.message}`,
			cause: e,
		});
	}
	const parsed = PlayUrlDashSchema.safeParse(raw);
	if (!parsed.success) {
		throw new BilibiliError({
			code: "playurl_invalid_data",
			message: "playurl \u8FD4 JSON \u8DDF schema \u4E0D\u5339\u914D",
			cause: parsed.error,
		});
	}
	const env = parsed.data;
	if (env.code !== 0) {
		throw new BilibiliError({
			code: "playurl_api_error",
			message: env.message || `playurl \u8FD4 code=${env.code}`,
			apiCode: env.code,
			retryable: env.code === -412 || env.code === -509,
		});
	}
	const dashData = env.data.dash;
	const durlData = env.data.durl;
	if (!dashData && (!durlData || durlData.length === 0)) {
		throw new BilibiliError({
			code: "playurl_no_video_stream",
			message: "playurl \u65E2\u6CA1\u6709 DASH \u4E5F\u6CA1\u6709 durl \u6D41",
		});
	}
	let videoBaseUrl;
	let videoInit;
	let videoMimeType;
	let videoCodecs;
	let videoWidth;
	let videoHeight;
	let videoBandwidth;
	let videoSegmentIndexRange;
	let durlUrls;
	if (dashData && dashData.video.length > 0) {
		const video = dashData.video.find((v) => v.id === env.data.quality) ?? dashData.video[0];
		if (!video) {
			throw new BilibiliError({
				code: "playurl_no_video_stream",
				message: "playurl DASH video \u5217\u8868\u4E3A\u7A7A",
			});
		}
		videoBaseUrl = video.baseUrl ?? video.base_url ?? "";
		const videoSegmentBase = video.SegmentBase ?? video.segment_base;
		videoInit = videoSegmentBase?.Initialization ?? videoSegmentBase?.initialization ?? "";
		videoMimeType = video.mimeType ?? "video/mp4";
		videoCodecs = video.codecs ?? "avc1.64001F";
		videoWidth = video.width;
		videoHeight = video.height;
		videoBandwidth = video.bandwidth;
		videoSegmentIndexRange = videoSegmentBase?.indexRange ?? videoSegmentBase?.index_range;
	} else {
		if (!durlData || durlData.length === 0 || !durlData[0]) {
			throw new BilibiliError({
				code: "playurl_no_video_stream",
				message: "playurl durl \u4E5F\u7A7A",
			});
		}
		const firstDurl = durlData[0];
		videoBaseUrl = firstDurl.url;
		videoInit = "";
		videoMimeType = "video/mp4";
		videoCodecs = "avc1.64001F";
		durlUrls = durlData.map((d) => d.url);
	}
	if (!videoBaseUrl) {
		throw new BilibiliError({
			code: "playurl_no_video_stream",
			message: "playurl \u89C6\u9891\u6D41\u7F3A baseUrl",
		});
	}
	const audio = dashData?.audio[0];
	const audioBaseUrl = audio?.baseUrl ?? audio?.base_url;
	const audioSegmentBase = audio?.SegmentBase ?? audio?.segment_base;
	const audioInit = audioSegmentBase?.Initialization ?? audioSegmentBase?.initialization;
	return {
		quality: env.data.quality,
		durationSeconds: dashData?.duration ?? 0,
		videoBaseUrl,
		videoInit,
		videoMimeType,
		videoCodecs,
		videoWidth,
		videoHeight,
		videoBandwidth,
		videoSegmentIndexRange,
		audioBaseUrl,
		audioInit,
		audioMimeType: audio?.mimeType,
		audioCodecs: audio?.codecs,
		audioBandwidth: audio?.bandwidth,
		acceptQuality: env.data.accept_quality ?? [env.data.quality],
		durlUrls,
	};
}

// scripts/visual/model.ts
var FrameExtractionModeSchema = external_exports.enum([
	"timestamp",
	// 精确时间点
	"interval",
	// 固定时间间隔采样
	"scene",
	// 视觉变化候选 (scene-change score)
]);
var CoverageSchema = external_exports.object({
	/** 帧覆盖起点 (秒). */
	startSeconds: MediaTimeSecondsSchema,
	/** 帧覆盖终点 (秒). */
	endSeconds: MediaTimeSecondsSchema,
	/** 目标视频总时长 (秒). */
	targetDurationSeconds: MediaTimeSecondsSchema,
	/** 帧数 (实际抽到的, = frames.length). */
	frameCount: external_exports.number().int().nonnegative(),
	/** 计划帧数 (interval/scene 才有, timestamp 没计划概念). */
	plannedFrameCount: external_exports.number().int().nonnegative().optional(),
	/** 请求帧数 (= min(planned, maxFrames)). */
	requestedFrameCount: external_exports.number().int().nonnegative().optional(),
	/** 实际抽到帧数. 通常 = frameCount, 但当某些帧失败时可能更少. */
	extractedFrameCount: external_exports.number().int().nonnegative().optional(),
	/** 是否被 maxFrames 截断. */
	truncated: external_exports.boolean().optional(),
	/** 请求的采样计划是否完整执行. */
	complete: external_exports.boolean(),
	/** downloaded media 实际时长 / expectedDurationSeconds.
	 * DASH 拼装不全时 < 1.0, Agent 一眼看出"视觉证据只覆盖前 X%". */
	mediaDurationShortageRatio: external_exports.number().positive().optional(),
	/** metadata 报告的目标 page 时长, reference target. */
	expectedDurationSeconds: MediaTimeSecondsSchema.optional(),
});
var VisualChangeSchema = external_exports.object({
	/** 视频内时间点 (秒). */
	timestampSeconds: MediaTimeSecondsSchema,
});
var FrameSetSchema = external_exports.object({
	/** 视频标识. */
	video: external_exports.object({
		bvid: external_exports.string().min(1),
		cid: external_exports.string().min(1),
	}),
	/** 抽帧模式. */
	mode: FrameExtractionModeSchema,
	/** 帧列表 (按 timestampSeconds 升序). */
	frames: external_exports.array(FrameSchema),
	/** 帧覆盖范围. */
	coverage: CoverageSchema,
	/** 完整视觉变化时间轴 (scene mode 才有). */
	visualChanges: external_exports.array(VisualChangeSchema).optional(),
	/** 视觉变化时间轴总候选数 (scene-detector 真实检测到, 加).
	 * 跟 visualChanges.length 配合: 相等 = 未截断, 不等 = 截断到 memoryCap. */
	visualChangesTotal: external_exports.number().int().nonnegative().optional(),
	/** 视觉变化时间轴是否被 maxCandidates 内存保护截断 (加). */
	visualChangesTruncated: external_exports.boolean().optional(),
	/** 单类数据采集状态 (复用 models/acquisition). */
	acquisition: AcquisitionRecordSchema,
	/** 警告信息 (例如 scene mode 但 ffmpeg 不可用, mode=timestamp 但指定时间点超过视频时长). */
	warnings: external_exports.array(external_exports.string()).default([]),
	/** 补充信息. */
	metadata: ExtraMetadataSchema.optional(),
});
var MAX_INPUT_FRAMES = 100;
var DEFAULT_SCENE_THRESHOLD = 0.4;
var DEFAULT_MAX_FRAMES = 50;
var GetFramesInputSchema = external_exports
	.object({
		/** 视频 URL / BV号 / av号. */
		video: external_exports.string().min(1),
		/** 可选分P cid. */
		cid: external_exports.string().min(1).optional(),
		/** 可选分P 编号 (1 开始). */
		page: external_exports.number().int().positive().optional(),
		/** 抽帧模式. */
		mode: FrameExtractionModeSchema,
		/** mode=timestamp: 精确时间点列表 (秒). 上限 100, Agent 错误大数会被截断. */
		timestamps: external_exports.array(external_exports.number().nonnegative()).max(MAX_INPUT_FRAMES).optional(),
		/** mode=interval: 采样间隔 (秒). */
		intervalSeconds: external_exports.number().positive().optional(),
		/** mode=interval / scene: 最大帧数. 默认 50, 上限 100. */
		maxFrames: external_exports.number().int().positive().max(MAX_INPUT_FRAMES).default(DEFAULT_MAX_FRAMES),
		/** mode=scene: ffmpeg scene-change score 阈值 (0-1, 默认 0.4). */
		sceneThreshold: external_exports.number().min(0).max(1).default(DEFAULT_SCENE_THRESHOLD),
		/** 分辨率. 默认 720p (qn=64, 匿名稳定). typography/UI/PPT 小字用 1080p (qn=80, 需登录). */
		resolution: external_exports.enum(["720p", "1080p"]).default("720p"),
		/** 下载视频源超时 (毫秒). 默认 120000 (2 分钟). */
		downloadTimeoutMs: external_exports.number().int().positive().max(6e5).optional(),
	})
	.refine(
		(v) => {
			if (v.mode === "timestamp") {
				return v.timestamps !== void 0 && v.timestamps.length > 0;
			}
			if (v.mode === "interval") {
				return v.intervalSeconds !== void 0;
			}
			return true;
		},
		{
			message:
				"mode=timestamp \u9700\u8981 timestamps (\u975E\u7A7A\u6570\u7EC4), mode=interval \u9700\u8981 intervalSeconds",
		},
	);
var GetFramesOutputSchema = external_exports.object({
	success: external_exports.boolean(),
	outcome: external_exports.enum(["success", "selection_required", "failed"]),
	video: external_exports
		.object({
			bvid: external_exports.string().min(1),
			cid: external_exports.string().optional(),
		})
		.optional(),
	frameset: FrameSetSchema.optional(),
	pageChoices: external_exports
		.array(
			external_exports.object({
				page: external_exports.number().int().positive(),
				cid: external_exports.string().min(1),
				title: external_exports.string().optional(),
				durationSeconds: external_exports.number().nonnegative().optional(),
			}),
		)
		.optional(),
	acquisition: AcquisitionRecordSchema.optional(),
	error: external_exports
		.object({
			code: external_exports.string().min(1),
			message: external_exports.string().min(1),
			retryable: external_exports.boolean().default(false),
		})
		.optional(),
	/** 失败原因码 (顶层 alias, 兼容老 fixture + visual-decode 协议). */
	reasonCode: external_exports.string().optional(),
	message: external_exports.string().optional(),
	/** 缺少 ffmpeg 时返回；Tool 本身不会安装。 */
	setupHint: SetupHintSchema.optional(),
});
var FramesReasonCode = {
	metadata_prerequisite_failed: "metadata_prerequisite_failed",
	// metadata Tool 失败
	conflicting_page_selection: "conflicting_page_selection",
	// cid / page / URL p 互冲
	unknown_page: "unknown_page",
	// 指定 page 越界
	unknown_cid: "unknown_cid",
	// 指定 cid 不在分P 列表
	cid_unavailable: "cid_unavailable",
	// 视频无 cid
	aid_unavailable: "aid_unavailable",
	// 视频无 aid
	playurl_prerequisite_failed: "playurl_prerequisite_failed",
	// playurl 失败
	ffmpeg_unavailable: "ffmpeg_unavailable",
	// ffmpeg 不在 PATH
	scene_detection_failed: "scene_detection_failed",
	// ffmpeg scene 检测失败
	frame_extraction_failed: "frame_extraction_failed",
	// ffmpeg 提帧失败
	unexpected_error: "unexpected_error",
	// 未捕获
};

// scripts/visual/frame-extractor.ts
import { spawn as spawn2 } from "node:child_process";
import { mkdir, rm, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import path3 from "node:path";
import { pathToFileURL } from "node:url";
init_paths();
function makeVideoKey(args) {
	const h = createHash("sha1")
		.update(`${args.bvid}-${args.cid}-${args.quality}-${args.resolution}`)
		.digest("hex")
		.slice(0, 12);
	return `${args.bvid}-${args.cid}-${h}`;
}
var TEMP_FILE_TTL_MS = 7 * 24 * 60 * 60 * 1e3;
var FrameExtractionError = class extends Error {
	constructor(message, stderr, exitCode) {
		super(message);
		this.stderr = stderr;
		this.exitCode = exitCode;
		this.name = "FrameExtractionError";
	}
	stderr;
	exitCode;
};
var FFmpegUnavailableError = class extends Error {
	constructor(message) {
		super(message);
		this.name = "FFmpegUnavailableError";
	}
};
async function extractTimestamps(input) {
	const { sourcePath, videoKey, timestamps, options } = input;
	const framesDir = await ensureFramesDir(videoKey, options?.tempDir);
	const ffmpegPath = options?.ffmpegPath ?? "ffmpeg";
	const qv = options?.jpgQuality ?? 2;
	const frames = [];
	for (const t of timestamps) {
		const fileName = makeFrameFileName(t, "timestamp");
		const filePath = path3.join(framesDir, fileName);
		const args = [
			"-y",
			// 覆盖
			"-ss",
			t.toString(),
			"-i",
			sourcePath,
			"-frames:v",
			"1",
			// 提 1 帧
			"-q:v",
			qv.toString(),
			filePath,
		];
		const { stderr, exitCode } = await runFfmpeg(ffmpegPath, args);
		if (exitCode !== 0) {
			throw new FrameExtractionError(
				`ffmpeg \u63D0\u5E27\u5931\u8D25 (t=${t}s): ${stderr.slice(0, 300)}`,
				stderr,
				exitCode,
			);
		}
		const size = await stat(filePath)
			.then((s) => s.size)
			.catch(() => 0);
		const frame = FrameSchema.parse({
			id: makeFrameId(videoKey, t),
			cid: videoKey.split("-")[1] ?? "",
			// 简略提取
			timestampSeconds: t,
			uri: toAbsoluteFileUri(filePath),
			reason: FrameReasonSchema.enum.timestamp,
			reasonDetail: `mode=timestamp, \u663E\u5F0F\u6307\u5B9A\u65F6\u95F4\u70B9 ${t}s`,
			// width / height 暂不查 ffprobe, 留给 Tool 入口补充
			metadata: { size, filePath },
		});
		frames.push(frame);
	}
	return frames;
}
async function extractInterval(input) {
	const { sourcePath, videoKey, intervalSeconds, maxFrames, options } = input;
	const framesDir = await ensureFramesDir(videoKey, options?.tempDir);
	const ffmpegPath = options?.ffmpegPath ?? "ffmpeg";
	const qv = options?.jpgQuality ?? 2;
	const cap = maxFrames ?? 50;
	const pattern = path3.join(framesDir, "frame_%04d.jpg");
	const args = [
		"-y",
		"-i",
		sourcePath,
		"-vf",
		`fps=1/${intervalSeconds}`,
		"-frames:v",
		cap.toString(),
		"-q:v",
		qv.toString(),
		pattern,
	];
	const { stderr, exitCode } = await runFfmpeg(ffmpegPath, args);
	if (exitCode !== 0) {
		throw new FrameExtractionError(
			`ffmpeg interval \u62BD\u5E27\u5931\u8D25: ${stderr.slice(0, 300)}`,
			stderr,
			exitCode,
		);
	}
	const frames = [];
	for (let i = 1; i <= cap; i++) {
		const fileName = `frame_${i.toString().padStart(4, "0")}.jpg`;
		const filePath = path3.join(framesDir, fileName);
		try {
			await stat(filePath);
		} catch {
			break;
		}
		const t = (i - 1) * intervalSeconds;
		const frame = FrameSchema.parse({
			id: makeFrameId(videoKey, t),
			cid: videoKey.split("-")[1] ?? "",
			timestampSeconds: t,
			uri: toAbsoluteFileUri(filePath),
			reason: FrameReasonSchema.enum.interval,
			reasonDetail: `mode=interval, \u6BCF ${intervalSeconds}s \u4E00\u5E27`,
			metadata: { filePath },
		});
		frames.push(frame);
	}
	return frames;
}
async function extractScene(input) {
	const { sourcePath, videoKey, maxFrames, sceneTimestamps, options } = input;
	const cap = maxFrames ?? 50;
	const filtered = sceneTimestamps.length <= cap ? sceneTimestamps.slice() : selectUniformByIndex(sceneTimestamps, cap);
	if (filtered.length === 0) {
		return [];
	}
	const baseOptions = options ?? {};
	const baseFramesDir = baseOptions.tempDir
		? path3.join(baseOptions.tempDir, videoKey, "frames")
		: path3.join(cachePaths.frames(), videoKey, "frames");
	await mkdir(baseFramesDir, { recursive: true });
	const ffmpegPath = baseOptions.ffmpegPath ?? "ffmpeg";
	const qv = baseOptions.jpgQuality ?? 2;
	const frames = [];
	for (let i = 0; i < filtered.length; i++) {
		const item = filtered[i];
		if (!item) continue;
		const t = item.timestampSeconds;
		const fileName = makeFrameFileName(t, "scene");
		const filePath = path3.join(baseFramesDir, fileName);
		const args = ["-y", "-ss", t.toString(), "-i", sourcePath, "-frames:v", "1", "-q:v", qv.toString(), filePath];
		const { stderr, exitCode } = await runFfmpeg(ffmpegPath, args);
		if (exitCode !== 0) {
			throw new FrameExtractionError(
				`ffmpeg \u63D0 scene \u5E27\u5931\u8D25 (t=${t}s): ${stderr.slice(0, 300)}`,
				stderr,
				exitCode,
			);
		}
		const frame = FrameSchema.parse({
			id: makeFrameId(videoKey, t),
			cid: videoKey.split("-")[1] ?? "",
			timestampSeconds: t,
			uri: toAbsoluteFileUri(filePath),
			reason: FrameReasonSchema.enum.scene_change,
			reasonDetail: `mode=scene, \u901A\u8FC7 threshold \u8FC7\u6EE4\u540E\u4FDD\u7559\u7684\u89C6\u89C9\u53D8\u5316\u5019\u9009`,
			metadata: { filePath },
		});
		frames.push(frame);
	}
	return frames;
}
async function cleanupVideoTemp(videoKey, tempDir = cachePaths.frames()) {
	const dir = path3.join(tempDir, videoKey);
	try {
		await rm(dir, { recursive: true, force: true });
	} catch {}
}
async function cleanupExpiredTemp(tempDir = cachePaths.frames(), ttlMs = TEMP_FILE_TTL_MS) {
	const root = tempDir;
	let entries;
	try {
		entries = await (
			await import("node:fs/promises")
		).readdir(root, {
			withFileTypes: true,
		});
	} catch {
		return { cleaned: 0 };
	}
	const now = Date.now();
	let cleaned = 0;
	for (const entry of entries) {
		if (!entry.isDirectory()) continue;
		const dirPath = path3.join(root, entry.name);
		try {
			const stats = await stat(dirPath);
			if (now - stats.mtimeMs > ttlMs) {
				await rm(dirPath, { recursive: true, force: true });
				cleaned += 1;
			}
		} catch {}
	}
	return { cleaned };
}
function timeToMillisString(t) {
	const ms = Math.round(t * 1e3);
	return ms.toString().padStart(7, "0");
}
function makeFrameFileName(t, mode) {
	return `f-${mode}-${timeToMillisString(t)}.jpg`;
}
function makeFrameId(videoKey, t) {
	return `F-${videoKey}-${timeToMillisString(t)}`;
}
function toAbsoluteFileUri(filePath) {
	const absolute = path3.isAbsolute(filePath) ? filePath : path3.resolve(filePath);
	return pathToFileURL(absolute).href;
}
async function ensureFramesDir(videoKey, tempDir) {
	const dir = tempDir ? path3.join(tempDir, videoKey, "frames") : path3.join(cachePaths.frames(), videoKey, "frames");
	await mkdir(dir, { recursive: true });
	return dir;
}
function runFfmpeg(ffmpegPath, args) {
	return new Promise((resolve, reject) => {
		const child = spawn2(ffmpegPath, args, {
			stdio: ["ignore", "pipe", "pipe"],
		});
		let stdout = "";
		let stderr = "";
		child.stdout.on("data", (c) => {
			stdout += c.toString("utf-8");
		});
		child.stderr.on("data", (c) => {
			stderr += c.toString("utf-8");
		});
		child.on("error", (e) => {
			if (e.code === "ENOENT") {
				reject(new FFmpegUnavailableError(`ffmpeg \u4E0D\u53EF\u7528: ${ffmpegPath}`));
				return;
			}
			reject(e);
		});
		child.on("close", (code) => {
			resolve({ stdout, stderr, exitCode: code ?? -1 });
		});
	});
}
function selectUniformByIndex(arr, k) {
	const n = arr.length;
	if (k >= n) return arr.slice();
	const result = [];
	for (let i = 0; i < k; i++) {
		const idx = Math.min(n - 1, Math.floor((i + 0.5) * (n / k)));
		const item = arr[idx];
		if (item !== void 0) result.push(item);
	}
	return result;
}

// scripts/visual/scene-detector.ts
import { spawn as spawn3 } from "node:child_process";
var VisualChangeCandidateSchema = external_exports.object({
	/** 视频内时间点 (秒). */
	timestampSeconds: external_exports.number().nonnegative(),
});
var SceneDetectionError = class extends Error {
	constructor(message, stderr, exitCode) {
		super(message);
		this.stderr = stderr;
		this.exitCode = exitCode;
		this.name = "SceneDetectionError";
	}
	stderr;
	exitCode;
};
var SCENE_FILTER_PATTERN = /pts_time:([0-9.]+)/g;
async function detectVisualChanges(sourcePath, options = {}) {
	const ffmpegPath = options.ffmpegPath ?? "ffmpeg";
	const threshold = options.threshold ?? 0.4;
	const memoryCap = options.maxCandidates ?? 5e3;
	const args = ["-i", sourcePath, "-filter:v", `select='gt(scene,${threshold})',showinfo`, "-f", "null", "-"];
	const { stdout, stderr, exitCode } = await runProcess(ffmpegPath, args);
	if (exitCode !== 0) {
		throw new SceneDetectionError(`ffmpeg scene detection \u5931\u8D25: ${stderr.slice(0, 300)}`, stderr, exitCode);
	}
	const all = [];
	const pattern = new RegExp(SCENE_FILTER_PATTERN.source, "g");
	let match;
	while ((match = pattern.exec(stderr)) !== null) {
		const ts = Number.parseFloat(match[1] ?? "0");
		if (!Number.isFinite(ts)) continue;
		all.push({
			timestampSeconds: ts,
			// 不再返回 score: 旧版恒为 1.0 是假证据
		});
	}
	const totalDetected = all.length;
	const truncated = totalDetected > memoryCap;
	const candidates = truncated ? all.slice(0, memoryCap) : all;
	return { candidates, totalDetected, truncated };
}
function runProcess(cmd, args) {
	return new Promise((resolve, reject) => {
		const child = spawn3(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
		let stdout = "";
		let stderr = "";
		child.stdout.on("data", (c) => (stdout += c.toString("utf-8")));
		child.stderr.on("data", (c) => (stderr += c.toString("utf-8")));
		child.on("error", reject);
		child.on("close", (code) => {
			resolve({ stdout, stderr, exitCode: code ?? -1 });
		});
	});
}

// scripts/visual/media-probe.ts
import { spawn as spawn4 } from "node:child_process";
var MediaProbeResultSchema = external_exports.object({
	/** 媒体时长 (秒, 来自 format.duration). */
	durationSeconds: external_exports.number().nonnegative(),
	/** 视频流信息 (有视频流时存在). */
	video: external_exports
		.object({
			/** 编码格式 (例: h264 / hevc). */
			codec: external_exports.string().optional(),
			/** 分辨率. */
			width: external_exports.number().int().positive(),
			height: external_exports.number().int().positive(),
			/** 平均帧率 (浮点). */
			fps: external_exports.number().positive().optional(),
			/** 比特率 (bps). */
			bitrate: external_exports.number().int().nonnegative().optional(),
		})
		.optional(),
	/** 音频流信息 (有音频流时存在). */
	audio: external_exports
		.object({
			codec: external_exports.string().optional(),
			sampleRate: external_exports.number().int().positive().optional(),
			channels: external_exports.number().int().positive().optional(),
		})
		.optional(),
});
var MediaProbeError = class extends Error {
	constructor(message, stderr, exitCode) {
		super(message);
		this.stderr = stderr;
		this.exitCode = exitCode;
		this.name = "MediaProbeError";
	}
	stderr;
	exitCode;
};
async function probeMedia(filePath, ffprobePath = "ffprobe") {
	const args = ["-v", "error", "-show_format", "-show_streams", "-of", "json", filePath];
	const { stdout, stderr, exitCode } = await runProcess2(ffprobePath, args);
	if (exitCode !== 0) {
		throw new MediaProbeError(`ffprobe \u5931\u8D25 exit=${exitCode}: ${stderr.slice(0, 300)}`, stderr, exitCode);
	}
	let parsed;
	try {
		parsed = JSON.parse(stdout);
	} catch (e) {
		throw new MediaProbeError(`ffprobe JSON \u89E3\u6790\u5931\u8D25: ${e.message}`, stderr, exitCode);
	}
	return normalizeProbeResult(parsed);
}
function normalizeProbeResult(raw) {
	const obj = raw;
	const durationSeconds = obj.format?.duration ? Number.parseFloat(obj.format.duration) : 0;
	const videoStream = obj.streams?.find((s) => s.codec_type === "video");
	const audioStream = obj.streams?.find((s) => s.codec_type === "audio");
	const result = { durationSeconds };
	if (videoStream?.width && videoStream?.height) {
		result.video = {
			codec: videoStream.codec_name,
			width: videoStream.width,
			height: videoStream.height,
			fps: parseFrameRate(videoStream.avg_frame_rate),
			bitrate:
				typeof videoStream.bit_rate === "string" ? Number.parseInt(videoStream.bit_rate, 10) : videoStream.bit_rate,
		};
	}
	if (audioStream) {
		result.audio = {
			codec: audioStream.codec_name,
			sampleRate:
				typeof audioStream.sample_rate === "string"
					? Number.parseInt(audioStream.sample_rate, 10)
					: audioStream.sample_rate,
			channels: audioStream.channels,
		};
	}
	return result;
}
function parseFrameRate(raw) {
	if (!raw || raw === "0/0") return void 0;
	const [num, den] = raw.split("/").map(Number);
	if (!num || !den) return void 0;
	return num / den;
}
function runProcess2(cmd, args) {
	return new Promise((resolve, reject) => {
		const child = spawn4(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
		let stdout = "";
		let stderr = "";
		child.stdout.on("data", (chunk) => {
			stdout += chunk.toString("utf-8");
		});
		child.stderr.on("data", (chunk) => {
			stderr += chunk.toString("utf-8");
		});
		child.on("error", reject);
		child.on("close", (code) => {
			resolve({ stdout, stderr, exitCode: code ?? -1 });
		});
	});
}

// scripts/visual/get.ts
init_paths();
function selectPage2(metadata, explicitCid, requestedPage) {
	const pages = metadata.pages;
	if (explicitCid !== void 0) {
		const matched = pages.find((p) => p.cid === explicitCid);
		if (!matched) {
			return {
				kind: "failed",
				error: new BilibiliError({
					code: "unknown_cid",
					message: `cid=${explicitCid} \u4E0D\u5C5E\u4E8E\u5F53\u524D\u89C6\u9891\u7684\u5206P\u5217\u8868`,
				}),
			};
		}
		if (requestedPage !== void 0 && matched.page !== requestedPage) {
			return {
				kind: "failed",
				error: new BilibiliError({
					code: "conflicting_page_selection",
					message: `cid=${explicitCid} \u5BF9\u5E94\u7B2C ${matched.page}P, \u4E0E\u6307\u5B9A\u7684\u7B2C ${requestedPage}P \u4E0D\u4E00\u81F4`,
				}),
			};
		}
		return { kind: "selected", cid: matched.cid };
	}
	if (requestedPage !== void 0) {
		const matched = pages.find((p) => p.page === requestedPage);
		if (!matched) {
			return {
				kind: "failed",
				error: new BilibiliError({
					code: "unknown_page",
					message: `\u7B2C ${requestedPage}P \u4E0D\u5C5E\u4E8E\u5F53\u524D\u89C6\u9891, \u53EF\u9009\u8303\u56F4\u4E3A 1-${pages.length}`,
				}),
			};
		}
		return { kind: "selected", cid: matched.cid };
	}
	if (pages.length === 1 && pages[0]) {
		return { kind: "selected", cid: pages[0].cid };
	}
	if (pages.length > 1) {
		return { kind: "selection_required" };
	}
	return {
		kind: "failed",
		error: new BilibiliError({
			code: "cid_unavailable",
			message: "\u89C6\u9891\u5143\u4FE1\u606F\u6CA1\u6709\u53EF\u7528\u4E8E\u62C9\u53D6\u89C6\u9891\u6D41\u7684 cid",
		}),
	};
}
function pickQuality(stream, resolution) {
	const preferred = resolution === "1080p" ? QualityCode.full_hd : QualityCode.hd;
	const accepted = stream.acceptQuality;
	if (accepted.length === 0) return stream.quality;
	if (accepted.includes(preferred)) return preferred;
	const lower = accepted.filter((q) => q <= preferred).sort((a, b) => b - a);
	if (lower.length > 0 && lower[0] !== void 0) return lower[0];
	return accepted.sort((a, b) => a - b)[0] ?? stream.quality;
}
async function downloadToFileStream(opts) {
	const { url, destPath, fetchImpl, headers, timeoutMs, onProgress } = opts;
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);
	let response;
	try {
		response = await fetchImpl(url, {
			headers,
			signal: controller.signal,
		});
	} catch (e) {
		clearTimeout(timer);
		if (e.name === "AbortError") {
			throw new BilibiliError({
				code: "playurl_http_error",
				message: `\u4E0B\u8F7D\u89C6\u9891\u6E90\u8D85\u65F6 (${timeoutMs}ms)`,
				retryable: true,
			});
		}
		throw new BilibiliError({
			code: "playurl_http_error",
			message: `\u4E0B\u8F7D\u89C6\u9891\u6E90\u7F51\u7EDC\u9519\u8BEF: ${e.message}`,
			retryable: true,
			cause: e,
		});
	}
	if (!response.ok) {
		clearTimeout(timer);
		throw new BilibiliError({
			code: "playurl_http_error",
			message: `\u4E0B\u8F7D\u89C6\u9891\u6E90 HTTP ${response.status}`,
			httpStatus: response.status,
			retryable: response.status >= 500 || response.status === 429,
		});
	}
	if (!response.body) {
		clearTimeout(timer);
		throw new BilibiliError({
			code: "playurl_http_error",
			message: "\u4E0B\u8F7D\u89C6\u9891\u6E90\u54CD\u5E94\u6CA1\u6709 body",
			retryable: true,
		});
	}
	await mkdir2(dirname(destPath), { recursive: true });
	const file = createWriteStream(destPath);
	let totalBytes = 0;
	try {
		const nodeStream = Readable.fromWeb(response.body);
		for await (const chunk of nodeStream) {
			const buf = chunk;
			totalBytes += buf.byteLength;
			if (!file.write(buf)) {
				await new Promise((resolve) => file.once("drain", resolve));
			}
			onProgress?.(totalBytes);
			if (controller.signal.aborted) {
				file.destroy();
				throw new BilibiliError({
					code: "playurl_http_error",
					message: `\u4E0B\u8F7D\u89C6\u9891\u6E90\u8D85\u65F6 (${timeoutMs}ms)`,
					retryable: true,
				});
			}
		}
		await new Promise((resolve, reject) => {
			file.end((err) => (err ? reject(err) : resolve()));
		});
	} finally {
		clearTimeout(timer);
	}
	return { size: totalBytes };
}
async function getBilibiliFrames(rawInput, dependencies = {}) {
	const input = GetFramesInputSchema.parse(rawInput);
	const client = dependencies.client ?? new BilibiliClient();
	const signer = dependencies.signer ?? new WbiSigner({ cookie: dependencies.cookie });
	const fetchImpl = dependencies.fetchImpl ?? client.fetchImpl ?? fetch;
	const userAgent =
		client.userAgent ?? "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/136 Safari/537.36";
	const tempDir = dependencies.tempDir ?? cachePaths.frames();
	const downloadTimeoutMs = dependencies.downloadTimeoutMs ?? input.downloadTimeoutMs ?? 12e4;
	const requestedAt = /* @__PURE__ */ new Date().toISOString();
	if (!dependencies.skipTempCleanup) {
		try {
			await cleanupExpiredTemp(tempDir, TEMP_FILE_TTL_MS);
		} catch {}
	}
	let resolvedInput;
	try {
		resolvedInput = await resolveBilibiliVideoInput(input.video, client);
	} catch (error) {
		return fail({
			videoUrl: input.video,
			requestedAt,
			reasonCode: toBilibiliError(error).code,
			message: `\u89E3\u6790\u89C6\u9891\u8F93\u5165\u5931\u8D25: ${toBilibiliError(error).message}`,
			retryable: toBilibiliError(error).retryable,
		});
	}
	if (input.page !== void 0 && resolvedInput.requestedPage !== void 0 && input.page !== resolvedInput.requestedPage) {
		return fail({
			videoUrl: resolvedInput.canonicalUrl,
			requestedAt,
			reasonCode: FramesReasonCode.conflicting_page_selection,
			message: `\u547D\u4EE4\u6307\u5B9A\u7B2C ${input.page}P, \u4F46\u89C6\u9891 URL \u6307\u5B9A\u7B2C ${resolvedInput.requestedPage}P`,
		});
	}
	const requestedPage = input.page ?? resolvedInput.requestedPage;
	const metadataResult = await getBilibiliMetadata(
		{ video: resolvedInput.canonicalUrl, includeTags: false },
		{ client },
	);
	if (!metadataResult.success || !metadataResult.metadata || !metadataResult.video) {
		const metadataError = metadataResult.error;
		const message = metadataError
			? `\u83B7\u53D6\u5E27\u6240\u9700\u89C6\u9891\u4FE1\u606F\u5931\u8D25: ${metadataError.message}`
			: "\u83B7\u53D6\u5E27\u6240\u9700\u89C6\u9891\u4FE1\u606F\u5931\u8D25";
		return fail({
			videoUrl: resolvedInput.canonicalUrl,
			requestedAt,
			reasonCode: metadataError?.code ?? FramesReasonCode.metadata_prerequisite_failed,
			message,
			retryable: metadataError?.retryable ?? false,
		});
	}
	const metadata = VideoMetadataSchema.parse(metadataResult.metadata);
	const aid = metadata.aid;
	if (!aid) {
		return fail({
			videoUrl: resolvedInput.canonicalUrl,
			bvid: metadata.bvid,
			requestedAt,
			reasonCode: FramesReasonCode.aid_unavailable,
			message: "\u89C6\u9891\u5143\u4FE1\u606F\u7F3A\u5C11\u89C6\u9891\u6D41\u63A5\u53E3\u6240\u9700\u7684 aid",
		});
	}
	const pageChoice = selectPage2(metadata, input.cid, requestedPage);
	if (pageChoice.kind === "selection_required") {
		return GetFramesOutputSchema.parse({
			success: false,
			outcome: "selection_required",
			video: VideoRefSchema.parse({ bvid: metadata.bvid }),
			pageChoices: metadata.pages.map((p) =>
				VideoPageSchema.pick({
					page: true,
					cid: true,
					title: true,
					durationSeconds: true,
				}).parse(p),
			),
			acquisition: makeAcquisition5({
				status: "not_requested",
				source: "bilibili_player_api",
				requestedAt,
				// selection_required 不是失败, 但抽帧还没发起, Agent 拿 status 决定是否提供 pageChoices
				message: "\u591AP\u89C6\u9891\u5C1A\u672A\u9009\u62E9\u76EE\u6807\u5206P, \u62BD\u5E27\u672A\u53D1\u8D77",
				metadata: { bvid: metadata.bvid, phase: "page_selection" },
			}),
		});
	}
	if (pageChoice.kind === "failed") {
		return fail({
			videoUrl: resolvedInput.canonicalUrl,
			bvid: metadata.bvid,
			requestedAt,
			reasonCode: pageChoice.error.code,
			message: pageChoice.error.message,
			retryable: pageChoice.error.retryable,
		});
	}
	const cid = pageChoice.cid;
	const requestedQuality = input.resolution === "1080p" ? QualityCode.full_hd : QualityCode.hd;
	let stream;
	try {
		stream = await resolvePlayUrl(
			client,
			{
				aid: Number(aid),
				cid: Number(cid),
				quality: requestedQuality,
				dash: true,
				fetchImpl,
				cookie: dependencies.cookie,
			},
			signer,
		);
	} catch (error) {
		const normalized = toBilibiliError(error);
		return fail({
			videoUrl: resolvedInput.canonicalUrl,
			bvid: metadata.bvid,
			cid,
			requestedAt,
			reasonCode: FramesReasonCode.playurl_prerequisite_failed,
			message: `playurl \u5931\u8D25: ${normalized.message}`,
			retryable: normalized.retryable,
		});
	}
	const finalQuality = pickQuality(stream, input.resolution);
	if (finalQuality !== stream.quality) {
		try {
			stream = await resolvePlayUrl(
				client,
				{
					aid: Number(aid),
					cid: Number(cid),
					quality: finalQuality,
					dash: true,
					fetchImpl,
					cookie: dependencies.cookie,
				},
				signer,
			);
		} catch (error) {
			const normalized = toBilibiliError(error);
			return fail({
				videoUrl: resolvedInput.canonicalUrl,
				bvid: metadata.bvid,
				cid,
				requestedAt,
				reasonCode: FramesReasonCode.playurl_prerequisite_failed,
				message: `playurl \u4E8C\u6B21\u91CD\u8BD5\u5931\u8D25 (quality=${finalQuality}): ${normalized.message}`,
				retryable: normalized.retryable,
			});
		}
	}
	const qualityWarning =
		stream.quality < requestedQuality
			? `\u8BF7\u6C42 ${input.resolution}\uFF08\u6E05\u6670\u5EA6\u4EE3\u7801 ${requestedQuality}\uFF09\uFF0C\u4F46\u5E73\u53F0\u5B9E\u9645\u8FD4\u56DE\u4EE3\u7801 ${stream.quality}\uFF1B\u89C6\u89C9\u8BC1\u636E\u5DF2\u964D\u7EA7`
			: void 0;
	const downloadHeaders = {
		"User-Agent": userAgent,
		Referer: "https://www.bilibili.com",
		...(dependencies.cookie ? { cookie: dependencies.cookie } : {}),
	};
	const videoKey = makeVideoKey({
		bvid: metadata.bvid,
		cid,
		quality: stream.quality,
		resolution: input.resolution,
	});
	const sourcePath = join3(tempDir, videoKey, "source.mp4");
	let downloaded;
	try {
		downloaded = await downloadVideoSource({
			stream,
			sourcePath,
			fetchImpl,
			headers: downloadHeaders,
			timeoutMs: downloadTimeoutMs,
		});
	} catch (error) {
		const normalized = toBilibiliError(error);
		return fail({
			videoUrl: resolvedInput.canonicalUrl,
			bvid: metadata.bvid,
			cid,
			requestedAt,
			reasonCode: FramesReasonCode.playurl_prerequisite_failed,
			message: `\u4E0B\u8F7D\u89C6\u9891\u6E90\u5931\u8D25: ${normalized.message}`,
			retryable: normalized.retryable,
			videoKey,
		});
	}
	let targetDurationSeconds;
	try {
		const probe = await probeMedia(downloaded.sourcePath, dependencies.ffprobePath);
		targetDurationSeconds = probe.durationSeconds;
	} catch (error) {
		await cleanupVideoTemp(videoKey, tempDir);
		return fail({
			videoUrl: resolvedInput.canonicalUrl,
			bvid: metadata.bvid,
			cid,
			requestedAt,
			reasonCode: FramesReasonCode.frame_extraction_failed,
			message: `ffprobe \u62FF\u65F6\u957F\u5931\u8D25: ${error.message}`,
			videoKey,
		});
	}
	let mediaDurationShortageRatio;
	let mediaCoverageWarning;
	const selectedPage = metadata.pages.find((p) => p.cid === cid);
	const expectedDurationSeconds = selectedPage?.durationSeconds;
	if (downloaded.kind === "dash" && expectedDurationSeconds !== void 0 && expectedDurationSeconds > 0) {
		mediaDurationShortageRatio = targetDurationSeconds / expectedDurationSeconds;
		if (mediaDurationShortageRatio < 0.95) {
			mediaCoverageWarning = `DASH \u5A92\u4F53\u65F6\u957F ${targetDurationSeconds.toFixed(1)} \u79D2\uFF0C\u4F4E\u4E8E\u89C6\u9891\u5206P\u65F6\u957F ${expectedDurationSeconds.toFixed(1)} \u79D2\uFF08\u5B9E\u9645\u8986\u76D6\u7EA6 ${(mediaDurationShortageRatio * 100).toFixed(1)}%\uFF09\u3002\u89C6\u89C9\u8BC1\u636E\u53EF\u80FD\u53EA\u8986\u76D6\u524D ${(mediaDurationShortageRatio * 100).toFixed(0)}%\uFF0C\u4E0D\u80FD\u636E\u6B64\u5F62\u6210\u5168\u7247\u7ED3\u8BBA`;
		}
	}
	const plan = computePlan(input, targetDurationSeconds);
	const extractorOptions = {
		ffmpegPath: dependencies.ffmpegPath,
		tempDir,
		jpgQuality: 2,
	};
	let frames;
	let visualChanges;
	let visualChangesTotal;
	let visualChangesTruncated;
	try {
		const result = await runExtraction({
			mode: input.mode,
			sourcePath: downloaded.sourcePath,
			videoKey,
			input,
			plan,
			options: extractorOptions,
		});
		frames = result.frames;
		visualChanges = result.visualChanges;
		visualChangesTotal = result.visualChangesTotal;
		visualChangesTruncated = result.visualChangesTruncated;
	} catch (error) {
		await cleanupVideoTemp(videoKey, tempDir);
		if (error instanceof FFmpegUnavailableError) {
			return fail({
				videoUrl: resolvedInput.canonicalUrl,
				bvid: metadata.bvid,
				cid,
				requestedAt,
				reasonCode: FramesReasonCode.ffmpeg_unavailable,
				message: error.message,
				videoKey,
			});
		}
		if (error instanceof SceneDetectionError) {
			return fail({
				videoUrl: resolvedInput.canonicalUrl,
				bvid: metadata.bvid,
				cid,
				requestedAt,
				reasonCode: FramesReasonCode.scene_detection_failed,
				message: error.message,
				videoKey,
			});
		}
		if (error instanceof FrameExtractionError) {
			return fail({
				videoUrl: resolvedInput.canonicalUrl,
				bvid: metadata.bvid,
				cid,
				requestedAt,
				reasonCode: FramesReasonCode.frame_extraction_failed,
				message: error.message,
				videoKey,
			});
		}
		return fail({
			videoUrl: resolvedInput.canonicalUrl,
			bvid: metadata.bvid,
			cid,
			requestedAt,
			reasonCode: FramesReasonCode.unexpected_error,
			message: error.message,
			videoKey,
		});
	}
	if (frames.length > 0) {
		try {
			const probe = await probeMedia(downloaded.sourcePath, dependencies.ffprobePath);
			const w = probe.video?.width;
			const h = probe.video?.height;
			if (w && h) {
				for (const f of frames) {
					if (f.width === void 0) f.width = w;
					if (f.height === void 0) f.height = h;
				}
			}
		} catch {}
	}
	const buildResult = buildCoverageAndAcquisition({
		mode: input.mode,
		frames,
		plan,
		targetDurationSeconds,
		visualChanges,
		rawTimestamps: input.timestamps,
		visualChangesTruncated,
		visualChangesTotal,
		sceneThreshold: input.sceneThreshold,
	});
	let { coverage } = buildResult;
	let { warnings } = buildResult;
	let { acquisitionStatus } = buildResult;
	if (qualityWarning) {
		warnings.push(qualityWarning);
		if (acquisitionStatus === "success") acquisitionStatus = "partial";
	}
	if (mediaCoverageWarning) {
		warnings.push(mediaCoverageWarning);
		if (acquisitionStatus === "success") {
			acquisitionStatus = "partial";
		}
		coverage = {
			...coverage,
			complete: false,
			targetDurationSeconds: expectedDurationSeconds ?? coverage.targetDurationSeconds,
			// 把"真实覆盖率"显式写入 coverage, Agent 直接读这个字段判断
			mediaDurationShortageRatio,
			expectedDurationSeconds,
		};
	}
	const frameset = {
		video: { bvid: metadata.bvid, cid },
		mode: input.mode,
		frames,
		coverage,
		visualChanges,
		visualChangesTotal,
		visualChangesTruncated,
		acquisition: makeAcquisition5({
			status: acquisitionStatus,
			source: "bilibili_player_api",
			requestedAt,
			itemCount: frames.length,
			warnings,
			message:
				warnings.length > 0
					? `\u62BD\u5E27\u5B8C\u6210, \u5171 ${frames.length} \u5E27, \u542B ${warnings.length} \u6761\u8B66\u544A`
					: `\u62BD\u5E27\u5B8C\u6210, \u5171 ${frames.length} \u5E27`,
			metadata: {
				bvid: metadata.bvid,
				cid,
				quality: stream.quality,
				requestedQuality,
				resolution: input.resolution,
				kind: downloaded.kind,
				sourceBytes: downloaded.sizeBytes,
				mode: input.mode,
				planRequestedCount: plan.requestedFrameCount,
			},
		}),
		warnings,
		metadata: {
			ffmpeg: dependencies.ffmpegPath ?? "ffmpeg",
			videoKey,
			streamInfo: {
				quality: stream.quality,
				acceptQuality: stream.acceptQuality,
				width: stream.videoWidth,
				height: stream.videoHeight,
				mimeType: stream.videoMimeType,
			},
		},
	};
	return GetFramesOutputSchema.parse({
		success: true,
		outcome: "success",
		video: { bvid: metadata.bvid, cid },
		frameset,
		acquisition: frameset.acquisition,
	});
}
function computePlan(input, targetDurationSeconds) {
	const maxFrames = input.maxFrames ?? 50;
	if (input.mode === "timestamp") {
		const sortedUnique = Array.from(new Set(input.timestamps ?? []))
			.filter((t) => Number.isFinite(t) && t >= 0)
			.sort((a, b) => a - b);
		return {
			plannedFrameCount: sortedUnique.length,
			requestedFrameCount: sortedUnique.length,
			truncated: false,
		};
	}
	if (input.mode === "interval") {
		const interval = input.intervalSeconds;
		const planned = Math.max(1, Math.ceil(targetDurationSeconds / interval));
		const requested = Math.min(planned, maxFrames);
		return {
			plannedFrameCount: planned,
			requestedFrameCount: requested,
			truncated: planned > maxFrames,
		};
	}
	return {
		plannedFrameCount: 0,
		requestedFrameCount: maxFrames,
		truncated: false,
	};
}
async function downloadVideoSource(args) {
	const { stream, sourcePath, fetchImpl, headers, timeoutMs } = args;
	if (stream.durlUrls && stream.durlUrls.length === 1 && stream.durlUrls[0]) {
		const url = stream.durlUrls[0];
		const { size } = await downloadToFileStream({
			url,
			destPath: sourcePath,
			fetchImpl,
			headers,
			timeoutMs,
		});
		return { sourcePath, sizeBytes: size, kind: "durl", actualQuality: stream.quality };
	}
	if (stream.durlUrls && stream.durlUrls.length > 1) {
		throw new BilibiliError({
			code: "playurl_no_video_stream",
			message: `durl \u591A fragment (${stream.durlUrls.length} \u6BB5) \u6682\u4E0D\u652F\u6301\u62FC\u88C5, M5.1a \u4EC5\u652F\u6301\u5355\u6587\u4EF6 durl`,
			retryable: false,
		});
	}
	if ((!stream.durlUrls || stream.durlUrls.length === 0) && stream.videoBaseUrl) {
		const { size } = await downloadToFileStream({
			url: stream.videoBaseUrl,
			destPath: sourcePath,
			fetchImpl,
			headers,
			timeoutMs,
		});
		return { sourcePath, sizeBytes: size, kind: "dash", actualQuality: stream.quality };
	}
	throw new BilibiliError({
		code: "playurl_no_video_stream",
		message: "playurl \u65E2\u6CA1\u6709 durl \u4E5F\u6CA1\u6709 DASH \u89C6\u9891\u6D41",
	});
}
async function runExtraction(args) {
	const { mode, sourcePath, videoKey, input, plan, options } = args;
	if (mode === "timestamp") {
		const sortedUnique = Array.from(new Set(input.timestamps ?? []))
			.filter((t) => Number.isFinite(t) && t >= 0)
			.sort((a, b) => a - b);
		const frames = await extractTimestamps({
			sourcePath,
			videoKey,
			timestamps: sortedUnique,
			options,
		});
		return { frames, visualChanges: void 0 };
	}
	if (mode === "interval") {
		if (input.intervalSeconds === void 0) {
			throw new BilibiliError({
				code: "frame_extraction_failed",
				message: "mode=interval \u5FC5\u987B\u63D0\u4F9B intervalSeconds",
			});
		}
		const frames = await extractInterval({
			sourcePath,
			videoKey,
			intervalSeconds: input.intervalSeconds,
			maxFrames: plan.requestedFrameCount,
			options,
		});
		return { frames, visualChanges: void 0 };
	}
	if (mode === "scene") {
		const sceneResult = await detectVisualChanges(sourcePath, {
			ffmpegPath: options.ffmpegPath,
			threshold: input.sceneThreshold,
		});
		const candidates = sceneResult.candidates;
		const frames = await extractScene({
			sourcePath,
			videoKey,
			maxFrames: plan.requestedFrameCount,
			sceneTimestamps: candidates,
			options,
		});
		const visualChanges = candidates.map((c) => ({
			timestampSeconds: c.timestampSeconds,
		}));
		return {
			frames,
			visualChanges,
			visualChangesTotal: sceneResult.totalDetected,
			visualChangesTruncated: sceneResult.truncated,
		};
	}
	throw new BilibiliError({
		code: "frame_extraction_failed",
		message: `\u672A\u77E5 mode: ${mode}`,
	});
}
function buildCoverageAndAcquisition(args) {
	const { mode, frames, plan, targetDurationSeconds } = args;
	const timestamps = frames.map((f) => f.timestampSeconds);
	const startSeconds = timestamps.length > 0 ? (timestamps[0] ?? 0) : 0;
	const endSeconds = timestamps.length > 0 ? (timestamps[timestamps.length - 1] ?? 0) : 0;
	const warnings = [];
	let complete = true;
	let acquisitionStatus = "success";
	if (mode === "timestamp") {
		const outOfRange = (args.rawTimestamps ?? []).filter((t) => t > targetDurationSeconds);
		if (outOfRange.length > 0) {
			warnings.push(
				`${outOfRange.length} \u4E2A timestamps \u8D85\u8FC7\u89C6\u9891\u65F6\u957F ${targetDurationSeconds}s, \u5DF2\u88AB\u8DF3\u8FC7: ${outOfRange.join(", ")}`,
			);
			complete = false;
			acquisitionStatus = "partial";
		}
	}
	if (mode === "interval") {
		if (plan.truncated) {
			complete = false;
			acquisitionStatus = "partial";
			warnings.push(
				`interval \u8BA1\u5212\u62BD ${plan.plannedFrameCount} \u5E27, maxFrames=${plan.requestedFrameCount} \u622A\u65AD, \u5B9E\u9645\u53EA\u8986\u76D6\u524D ${Math.round(endSeconds)}s / ${targetDurationSeconds}s`,
			);
		} else if (frames.length < plan.plannedFrameCount) {
			complete = false;
			acquisitionStatus = "partial";
			warnings.push(
				`interval \u8BA1\u5212 ${plan.plannedFrameCount} \u5E27, \u5B9E\u9645\u62BD\u5230 ${frames.length} \u5E27`,
			);
		} else if (frames.length === plan.plannedFrameCount) {
			complete = true;
		}
	}
	if (mode === "scene") {
		const visualChangesCount = args.visualChanges?.length ?? 0;
		const thresholdStr =
			args.sceneThreshold !== void 0
				? `\u901A\u8FC7\u9608\u503C ${args.sceneThreshold}`
				: "\u901A\u8FC7\u9ED8\u8BA4\u9608\u503C";
		if (frames.length === 0 && visualChangesCount === 0) {
			warnings.push(
				`scene detection \u6CA1\u6709\u627E\u5230\u4EFB\u4F55${thresholdStr}\u7684\u89C6\u89C9\u53D8\u5316\u70B9, \u8FD4\u56DE 0 \u5E27 + 0 visualChanges (\u8FD9\u662F\u5B8C\u6574\u626B\u63CF\u7ED3\u679C, \u4E0D\u662F\u91C7\u96C6\u5931\u8D25)`,
			);
		} else if (frames.length === 0 && visualChangesCount > 0) {
			warnings.push(
				`scene detection \u627E\u5230 ${visualChangesCount} \u4E2A\u5019\u9009, \u4F46 extractScene \u62BD 0 \u5F20\u4EE3\u8868\u5E27`,
			);
			acquisitionStatus = "partial";
		} else if (args.visualChangesTruncated) {
			warnings.push(
				`scene detection \u68C0\u6D4B\u5230 ${args.visualChangesTotal ?? "?"} \u4E2A\u89C6\u89C9\u53D8\u5316\u70B9, \u8D85\u8FC7 maxCandidates \u5185\u5B58\u4FDD\u62A4\u88AB\u622A\u65AD\u5230 ${visualChangesCount} \u4E2A, editing_rhythm \u5206\u6790\u53EF\u80FD\u4E0D\u5B8C\u6574`,
			);
			acquisitionStatus = "partial";
		}
	}
	return {
		coverage: {
			startSeconds,
			endSeconds,
			targetDurationSeconds,
			frameCount: frames.length,
			plannedFrameCount: plan.plannedFrameCount,
			requestedFrameCount: plan.requestedFrameCount,
			extractedFrameCount: frames.length,
			truncated: plan.truncated,
			complete,
		},
		warnings,
		acquisitionStatus,
	};
}
function fail(options) {
	const acqStatus = "failed";
	return GetFramesOutputSchema.parse({
		success: false,
		outcome: "failed",
		video: options.bvid ? { bvid: options.bvid, cid: options.cid } : void 0,
		reasonCode: options.reasonCode,
		message: options.message,
		acquisition: makeAcquisition5({
			status: acqStatus,
			requestedAt: options.requestedAt,
			reasonCode: options.reasonCode,
			message: options.message,
			metadata: {
				retryable: options.retryable ?? false,
				bvid: options.bvid,
				cid: options.cid,
				videoKey: options.videoKey,
			},
		}),
		error: {
			code: options.reasonCode,
			message: options.message,
			retryable: options.retryable ?? false,
		},
		setupHint:
			options.reasonCode === FramesReasonCode.ffmpeg_unavailable
				? makeSetupHint(
						"media",
						"\u62BD\u5E27\u9700\u8981 ffmpeg\uFF0C\u4F46\u5F53\u524D\u73AF\u5883\u4E0D\u53EF\u7528",
					)
				: void 0,
	});
}
function makeAcquisition5(options) {
	return AcquisitionRecordSchema.parse({
		dataKind: "frames",
		status: options.status,
		source: options.source ?? "bilibili_player_api",
		requestedAt: options.requestedAt,
		completedAt: /* @__PURE__ */ new Date().toISOString(),
		reasonCode: options.reasonCode,
		message: options.message,
		itemCount: options.itemCount,
		warnings: options.warnings ?? [],
		metadata: options.metadata,
	});
}

// scripts/discovery/bilibili-discovery-helpers.ts
var BVID_PATTERN2 = /^BV[0-9A-Za-z]{10}$/;
function normalizeProtocolRelativeUrl(url) {
	if (url.startsWith("//")) return `https:${url}`;
	if (url.startsWith("http://") || url.startsWith("https://")) return url;
	return void 0;
}
function toCount(raw) {
	if (raw === void 0) return void 0;
	const value = typeof raw === "number" ? raw : Number(raw.trim());
	if (!Number.isFinite(value) || value < 0) return void 0;
	return Math.floor(value);
}

// scripts/discovery/bilibili-search-raw-schema.ts
var RawSearchVideoItemSchema = external_exports
	.object({
		/** 结果类型; 视频搜索通常为 "video", 其它类型条目由适配层过滤. */
		type: external_exports.string().optional(),
		/** 稿件 aid; 真实响应可能是字符串形式的数字. */
		id: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** BV 号; 部分响应缺失, 需要从 arcurl 兜底提取. */
		bvid: external_exports.string().optional(),
		/** 视频地址; 常见 "http://www.bilibili.com/video/av<aid>", 也可能是协议相对 BV 地址. */
		arcurl: external_exports.string().optional(),
		/** UP 主昵称. */
		author: external_exports.string().optional(),
		/** UP 主 mid. */
		mid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** UP 主头像地址 (部分响应缺失). */
		upic: external_exports.string().optional(),
		/** 标题; 含平台高亮标记. */
		title: external_exports.string(),
		/** 简介摘要; 含平台高亮标记. */
		description: external_exports.string().optional(),
		/** 封面地址；当前真实搜索响应使用该字段。 */
		pic: external_exports.string().optional(),
		/** 历史或部分响应中的封面字段，适配层作为兼容兜底读取。 */
		picture: external_exports.string().optional(),
		/** 播放数; 通常是字符串, 缺失时为 "--". */
		play: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 弹幕数; 通常是字符串. */
		video_review: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 收藏数; 通常是字符串. */
		favorites: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 标签, 逗号分隔字符串. */
		tag: external_exports.string().optional(),
		/** 发布时间, Unix 秒; 真实响应可能是字符串形式的数字, 适配层转换. */
		pubdate: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 时长字符串, "MM:SS" 或 "H:MM:SS". */
		duration: external_exports.string().optional(),
		/** 分区 ID; 真实响应为字符串 (2026-08 取证), 历史版本出现过 number. */
		typeid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 分区名称. */
		typename: external_exports.string().optional(),
	})
	.passthrough();
var RawSearchDataSchema = external_exports
	.object({
		/** 本次搜索会话 ID. */
		seid: external_exports.string().optional(),
		/** 平台记录的当前页码. */
		page: external_exports.number().optional(),
		/** 平台实际使用的每页数量. */
		pagesize: external_exports.number().optional(),
		/** 平台报告的结果总数; 只能解释为当前接口报告值, 达到上限后不可信. */
		numResults: external_exports.number().optional(),
		/** 搜索结果列表; 空结果或被风控时可能是 null/缺失, decode 时统一归一为数组. */
		// 注意: Zod 的 .default 只在 undefined 时生效, null 会被 nullish 原样放行,
		// 因此用 transform 把 null 一并归一为 [], 让下游永远拿到数组.
		result: external_exports
			.array(external_exports.unknown())
			.nullish()
			.transform((v) => v ?? []),
	})
	.passthrough();
var RawSearchResponseSchema = external_exports
	.object({
		/** 0 表示成功; -412 表示风控拦截. */
		code: external_exports.number().int(),
		message: external_exports.string().optional(),
		msg: external_exports.string().optional(),
		data: RawSearchDataSchema.optional(),
	})
	.passthrough();
function decodeSearchResponse(rawJson) {
	return RawSearchResponseSchema.parse(rawJson);
}

// scripts/discovery/bilibili-search-adapter.ts
var SEARCH_ORDER_TO_RAW = {
	relevance: "totalrank",
	latest: "pubdate",
	views: "click",
	danmaku: "dm",
	favorites: "stow",
};
var SEARCH_DURATION_TO_RAW = {
	under_10m: 1,
	"10_to_30m": 2,
	"30_to_60m": 3,
	over_60m: 4,
};
var HIGHLIGHT_TAG_PATTERN = /<\/?em[^>]*>/gi;
function stripHighlightTags(text) {
	return text.replace(HIGHLIGHT_TAG_PATTERN, "").trim();
}
function extractBvidFromArcurl(arcurl) {
	const match = arcurl.match(/BV[0-9A-Za-z]{10}/);
	return match?.[0];
}
function parseDurationToSeconds(text) {
	const parts = text.split(":").map((part) => Number(part));
	if (parts.length < 2 || parts.some((part) => !Number.isFinite(part) || part < 0)) {
		return void 0;
	}
	let seconds = 0;
	for (const part of parts) {
		seconds = seconds * 60 + part;
	}
	return seconds;
}
function candidateFromRaw(item, position) {
	const bvid =
		item.bvid !== void 0 && BVID_PATTERN2.test(item.bvid)
			? item.bvid
			: item.arcurl !== void 0
				? extractBvidFromArcurl(item.arcurl)
				: void 0;
	if (bvid === void 0) {
		return void 0;
	}
	const rawCoverUrl = item.pic ?? item.picture;
	const coverUrl = rawCoverUrl !== void 0 ? normalizeProtocolRelativeUrl(rawCoverUrl) : void 0;
	const avatarUrl = item.upic !== void 0 ? normalizeProtocolRelativeUrl(item.upic) : void 0;
	const stats = {
		viewCount: toCount(item.play),
		danmakuCount: toCount(item.video_review),
		favoriteCount: toCount(item.favorites),
	};
	const hasStats = stats.viewCount !== void 0 || stats.danmakuCount !== void 0 || stats.favoriteCount !== void 0;
	const parsed = VideoCandidateSchema.safeParse({
		video: { bvid },
		title: stripHighlightTags(item.title),
		description: item.description !== void 0 ? stripHighlightTags(item.description) : void 0,
		author:
			item.author !== void 0 || item.mid !== void 0
				? {
						userId: item.mid !== void 0 ? String(item.mid) : void 0,
						name: item.author,
						...(avatarUrl !== void 0 ? { avatarUrl } : {}),
					}
				: void 0,
		// pubdate 真实响应可能是字符串形式的 Unix 秒, toCount 统一转为 number.
		publishedAt: toCount(item.pubdate),
		durationSeconds: item.duration !== void 0 ? parseDurationToSeconds(item.duration) : void 0,
		...(coverUrl !== void 0 ? { coverUrl } : {}),
		tags:
			item.tag !== void 0
				? item.tag
						.split(",")
						.map((tag) => tag.trim())
						.filter((tag) => tag.length > 0)
				: [],
		...(hasStats ? { stats } : {}),
		position,
		sourceUrl: `https://www.bilibili.com/video/${bvid}/`,
	});
	if (!parsed.success) {
		return void 0;
	}
	return parsed.data;
}
function normalizeSearchVideoResults(raw, options) {
	const items = raw.data?.result ?? [];
	const rawReturnedCount = items.length;
	const candidates = [];
	let unparseableCount = 0;
	let nonVideoCount = 0;
	let noBvidCount = 0;
	for (let index = 0; index < items.length; index += 1) {
		const position = index + 1;
		const itemResult = RawSearchVideoItemSchema.safeParse(items[index]);
		if (!itemResult.success) {
			unparseableCount += 1;
			continue;
		}
		const item = itemResult.data;
		if (item.type !== void 0 && item.type !== "video") {
			nonVideoCount += 1;
			continue;
		}
		const candidate = candidateFromRaw(item, position);
		if (candidate === void 0) {
			noBvidCount += 1;
			continue;
		}
		candidates.push(candidate);
	}
	if (rawReturnedCount > 0 && unparseableCount === rawReturnedCount) {
		throw new BilibiliError({
			code: "search_invalid_response",
			message: `B \u7AD9\u641C\u7D22\u8FD4\u56DE ${rawReturnedCount} \u6761\u7ED3\u679C, \u4F46\u5168\u90E8\u65E0\u6CD5\u6309\u89C6\u9891\u6761\u76EE\u89E3\u6790`,
		});
	}
	const warnings = [];
	if (unparseableCount > 0) {
		warnings.push(
			`${unparseableCount} \u6761\u641C\u7D22\u7ED3\u679C\u6761\u76EE\u7ED3\u6784\u4E0E\u9884\u671F\u4E0D\u4E00\u81F4\uFF0C\u5DF2\u8DF3\u8FC7`,
		);
	}
	if (nonVideoCount > 0) {
		warnings.push(
			`${nonVideoCount} \u6761\u641C\u7D22\u7ED3\u679C\u4E0D\u662F\u89C6\u9891\u6761\u76EE\uFF0C\u5DF2\u8DF3\u8FC7`,
		);
	}
	if (noBvidCount > 0) {
		warnings.push(
			`${noBvidCount} \u6761\u641C\u7D22\u7ED3\u679C\u65E0\u6CD5\u63D0\u53D6 BV \u53F7\uFF0C\u5DF2\u8DF3\u8FC7`,
		);
	}
	return {
		candidates,
		rawReturnedCount,
		reportedTotal: raw.data?.numResults,
		platformPageSize: raw.data?.pagesize,
		warnings,
	};
}
var DEFAULT_UA2 = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/136 Safari/537.36";
var DEFAULT_BASE2 = "https://api.bilibili.com/";
var REQUEST_TIMEOUT_MS = 15e3;
function toSignError(error) {
	if (error instanceof BilibiliError) {
		return error;
	}
	return new BilibiliError({
		code: "search_network_error",
		message: `B \u7AD9\u641C\u7D22 WBI \u7B7E\u540D\u5931\u8D25: ${error instanceof Error ? error.message : String(error)}`,
		retryable: true,
		cause: error,
	});
}
async function searchVideoPage(ctx, params) {
	let signed;
	try {
		signed = await ctx.signer.signRequest(void 0, {
			search_type: "video",
			keyword: params.keyword,
			page: params.page,
			page_size: params.pageSize,
			order: SEARCH_ORDER_TO_RAW[params.order],
			...(params.duration !== void 0 ? { duration: SEARCH_DURATION_TO_RAW[params.duration] } : {}),
		});
	} catch (error) {
		throw toSignError(error);
	}
	const baseUrl = ctx.baseUrl ?? DEFAULT_BASE2;
	const url = `${baseUrl}x/web-interface/wbi/search/type?${signed}`;
	return await fetchAndParse2(ctx, url);
}
async function fetchAndParse2(ctx, url) {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
	let response;
	try {
		response = await (ctx.fetchImpl ?? fetch)(url, {
			signal: controller.signal,
			headers: {
				"User-Agent": ctx.userAgent ?? DEFAULT_UA2,
				...(ctx.cookie ? { cookie: ctx.cookie } : {}),
				Referer: "https://www.bilibili.com/",
			},
		});
	} catch (error) {
		const timedOut = error instanceof DOMException && error.name === "AbortError";
		throw new BilibiliError({
			code: "search_network_error",
			message: timedOut
				? `B \u7AD9\u641C\u7D22\u63A5\u53E3\u8BF7\u6C42\u8D85\u65F6\uFF08${REQUEST_TIMEOUT_MS}ms\uFF09`
				: `B \u7AD9\u641C\u7D22\u63A5\u53E3\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25: ${error instanceof Error ? error.message : String(error)}`,
			retryable: true,
			cause: error,
		});
	} finally {
		clearTimeout(timer);
	}
	if (response.status === 412) {
		throw new BilibiliError({
			code: "search_risk_control",
			message:
				"B \u7AD9\u641C\u7D22\u63A5\u53E3\u89E6\u53D1\u98CE\u63A7 (HTTP 412)\uFF0C\u7A0D\u540E\u91CD\u8BD5\u53EF\u80FD\u6062\u590D\uFF0C\u4F46\u4E0D\u5E94\u7ACB\u5373\u8FDE\u7EED\u91CD\u8BD5",
			httpStatus: 412,
			retryable: true,
		});
	}
	if (!response.ok) {
		throw new BilibiliError({
			code: "search_http_error",
			message: `B \u7AD9\u641C\u7D22\u63A5\u53E3\u8BF7\u6C42\u5931\u8D25\uFF0CHTTP ${response.status}`,
			httpStatus: response.status,
			retryable: response.status >= 500 || response.status === 429,
		});
	}
	let json;
	try {
		json = await response.json();
	} catch (error) {
		throw new BilibiliError({
			code: "search_invalid_json",
			message: "B \u7AD9\u641C\u7D22\u63A5\u53E3\u6CA1\u6709\u8FD4\u56DE\u6709\u6548 JSON",
			httpStatus: response.status,
			cause: error,
		});
	}
	let decoded;
	try {
		decoded = decodeSearchResponse(json);
	} catch (error) {
		throw new BilibiliError({
			code: "search_invalid_response",
			message:
				"B \u7AD9\u641C\u7D22\u54CD\u5E94\u7ED3\u6784\u4E0E\u5F53\u524D\u9002\u914D\u5668\u9884\u671F\u4E0D\u4E00\u81F4",
			cause: error,
		});
	}
	if (decoded.code === -412) {
		throw new BilibiliError({
			code: "search_risk_control",
			message: `B \u7AD9\u641C\u7D22\u63A5\u53E3\u89E6\u53D1\u98CE\u63A7 (code=${decoded.code})`,
			apiCode: decoded.code,
			retryable: true,
		});
	}
	if (decoded.code !== 0) {
		throw new BilibiliError({
			code: "search_api_error",
			message: `B \u7AD9\u641C\u7D22\u63A5\u53E3\u8FD4\u56DE\u9519\u8BEF code=${decoded.code}: ${decoded.message ?? decoded.msg ?? "\u672A\u77E5\u9519\u8BEF"}`,
			apiCode: decoded.code,
			retryable: decoded.code === -509,
		});
	}
	return decoded;
}

// scripts/discovery/search-videos.ts
var SEARCH_REPORTED_TOTAL_SOFT_CAP = 1e3;
var SearchVideosInputSchema = external_exports.object({
	/** 单个自然语言搜索词; 多个搜索词应由 Agent 分多次调用. */
	query: external_exports.string().min(1),
	/** 页码, 正整数, 默认 1. */
	page: external_exports.number().int().positive().default(1),
	/** 每页数量, 默认 20, 第一版上限 20. */
	pageSize: external_exports.number().int().min(1).max(20).default(20),
	/** 排序方式, 默认综合排序; 枚举与 models/discovery.ts 保持同源. */
	order: SearchOrderSchema.default("relevance"),
	/** 时长筛选; 平台原生支持, 枚举与 models/discovery.ts 保持同源. */
	duration: SearchDurationFilterSchema.optional(),
});
var SearchVideosToolErrorSchema = external_exports.object({
	/** 稳定程序错误码, 例如 search_risk_control / search_http_error / search_invalid_response. */
	code: external_exports.string().min(1),
	/** 给人和 Agent 阅读的错误说明. */
	message: external_exports.string().min(1),
	/** 是否建议稍后重试; 风控场景为 true 但不应立即连续重试. */
	retryable: external_exports.boolean(),
	/** 可选 HTTP 状态. */
	httpStatus: external_exports.number().int().optional(),
	/** 可选 B 站业务 code. */
	apiCode: external_exports.number().int().optional(),
});
var SearchVideosOutputSchema = external_exports
	.object({
		/** 是否得到可处理的搜索响应; 空结果也算 success=true. */
		success: external_exports.boolean(),
		/** 实际执行的稳定查询描述 (回显), 成功失败都返回, 便于定位和 Coverage 说明. */
		query: ExecutedVideoSearchQuerySchema,
		/** 当前页候选列表; 空结果为 []. */
		candidates: external_exports.array(VideoCandidateSchema).default([]),
		/** 分页信息. */
		pageInfo: external_exports.object({
			page: external_exports.number().int().positive(),
			pageSize: external_exports.number().int().positive(),
			returnedCount: external_exports.number().int().nonnegative(),
			hasNextPage: external_exports.boolean(),
		}),
		/** 平台报告的结果总数; 只能解释为当前接口报告值, 允许缺失. */
		reportedTotal: external_exports.number().int().nonnegative().optional(),
		/** 本次结果的观察时间; 搜索是当前快照, 结论只覆盖该时间窗口. */
		observedAt: IsoDateTimeSchema,
		/** 无论成功失败都必须返回本次采集记录. */
		acquisition: AcquisitionRecordSchema,
		/** 失败时的结构化错误; 成功时为空. */
		error: SearchVideosToolErrorSchema.optional(),
	})
	.superRefine((output, context) => {
		if (!output.success && !output.error) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["error"],
				message: "\u641C\u7D22\u5931\u8D25\u7ED3\u679C\u5FC5\u987B\u5305\u542B error",
			});
		}
		if (output.success && output.error) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["error"],
				message: "\u641C\u7D22\u6210\u529F\u7ED3\u679C\u4E0D\u5E94\u5305\u542B error",
			});
		}
	});
function toExecutedQuery(input) {
	return ExecutedVideoSearchQuerySchema.parse({
		keyword: input.query,
		order: input.order,
		page: input.page,
		pageSize: input.pageSize,
		duration: input.duration,
	});
}
function toPageInfo(input, rawReturnedCount, reportedTotal) {
	const fullPage = rawReturnedCount >= input.pageSize;
	const beyondReportedTotal = reportedTotal !== void 0 && input.page * input.pageSize >= reportedTotal;
	return {
		page: input.page,
		pageSize: input.pageSize,
		returnedCount: rawReturnedCount,
		hasNextPage: fullPage && !beyondReportedTotal,
	};
}
async function searchBilibiliVideos(rawInput, dependencies = {}) {
	const input = SearchVideosInputSchema.parse(rawInput);
	const signer =
		dependencies.signer ??
		new WbiSigner({
			cookie: dependencies.cookie,
			...(dependencies.fetchImpl !== void 0 ? { fetchImpl: dependencies.fetchImpl } : {}),
		});
	const requestedAt = /* @__PURE__ */ new Date().toISOString();
	const executedQuery = toExecutedQuery(input);
	const failedPageInfo = {
		page: input.page,
		pageSize: input.pageSize,
		returnedCount: 0,
		hasNextPage: false,
	};
	try {
		const raw = await searchVideoPage(
			{
				signer,
				...(dependencies.fetchImpl !== void 0 ? { fetchImpl: dependencies.fetchImpl } : {}),
				cookie: dependencies.cookie,
				baseUrl: dependencies.baseUrl,
			},
			{
				keyword: input.query,
				page: input.page,
				pageSize: input.pageSize,
				order: input.order,
				duration: input.duration,
			},
		);
		const normalized = normalizeSearchVideoResults(raw, {
			page: input.page,
			pageSize: input.pageSize,
		});
		const warnings = [...normalized.warnings];
		if (normalized.reportedTotal !== void 0 && normalized.reportedTotal >= SEARCH_REPORTED_TOTAL_SOFT_CAP) {
			warnings.push(
				`\u5E73\u53F0\u62A5\u544A\u7ED3\u679C\u6570 (${normalized.reportedTotal}) \u5DF2\u8FBE\u5230\u641C\u7D22\u63A5\u53E3\u5E38\u89C1\u4E0A\u9650 (\u7EA6 ${SEARCH_REPORTED_TOTAL_SOFT_CAP})\uFF0C\u8BE5\u6570\u503C\u53EF\u80FD\u4E0D\u4EE3\u8868\u771F\u5B9E\u603B\u6570\uFF0C\u4E0D\u5E94\u4F5C\u4E3A\u5168\u7AD9\u76F8\u5173\u89C6\u9891\u603B\u91CF\u4F7F\u7528`,
			);
		}
		const hasCandidates = normalized.candidates.length > 0;
		const status = !hasCandidates ? "missing" : warnings.length > 0 ? "partial" : "success";
		const acquisition = AcquisitionRecordSchema.parse({
			dataKind: "video_candidates",
			status,
			source: "bilibili_web_api",
			requestedAt,
			completedAt: /* @__PURE__ */ new Date().toISOString(),
			itemCount: normalized.candidates.length,
			message: !hasCandidates
				? "\u641C\u7D22\u6210\u529F\u4F46\u6CA1\u6709\u5339\u914D\u5019\u9009"
				: warnings.length > 0
					? "\u641C\u7D22\u6210\u529F\uFF0C\u4F46\u5B58\u5728\u5B57\u6BB5\u7F3A\u53E3\u6216\u5E73\u53F0\u6570\u503C\u4E0D\u53EF\u4FE1"
					: "\u641C\u7D22\u6210\u529F",
			warnings,
			metadata: {
				keyword: input.query,
				page: input.page,
				pageSize: input.pageSize,
				order: input.order,
				rawReturnedCount: normalized.rawReturnedCount,
				reportedTotal: normalized.reportedTotal,
				platformPageSize: normalized.platformPageSize,
			},
		});
		return SearchVideosOutputSchema.parse({
			success: true,
			query: executedQuery,
			candidates: normalized.candidates,
			pageInfo: toPageInfo(input, normalized.rawReturnedCount, normalized.reportedTotal),
			...(normalized.reportedTotal !== void 0 ? { reportedTotal: normalized.reportedTotal } : {}),
			observedAt: /* @__PURE__ */ new Date().toISOString(),
			acquisition,
		});
	} catch (error) {
		const normalized = toBilibiliError(error);
		const completedAt = /* @__PURE__ */ new Date().toISOString();
		const acquisition = AcquisitionRecordSchema.parse({
			dataKind: "video_candidates",
			status: "failed",
			source: "bilibili_web_api",
			requestedAt,
			completedAt,
			reasonCode: normalized.code,
			message: `\u641C\u7D22\u5931\u8D25: ${normalized.message}`,
			warnings: [],
			metadata: {
				keyword: input.query,
				retryable: normalized.retryable,
				httpStatus: normalized.httpStatus,
				apiCode: normalized.apiCode,
			},
		});
		return SearchVideosOutputSchema.parse({
			success: false,
			query: executedQuery,
			candidates: [],
			pageInfo: failedPageInfo,
			observedAt: completedAt,
			acquisition,
			error: {
				code: normalized.code,
				message: normalized.message,
				retryable: normalized.retryable,
				...(normalized.httpStatus !== void 0 ? { httpStatus: normalized.httpStatus } : {}),
				...(normalized.apiCode !== void 0 ? { apiCode: normalized.apiCode } : {}),
			},
		});
	}
}

// scripts/discovery/bilibili-popular-raw-schema.ts
var RawPopularReasonSchema = external_exports.union([
	external_exports.string(),
	external_exports
		.object({
			/** 理由文本, 例如"百万播放"; 可能为空字符串. */
			content: external_exports.string().optional(),
			/** 角标类型; 仅原样保留, 不参与业务判断. */
			corner_mark: external_exports.number().optional(),
		})
		.passthrough(),
]);
var RawPopularOwnerSchema = external_exports
	.object({
		/** UP 主 mid; 可能超出安全整数, 统一以字符串保留. */
		mid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** UP 主昵称. */
		name: external_exports.string().optional(),
		/** UP 主头像地址. */
		face: external_exports.string().optional(),
	})
	.passthrough();
var RawPopularStatSchema = external_exports
	.object({
		/** 播放量. */
		view: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 弹幕数. */
		danmaku: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 收藏数. */
		favorite: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 点赞数. */
		like: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 评论数. */
		reply: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 投币数. */
		coin: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 分享数. */
		share: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
	})
	.passthrough();
var RawPopularVideoItemSchema = external_exports
	.object({
		/** BV 号; 热门列表真实响应必带, 缺失时该条目无法定位身份. */
		bvid: external_exports.string().optional(),
		/** 稿件 aid; 可能超出安全整数, 不参与业务身份. */
		aid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 标题; 不带高亮标记. 真实响应必带, 缺失视为条目结构异常. */
		title: external_exports.string(),
		/** 简介. */
		desc: external_exports.string().optional(),
		/** 封面地址, 通常为 http(s) 绝对地址. */
		pic: external_exports.string().optional(),
		/** 时长, 秒; 真实响应为数值 (与搜索接口的 "MM:SS" 字符串不同). */
		duration: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 发布时间, Unix 秒. */
		pubdate: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 分区 ID. */
		tid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 分区名称, 例如"网络游戏". */
		tname: external_exports.string().optional(),
		/** 作者信息. */
		owner: RawPopularOwnerSchema.optional(),
		/** 统计信息. */
		stat: RawPopularStatSchema.optional(),
		/** 平台热门推荐理由; content 可能为空字符串. */
		rcmd_reason: RawPopularReasonSchema.optional(),
		/** 是否为 OGV (番剧/影视等) 条目; 原样保留供 Agent 参考, 不过滤. */
		is_ogv: external_exports.boolean().optional(),
	})
	.passthrough();
var RawPopularDataSchema = external_exports
	.object({
		/** 热门列表; 空列表或被风控时可能是 null/缺失, decode 时统一归一为数组. */
		// 注意: Zod 的 .default 只在 undefined 时生效, null 会被 nullish 原样放行,
		// 因此用 transform 把 null 一并归一为 [], 让下游永远拿到数组.
		list: external_exports
			.array(external_exports.unknown())
			.nullish()
			.transform((v) => v ?? []),
		/** 是否已无更多热门条目; true 时 hasNextPage 必须为 false. */
		no_more: external_exports.boolean().optional(),
	})
	.passthrough();
var RawPopularResponseSchema = external_exports
	.object({
		/** 0 表示成功; -352 表示风控拦截 (常见于缺少 UA/Referer 请求头). */
		code: external_exports.number().int(),
		message: external_exports.string().optional(),
		data: RawPopularDataSchema.optional(),
	})
	.passthrough();
function decodePopularResponse(rawJson) {
	return RawPopularResponseSchema.parse(rawJson);
}

// scripts/discovery/bilibili-popular-adapter.ts
function extractDiscoveryReason(reason) {
	if (reason === void 0) return void 0;
	const text = typeof reason === "string" ? reason : reason.content;
	if (text === void 0) return void 0;
	const trimmed = text.trim();
	return trimmed.length > 0 ? trimmed : void 0;
}
function popularDurationToSeconds(raw) {
	if (raw === void 0) return void 0;
	const value = typeof raw === "number" ? raw : Number(raw.trim());
	if (!Number.isFinite(value) || value < 0) return void 0;
	return Math.floor(value);
}
function candidateFromRaw2(item, position) {
	if (item.bvid === void 0 || !BVID_PATTERN2.test(item.bvid)) {
		return void 0;
	}
	const title = item.title?.trim();
	if (!title) {
		return void 0;
	}
	const coverUrl = item.pic !== void 0 ? normalizeProtocolRelativeUrl(item.pic) : void 0;
	const avatarUrl = item.owner?.face !== void 0 ? normalizeProtocolRelativeUrl(item.owner.face) : void 0;
	const stat2 = item.stat;
	const stats = {
		viewCount: toCount(stat2?.view),
		danmakuCount: toCount(stat2?.danmaku),
		favoriteCount: toCount(stat2?.favorite),
		likeCount: toCount(stat2?.like),
		replyCount: toCount(stat2?.reply),
		coinCount: toCount(stat2?.coin),
		shareCount: toCount(stat2?.share),
	};
	const hasStats = Object.values(stats).some((value) => value !== void 0);
	const categoryId = toCount(item.tid);
	const categoryName = item.tname?.trim();
	const hasCategory = categoryId !== void 0 || (categoryName !== void 0 && categoryName.length > 0);
	const discoveryReason = extractDiscoveryReason(item.rcmd_reason);
	const parsed = VideoCandidateSchema.safeParse({
		video: { bvid: item.bvid },
		title,
		...(item.desc !== void 0 && item.desc.trim().length > 0 ? { description: item.desc.trim() } : {}),
		...(item.owner !== void 0
			? {
					author: {
						userId: item.owner.mid !== void 0 ? String(item.owner.mid) : void 0,
						name: item.owner.name,
						...(avatarUrl !== void 0 ? { avatarUrl } : {}),
					},
				}
			: {}),
		publishedAt: toCount(item.pubdate),
		durationSeconds: popularDurationToSeconds(item.duration),
		...(coverUrl !== void 0 ? { coverUrl } : {}),
		tags: [],
		...(hasStats ? { stats } : {}),
		position,
		sourceUrl: `https://www.bilibili.com/video/${item.bvid}/`,
		...(hasCategory
			? {
					category: {
						...(categoryId !== void 0 ? { id: categoryId } : {}),
						...(categoryName !== void 0 && categoryName.length > 0 ? { name: categoryName } : {}),
					},
				}
			: {}),
		...(discoveryReason !== void 0 ? { discoveryReason } : {}),
	});
	if (!parsed.success) {
		return void 0;
	}
	return parsed.data;
}
function normalizePopularResults(raw) {
	const items = raw.data?.list ?? [];
	const rawReturnedCount = items.length;
	const candidates = [];
	let unparseableCount = 0;
	let skippedCount = 0;
	for (let index = 0; index < items.length; index += 1) {
		const position = index + 1;
		const itemResult = RawPopularVideoItemSchema.safeParse(items[index]);
		if (!itemResult.success) {
			unparseableCount += 1;
			continue;
		}
		const candidate = candidateFromRaw2(itemResult.data, position);
		if (candidate === void 0) {
			skippedCount += 1;
			continue;
		}
		candidates.push(candidate);
	}
	if (rawReturnedCount > 0 && candidates.length === 0 && unparseableCount + skippedCount === rawReturnedCount) {
		throw new BilibiliError({
			code: "popular_invalid_response",
			message: `B \u7AD9\u70ED\u95E8\u63A5\u53E3\u8FD4\u56DE ${rawReturnedCount} \u6761\u7ED3\u679C, \u4F46\u5168\u90E8\u65E0\u6CD5\u6309\u89C6\u9891\u6761\u76EE\u89E3\u6790`,
		});
	}
	const warnings = [];
	if (unparseableCount > 0) {
		warnings.push(
			`${unparseableCount} \u6761\u70ED\u95E8\u6761\u76EE\u7ED3\u6784\u4E0E\u9884\u671F\u4E0D\u4E00\u81F4\uFF0C\u5DF2\u8DF3\u8FC7`,
		);
	}
	if (skippedCount > 0) {
		warnings.push(
			`${skippedCount} \u6761\u70ED\u95E8\u6761\u76EE\u7F3A\u5C11 BV \u53F7\u6216\u6807\u9898\uFF0C\u5DF2\u8DF3\u8FC7`,
		);
	}
	return {
		candidates,
		rawReturnedCount,
		noMore: raw.data?.no_more,
		warnings,
	};
}
var DEFAULT_UA3 = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/136 Safari/537.36";
var DEFAULT_BASE3 = "https://api.bilibili.com/";
var POPULAR_REFERER = "https://www.bilibili.com/v/popular/all";
var REQUEST_TIMEOUT_MS2 = 15e3;
async function fetchPopularPage(ctx, params) {
	const baseUrl = ctx.baseUrl ?? DEFAULT_BASE3;
	const url = `${baseUrl}x/web-interface/popular?ps=${params.pageSize}&pn=${params.page}`;
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS2);
	let response;
	try {
		response = await (ctx.fetchImpl ?? fetch)(url, {
			signal: controller.signal,
			headers: {
				"User-Agent": ctx.userAgent ?? DEFAULT_UA3,
				Referer: POPULAR_REFERER,
			},
		});
	} catch (error) {
		const timedOut = error instanceof DOMException && error.name === "AbortError";
		throw new BilibiliError({
			code: "popular_network_error",
			message: timedOut
				? `B \u7AD9\u70ED\u95E8\u63A5\u53E3\u8BF7\u6C42\u8D85\u65F6\uFF08${REQUEST_TIMEOUT_MS2}ms\uFF09`
				: `B \u7AD9\u70ED\u95E8\u63A5\u53E3\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25: ${error instanceof Error ? error.message : String(error)}`,
			retryable: true,
			cause: error,
		});
	} finally {
		clearTimeout(timer);
	}
	if (response.status === 412) {
		throw new BilibiliError({
			code: "popular_risk_control",
			message:
				"B \u7AD9\u70ED\u95E8\u63A5\u53E3\u89E6\u53D1\u98CE\u63A7 (HTTP 412)\uFF0C\u7A0D\u540E\u91CD\u8BD5\u53EF\u80FD\u6062\u590D\uFF0C\u4F46\u4E0D\u5E94\u7ACB\u5373\u8FDE\u7EED\u91CD\u8BD5",
			httpStatus: 412,
			retryable: true,
		});
	}
	if (!response.ok) {
		throw new BilibiliError({
			code: "popular_http_error",
			message: `B \u7AD9\u70ED\u95E8\u63A5\u53E3\u8BF7\u6C42\u5931\u8D25\uFF0CHTTP ${response.status}`,
			httpStatus: response.status,
			retryable: response.status >= 500 || response.status === 429,
		});
	}
	let json;
	try {
		json = await response.json();
	} catch (error) {
		throw new BilibiliError({
			code: "popular_invalid_json",
			message: "B \u7AD9\u70ED\u95E8\u63A5\u53E3\u6CA1\u6709\u8FD4\u56DE\u6709\u6548 JSON",
			httpStatus: response.status,
			cause: error,
		});
	}
	let decoded;
	try {
		decoded = decodePopularResponse(json);
	} catch (error) {
		throw new BilibiliError({
			code: "popular_invalid_response",
			message:
				"B \u7AD9\u70ED\u95E8\u54CD\u5E94\u7ED3\u6784\u4E0E\u5F53\u524D\u9002\u914D\u5668\u9884\u671F\u4E0D\u4E00\u81F4",
			cause: error,
		});
	}
	if (decoded.code === -352 || decoded.code === -412) {
		throw new BilibiliError({
			code: "popular_risk_control",
			message: `B \u7AD9\u70ED\u95E8\u63A5\u53E3\u89E6\u53D1\u98CE\u63A7 (code=${decoded.code})\uFF0C\u7A0D\u540E\u91CD\u8BD5\u53EF\u80FD\u6062\u590D\uFF0C\u4F46\u4E0D\u5E94\u7ACB\u5373\u8FDE\u7EED\u91CD\u8BD5`,
			apiCode: decoded.code,
			retryable: true,
		});
	}
	if (decoded.code !== 0) {
		throw new BilibiliError({
			code: "popular_api_error",
			message: `B \u7AD9\u70ED\u95E8\u63A5\u53E3\u8FD4\u56DE\u9519\u8BEF code=${decoded.code}: ${decoded.message ?? "\u672A\u77E5\u9519\u8BEF"}`,
			apiCode: decoded.code,
			retryable: decoded.code === -509,
		});
	}
	return decoded;
}

// scripts/discovery/popular-videos.ts
var PopularVideosInputSchema = external_exports.object({
	/** 页码, 正整数, 默认 1. */
	page: external_exports.number().int().positive().default(1),
	/** 每页数量, 默认 20, 第一版上限 20. */
	pageSize: external_exports.number().int().min(1).max(20).default(20),
});
var PopularVideosToolErrorSchema = external_exports.object({
	/** 稳定程序错误码, 例如 popular_risk_control / popular_http_error / popular_invalid_response. */
	code: external_exports.string().min(1),
	/** 给人和 Agent 阅读的错误说明. */
	message: external_exports.string().min(1),
	/** 是否建议稍后重试; 风控场景为 true 但不应立即连续重试. */
	retryable: external_exports.boolean(),
	/** 可选 HTTP 状态. */
	httpStatus: external_exports.number().int().optional(),
	/** 可选 B 站业务 code. */
	apiCode: external_exports.number().int().optional(),
});
var PopularVideosOutputSchema = external_exports
	.object({
		/** 是否得到可处理的热门响应; 空列表也算 success=true (状态在 acquisition 里区分 missing). */
		success: external_exports.boolean(),
		/** 当前页候选列表, 保留平台返回顺序; 空列表为 []. */
		candidates: external_exports.array(VideoCandidateSchema).default([]),
		/** 分页信息. */
		pageInfo: external_exports.object({
			page: external_exports.number().int().positive(),
			pageSize: external_exports.number().int().positive(),
			returnedCount: external_exports.number().int().nonnegative(),
			hasNextPage: external_exports.boolean(),
		}),
		/** 本次结果的观察时间; 热门是当前快照, 结论只覆盖该时间窗口. */
		observedAt: IsoDateTimeSchema,
		/** 无论成功失败都必须返回本次采集记录. */
		acquisition: AcquisitionRecordSchema,
		/** 失败时的结构化错误; 成功时为空. */
		error: PopularVideosToolErrorSchema.optional(),
	})
	.superRefine((output, context) => {
		if (!output.success && !output.error) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["error"],
				message: "\u70ED\u95E8\u83B7\u53D6\u5931\u8D25\u7ED3\u679C\u5FC5\u987B\u5305\u542B error",
			});
		}
		if (output.success && output.error) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["error"],
				message: "\u70ED\u95E8\u83B7\u53D6\u6210\u529F\u7ED3\u679C\u4E0D\u5E94\u5305\u542B error",
			});
		}
	});
function toHasNextPage(input, normalized) {
	if (normalized.noMore === true) return false;
	if (normalized.noMore === false) return true;
	return normalized.rawReturnedCount >= input.pageSize;
}
async function getBilibiliPopularVideos(rawInput, dependencies = {}) {
	const input = PopularVideosInputSchema.parse(rawInput);
	const requestedAt = /* @__PURE__ */ new Date().toISOString();
	const failedPageInfo = {
		page: input.page,
		pageSize: input.pageSize,
		returnedCount: 0,
		hasNextPage: false,
	};
	try {
		const raw = await fetchPopularPage(
			{
				...(dependencies.fetchImpl !== void 0 ? { fetchImpl: dependencies.fetchImpl } : {}),
				baseUrl: dependencies.baseUrl,
			},
			{ page: input.page, pageSize: input.pageSize },
		);
		const normalized = normalizePopularResults(raw);
		const warnings = [...normalized.warnings];
		if (normalized.noMore === void 0) {
			warnings.push(
				"\u5E73\u53F0\u672A\u8FD4\u56DE no_more \u6807\u8BB0\uFF0ChasNextPage \u53EA\u662F\u57FA\u4E8E\u6EE1\u9875\u7684\u4FDD\u5B88\u4F30\u8BA1",
			);
		}
		const hasCandidates = normalized.candidates.length > 0;
		const status = !hasCandidates ? "missing" : warnings.length > 0 ? "partial" : "success";
		const acquisition = AcquisitionRecordSchema.parse({
			dataKind: "popular_video_candidates",
			status,
			source: "bilibili_web_api",
			requestedAt,
			completedAt: /* @__PURE__ */ new Date().toISOString(),
			itemCount: normalized.candidates.length,
			message: !hasCandidates
				? "\u70ED\u95E8\u63A5\u53E3\u6210\u529F\u4F46\u6CA1\u6709\u8FD4\u56DE\u5019\u9009"
				: warnings.length > 0
					? "\u70ED\u95E8\u5217\u8868\u83B7\u53D6\u6210\u529F\uFF0C\u4F46\u5B58\u5728\u5B57\u6BB5\u7F3A\u53E3"
					: "\u70ED\u95E8\u5217\u8868\u83B7\u53D6\u6210\u529F",
			warnings,
			metadata: {
				page: input.page,
				pageSize: input.pageSize,
				rawReturnedCount: normalized.rawReturnedCount,
				noMore: normalized.noMore,
				// 快照性质提示: 供 Agent 在回答中表述来源机制边界.
				snapshotNature: "platform_popular_mechanism",
			},
		});
		return PopularVideosOutputSchema.parse({
			success: true,
			candidates: normalized.candidates,
			pageInfo: {
				page: input.page,
				pageSize: input.pageSize,
				returnedCount: normalized.rawReturnedCount,
				hasNextPage: toHasNextPage(input, normalized),
			},
			observedAt: /* @__PURE__ */ new Date().toISOString(),
			acquisition,
		});
	} catch (error) {
		const normalized = toBilibiliError(error);
		const completedAt = /* @__PURE__ */ new Date().toISOString();
		const acquisition = AcquisitionRecordSchema.parse({
			dataKind: "popular_video_candidates",
			status: "failed",
			source: "bilibili_web_api",
			requestedAt,
			completedAt,
			reasonCode: normalized.code,
			message: `\u70ED\u95E8\u5217\u8868\u83B7\u53D6\u5931\u8D25: ${normalized.message}`,
			warnings: [],
			metadata: {
				page: input.page,
				retryable: normalized.retryable,
				httpStatus: normalized.httpStatus,
				apiCode: normalized.apiCode,
			},
		});
		return PopularVideosOutputSchema.parse({
			success: false,
			candidates: [],
			pageInfo: failedPageInfo,
			observedAt: completedAt,
			acquisition,
			error: {
				code: normalized.code,
				message: normalized.message,
				retryable: normalized.retryable,
				...(normalized.httpStatus !== void 0 ? { httpStatus: normalized.httpStatus } : {}),
				...(normalized.apiCode !== void 0 ? { apiCode: normalized.apiCode } : {}),
			},
		});
	}
}

// scripts/discovery/bilibili-hot-search-raw-schema.ts
var RawHotSearchStatDataSchema = external_exports
	.object({
		/** 商业标记；真实响应使用 "0" / "1"，同时兼容数值和布尔形态。 */
		is_commercial: external_exports
			.union([external_exports.string(), external_exports.number(), external_exports.boolean()])
			.optional(),
		/** 词条进入当前热搜周期的 Unix 秒时间。 */
		stime: external_exports.union([external_exports.string(), external_exports.number()]).optional(),
		/** 词条离开当前热搜周期的 Unix 秒时间。 */
		etime: external_exports.union([external_exports.string(), external_exports.number()]).optional(),
	})
	.passthrough();
var RawHotSearchItemSchema = external_exports
	.object({
		/** 可直接用于视频搜索的词。 */
		keyword: external_exports.string(),
		/** 平台展示名称。 */
		show_name: external_exports.string().optional(),
		/** 展示图标。 */
		icon: external_exports.string().optional(),
		/** 平台报告的当前热度值。 */
		heat_score: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 平台热度层级，例如 B。 */
		heat_layer: external_exports.string().optional(),
		/** 平台列表位置，从 1 开始。 */
		pos: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 商业标记和词条时间窗口。 */
		stat_datas: RawHotSearchStatDataSchema.optional(),
	})
	.passthrough();
var RawHotSearchResponseSchema = external_exports
	.object({
		/** 0 表示成功。 */
		code: external_exports.number().int(),
		message: external_exports.string().optional(),
		/** 普通热搜词条。逐条校验由 adapter 完成。 */
		list: external_exports
			.array(external_exports.unknown())
			.nullish()
			.transform((value) => value ?? []),
		/** 平台置顶词条；不能静默忽略，adapter 会放在普通列表之前处理。 */
		top_list: external_exports
			.array(external_exports.unknown())
			.nullish()
			.transform((value) => value ?? []),
		/** 平台快照 Unix 秒时间。 */
		timestamp: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 平台报告的词条总数。 */
		total_count: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 本次热搜响应标识。 */
		seid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
	})
	.passthrough();
function decodeHotSearchResponse(rawJson) {
	return RawHotSearchResponseSchema.parse(rawJson);
}

// scripts/discovery/bilibili-hot-search-adapter.ts
function topicFromRaw(item, position) {
	const keyword = item.keyword?.trim();
	if (!keyword) {
		return void 0;
	}
	const displayName = item.show_name?.trim();
	const iconUrl =
		item.icon !== void 0 && item.icon.trim().length > 0 ? normalizeProtocolRelativeUrl(item.icon.trim()) : void 0;
	const platformPosition = toCount(item.pos);
	const heatLevel = item.heat_layer?.trim();
	const commercialRaw = item.stat_datas?.is_commercial;
	const isCommercial =
		commercialRaw === void 0 ? void 0 : commercialRaw === true || commercialRaw === 1 || commercialRaw === "1";
	const parsed = HotSearchTopicSchema.safeParse({
		keyword,
		...(displayName !== void 0 && displayName.length > 0 ? { displayName } : {}),
		position: platformPosition !== void 0 && platformPosition > 0 ? platformPosition : position,
		heatScore: toCount(item.heat_score),
		...(heatLevel !== void 0 && heatLevel.length > 0 ? { heatLevel } : {}),
		...(isCommercial !== void 0 ? { isCommercial } : {}),
		...(iconUrl !== void 0 ? { iconUrl } : {}),
	});
	if (!parsed.success) {
		return void 0;
	}
	return parsed.data;
}
function normalizeHotSearchTopics(raw) {
	const items = [...raw.top_list, ...raw.list];
	const rawReturnedCount = items.length;
	const topics = [];
	let unparseableCount = 0;
	let skippedCount = 0;
	for (let index = 0; index < items.length; index += 1) {
		const position = index + 1;
		const itemResult = RawHotSearchItemSchema.safeParse(items[index]);
		if (!itemResult.success) {
			unparseableCount += 1;
			continue;
		}
		const topic = topicFromRaw(itemResult.data, position);
		if (topic === void 0) {
			skippedCount += 1;
			continue;
		}
		topics.push(topic);
	}
	if (rawReturnedCount > 0 && topics.length === 0 && unparseableCount + skippedCount === rawReturnedCount) {
		throw new BilibiliError({
			code: "hot_search_invalid_response",
			message: `B \u7AD9\u70ED\u641C\u63A5\u53E3\u8FD4\u56DE ${rawReturnedCount} \u6761\u7ED3\u679C, \u4F46\u5168\u90E8\u65E0\u6CD5\u6309\u70ED\u641C\u8BCD\u6761\u89E3\u6790`,
		});
	}
	const warnings = [];
	if (unparseableCount > 0) {
		warnings.push(
			`${unparseableCount} \u6761\u70ED\u641C\u8BCD\u6761\u7ED3\u6784\u4E0E\u9884\u671F\u4E0D\u4E00\u81F4\uFF0C\u5DF2\u8DF3\u8FC7`,
		);
	}
	if (skippedCount > 0) {
		warnings.push(
			`${skippedCount} \u6761\u70ED\u641C\u8BCD\u6761\u7F3A\u5C11\u53EF\u7528\u641C\u7D22\u8BCD\uFF0C\u5DF2\u8DF3\u8FC7`,
		);
	}
	const timestamp = toCount(raw.timestamp);
	const reportedTotal = toCount(raw.total_count);
	return {
		topics,
		rawReturnedCount,
		traceId: raw.seid !== void 0 ? String(raw.seid) : void 0,
		platformObservedAt: timestamp !== void 0 ? new Date(timestamp * 1e3).toISOString() : void 0,
		reportedTotal,
		warnings,
	};
}
var DEFAULT_UA4 = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/136 Safari/537.36";
var DEFAULT_BASE4 = "https://s.search.bilibili.com/";
var HOT_SEARCH_REFERER = "https://www.bilibili.com/";
var REQUEST_TIMEOUT_MS3 = 15e3;
async function fetchHotSearchList(ctx, params) {
	const baseUrl = ctx.baseUrl ?? DEFAULT_BASE4;
	void params.limit;
	const url = new URL("main/hotword", baseUrl).toString();
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS3);
	let response;
	try {
		response = await (ctx.fetchImpl ?? fetch)(url, {
			signal: controller.signal,
			headers: {
				"User-Agent": ctx.userAgent ?? DEFAULT_UA4,
				Referer: HOT_SEARCH_REFERER,
			},
		});
	} catch (error) {
		const timedOut = error instanceof DOMException && error.name === "AbortError";
		throw new BilibiliError({
			code: "hot_search_network_error",
			message: timedOut
				? `B \u7AD9\u70ED\u641C\u63A5\u53E3\u8BF7\u6C42\u8D85\u65F6\uFF08${REQUEST_TIMEOUT_MS3}ms\uFF09`
				: `B \u7AD9\u70ED\u641C\u63A5\u53E3\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25: ${error instanceof Error ? error.message : String(error)}`,
			retryable: true,
			cause: error,
		});
	} finally {
		clearTimeout(timer);
	}
	if (response.status === 412) {
		throw new BilibiliError({
			code: "hot_search_risk_control",
			message:
				"B \u7AD9\u70ED\u641C\u63A5\u53E3\u89E6\u53D1\u98CE\u63A7 (HTTP 412)\uFF0C\u7A0D\u540E\u91CD\u8BD5\u53EF\u80FD\u6062\u590D\uFF0C\u4F46\u4E0D\u5E94\u7ACB\u5373\u8FDE\u7EED\u91CD\u8BD5",
			httpStatus: 412,
			retryable: true,
		});
	}
	if (!response.ok) {
		throw new BilibiliError({
			code: "hot_search_http_error",
			message: `B \u7AD9\u70ED\u641C\u63A5\u53E3\u8BF7\u6C42\u5931\u8D25\uFF0CHTTP ${response.status}`,
			httpStatus: response.status,
			retryable: response.status >= 500 || response.status === 429,
		});
	}
	let json;
	try {
		json = await response.json();
	} catch (error) {
		throw new BilibiliError({
			code: "hot_search_invalid_json",
			message: "B \u7AD9\u70ED\u641C\u63A5\u53E3\u6CA1\u6709\u8FD4\u56DE\u6709\u6548 JSON",
			httpStatus: response.status,
			cause: error,
		});
	}
	let decoded;
	try {
		decoded = decodeHotSearchResponse(json);
	} catch (error) {
		throw new BilibiliError({
			code: "hot_search_invalid_response",
			message:
				"B \u7AD9\u70ED\u641C\u54CD\u5E94\u7ED3\u6784\u4E0E\u5F53\u524D\u9002\u914D\u5668\u9884\u671F\u4E0D\u4E00\u81F4",
			cause: error,
		});
	}
	if (decoded.code === -352 || decoded.code === -412) {
		throw new BilibiliError({
			code: "hot_search_risk_control",
			message: `B \u7AD9\u70ED\u641C\u63A5\u53E3\u89E6\u53D1\u98CE\u63A7 (code=${decoded.code})\uFF0C\u7A0D\u540E\u91CD\u8BD5\u53EF\u80FD\u6062\u590D\uFF0C\u4F46\u4E0D\u5E94\u7ACB\u5373\u8FDE\u7EED\u91CD\u8BD5`,
			apiCode: decoded.code,
			retryable: true,
		});
	}
	if (decoded.code !== 0) {
		throw new BilibiliError({
			code: "hot_search_api_error",
			message: `B \u7AD9\u70ED\u641C\u63A5\u53E3\u8FD4\u56DE\u9519\u8BEF code=${decoded.code}: ${decoded.message ?? "\u672A\u77E5\u9519\u8BEF"}`,
			apiCode: decoded.code,
			retryable: decoded.code === -509,
		});
	}
	return decoded;
}

// scripts/discovery/hot-searches.ts
var HotSearchesInputSchema = external_exports.object({
	/** 请求的词条数量, 默认 10, 第一版上限 10; 只影响一次请求的返回规模, 不触发额外请求. */
	limit: external_exports.number().int().min(1).max(10).default(10),
});
var HotSearchesToolErrorSchema = external_exports.object({
	/** 稳定程序错误码, 例如 hot_search_risk_control / hot_search_http_error / hot_search_invalid_response. */
	code: external_exports.string().min(1),
	/** 给人和 Agent 阅读的错误说明. */
	message: external_exports.string().min(1),
	/** 是否建议稍后重试; 风控场景为 true 但不应立即连续重试. */
	retryable: external_exports.boolean(),
	/** 可选 HTTP 状态. */
	httpStatus: external_exports.number().int().optional(),
	/** 可选 B 站业务 code. */
	apiCode: external_exports.number().int().optional(),
});
var HotSearchesOutputSchema = external_exports
	.object({
		/** 是否得到可处理的热搜响应; 空列表也算 success=true (状态在 acquisition 里区分 missing). */
		success: external_exports.boolean(),
		/** 当前热搜词条列表, 保留平台返回顺序; 空列表为 []. */
		topics: external_exports.array(HotSearchTopicSchema).default([]),
		/** 本次结果的观察时间; 热搜是当前快照, 结论只覆盖该时间窗口. */
		observedAt: IsoDateTimeSchema,
		/** 平台自身报告的观察时间；来源未提供时缺省。 */
		platformObservedAt: IsoDateTimeSchema.optional(),
		/** 平台报告的词条总数；来源未提供时缺省。 */
		reportedTotal: external_exports.number().int().nonnegative().optional(),
		/** 无论成功失败都必须返回本次采集记录. */
		acquisition: AcquisitionRecordSchema,
		/** 失败时的结构化错误; 成功时为空. */
		error: HotSearchesToolErrorSchema.optional(),
	})
	.superRefine((output, context) => {
		if (!output.success && !output.error) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["error"],
				message: "\u70ED\u641C\u83B7\u53D6\u5931\u8D25\u7ED3\u679C\u5FC5\u987B\u5305\u542B error",
			});
		}
		if (output.success && output.error) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["error"],
				message: "\u70ED\u641C\u83B7\u53D6\u6210\u529F\u7ED3\u679C\u4E0D\u5E94\u5305\u542B error",
			});
		}
	});
async function getBilibiliHotSearches(rawInput, dependencies = {}) {
	const input = HotSearchesInputSchema.parse(rawInput);
	const requestedAt = /* @__PURE__ */ new Date().toISOString();
	try {
		const raw = await fetchHotSearchList(
			{
				...(dependencies.fetchImpl !== void 0 ? { fetchImpl: dependencies.fetchImpl } : {}),
				baseUrl: dependencies.baseUrl,
			},
			{ limit: input.limit },
		);
		const normalized = normalizeHotSearchTopics(raw);
		const topics = normalized.topics.slice(0, input.limit);
		const warnings = [...normalized.warnings];
		const hasTopics = topics.length > 0;
		const status = !hasTopics ? "missing" : warnings.length > 0 ? "partial" : "success";
		const acquisition = AcquisitionRecordSchema.parse({
			dataKind: "hot_search_topics",
			status,
			source: "bilibili_web_api",
			requestedAt,
			completedAt: /* @__PURE__ */ new Date().toISOString(),
			itemCount: topics.length,
			message: !hasTopics
				? "\u70ED\u641C\u63A5\u53E3\u6210\u529F\u4F46\u6CA1\u6709\u8FD4\u56DE\u8BCD\u6761"
				: warnings.length > 0
					? "\u70ED\u641C\u5217\u8868\u83B7\u53D6\u6210\u529F\uFF0C\u4F46\u5B58\u5728\u5B57\u6BB5\u7F3A\u53E3"
					: "\u70ED\u641C\u5217\u8868\u83B7\u53D6\u6210\u529F",
			warnings,
			metadata: {
				limit: input.limit,
				rawReturnedCount: normalized.rawReturnedCount,
				...(normalized.traceId !== void 0 ? { traceId: normalized.traceId } : {}),
				// 快照性质提示: 供 Agent 在回答中表述来源机制边界 (搜索关注度词条, 非事件背景).
				snapshotNature: "platform_hot_search_snapshot",
			},
		});
		return HotSearchesOutputSchema.parse({
			success: true,
			topics,
			observedAt: /* @__PURE__ */ new Date().toISOString(),
			...(normalized.platformObservedAt !== void 0 ? { platformObservedAt: normalized.platformObservedAt } : {}),
			...(normalized.reportedTotal !== void 0 ? { reportedTotal: normalized.reportedTotal } : {}),
			acquisition,
		});
	} catch (error) {
		const normalized = toBilibiliError(error);
		const completedAt = /* @__PURE__ */ new Date().toISOString();
		const acquisition = AcquisitionRecordSchema.parse({
			dataKind: "hot_search_topics",
			status: "failed",
			source: "bilibili_web_api",
			requestedAt,
			completedAt,
			reasonCode: normalized.code,
			message: `\u70ED\u641C\u5217\u8868\u83B7\u53D6\u5931\u8D25: ${normalized.message}`,
			warnings: [],
			metadata: {
				limit: input.limit,
				retryable: normalized.retryable,
				httpStatus: normalized.httpStatus,
				apiCode: normalized.apiCode,
			},
		});
		return HotSearchesOutputSchema.parse({
			success: false,
			topics: [],
			observedAt: completedAt,
			acquisition,
			error: {
				code: normalized.code,
				message: normalized.message,
				retryable: normalized.retryable,
				...(normalized.httpStatus !== void 0 ? { httpStatus: normalized.httpStatus } : {}),
				...(normalized.apiCode !== void 0 ? { apiCode: normalized.apiCode } : {}),
			},
		});
	}
}

// scripts/discovery/bilibili-related-raw-schema.ts
var RawRelatedOwnerSchema = external_exports
	.object({
		/** UP 主 mid; 可能超出安全整数, 统一以字符串保留. */
		mid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** UP 主昵称. */
		name: external_exports.string().optional(),
		/** UP 主头像地址. */
		face: external_exports.string().optional(),
	})
	.passthrough();
var RawRelatedStatSchema = external_exports
	.object({
		/** 播放量. */
		view: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 弹幕数. */
		danmaku: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 收藏数. */
		favorite: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 点赞数. */
		like: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 评论数. */
		reply: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 投币数. */
		coin: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 分享数. */
		share: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
	})
	.passthrough();
var RawRelatedVideoItemSchema = external_exports
	.object({
		/** BV 号; OGV 条目可能缺失, 缺失时该条目无法定位视频身份. */
		bvid: external_exports.string().optional(),
		/** 稿件 aid; 可能超出安全整数, 不参与业务身份. */
		aid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 标题; 不带高亮标记. 真实响应必带, 缺失视为条目结构异常 (由 safeParse 计数). */
		title: external_exports.string(),
		/** 简介; 实测可能为空字符串. */
		desc: external_exports.string().optional(),
		/** 封面地址, 实测为 http 绝对地址. */
		pic: external_exports.string().optional(),
		/** 时长, 秒; 真实响应为数值. */
		duration: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 发布时间, Unix 秒. */
		pubdate: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 分区 ID. */
		tid: external_exports.union([external_exports.number(), external_exports.string()]).optional(),
		/** 分区名称, 例如"三农". */
		tname: external_exports.string().optional(),
		/** 作者信息. */
		owner: RawRelatedOwnerSchema.optional(),
		/** 统计信息. */
		stat: RawRelatedStatSchema.optional(),
		/** 推荐理由; 实测恒为空字符串, schema 仍保留以兼容平台变化. */
		rcmd_reason: external_exports.string().optional(),
		/** 是否为 OGV (番剧/影视等) 条目; 原样保留供适配层判断与 Agent 参考. */
		is_ogv: external_exports.boolean().optional(),
		/** OGV 条目的跳转地址 (bangumi 播放页); 出现时通常没有 bvid. */
		redirect_url: external_exports.string().optional(),
	})
	.passthrough();
var RawRelatedResponseSchema = external_exports
	.object({
		/** 0 表示成功; -400 表示 bvid/aid 缺失或无效 (实测); -352/-412 为风控码. */
		code: external_exports.number().int(),
		message: external_exports.string().optional(),
		// 注意: Zod 的 .default 只在 undefined 时生效, null 会被 nullish 原样放行,
		// 因此用 transform 把 null 一并归一为 [], 让下游永远拿到数组.
		data: external_exports
			.array(external_exports.unknown())
			.nullish()
			.transform((v) => v ?? []),
	})
	.passthrough();
function decodeRelatedResponse(rawJson) {
	return RawRelatedResponseSchema.parse(rawJson);
}

// scripts/discovery/bilibili-related-adapter.ts
function candidateFromRaw3(item, position) {
	if (item.bvid === void 0 || !BVID_PATTERN2.test(item.bvid)) {
		return void 0;
	}
	const title = item.title?.trim();
	if (!title) {
		return void 0;
	}
	const coverUrl = item.pic !== void 0 ? normalizeProtocolRelativeUrl(item.pic) : void 0;
	const avatarUrl = item.owner?.face !== void 0 ? normalizeProtocolRelativeUrl(item.owner.face) : void 0;
	const stat2 = item.stat;
	const stats = {
		viewCount: toCount(stat2?.view),
		danmakuCount: toCount(stat2?.danmaku),
		favoriteCount: toCount(stat2?.favorite),
		likeCount: toCount(stat2?.like),
		replyCount: toCount(stat2?.reply),
		coinCount: toCount(stat2?.coin),
		shareCount: toCount(stat2?.share),
	};
	const hasStats = Object.values(stats).some((value) => value !== void 0);
	const categoryId = toCount(item.tid);
	const categoryName = item.tname?.trim();
	const hasCategory = categoryId !== void 0 || (categoryName !== void 0 && categoryName.length > 0);
	const reason = item.rcmd_reason?.trim();
	const discoveryReason = reason !== void 0 && reason.length > 0 ? reason : void 0;
	const parsed = VideoCandidateSchema.safeParse({
		video: { bvid: item.bvid },
		title,
		...(item.desc !== void 0 && item.desc.trim().length > 0 ? { description: item.desc.trim() } : {}),
		...(item.owner !== void 0
			? {
					author: {
						userId: item.owner.mid !== void 0 ? String(item.owner.mid) : void 0,
						name: item.owner.name,
						...(avatarUrl !== void 0 ? { avatarUrl } : {}),
					},
				}
			: {}),
		publishedAt: toCount(item.pubdate),
		durationSeconds: toCount(item.duration),
		...(coverUrl !== void 0 ? { coverUrl } : {}),
		tags: [],
		...(hasStats ? { stats } : {}),
		position,
		sourceUrl: `https://www.bilibili.com/video/${item.bvid}/`,
		...(hasCategory
			? {
					category: {
						...(categoryId !== void 0 ? { id: categoryId } : {}),
						...(categoryName !== void 0 && categoryName.length > 0 ? { name: categoryName } : {}),
					},
				}
			: {}),
		...(discoveryReason !== void 0 ? { discoveryReason } : {}),
	});
	if (!parsed.success) {
		return void 0;
	}
	return parsed.data;
}
function normalizeRelatedResults(raw, seedIdentity) {
	const items = raw.data;
	const rawReturnedCount = items.length;
	const candidates = [];
	const seenBvids = /* @__PURE__ */ new Set();
	let unparseableCount = 0;
	let skippedCount = 0;
	let seedFilteredCount = 0;
	let duplicateRemovedCount = 0;
	let unsafeAidComparisonCount = 0;
	for (let index = 0; index < items.length; index += 1) {
		const position = index + 1;
		const itemResult = RawRelatedVideoItemSchema.safeParse(items[index]);
		if (!itemResult.success) {
			unparseableCount += 1;
			continue;
		}
		const item = itemResult.data;
		const matchesSeedBvid = seedIdentity.bvid !== void 0 && item.bvid === seedIdentity.bvid;
		let matchesSeedAid = false;
		if (seedIdentity.aid !== void 0 && item.aid !== void 0) {
			if (typeof item.aid === "string") {
				matchesSeedAid = item.aid === seedIdentity.aid;
			} else if (Number.isSafeInteger(item.aid)) {
				matchesSeedAid = String(item.aid) === seedIdentity.aid;
			} else {
				unsafeAidComparisonCount += 1;
			}
		}
		if (matchesSeedBvid || matchesSeedAid) {
			seedFilteredCount += 1;
			continue;
		}
		const candidate = candidateFromRaw3(item, position);
		if (candidate === void 0) {
			skippedCount += 1;
			continue;
		}
		if (seenBvids.has(candidate.video.bvid)) {
			duplicateRemovedCount += 1;
			continue;
		}
		seenBvids.add(candidate.video.bvid);
		candidates.push(candidate);
	}
	if (rawReturnedCount > 0 && unparseableCount === rawReturnedCount) {
		throw new BilibiliError({
			code: "related_invalid_response",
			message: `B \u7AD9\u5173\u8054\u63A8\u8350\u63A5\u53E3\u8FD4\u56DE ${rawReturnedCount} \u6761\u7ED3\u679C, \u4F46\u5168\u90E8\u65E0\u6CD5\u6309\u89C6\u9891\u6761\u76EE\u89E3\u6790`,
		});
	}
	const warnings = [];
	if (seedFilteredCount > 0) {
		warnings.push(
			"\u5E73\u53F0\u8FD4\u56DE\u4E86\u79CD\u5B50\u89C6\u9891\u81EA\u8EAB\uFF0C\u5DF2\u786E\u5B9A\u6027\u8FC7\u6EE4",
		);
	}
	if (duplicateRemovedCount > 0) {
		warnings.push(
			`${duplicateRemovedCount} \u6761\u5173\u8054\u6761\u76EE BV \u53F7\u91CD\u590D\uFF0C\u5DF2\u4FDD\u7559\u9996\u6B21\u51FA\u73B0`,
		);
	}
	if (unsafeAidComparisonCount > 0) {
		warnings.push(
			`${unsafeAidComparisonCount} \u6761\u5173\u8054\u6761\u76EE\u7684 aid \u8D85\u51FA\u5B89\u5168\u6574\u6570\u8303\u56F4\uFF0C\u65E0\u6CD5\u53EF\u9760\u6838\u5BF9 av \u79CD\u5B50\u8EAB\u4EFD`,
		);
	}
	if (unparseableCount > 0) {
		warnings.push(
			`${unparseableCount} \u6761\u5173\u8054\u6761\u76EE\u7ED3\u6784\u4E0E\u9884\u671F\u4E0D\u4E00\u81F4\uFF0C\u5DF2\u8DF3\u8FC7`,
		);
	}
	if (skippedCount > 0) {
		warnings.push(
			`${skippedCount} \u6761\u5173\u8054\u6761\u76EE\u7F3A\u5C11 BV \u53F7\u6216\u6807\u9898\uFF08\u53EF\u80FD\u5305\u542B OGV \u756A\u5267\u6761\u76EE\uFF09\uFF0C\u5DF2\u8DF3\u8FC7`,
		);
	}
	return {
		candidates,
		rawReturnedCount,
		seedFilteredCount,
		duplicateRemovedCount,
		warnings,
	};
}
var DEFAULT_UA5 = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/136 Safari/537.36";
var DEFAULT_BASE5 = "https://api.bilibili.com/";
var RELATED_REFERER = "https://www.bilibili.com/";
var REQUEST_TIMEOUT_MS4 = 15e3;
async function fetchRelatedList(ctx, seed) {
	const baseUrl = ctx.baseUrl ?? DEFAULT_BASE5;
	const seedQuery =
		seed.kind === "bvid" ? `bvid=${encodeURIComponent(seed.bvid)}` : `aid=${encodeURIComponent(seed.aid)}`;
	const url = `${baseUrl}x/web-interface/archive/related?${seedQuery}`;
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS4);
	let response;
	try {
		response = await (ctx.fetchImpl ?? fetch)(url, {
			signal: controller.signal,
			headers: {
				"User-Agent": ctx.userAgent ?? DEFAULT_UA5,
				Referer: RELATED_REFERER,
			},
		});
	} catch (error) {
		const timedOut = error instanceof DOMException && error.name === "AbortError";
		throw new BilibiliError({
			code: "related_network_error",
			message: timedOut
				? `B \u7AD9\u5173\u8054\u63A8\u8350\u63A5\u53E3\u8BF7\u6C42\u8D85\u65F6\uFF08${REQUEST_TIMEOUT_MS4}ms\uFF09`
				: `B \u7AD9\u5173\u8054\u63A8\u8350\u63A5\u53E3\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25: ${error instanceof Error ? error.message : String(error)}`,
			retryable: true,
			cause: error,
		});
	} finally {
		clearTimeout(timer);
	}
	if (response.status === 412) {
		throw new BilibiliError({
			code: "related_risk_control",
			message:
				"B \u7AD9\u5173\u8054\u63A8\u8350\u63A5\u53E3\u89E6\u53D1\u98CE\u63A7 (HTTP 412)\uFF0C\u7A0D\u540E\u91CD\u8BD5\u53EF\u80FD\u6062\u590D\uFF0C\u4F46\u4E0D\u5E94\u7ACB\u5373\u8FDE\u7EED\u91CD\u8BD5",
			httpStatus: 412,
			retryable: true,
		});
	}
	if (!response.ok) {
		throw new BilibiliError({
			code: "related_http_error",
			message: `B \u7AD9\u5173\u8054\u63A8\u8350\u63A5\u53E3\u8BF7\u6C42\u5931\u8D25\uFF0CHTTP ${response.status}`,
			httpStatus: response.status,
			retryable: response.status >= 500 || response.status === 429,
		});
	}
	let json;
	try {
		json = await response.json();
	} catch (error) {
		throw new BilibiliError({
			code: "related_invalid_json",
			message: "B \u7AD9\u5173\u8054\u63A8\u8350\u63A5\u53E3\u6CA1\u6709\u8FD4\u56DE\u6709\u6548\u7684 JSON",
			httpStatus: response.status,
			cause: error,
		});
	}
	let decoded;
	try {
		decoded = decodeRelatedResponse(json);
	} catch (error) {
		throw new BilibiliError({
			code: "related_invalid_response",
			message:
				"B \u7AD9\u5173\u8054\u63A8\u8350\u54CD\u5E94\u7ED3\u6784\u4E0E\u5F53\u524D\u9002\u914D\u5668\u9884\u671F\u4E0D\u4E00\u81F4",
			cause: error,
		});
	}
	if (decoded.code === -352 || decoded.code === -412) {
		throw new BilibiliError({
			code: "related_risk_control",
			message: `B \u7AD9\u5173\u8054\u63A8\u8350\u63A5\u53E3\u89E6\u53D1\u98CE\u63A7 (code=${decoded.code})\uFF0C\u7A0D\u540E\u91CD\u8BD5\u53EF\u80FD\u6062\u590D\uFF0C\u4F46\u4E0D\u5E94\u7ACB\u5373\u8FDE\u7EED\u91CD\u8BD5`,
			apiCode: decoded.code,
			retryable: true,
		});
	}
	if (decoded.code !== 0) {
		throw new BilibiliError({
			code: "related_api_error",
			// -400 实测为 bvid/aid 缺失或无效: 重试同一输入没有意义.
			message: `B \u7AD9\u5173\u8054\u63A8\u8350\u63A5\u53E3\u8FD4\u56DE\u9519\u8BEF code=${decoded.code}: ${decoded.message ?? "\u672A\u77E5\u9519\u8BEF"}`,
			apiCode: decoded.code,
			retryable: decoded.code === -509,
		});
	}
	return decoded;
}

// scripts/discovery/related-videos.ts
var RelatedVideosInputSchema = external_exports.object({
	/** 种子视频: B站视频 URL、BV号或 av号; 短链会被展开一次. */
	video: external_exports.string().min(1),
	/** 本地截取上限; 默认 20, 第一版上限 40 (平台单次实测返回约 40 条). */
	limit: external_exports.number().int().min(1).max(40).default(20),
});
var RelatedVideosToolErrorSchema = external_exports.object({
	/** 稳定程序错误码, 例如 related_risk_control / related_http_error / related_invalid_response. */
	code: external_exports.string().min(1),
	/** 给人和 Agent 阅读的错误说明. */
	message: external_exports.string().min(1),
	/** 是否建议稍后重试; 风控场景为 true 但不应立即连续重试. */
	retryable: external_exports.boolean(),
	/** 可选 HTTP 状态. */
	httpStatus: external_exports.number().int().optional(),
	/** 可选 B 站业务 code. */
	apiCode: external_exports.number().int().optional(),
});
var RelatedVideosOutputSchema = external_exports
	.object({
		/** 是否得到可处理的关联推荐响应; 空列表也算 success=true (状态在 acquisition 里区分 missing). */
		success: external_exports.boolean(),
		/**
		 * 种子视频引用.
		 * 输入是 BV 号 / 视频 URL 时必带; 输入只有 av 号时平台关联接口可用 aid 请求,
		 * 但本 Tool 不再额外调用详情接口换取 bvid, 此时缺省并在 acquisition.metadata 记录 seedAid.
		 */
		seedVideo: VideoRefSchema.optional(),
		/** 关联候选列表, 保留平台返回顺序; 已过滤种子自身与重复 BV 号; 空列表为 []. */
		candidates: external_exports.array(VideoCandidateSchema).default([]),
		/** 平台原始返回条数 (确定性整理与本地截取前). */
		returnedCount: external_exports.number().int().nonnegative(),
		/** 本次结果的观察时间; 关联推荐是当前快照, 结论只覆盖该时间窗口. */
		observedAt: IsoDateTimeSchema,
		/** 无论成功失败都必须返回本次采集记录. */
		acquisition: AcquisitionRecordSchema,
		/** 失败时的结构化错误; 成功时为空. */
		error: RelatedVideosToolErrorSchema.optional(),
	})
	.superRefine((output, context) => {
		if (!output.success && !output.error) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["error"],
				message: "\u5173\u8054\u63A8\u8350\u83B7\u53D6\u5931\u8D25\u7ED3\u679C\u5FC5\u987B\u5305\u542B error",
			});
		}
		if (output.success && output.error) {
			context.addIssue({
				code: external_exports.ZodIssueCode.custom,
				path: ["error"],
				message: "\u5173\u8054\u63A8\u8350\u83B7\u53D6\u6210\u529F\u7ED3\u679C\u4E0D\u5E94\u5305\u542B error",
			});
		}
	});
function makeFailedOutput(params) {
	const completedAt = /* @__PURE__ */ new Date().toISOString();
	const acquisition = AcquisitionRecordSchema.parse({
		dataKind: "related_video_candidates",
		status: "failed",
		source: params.source ?? "bilibili_web_api",
		requestedAt: params.requestedAt,
		completedAt,
		reasonCode: params.normalized.code,
		message:
			params.source === "local_validation"
				? `\u5173\u8054\u63A8\u8350\u8F93\u5165\u6821\u9A8C\u672A\u901A\u8FC7: ${params.normalized.message}`
				: `\u5173\u8054\u63A8\u8350\u83B7\u53D6\u5931\u8D25: ${params.normalized.message}`,
		warnings: [],
		metadata: {
			limit: params.input.limit,
			retryable: params.normalized.retryable,
			...(params.normalized.httpStatus !== void 0 ? { httpStatus: params.normalized.httpStatus } : {}),
			...(params.normalized.apiCode !== void 0 ? { apiCode: params.normalized.apiCode } : {}),
			...params.metadata,
		},
	});
	return RelatedVideosOutputSchema.parse({
		success: false,
		candidates: [],
		returnedCount: 0,
		observedAt: completedAt,
		acquisition,
		error: {
			code: params.normalized.code,
			message: params.normalized.message,
			retryable: params.normalized.retryable,
			...(params.normalized.httpStatus !== void 0 ? { httpStatus: params.normalized.httpStatus } : {}),
			...(params.normalized.apiCode !== void 0 ? { apiCode: params.normalized.apiCode } : {}),
		},
	});
}
async function getBilibiliRelatedVideos(rawInput, dependencies = {}) {
	const input = RelatedVideosInputSchema.parse(rawInput);
	const requestedAt = /* @__PURE__ */ new Date().toISOString();
	const client = dependencies.client ?? new BilibiliClient();
	let resolvedInput;
	try {
		resolvedInput = await resolveBilibiliVideoInput(input.video, client);
	} catch (error) {
		const normalized = toBilibiliError(error);
		return makeFailedOutput({
			input,
			requestedAt,
			normalized,
			metadata: { seedInput: input.video },
			source: normalized.code === "invalid_video_input" ? "local_validation" : "bilibili_web_api",
		});
	}
	const seedBvid = resolvedInput.kind === "bvid" ? resolvedInput.bvid : void 0;
	const seedAid = resolvedInput.kind === "aid" ? resolvedInput.aid : void 0;
	const seedMetadata = seedBvid !== void 0 ? { seedBvid } : { seedAid };
	try {
		const raw = await fetchRelatedList(
			{
				...(dependencies.fetchImpl !== void 0 ? { fetchImpl: dependencies.fetchImpl } : {}),
				baseUrl: dependencies.baseUrl,
			},
			seedBvid !== void 0 ? { kind: "bvid", bvid: seedBvid } : { kind: "aid", aid: seedAid },
		);
		const normalized = normalizeRelatedResults(raw, {
			...(seedBvid !== void 0 ? { bvid: seedBvid } : {}),
			...(seedAid !== void 0 ? { aid: seedAid } : {}),
		});
		const candidates = normalized.candidates.slice(0, input.limit);
		const hasCandidates = candidates.length > 0;
		const status = !hasCandidates ? "missing" : normalized.warnings.length > 0 ? "partial" : "success";
		const acquisition = AcquisitionRecordSchema.parse({
			dataKind: "related_video_candidates",
			status,
			source: "bilibili_web_api",
			requestedAt,
			completedAt: /* @__PURE__ */ new Date().toISOString(),
			itemCount: candidates.length,
			message: !hasCandidates
				? "\u5173\u8054\u63A8\u8350\u63A5\u53E3\u6210\u529F\u4F46\u6CA1\u6709\u8FD4\u56DE\u5019\u9009"
				: normalized.warnings.length > 0
					? "\u5173\u8054\u63A8\u8350\u83B7\u53D6\u6210\u529F\uFF0C\u4F46\u5B58\u5728\u6761\u76EE\u7F3A\u53E3"
					: "\u5173\u8054\u63A8\u8350\u83B7\u53D6\u6210\u529F",
			warnings: normalized.warnings,
			metadata: {
				limit: input.limit,
				rawReturnedCount: normalized.rawReturnedCount,
				// 快照性质提示: 关联推荐是平台推荐邻接关系, 不是主题等价或代表性抽样.
				snapshotNature: "platform_related_recommendation",
				...seedMetadata,
			},
		});
		return RelatedVideosOutputSchema.parse({
			success: true,
			...(seedBvid !== void 0 ? { seedVideo: { bvid: seedBvid } } : {}),
			candidates,
			returnedCount: normalized.rawReturnedCount,
			observedAt: /* @__PURE__ */ new Date().toISOString(),
			acquisition,
		});
	} catch (error) {
		return makeFailedOutput({
			input,
			requestedAt,
			normalized: toBilibiliError(error),
			metadata: seedMetadata,
		});
	}
}

// scripts/cli/subtitle/agent-output.ts
function toAgentSubtitleOutput(result) {
	return {
		success: result.success,
		outcome: result.outcome,
		video: result.video,
		transcript: result.transcript
			? {
					source: result.transcript.source,
					language: result.transcript.language,
					cid: result.transcript.cid,
					provider: result.transcript.provider,
					complete: result.transcript.complete,
					segments: result.transcript.segments.map((segment, index) => ({
						segmentNumber: index + 1,
						startSeconds: segment.startSeconds,
						endSeconds: segment.endSeconds,
						text: segment.text,
					})),
				}
			: void 0,
		acquisition: {
			status: result.acquisition.status,
			reasonCode: result.acquisition.reasonCode,
			message: result.acquisition.message,
			itemCount: result.acquisition.itemCount,
			warnings: result.acquisition.warnings,
		},
		availableTracks: result.availableTracks,
		processing: result.processing
			? {
					method: result.processing.method,
					warnings: result.processing.warnings.map((warning) => ({
						code: warning.code,
						message: warning.message,
					})),
					stats: result.processing.stats,
				}
			: void 0,
		pageChoices: result.pageChoices,
		fallback: result.fallback,
		error: result.error,
		setupHint: result.setupHint,
	};
}

// scripts/cli/danmaku/agent-output.ts
function toAgentDanmakuOutput(result) {
	return {
		success: result.success,
		outcome: result.outcome,
		video: result.video,
		danmaku: result.danmaku
			? {
					source: "bilibili_danmaku",
					language: result.danmaku.language,
					cid: result.danmaku.cid,
					total: result.danmaku.total,
					segmentCount: result.danmaku.segmentCount,
					complete: result.danmaku.complete,
					segments: result.danmaku.segments.map((segment, index) => ({
						segmentNumber: index + 1,
						startSeconds: segment.startSeconds,
						text: segment.text,
						mode: segment.mode,
						color: segment.color,
						sendTime: segment.sendTime,
						midHash: segment.midHash,
					})),
				}
			: void 0,
		acquisition: {
			status: result.acquisition.status,
			reasonCode: result.acquisition.reasonCode,
			message: result.acquisition.message,
			itemCount: result.acquisition.itemCount,
			warnings: result.acquisition.warnings,
		},
		pageChoices: result.pageChoices,
		error: result.error,
	};
}

// scripts/cli/comments/agent-output.ts
function toAgentCommentsOutput(result) {
	if (!result.success) {
		return {
			success: false,
			outcome: result.outcome,
			...(result.error ? { error: result.error } : {}),
			...(result.video ? { video: result.video } : {}),
		};
	}
	const collection = result.collection;
	if (!collection) {
		return {
			success: true,
			outcome: result.outcome,
			video: result.video,
			collection: null,
		};
	}
	const sampled = collection.comments.map((c) => ({
		id: c.id,
		content: c.content,
		likeCount: c.likeCount,
		replyCount: c.replyCount,
		isPinned: c.isPinned,
		publishedAt: c.publishedAt,
		user: c.user ? { userId: c.user.userId, name: c.user.name } : void 0,
		repliesPreview: c.replies.length > 0 ? c.replies.length : 0,
		repliesComplete: c.repliesComplete,
	}));
	return {
		success: true,
		outcome: result.outcome,
		video: result.video,
		acquisition: {
			status: result.acquisition.status,
			itemCount: result.acquisition.itemCount,
			warnings: result.acquisition.warnings,
		},
		collection: {
			totalReturned: collection.comments.length,
			totalReported: collection.totalReported,
			complete: collection.complete,
			samplingStrategy: collection.samplingStrategy,
			sampled,
			nextCursor: result.nextCursor,
		},
	};
}

// scripts/cli/discovery/agent-output.ts
function compactCandidate(candidate) {
	return {
		video: candidate.video,
		title: candidate.title,
		author: candidate.author ? { userId: candidate.author.userId, name: candidate.author.name } : void 0,
		publishedAt: candidate.publishedAt,
		durationSeconds: candidate.durationSeconds,
		tags: candidate.tags,
		stats: candidate.stats,
		position: candidate.position,
		sourceUrl: candidate.sourceUrl,
		category: candidate.category,
		discoveryReason: candidate.discoveryReason,
	};
}
function compactAcquisition(acquisition) {
	return {
		status: acquisition.status,
		reasonCode: acquisition.reasonCode,
		message: acquisition.message,
		itemCount: acquisition.itemCount,
		warnings: acquisition.warnings,
	};
}
function toAgentSearchVideosOutput(result) {
	return {
		success: result.success,
		query: result.query,
		candidates: result.candidates.map(compactCandidate),
		pageInfo: result.pageInfo,
		reportedTotal: result.reportedTotal,
		observedAt: result.observedAt,
		acquisition: compactAcquisition(result.acquisition),
		error: result.error,
	};
}
function toAgentPopularVideosOutput(result) {
	return {
		success: result.success,
		candidates: result.candidates.map(compactCandidate),
		pageInfo: result.pageInfo,
		observedAt: result.observedAt,
		acquisition: compactAcquisition(result.acquisition),
		error: result.error,
	};
}
function toAgentHotSearchesOutput(result) {
	return {
		success: result.success,
		topics: result.topics,
		observedAt: result.observedAt,
		platformObservedAt: result.platformObservedAt,
		reportedTotal: result.reportedTotal,
		acquisition: compactAcquisition(result.acquisition),
		error: result.error,
	};
}
function toAgentRelatedVideosOutput(result) {
	return {
		success: result.success,
		seedVideo: result.seedVideo,
		candidates: result.candidates.map(compactCandidate),
		returnedCount: result.returnedCount,
		observedAt: result.observedAt,
		acquisition: compactAcquisition(result.acquisition),
		error: result.error,
	};
}

// scripts/cli/commands/tool.ts
var TOOL_MAP = {
	metadata: {
		functionName: "getBilibiliMetadata",
		run: getBilibiliMetadata,
	},
	subtitle: {
		functionName: "getBilibiliSubtitle",
		run: getBilibiliSubtitle,
		compact: toAgentSubtitleOutput,
	},
	danmaku: {
		functionName: "getBilibiliDanmaku",
		run: getBilibiliDanmaku,
		compact: toAgentDanmakuOutput,
	},
	comments: {
		functionName: "getBilibiliComments",
		run: getBilibiliComments,
		compact: toAgentCommentsOutput,
	},
	"comment-replies": {
		functionName: "getBilibiliCommentReplies",
		run: getBilibiliCommentReplies,
	},
	frames: {
		functionName: "getBilibiliFrames",
		run: getBilibiliFrames,
	},
	"search-videos": {
		functionName: "searchBilibiliVideos",
		run: searchBilibiliVideos,
		compact: toAgentSearchVideosOutput,
	},
	"popular-videos": {
		functionName: "getBilibiliPopularVideos",
		run: getBilibiliPopularVideos,
		compact: toAgentPopularVideosOutput,
	},
	"hot-searches": {
		functionName: "getBilibiliHotSearches",
		run: getBilibiliHotSearches,
		compact: toAgentHotSearchesOutput,
	},
	"related-videos": {
		functionName: "getBilibiliRelatedVideos",
		run: getBilibiliRelatedVideos,
		compact: toAgentRelatedVideosOutput,
	},
};
var TOOL_NAMES = Object.keys(TOOL_MAP);
var TOOL_USAGE = `Usage: tool <tool-name> <input-json>

Available tools:
${Object.keys(TOOL_MAP)
	.map((k) => `  - ${k.padEnd(18)} -> ${TOOL_MAP[k].functionName}`)
	.join("\n")}

Input: JSON \u5B57\u7B26\u4E32 (e.g. '{"video":"BV1xx411c7mD"}')
Option: --compact\uFF08\u652F\u6301 subtitle / danmaku / comments \u53CA\u56DB\u4E2A discovery Tool\uFF09
Output: \u5B8C\u6574 Tool \u7ED3\u679C JSON \u5230 stdout, \u9519\u8BEF JSON \u5230 stderr
`;
async function runToolCommand(args) {
	const toolName = args[0];
	const inputJson = args[1];
	if (!toolName) {
		process.stderr.write(TOOL_USAGE);
		return 2;
	}
	if (!(toolName in TOOL_MAP)) {
		process.stderr.write(`Error: unknown tool "${toolName}"

`);
		process.stderr.write(TOOL_USAGE);
		return 2;
	}
	if (!inputJson) {
		process.stderr.write(`Error: missing <input-json> argument
`);
		process.stderr.write(TOOL_USAGE);
		return 2;
	}
	let input;
	try {
		input = JSON.parse(inputJson);
	} catch (e) {
		process.stderr.write(
			`Error: invalid JSON input: ${e.message}
`,
		);
		return 2;
	}
	const tool = TOOL_MAP[toolName];
	try {
		const compactRequested = args.slice(2).includes("--compact");
		if (compactRequested && !tool.compact) {
			process.stderr.write(`Error: tool "${toolName}" does not support --compact
`);
			return 2;
		}
		const cookie = bilibiliCookieFromEnv();
		const result = await tool.run(input, cookie ? { cookie, client: new BilibiliClient({ cookie }) } : {});
		const output = compactRequested ? tool.compact(result) : result;
		process.stdout.write(JSON.stringify(output, null, 2) + "\n");
		return 0;
	} catch (e) {
		const err = e;
		const errorOutput = {
			tool: toolName,
			error: err.name ?? "Error",
			message: err.message,
		};
		process.stderr.write(JSON.stringify(errorOutput, null, 2) + "\n");
		return 1;
	}
}

// scripts/cli/run-tool.ts
init_doctor();

// scripts/cli/commands/setup.ts
init_paths();
init_python_version();
import { execFile as execFile2, spawn as spawn5 } from "node:child_process";
import { promisify as promisify2 } from "node:util";
import { existsSync as existsSync4 } from "node:fs";
var execFileAsync2 = promisify2(execFile2);
var SETUP_USAGE = `Usage: setup <media|asr|all> [--plan] [--apply]

Phases:
  media     \u5B89\u88C5 ffmpeg (\u4F9B frames Tool + ASR audio extraction)
  asr       \u521B\u5EFA Python \u9694\u79BB venv + \u88C5 funasr/torch/modelscope
  all       \u7B49\u4EF7\u4E8E media + asr

Options:
  --plan     \u8F93\u51FA plan JSON \u540E\u9000\u51FA (\u9ED8\u8BA4)
  --apply    \u771F\u6267\u884C (macOS brew / Linux apt \u88C5 ffmpeg; venv + pip install)
  --json     (\u9ED8\u8BA4\u5C31\u662F JSON \u8F93\u51FA)

ffmpeg \u81EA\u52A8\u5B89\u88C5\u4EC5\u652F\u6301 brew \u4E0E apt\uFF1B\u5176\u5B83\u5E73\u53F0\u4F1A\u8FD4\u56DE\u624B\u52A8\u5B89\u88C5\u63D0\u793A\u3002
`;
function parseArgs2(args) {
	const phase = args[0];
	if (phase !== "media" && phase !== "asr" && phase !== "all") {
		process.stderr.write(SETUP_USAGE);
		process.exit(2);
	}
	let apply = false;
	for (let i = 1; i < args.length; i++) {
		const a = args[i];
		if (a === "--apply") {
			apply = true;
		} else if (a === "--plan") {
			apply = false;
		} else if (a === "--json") {
		} else if (a === "--help" || a === "-h") {
			process.stdout.write(SETUP_USAGE);
			process.exit(0);
		} else {
			process.stderr.write(`Error: unknown argument "${a}"
`);
			process.stderr.write(SETUP_USAGE);
			process.exit(2);
		}
	}
	return { phase, apply };
}
function buildMediaSteps(packageManager) {
	if (packageManager.kind === "unknown") {
		return [
			{
				step: "\u624B\u52A8\u51C6\u5907 ffmpeg \u4E0E ffprobe",
				scope: "system",
				description: packageManager.hint,
				requiresSudo: false,
				estimatedMB: 80,
				estimatedSeconds: 120,
				networkRequired: true,
			},
		];
	}
	return [
		{
			step: "\u68C0\u6D4B\u5305\u7BA1\u7406\u5668 (brew / apt)",
			scope: "system",
			description: `\u5DF2\u68C0\u6D4B\u5230 ${packageManager.kind}`,
			requiresSudo: false,
			estimatedMB: 0,
			estimatedSeconds: 2,
			networkRequired: false,
		},
		{
			step: "\u5B89\u88C5 ffmpeg",
			scope: "system",
			description: "macOS: brew install ffmpeg | Ubuntu/Debian: apt install ffmpeg",
			requiresSudo: packageManager.kind === "apt",
			estimatedMB: 80,
			estimatedSeconds: 60,
			networkRequired: true,
		},
		{
			step: "\u9A8C\u8BC1 ffmpeg \u53EF\u6267\u884C",
			scope: "user",
			description: "ffmpeg -version",
			requiresSudo: false,
			estimatedMB: 0,
			estimatedSeconds: 2,
			networkRequired: false,
		},
		{
			step: "\u9A8C\u8BC1 ffprobe \u53EF\u6267\u884C",
			scope: "user",
			description: "ffprobe -version",
			requiresSudo: false,
			estimatedMB: 0,
			estimatedSeconds: 2,
			networkRequired: false,
		},
	];
}
function buildAsrSteps() {
	return [
		{
			step: "\u68C0\u6D4B Python 3",
			scope: "system",
			description: `PATH \u627E python3 (\u8981\u6C42 >= ${ASR_PYTHON_MIN_VERSION})`,
			requiresSudo: false,
			estimatedMB: 0,
			estimatedSeconds: 2,
			networkRequired: false,
		},
		{
			step: "\u521B\u5EFA Skill \u4E13\u5C5E Python \u9694\u79BB venv",
			scope: "skill-data",
			description: `\u5728 ${dataPaths.asrVenv()} \u521B\u5EFA venv`,
			requiresSudo: false,
			estimatedMB: 50,
			estimatedSeconds: 30,
			networkRequired: false,
		},
		{
			step: "\u5728 venv \u91CC\u88C5\u9501\u7248\u672C\u4F9D\u8D56 (funasr / torch / modelscope)",
			scope: "skill-data",
			description: `pip install -r ${runtimePaths.requirementsLock()}`,
			requiresSudo: false,
			estimatedMB: 1500,
			estimatedSeconds: 300,
			networkRequired: true,
		},
		{
			step: "\u4E0B\u8F7D\u5E76\u6838\u9A8C\u56FA\u5B9A\u7248\u672C ASR \u6A21\u578B",
			scope: "skill-data",
			description: `\u6A21\u578B\u5199\u5165 ${dataPaths.asrModels()}\uFF0C\u72B6\u6001\u5199\u5165 ${dataPaths.stateFile()}`,
			requiresSudo: false,
			estimatedMB: 1e3,
			estimatedSeconds: 600,
			networkRequired: true,
		},
	];
}
function sumSteps(steps) {
	return steps.reduce(
		(acc, s) => ({
			totalMB: acc.totalMB + s.estimatedMB,
			totalSeconds: acc.totalSeconds + s.estimatedSeconds,
		}),
		{ totalMB: 0, totalSeconds: 0 },
	);
}
async function snapshotDoctor(phase) {
	const { checkMedia: checkMedia2, checkAsr: checkAsr2 } = await Promise.resolve().then(
		() => (init_doctor(), doctor_exports),
	);
	const caps = [];
	if (phase === "media" || phase === "asr" || phase === "all") caps.push(await checkMedia2());
	if (phase === "asr" || phase === "all") caps.push(await checkAsr2());
	return {
		capabilities: caps.map((c) => ({
			capability: c.capability,
			status: c.status,
			checks: c.checks,
		})),
	};
}
async function detectPackageManager() {
	try {
		await execFileAsync2("brew", ["--version"], { timeout: 5e3 });
		return { kind: "brew", cmd: "brew" };
	} catch {}
	try {
		await execFileAsync2("apt", ["--version"], { timeout: 5e3 });
		return { kind: "apt", cmd: "apt" };
	} catch {}
	return {
		kind: "unknown",
		hint: "\u672A\u68C0\u6D4B\u5230 brew (macOS) \u6216 apt (Ubuntu/Debian). \u5176\u5B83 OS (Windows / CentOS / Fedora) \u7559 V1.1.",
	};
}
function runCommandStreaming(cmd, args, options) {
	return new Promise((resolve) => {
		const start = Date.now();
		const realArgs = options.useSudo ? ["-n", cmd, ...args] : args;
		const realCmd = options.useSudo ? "sudo" : cmd;
		process.stderr.write(`[setup] ${options.label}: ${realCmd} ${realArgs.join(" ")}
`);
		const child = spawn5(realCmd, realArgs, {
			stdio: ["ignore", "pipe", "pipe"],
			env: process.env,
		});
		child.stdout?.on("data", (chunk) => {
			process.stderr.write(`  ${chunk
				.toString("utf-8")
				.replace(/\n(?!$)/g, "\n  ")
				.trimEnd()}
`);
		});
		child.stderr?.on("data", (chunk) => {
			process.stderr.write(`  ${chunk
				.toString("utf-8")
				.replace(/\n(?!$)/g, "\n  ")
				.trimEnd()}
`);
		});
		const timer = setTimeout(() => {
			child.kill("SIGTERM");
			setTimeout(() => child.kill("SIGKILL"), 5e3);
		}, options.timeoutMs);
		child.on("close", (code) => {
			clearTimeout(timer);
			const duration = Math.round((Date.now() - start) / 1e3);
			if (code === 0) {
				resolve({ ok: true, detail: `${realCmd} \u9000\u51FA 0`, durationSeconds: duration });
			} else {
				resolve({
					ok: false,
					detail: `${realCmd} \u9000\u51FA\u7801 ${code}${options.useSudo ? " (sudo -n \u5931\u8D25\u53EF\u80FD\u56E0\u4E3A\u9700\u8981\u5BC6\u7801, \u6539\u7528 sudo <cmd> \u624B\u52A8\u8DD1)" : ""}`,
					durationSeconds: duration,
				});
			}
		});
		child.on("error", (err) => {
			clearTimeout(timer);
			resolve({
				ok: false,
				detail: `spawn ${realCmd} \u5931\u8D25: ${err.message}`,
				durationSeconds: Math.round((Date.now() - start) / 1e3),
			});
		});
	});
}
async function applyMedia(doctorBefore) {
	const results = [];
	if (isMediaReady(doctorBefore)) {
		return [
			{
				step: "\u51C6\u5907 ffmpeg \u4E0E ffprobe",
				status: "skipped",
				detail:
					"doctor \u68C0\u67E5 media \u5DF2 ok\uFF0C\u65E0\u9700\u68C0\u6D4B\u5305\u7BA1\u7406\u5668\u6216\u91CD\u590D\u5B89\u88C5",
				durationSeconds: 0,
			},
		];
	}
	const pm = await detectPackageManager();
	if (pm.kind === "unknown") {
		results.push({
			step: "\u68C0\u6D4B\u5305\u7BA1\u7406\u5668",
			status: "failed",
			detail: pm.hint,
			durationSeconds: 0,
		});
		return results;
	}
	results.push({
		step: "\u68C0\u6D4B\u5305\u7BA1\u7406\u5668",
		status: "ok",
		detail: `\u68C0\u6D4B\u5230 ${pm.kind}`,
		durationSeconds: 1,
	});
	const installCmd = pm.kind === "brew" ? ["install", "ffmpeg"] : ["install", "-y", "ffmpeg"];
	const res = await runCommandStreaming(pm.cmd, installCmd, {
		label: "install ffmpeg",
		timeoutMs: 5 * 6e4,
		useSudo: pm.kind === "apt",
	});
	results.push({
		step: "\u5B89\u88C5 ffmpeg",
		status: res.ok ? "ok" : "failed",
		detail: res.detail,
		durationSeconds: res.durationSeconds,
	});
	if (!res.ok) return results;
	const verify = await runCommandStreaming("ffmpeg", ["-version"], {
		label: "verify ffmpeg",
		timeoutMs: 5e3,
		useSudo: false,
	});
	results.push({
		step: "\u9A8C\u8BC1 ffmpeg",
		status: verify.ok ? "ok" : "failed",
		detail: verify.detail,
		durationSeconds: verify.durationSeconds,
	});
	const verifyProbe = await runCommandStreaming("ffprobe", ["-version"], {
		label: "verify ffprobe",
		timeoutMs: 5e3,
		useSudo: false,
	});
	results.push({
		step: "\u9A8C\u8BC1 ffprobe",
		status: verifyProbe.ok ? "ok" : "failed",
		detail: verifyProbe.detail,
		durationSeconds: verifyProbe.durationSeconds,
	});
	return results;
}
function isMediaReady(snapshot) {
	const media = snapshot.capabilities.find((item) => item.capability === "media");
	return media?.checks.ffmpeg === "ok" && media.checks.ffprobe === "ok";
}
async function findSystemPython() {
	let hint =
		"\u672A\u627E\u5230 Python >= 3.10\u3002\u672C\u673A\u4F18\u5148\u4F7F\u7528 uv \u63D0\u4F9B\u7684 python3.12\uFF0C\u4E0D\u8981\u6C42 Windows py \u542F\u52A8\u5668\u3002";
	for (const cmd of asrSystemPythonCandidates()) {
		try {
			const { stdout } = await execFileAsync2(cmd, ["--version"], { timeout: 5e3, windowsHide: true });
			const parsed = parsePythonMajorMinor(stdout);
			if (!parsed || !isAsrPythonSupported(stdout)) {
				hint = `Python ${parsed ? parsed.version : stdout} \u592A\u8001, \u9700\u8981 ${ASR_PYTHON_MIN_VERSION}+`;
				continue;
			}
			return { kind: "python3", cmd, version: parsed.version };
		} catch (e) {
			const err = e;
			hint = err.code === "ENOENT" ? `\u672A\u627E\u5230 ${cmd}` : `${cmd} --version \u5931\u8D25: ${err.message}`;
		}
	}
	return { kind: "missing", hint };
}
async function applyAsr(doctorBefore) {
	const results = [];
	const asrBefore = doctorBefore.capabilities.find((c) => c.capability === "asr");
	const venvOk = asrBefore?.checks.isolatedVenv === "ok";
	const venvPath = dataPaths.asrVenv();
	const venvPython = dataPaths.asrVenvPython();
	const py = await findSystemPython();
	if (py.kind === "missing") {
		results.push({
			step: "\u68C0\u6D4B Python 3",
			status: "failed",
			detail: py.hint,
			durationSeconds: 1,
		});
		return results;
	}
	results.push({
		step: "\u68C0\u6D4B Python 3",
		status: "ok",
		detail: `python3 ${py.version}`,
		durationSeconds: 1,
	});
	if (venvOk || existsSync4(venvPython)) {
		results.push({
			step: "\u521B\u5EFA Python \u9694\u79BB venv",
			status: "skipped",
			detail: `venv \u5DF2\u5B58\u5728 (${venvPath})`,
			durationSeconds: 0,
		});
	} else {
		const res = await runCommandStreaming(py.cmd, ["-m", "venv", venvPath], {
			label: "create venv",
			timeoutMs: 6e4,
			useSudo: false,
		});
		results.push({
			step: "\u521B\u5EFA Python \u9694\u79BB venv",
			status: res.ok ? "ok" : "failed",
			detail: res.detail,
			durationSeconds: res.durationSeconds,
		});
		if (!res.ok) return results;
	}
	const reqLock = runtimePaths.requirementsLock();
	if (!existsSync4(reqLock)) {
		results.push({
			step: "\u88C5\u9501\u7248\u672C\u4F9D\u8D56",
			status: "failed",
			detail: `requirements.lock \u4E0D\u5B58\u5728: ${reqLock}`,
			durationSeconds: 0,
		});
		return results;
	}
	const pipRes = await runCommandStreaming(venvPython, ["-m", "pip", "install", "-r", reqLock], {
		label: "pip install requirements.lock",
		timeoutMs: 10 * 6e4,
		// 10 分钟
		useSudo: false,
	});
	results.push({
		step: "\u88C5\u9501\u7248\u672C\u4F9D\u8D56",
		status: pipRes.ok ? "ok" : "failed",
		detail: pipRes.detail,
		durationSeconds: pipRes.durationSeconds,
	});
	if (!pipRes.ok) return results;
	const importRes = await runCommandStreaming(
		venvPython,
		["-c", "import funasr, torchaudio; from funasr import AutoModel; print(funasr.__version__)"],
		{
			label: "verify funasr",
			timeoutMs: 3e4,
			useSudo: false,
		},
	);
	results.push({
		step: "\u9A8C\u8BC1 funasr import",
		status: importRes.ok ? "ok" : "failed",
		detail: importRes.detail,
		durationSeconds: importRes.durationSeconds,
	});
	if (!importRes.ok) return results;
	const prepareRes = await runCommandStreaming(
		venvPython,
		[
			runtimePaths.prepareModels(),
			"--manifest",
			runtimePaths.manifest(),
			"--models-dir",
			dataPaths.asrModels(),
			"--state-file",
			dataPaths.stateFile(),
		],
		{ label: "prepare pinned ASR models", timeoutMs: 30 * 6e4, useSudo: false },
	);
	results.push({
		step: "\u51C6\u5907\u56FA\u5B9A\u7248\u672C ASR \u6A21\u578B",
		status: prepareRes.ok ? "ok" : "failed",
		detail: prepareRes.detail,
		durationSeconds: prepareRes.durationSeconds,
	});
	return results;
}
async function runPlanMode(phase) {
	const doctorSnapshot = await snapshotDoctor(phase);
	const steps = [];
	const mediaReady = doctorSnapshot.capabilities.find((item) => item.capability === "media")?.status === "ok";
	const asrReady = doctorSnapshot.capabilities.find((item) => item.capability === "asr")?.status === "ok";
	if ((phase === "media" || phase === "asr" || phase === "all") && !mediaReady) {
		steps.push(...buildMediaSteps(await detectPackageManager()));
	}
	if ((phase === "asr" || phase === "all") && !asrReady) steps.push(...buildAsrSteps());
	const { totalMB, totalSeconds } = sumSteps(steps);
	const plan = {
		capability: phase,
		doctorSnapshot,
		steps,
		totalMB,
		totalSeconds,
		notes: [
			"Plan \u6A21\u5F0F: \u4EC5\u8F93\u51FA\u8981\u505A\u7684\u4E8B, \u4E0D\u771F\u6267\u884C",
			"Apply \u6A21\u5F0F: `setup <phase> --apply` \u771F\u8DD1\uFF1Bffmpeg \u81EA\u52A8\u5B89\u88C5\u4EC5\u652F\u6301 brew / apt\uFF0C\u5176\u5B83\u5E73\u53F0\u6309\u8BA1\u5212\u63D0\u793A\u624B\u52A8\u51C6\u5907",
			"Tool \u6C38\u8FDC\u4E0D\u81EA\u52A8 setup, \u53EA\u4F1A\u8FD4\u56DE setupHint \u5F15\u5BFC Agent \u8C03\u672C\u547D\u4EE4",
			"\u6A21\u578B\u53EA\u4F1A\u5728 --apply \u4E14\u7528\u6237\u5DF2\u660E\u786E\u6388\u6743\u540E\u4E0B\u8F7D\uFF1BTool \u8C03\u7528\u4E0D\u4F1A\u9690\u5F0F\u4E0B\u8F7D",
			...(steps.length === 0
				? ["\u6240\u9009\u80FD\u529B\u5DF2\u7ECF\u53EF\u7528\uFF0C\u65E0\u9700\u4FEE\u6539\u73AF\u5883"]
				: []),
		],
	};
	process.stdout.write(JSON.stringify(plan, null, 2) + "\n");
	return 0;
}
async function runApplyMode(phase) {
	const doctorBefore = await snapshotDoctor(phase);
	let stepResults = [];
	if (phase === "media" || phase === "asr" || phase === "all") {
		stepResults = stepResults.concat(await applyMedia(doctorBefore));
	}
	if (phase === "asr" || phase === "all") {
		stepResults = stepResults.concat(await applyAsr(doctorBefore));
	}
	const doctorAfter = await snapshotDoctor(phase);
	const overall = determineSetupOverall(phase, stepResults, doctorAfter);
	const result = {
		capability: phase,
		doctorBefore,
		steps: stepResults,
		doctorAfter,
		overall,
		notes: [
			"Apply \u6A21\u5F0F: \u771F\u6267\u884C\u4E86\u90E8\u5206\u6B65\u9AA4, \u5931\u8D25\u6B65\u9AA4\u7ED9\u51FA\u539F\u56E0",
			"\u8FD0\u884C\u6E05\u5355\u7248\u672C\u672A\u53D8\u5316\u65F6\u590D\u7528\u73B0\u6709 venv \u548C\u6A21\u578B\uFF1B\u5173\u952E\u6587\u4EF6\u4ECD\u7531 doctor \u5B9E\u9645\u6838\u9A8C",
		],
	};
	process.stdout.write(JSON.stringify(result, null, 2) + "\n");
	return overall === "ok" ? 0 : 1;
}
function determineSetupOverall(phase, steps, doctorAfter) {
	const required = phase === "media" ? ["media"] : ["media", "asr"];
	const requiredReady = required.every((capability) =>
		doctorAfter.capabilities.some((item) => item.capability === capability && item.status === "ok"),
	);
	const hasFailedStep = steps.some((step) => step.status === "failed");
	if (requiredReady && !hasFailedStep) return "ok";
	const hasUsableCapability = doctorAfter.capabilities.some((item) => item.status === "ok");
	const madeProgress = steps.some((step) => step.status === "ok" || step.status === "skipped");
	return hasUsableCapability || madeProgress ? "partial" : "failed";
}
async function runSetupCommand(args) {
	const opts = parseArgs2(args);
	if (opts.apply) {
		return runApplyMode(opts.phase);
	}
	return runPlanMode(opts.phase);
}

// scripts/cli/run-tool.ts
var USAGE = `Skill Runtime CLI \u7EDF\u4E00\u5165\u53E3.

Usage:
  node <skill-root>/scripts/cli.mjs <command> [args...]

Commands:
  doctor [--json] [--capability core|media|asr]
      \u68C0\u6D4B\u73AF\u5883\u72B6\u6001 (\u4E0D\u4FEE\u6539\u673A\u5668). \u9ED8\u8BA4\u4EBA\u7C7B\u53EF\u8BFB, --json \u7ED9 Agent \u8BFB.
  setup <media|asr|all> [--plan|--apply]
      \u8F93\u51FA plan JSON (\u9ED8\u8BA4) \u6216\u771F\u8DD1\uFF1Bffmpeg \u81EA\u52A8\u5B89\u88C5\u652F\u6301 macOS brew / Linux apt\uFF0C\u5176\u5B83\u5E73\u53F0\u8FD4\u56DE\u624B\u52A8\u63D0\u793A.
  tool <tool-name> <input-json>
      \u8C03\u5355\u4E2A Tool. \u5DE5\u5177\u540D: ${TOOL_NAMES.join(", ")}.
  help
      \u663E\u793A\u672C usage.
`;
var COMMANDS = [
	{ name: "doctor", fn: runDoctorCommand, consumeAll: true },
	{ name: "setup", fn: runSetupCommand, consumeAll: true },
	{ name: "tool", fn: runToolCommand, consumeAll: true },
];
async function main() {
	const argv = process.argv.slice(2);
	const sub = argv[0];
	if (!sub || sub === "help" || sub === "-h" || sub === "--help") {
		process.stdout.write(USAGE);
		process.exitCode = 0;
		return;
	}
	const cmd = COMMANDS.find((c) => c.name === sub);
	if (!cmd) {
		process.stderr.write(`Error: unknown command "${sub}"

`);
		process.stderr.write(USAGE);
		process.exitCode = 2;
		return;
	}
	const rest = cmd.consumeAll ? argv.slice(1) : argv;
	const code = await cmd.fn(rest);
	process.exitCode = code;
}
main().catch((e) => {
	process.stderr.write(
		`Error: runtime CLI crashed: ${e.message}
`,
	);
	process.exitCode = 1;
});
