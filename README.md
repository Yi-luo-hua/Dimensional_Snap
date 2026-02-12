# Dimensional_Snap

✨ **打破次元壁** — AI驱动的动漫角色融入真实场景生成器

Anime character × Real world scene generator powered by Google Gemini

## 功能

- 🎨 **角色设定** — 输入角色名称 或 上传角色参考图
- 🌍 **场景设定** — 自定义场景描述 或 LLM 随机生成电影感场景
- 🔮 **魔法咒语** — AI 自动生成最佳 prompt
- 🖼️ **高质量生成** — 16:9 宽屏、画风一致、光影通透、高清晰度
- 💾 **保存 & 分享** — 一键下载或复制到剪贴板

## 技术栈

- **Frontend**: React 19 + htm (zero-config ESM)
- **Styling**: Tailwind CSS CDN
- **Animation**: Framer Motion
- **AI**: Google Gemini API (`@google/genai`)
- **Design**: Neubrutalism + Kawaii

## 快速开始

1. 获取 [Google Gemini API Key](https://aistudio.google.com/apikey)
2. 启动本地服务器：
   ```bash
   npx serve .
   ```
3. 打开浏览器访问 `http://localhost:3000`
4. 输入 API Key → LINK START!

## 使用方式

| 方式 | 操作 | 效果 |
|---|---|---|
| 仅填名称 | 输入角色名 → 生成 | AI 根据经典形象生成角色融入实景 |
| 上传参考图 | 传角色截图 → 生成 | 精确匹配参考图外观和画风 |
| 两者结合 | 名称 + 参考图 | 最佳效果 |

## License

MIT
