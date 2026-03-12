const form = document.getElementById("form");
const targetEl = document.getElementById("target");
const roleEl = document.getElementById("role");
const styleEl = document.getElementById("style");
const reasoningEffortEl = document.getElementById("reasoningEffort");
const extraEl = document.getElementById("extra");
const resultEl = document.getElementById("result");
const statusEl = document.getElementById("status");
const copyBtn = document.getElementById("copyBtn");
const clearBtn = document.getElementById("clearBtn");
const generateBtn = document.getElementById("generateBtn");
const DEFAULT_STYLE = "温暖叙事";

function setStatus(text, type) {
  statusEl.textContent = text || "";
  statusEl.className = "status" + (type ? ` ${type}` : "");
}

function setResult(text) {
  resultEl.textContent = text || "";
  copyBtn.disabled = !text;
}

async function postJSON(url, data) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof payload.error === "string" ? payload.error : `请求失败（${res.status}）`;
    throw new Error(message);
  }
  return payload;
}

function lockForm(locked) {
  targetEl.disabled = locked;
  roleEl.disabled = locked;
  styleEl.disabled = locked;
  reasoningEffortEl.disabled = locked;
  extraEl.disabled = locked;
  clearBtn.disabled = locked;
  generateBtn.disabled = locked;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  setStatus("", "");
  setResult("");

  const target = targetEl.value.trim();
  const role = roleEl.value.trim();
  const style = (styleEl.value || DEFAULT_STYLE).trim() || DEFAULT_STYLE;
  const reasoningEffort = reasoningEffortEl.value || "minimal";
  const extra = extraEl.value.trim();

  if (!target || !role) {
    setStatus("请先填写“祝福对象”和“岗位”。", "error");
    return;
  }

  lockForm(true);
  setStatus("正在生成…", "");

  try {
    const data = await postJSON("/api/generate", { target, role, style, extra, reasoningEffort });
    const text = typeof data.result === "string" ? data.result : "";
    if (!text) throw new Error("未返回可用内容");
    setResult(text);
    setStatus("生成完成。", "ok");
    resultEl.focus();
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "生成失败", "error");
  } finally {
    lockForm(false);
  }
});

clearBtn.addEventListener("click", () => {
  targetEl.value = "";
  roleEl.value = "";
  styleEl.value = DEFAULT_STYLE;
  reasoningEffortEl.value = "minimal";
  extraEl.value = "";
  setStatus("", "");
  setResult("");
  targetEl.focus();
});

copyBtn.addEventListener("click", async () => {
  const text = resultEl.textContent || "";
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    setStatus("已复制到剪贴板。", "ok");
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    setStatus("已复制到剪贴板。", "ok");
  }
});

setStatus("提示：补充资料写得越具体，生成越贴合。", "");
if (!styleEl.value) styleEl.value = DEFAULT_STYLE;
