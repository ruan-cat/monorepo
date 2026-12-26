import axios from "axios";
import qs from "qs";
import { expect, expectTypeOf, test } from "vitest";

import type { PartialPick } from "type-plus";
import { useAxiosWrapper } from "@ruan-cat/utils/vueuse";
import type { UseAxiosOptions, KeyHelper, UseAxiosWrapperParams, KeyAxiosRequestConfig } from "@ruan-cat/utils/vueuse";
import type { ApifoxModel, Child, Good, HomeCategoryHeads } from "./types/index";

/**
 * 创建axios实例
 * @description
 * 从商城项目内获取得来
 *
 * @see https://apifox.com/apidoc/shared-c05cb8d7-e591-4d9c-aff8-11065a0ec1de/api-67132167
 */
function createAxiosInstance() {
	const instance = axios.create({
		baseURL: "https://pcapi-xiaotuxian-front-devtest.itheima.net",

		/** 请求超时时间 */
		timeout: 10000,

		/** 允许跨域 */
		withCredentials: true,

		/**
		 * 在 vitest 内做接口请求时，会使用node环境内的环境变量
		 * 比如 HTTPS_PROXY 变量。这里设置为false，不使用代理。
		 */
		proxy: false,
	});

	// 使用qs序列化参数params参数
	instance.defaults.paramsSerializer = function (params) {
		return qs.stringify(params);
	};

	return instance;
}

const instance = createAxiosInstance();

type Params<T, K extends KeyAxiosRequestConfig<D>, D> = PartialPick<
	UseAxiosWrapperParams<K, ApifoxModel<T>, UseAxiosOptions<ApifoxModel<T>>, D>,
	"instance" | "options"
>;

function projectRequest<T, K extends KeyAxiosRequestConfig<D>, D>(params: Params<T, K, D>) {
	const {
		url,
		config,
		options = {
			immediate: false,
		},
		instance = createAxiosInstance(),
	} = params;
	return useAxiosWrapper<K, ApifoxModel<T>, UseAxiosOptions<ApifoxModel<T>>, D>({ url, config, instance, options });
}

/** 使用 projectRequest 包装过类型的业务接口 */
function homeCategoryHead_projectRequest() {
	return projectRequest<
		HomeCategoryHeads[],
		KeyHelper<"data">,
		{
			testsP: `testsP_${number}`;
		}
	>({
		url: "/home/category/head",
		config: {
			data: { testsP: "testsP_1" },
			method: "get",
		},
	});
}

/** 直接使用 useAxiosWrapper 的业务接口 */
function homeCategoryHead() {
	type Response = ApifoxModel<HomeCategoryHeads[]>;
	return useAxiosWrapper<KeyHelper<"method">, Response, UseAxiosOptions<Response>, never>({
		url: "/home/category/head",
		config: {
			method: "get",
		},
		instance,
		options: {
			immediate: false,
		},
	});
}

test("两种封装均等待手动请求，并保留业务数据类型", () => {
	const direct = homeCategoryHead();
	const wrapped = homeCategoryHead_projectRequest();
	for (const request of [direct, wrapped]) {
		expect(request.isLoading.value).toBe(false);
		expect(request.data.value).toBeUndefined();
		expectTypeOf(request.data.value).toEqualTypeOf<ApifoxModel<HomeCategoryHeads[]> | undefined>();
	}
	type Input = Parameters<typeof wrapped.execute>[0];
	expectTypeOf<{ data: { testsP: "testsP_1" } }>().toMatchTypeOf<Input>();
	expectTypeOf<{ data: { testsP: "bad" } }>().not.toMatchTypeOf<Input>();
});

// 外部练习接口（黑马商城 devtest 环境）已 404 失效，跳过真实请求；恢复外部接口或补 mock 后移除 skip。
test.skip("测试接口请求", async () => {
	const homeCategoryHeadObj = homeCategoryHead();
	await homeCategoryHeadObj.execute();
	console.log(` 输出结果？ `, homeCategoryHeadObj.data.value);

	const homeCategoryHead_projectRequestObj = homeCategoryHead_projectRequest();
	// 经过类型测试 这里实际请求的函数可以得到类型约束
	homeCategoryHead_projectRequestObj.execute({
		data: {
			testsP: "testsP_1",
		},
	});
});
