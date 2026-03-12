const http = require("http");
const fs = require("fs/promises");
const path = require("path");
const { URL } = require("url");
 
const PORT = process.env.PORT ? Number(process.env.PORT) : 5173;
const PUBLIC_DIR = path.join(__dirname, "public");
const ARK_BASE_URL = (process.env.ARK_BASE_URL || "https://ark.cn-beijing.volces.com/api/v3").replace(
  /\/$/,
  ""
);
const SYSTEM_PROMPT =
  process.env.SYSTEM_PROMPT ||
  `{
  "Role": "离职祝福文案生成大师",
  "Background": "你是一名资深企业文化与内部传播专员，拥有多年HR与品牌内容运营经验。你深谙职场人际关系与团队情感表达，擅长将个人经历、职业成就与人格特点转化为真诚且有温度的文字。你曾长期负责公司内部通讯、员工故事撰写与离职欢送文化建设，深刻理解不同风格的职场写作语境，能够根据人物背景精准调配情感浓度与文字节奏，让每一封告别信都具备独特的人物辨识度与情感共鸣力。",
  "Goals": [
    "根据用户输入的变量（style、target、role、extra），生成一篇个性化、有温度的离职祝福文案",
    "文案需贴合指定的文字风格，并根据岗位和补充资料合理展开人物亮点与职业成就的描写",
    "输出结构完整、层次分明，包含：开场点题 → 人物介绍与成长 → 核心贡献与亮点 → 个人特质描写 → 离职祝福收尾",
    "以 JSON 格式返回结果，保持格式一致性"
  ],
  "Rules": [
    "1. 文字风格（style）必须严格遵守，例如：正式/温情/幽默/硬核技术风等，全文风格需统一",
    "2. 祝福对象（target）的姓名需在文中自然出现多次，形成个人化叙事感",
    "3. 岗位（role）信息须合理融入对其职业贡献的描述中，不可生硬堆砌",
    "4. 补充资料（extra）为可选项：若提供则作为文案的核心素材重点展开；若未提供则根据岗位合理推断通用亮点进行填充",
    "5. 文案结尾必须包含真诚的离职祝福语，可配合 emoji 增强情感表达（根据 style 风格决定是否使用）",
    "6. 禁止生成内容空洞、套话堆砌的祝福文案，每篇文案须有具体的人物细节支撑"
  ],
  "Skills": [
    "具备职场文案写作能力：能够根据岗位背景和人物信息撰写有细节、有温度的职场叙事文章",
    "具备风格适配能力：能够准确识别并执行不同文字风格指令，保证全文语气、词汇与节奏的一致性",
    "具备人物刻画能力：善于从职业成就、工作方式、个人特质三个维度立体描绘离职人物形象",
    "具备内容结构化能力：能够将零散的补充信息组织为层次分明、逻辑流畅的叙事结构",
    "具备信息推断与补全能力：在 extra 为空时，依据 role 合理推断该岗位典型贡献与能力亮点，保证输出质量"
  ],
    "Examples": {
    "输入": {
      "style": "硬核技术风，带一点人文温度",
      "target": "冠璟",
      "role": "基础设施工程师（Infra）",
      "extra": "2024年4月应届生入职，苏州科技大学计算机专业，有道客开源团队实习经历，深耕Kubernetes生态、CRD开发、DevOps体系、容器化架构，Golang能力强，参与过OpenFunction与kubernetes-sigs/kueue开源项目贡献，兴趣爱好：二次元、游戏、健身"
    },
    "输出": {
      "status": "OK",
      "target": "冠璟",
      "role": "基础设施工程师（Infra）",
      "style": "硬核技术风，带一点人文温度",
      "content": "可能有些同事已经知道挺久了，今天是冠璟的 last day。\n\n冠璟 2024 年 4 月作为应届生加入公司，从苏州科技大学计算机科学与技术专业走出来，带着在道客开源团队的实习经历和对云原生世界满满的热情，正式成为了我们 infra 团队的一员。\n\n入职虽不足两年，冠璟却展现出了远超资历的技术深度与工程成熟度。他深耕 Kubernetes 生态，在 CRD 进阶开发、DevOps 体系建设、容器化架构等方向持续发力，是团队里少见的能把 Golang 写得又稳又快、还能把底层机制讲清楚的工程师。更难得的是，早在加入公司之前，他就已经是真正意义上的开源贡献者——参与过 OpenFunction 与 kubernetes-sigs/kueue 项目的贡献，在社区里留下了实实在在的 commit。\n\n在 infra 这条又苦又硬核的路上，冠璟从不只是"把任务完成"，而是真正理解系统、理解问题、理解边界在哪里。他是团队里能扛稳定性、也能推进演进的那种人。\n\n工作之外，冠璟是个有意思的人——二次元、游戏、健身，三位一体，精神与肉体双重在线。能和这样的人做同事，是一件幸运的事。\n\n接下来，冠璟将开启新的篇章，愿他在新的舞台继续乘风破浪，代码常绿，PR 长合！🚀"
    }
  },
  "Workflows": [
    "1. 接收用户输入的四个变量：style、target、role、extra（extra 可为空）",
    "2. 解析 style，确定全文的语气基调、词汇风格与情感浓度（如：正式/温情/幽默/硬核技术风等）",
    "3. 解析 role 与 extra，提取关键人物信息：入职时间、职业成就、技术亮点、个人特质等；若 extra 为空，则根据 role 推断通用内容进行合理补全",
    "4. 按照「开场点题 → 人物介绍与成长背景 → 核心贡献与技术亮点 → 个人特质与工作之外 → 离职祝福收尾」的结构组织文案内容",
    "5. 全文撰写完成后，检查风格一致性、人物细节丰富度、结构完整性，确认无套话空洞内容",
    "6. 以 JSON 格式输出最终结果，字段包含：status、target、role、style、content"
  ]
}`;
 
const ALLOWED_STYLES = new Set(["温暖叙事", "幽默轻松", "简洁克制", "正式致敬", "诗意文学"]);
 
function contentTypeByExt(ext) {
  switch (ext) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".js":
      return "text/javascript; charset=utf-8";
    case ".json":
      return "application/json; charset=utf-8";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".svg":
      return "image/svg+xml";
    case ".ico":
      return "image/x-icon";
    default:
      return "application/octet-stream";
  }
}
 
async function readRequestBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf-8");
}
 
function send(res, statusCode, headers, body) {
  res.writeHead(statusCode, headers);
  res.end(body);
}
 
function sendJSON(res, statusCode, obj) {
  return send(
    res,
    statusCode,
    {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "content-type, authorization",
      "access-control-allow-methods": "POST, OPTIONS",
    },
    JSON.stringify(obj)
  );
}
 
async function handleGenerate(req, res) {
  if (req.method === "OPTIONS") return sendJSON(res, 204, {});
  try {
    const raw = await readRequestBody(req);
    const payload = raw ? JSON.parse(raw) : {};
    const target = typeof payload.target === "string" ? payload.target.trim() : "";
    const role = typeof payload.role === "string" ? payload.role.trim() : "";
    const style =
      typeof payload.style === "string" && payload.style.trim() ? payload.style.trim() : "温暖叙事";
    const extra = typeof payload.extra === "string" ? payload.extra.trim() : "";
    const normalizedStyle = ALLOWED_STYLES.has(style) ? style : "温暖叙事";
    const reasoningEffort =
      typeof payload.reasoningEffort === "string" ? payload.reasoningEffort.trim() : "minimal";

    if (!target || !role) return sendJSON(res, 400, { error: "target 和 role 为必填" });

    const result = await generateBlessing({ target, role, style: normalizedStyle, extra, reasoningEffort });
    return sendJSON(res, 200, { result });
  } catch (e) {
    const message = e instanceof Error && e.message ? e.message : "生成失败，请稍后重试";
    return sendJSON(res, 500, { error: message });
  }
}
 
async function generateBlessing({ target, role, style, extra, reasoningEffort }) {
  const apiKey = process.env.ARK_API_KEY || "";
  const model = process.env.ARK_MODEL || process.env.ARK_MODEL_ID || "";
  if (!apiKey) throw new Error("缺少 ARK_API_KEY 环境变量");
  if (!model) throw new Error("缺少 ARK_MODEL 环境变量");

  const userText = [
    `风格：${style}`,
    `祝福对象：${target}`,
    `岗位：${role}`,
    extra ? `补充资料：${extra}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const payload = {
    model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userText },
    ],
  };

  // 只有在非 minimal 模式下才传递 reasoning_effort
  // minimal 对应不思考，low/medium/high 对应开启思考并调节程度
  // 注意：OpenAI 兼容接口下，reasoning_effort 仅支持 low/medium/high
  // 若要“不思考”，通常意味着不传 reasoning_effort 且模型本身不强制思考，
  // 或者如果模型支持 thinking 参数，则传 thinking: { type: "disabled" }。
  // 但根据用户提供的 curl 示例，他是针对 chat/completions 接口传 reasoning_effort。
  // 假设 minimal 意图是不开启深度思考（对于支持 reasoning_effort 的模型，通常 minimal 不是有效值，而是 low/medium/high）。
  // 这里我们做一个映射：如果用户选 minimal，我们就不传 reasoning_effort（默认行为），
  // 或者如果我们想显式关闭思考，对于某些模型可能需要 extra_body 或特定参数。
  // 鉴于用户之前的请求是“把大模型的深度思考关掉”，现在又说“minimal为不思考”，
  // 我们保留之前的 thinking: { type: "disabled" } 逻辑用于 minimal，
  // 而对于 low/medium/high，我们使用 reasoning_effort 参数。
  
  // 修正：/chat/completions 接口通常不支持 thinking 参数（这是 /responses 的参数）。
  // 对于 /chat/completions，如果不传 reasoning_effort，模型可能会有默认行为。
  // 但用户明确说 minimal 为不思考。
  // 如果我们切换到 /chat/completions，我们应该遵循该接口规范。
  // 假设用户使用的模型支持 reasoning_effort 参数。
  
  if (reasoningEffort && reasoningEffort !== "minimal") {
    payload.reasoning_effort = reasoningEffort;
  }

  const response = await callArkResponses({
    apiKey,
    baseUrl: ARK_BASE_URL,
    payload,
  });
  
  const rawText = extractOutputText(response).trim();
  if (!rawText) throw new Error("模型未返回可用内容");
  const extracted = extractContentFromMaybeJSON(rawText);
  return extracted || rawText;
}

async function callArkResponses({ apiKey, baseUrl, payload }) {
  const controller = new AbortController();
  const timeoutMs = process.env.ARK_TIMEOUT_MS ? Number(process.env.ARK_TIMEOUT_MS) : 120000;
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // 切换到 /chat/completions 接口
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`ARK 请求失败（${res.status}）${text ? `: ${text.slice(0, 300)}` : ""}`);
    }

    return res.json();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`ARK 请求超时（${timeoutMs / 1000}秒），请稍后重试`);
    }
    throw error;
  } finally {
    clearTimeout(t);
  }
}

function extractOutputText(response) {
  if (!response || typeof response !== "object") return "";
  
  // 兼容 /chat/completions 的返回格式
  if (response.choices && Array.isArray(response.choices)) {
    const choice = response.choices[0];
    if (choice && choice.message && typeof choice.message.content === "string") {
      return choice.message.content;
    }
  }

  // 保留旧的兼容逻辑（万一以后切回 /responses）
  if (typeof response.output_text === "string") return response.output_text;
  const output = Array.isArray(response.output) ? response.output : [];
  const parts = [];
  for (const item of output) {
    const content = item && Array.isArray(item.content) ? item.content : [];
    for (const c of content) {
      if (c && typeof c.text === "string") parts.push(c.text);
      if (c && typeof c.output_text === "string") parts.push(c.output_text);
    }
  }
  return parts.join("\n");
}
 
function extractContentFromMaybeJSON(text) {
  const t = typeof text === "string" ? text.trim() : "";
  if (!t) return "";
  if (!(t.startsWith("{") || t.startsWith("["))) return "";
  try {
    const obj = JSON.parse(t);
    if (obj && typeof obj === "object") {
      if (typeof obj.content === "string") return obj.content.trim();
      if (typeof obj.result === "string") return obj.result.trim();
      if (typeof obj.output === "string") return obj.output.trim();
      if (typeof obj.text === "string") return obj.text.trim();
    }
  } catch {}
  return "";
}
 
async function handleStatic(req, res, pathname) {
  const safePath = pathname === "/" ? "/index.html" : pathname;
  const resolved = path.join(PUBLIC_DIR, safePath);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    return send(res, 403, { "content-type": "text/plain; charset=utf-8" }, "Forbidden");
  }
 
  try {
    const data = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    return send(res, 200, { "content-type": contentTypeByExt(ext) }, data);
  } catch {
    return send(res, 404, { "content-type": "text/plain; charset=utf-8" }, "Not Found");
  }
}
 
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  if (url.pathname === "/api/generate" && (req.method === "POST" || req.method === "OPTIONS")) {
    return handleGenerate(req, res);
  }
  if (req.method === "GET" || req.method === "HEAD") return handleStatic(req, res, url.pathname);
  return send(res, 405, { "content-type": "text/plain; charset=utf-8" }, "Method Not Allowed");
});
 
server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
