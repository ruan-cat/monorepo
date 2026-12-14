// 仅列出可接入的客户端。实际启用状态保存在当前用户的 Magpie 资料库。
const rules = ["pilot-01-language", "pilot-02-codegraph", "pilot-03-git", "pilot-05-engineering", "pilot-windows"];
export const optionalClients = {
	"minimax-code": { path: ".minimax/AGENTS.md", rules, skills: "junctions" },
	kimi: { path: ".kimi-code/AGENTS.md", rules, skills: "shared" },
};
