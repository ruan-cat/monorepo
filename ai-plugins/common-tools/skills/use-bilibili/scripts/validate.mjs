const clean = (s) => s.replace(/\s+/gu, "");
function check(s, max) {
	if (typeof s !== "string" || !s.trim() || /[\r\n]/.test(s) || Array.from(s).length > max)
		throw Error("字段缺失、换行或超长");
}

export function validate({ points, action }, { ids, ranges }, refs, relocated = []) {
	const audience = ids[0][0] === "C";
	check(action, 90);
	if (!Array.isArray(points) || points.length !== ranges.length) throw Error("要点数量异常");
	for (const point of points) {
		check(point.quote, 40);
		const q = clean(point.quote);
		if (audience || !ids.includes(point.id) || clean(refs[point.id].text).includes(q) || Array.from(q).length < 6)
			continue;
		const matches = ids.filter((id) => clean(refs[id].text).includes(q));
		if (matches.length === 1) {
			relocated.push([point.id, matches[0]]);
			point.id = matches[0];
		}
	}
	if (!ranges.every((r) => points.some((p) => r.includes(p.id)))) throw Error("未覆盖规定编号区间");
	const seen = new Set();
	for (const { id, quote, idea } of points) {
		if (!ids.includes(id) || seen.has(id)) throw Error("编号不属于本块或重复");
		seen.add(id);
		check(quote, 40);
		check(idea, 90);
		const text = clean(refs[id].text);
		if (Array.from(clean(quote)).length < Math.min(4, Array.from(text).length) || !text.includes(clean(quote)))
			throw Error(id + " 引文和原文不符");
	}

	return { points, action, audience };
}
