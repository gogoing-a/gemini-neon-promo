# GEMINI NEON · 立体书宣传短片 (1080×1080)

参考 [`nolangz/popup-book-constraints`](https://github.com/nolangz/popup-book-constraints) 的手工纸艺定格动画风格制作的 **1080×1080** 方形 **GEMINI NEON** 宣传短片（总时长 **14.5 秒**）。

## 核心风格与结构

- **3D 纸艺定格舞台**（`src/scene.js`、`src/art.js`、`src/paper.js`）：胡桃木桌面、布面烫金精装立体书、手工剪裁锯齿纸边、白色贴纸白边立牌、卷轴夜空背板、三拉条机关、三联手风琴百叶翻转画框（单色墨稿 180° 翻折成霓虹发光画作）、折纸棱镜与立体 **GEMINI NEON** 发光主视觉。
- **五大定格手工维度**（`src/handmade.js`）：
  - `TIME`：不规则 12 fps 一拍二定格节拍
  - `SPACE`：确定性种子逐帧手放位移抖动
  - `FORM`：边缘微颤（edge boil）
  - `MATTER`：纸张纤维与胶片颗粒
  - `LIGHT`：逐帧曝光闪烁、微距景深（Poisson DOF）与霓虹胶片晕光（halation）
- **同步拟音与配乐**（`scripts/sound.mjs`）：纯 Node.js 离线确定性合成纸张摩擦、开合重击、拉条抽动、18 次百叶翻转咔嗒声、节拍木鱼声，以及 D 调八音盒 + 霓虹玻璃和弦。
- **撕边纸条字幕**（`index.html`）：底部撕纸风格中文字幕，3 步定格入场。

## 命令

```bash
npm run sound                              # 重新合成 foley / music / mix.wav
node scripts/render.mjs --keyframes        # 快速导出 7 张关键帧截图到 renders/keyframes/
npm run render                             # 渲染最终 1080×1080 30fps MP4 到 renders/gemini-neon-1080x1080.mp4
```
