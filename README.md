# 离职祝福生成器（前后端分离）

打开网页，输入风格、对象、岗位与补充资料，一键生成离职祝福文案。

前端页面不需要保存 API Key；后端负责调用 ARK 接口并返回结果，避免浏览器直连的 CORS 与密钥泄露问题。

## 启动

先配置环境变量（示例）：

```bash
export ARK_API_KEY="你的key"
export ARK_MODEL="你的model"
export ARK_BASE_URL="https://ark.cn-beijing.volces.com/api/v3"
```

启动服务（任选其一）：
```bash
node server.js
```

或：

```bash
npm run dev
```

打开页面：`http://localhost:5173/`

## 接口

后端接口：`POST /api/generate`

请求示例：
```bash
curl -X POST http://localhost:5173/api/generate \
  -H 'content-type: application/json' \
  -d '{"target":"小王","role":"后端工程师","style":"温暖叙事","extra":"一起做过某项目"}'
```
