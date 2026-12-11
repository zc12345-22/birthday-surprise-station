# 生日惊喜工厂 · Birthday Surprise Station

一个纯前端的中文互动生日礼物网站：配置台 + 12 个场景，照片和视频只保存在访问者的浏览器里，可选地生成分享链接。

> **开源版素材说明**：本仓库不包含原项目的插画、照片与音乐。图片已替换为占位图，音频为静音占位，代码与交互完整保留。换成你自己的素材即可得到完整效果，见下文「替换素材」。

## 在线演示

- GitHub Pages（占位素材）：https://zc12345-22.github.io/birthday-surprise-station/
- 分享链接功能需要后端（见下文），Pages 演示中该入口会自动隐藏。

## 12 个环节

| # | 环节 | 页面 |
|---|------|------|
| 1 | 拆礼物 · 许愿 | `s_open.html` |
| 2 | 拍立得 · 插蛋糕 | `s_ideas.html` |
| 3 | 拉胶卷 | `s_film.html` |
| 4 | 回忆录像带 | `s_tv.html` |
| 5 | 旅行地图 | `s_trip.html` / `s_rail.html` |
| 6 | 刮霜窗 | `s_luck.html` |
| 7 | 老虎机抽券 | `s_luck.html` |
| 8 | 我们的合影 | `s_ideas.html` |
| 9 | 拼贴蛋糕 | `s_cake.html` |
| 10 | 礼物到了 | `s_xmas.html` |
| 11 | 手写信 | `s_letter.html` |
| 12 | 字幕灯墙 | `s_lights.html` |

配置台入口是 `web/index.html`；每个场景是一个独立 iframe，可单独打开调试。

## 目录结构

```
web/            静态站点（配置台 + 12 个场景）
  fonts/        ZCOOL KuaiLe、Long Cang、Caveat Brush、Permanent Marker（OFL）
  mp/           MediaPipe 人脸检测模型（Apache-2.0）
  vendor/       GSAP（GreenSock 标准许可）
  pre.json      各场景的素材预载清单（换素材时按这里的路径替换）
  manifest.json 素材清单
function/       可选的分享后端（运行时无关的请求处理函数）
dev/            本地开发服务器（静态文件 + 内存版分享后端）
```

## 本地运行

需要 Node.js 22+：

```bash
node dev/server.mjs
# http://127.0.0.1:4173/
```

`dev/server.mjs` 同时提供静态文件和 `/functions/v1/app` 分享接口（内存存储，重启即清空），方便完整体验。

也可以只用任意静态服务器预览页面，例如：

```bash
python -m http.server 8080 -d web
```

此时分享入口会因为后端不可用而自动隐藏，其余功能正常。

## 替换素材

占位素材与原素材一一对应，直接覆盖同路径文件即可：

- 图片：140 个（`.webp` / `.png`），例如 `web/d/cover_def.webp`
- 音频：11 个（`.mp3`），例如 `web/f15/tear.mp3`、`web/bgm.mp3`
- 字体：如需更换，修改 `web/fonts/*.css` 与 `web/fonts/` 下的 woff2

完整路径清单见 `web/pre.json` 与 `web/manifest.json`。图片建议使用 WebP 以控制体积；音频用 MP3。

替换后无需改代码。若新增素材，记得同步更新对应 HTML/JS 中的路径。

## 分享后端（可选）

`function/handler.ts` 是与运行时无关的请求处理函数，只需要一个具备 `upload` / `download` 的对象存储适配器（Qoder Sites 使用的私有适配器不在本仓库中）。接口行为：

- `POST /functions/v1/app?action=create`：保存一份压缩后的站点配置，返回 6–16 位 ID，30 天过期，最大 8 MB
- `GET /functions/v1/app?action=get&id=...`：读取未过期的分享内容
- `GET /functions/v1/app?action=ping`：健康检查；前端 ping 失败时会隐藏「生成分享链接」入口

可以把它部署到任意支持 Fetch API 的 Edge Function 平台，或参考 `dev/server.mjs` 用 Node 自建。

## 部署到 GitHub Pages

仓库自带 `.github/workflows/pages.yml`：

1. 推送到 `main` 分支；
2. 仓库 Settings → Pages → Build and deployment → Source 选择 **GitHub Actions**；
3. 工作流会把 `web/` 作为站点产物发布。

所有资源路径都是相对路径，放在 `/<repo>/` 子路径下也能正常工作。

## 隐私

- 照片/视频默认只保存在访问者本机的 IndexedDB，不会上传；
- 只有主动「生成分享链接」时，配置与内嵌照片才会以压缩包形式上传到分享后端；
- 分享内容 30 天过期，视频不会进入分享链接（需另行打包）。

## 许可

- **代码**：MIT，见 [LICENSE](LICENSE)
- **第三方组件**：见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
- **占位素材**：由本仓库生成，可自由替换或删除
- **原项目的插画与音乐**：未包含在本仓库中，版权归原作者所有
