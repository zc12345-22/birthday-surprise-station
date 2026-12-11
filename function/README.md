# 分享后端（可选）

`handler.ts` 是与运行时无关的请求处理函数，默认导出 `createHandler({ storage })`。

需要的 `storage` 适配器接口：

- `upload(path, bytes, { contentType, upsert })`
- `download(path)` → 返回带 `.text()` 的 Response

Qoder Sites 上使用的私有适配器未包含在本仓库中。`dev/fake-storage.mjs` 提供了一个内存版实现，配合 `dev/server.mjs` 可在本地完整测试分享流程。

GitHub Pages 不能运行该函数，因此 Pages 演示中前端 ping 失败后会自动隐藏分享入口。
