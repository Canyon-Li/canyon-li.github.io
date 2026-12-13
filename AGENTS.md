# AGENTS.md

本仓库的协作约定。对人与对 AI 一致适用。

## 提交规范

- **拆小提交**：一次改动按业务关注点拆成多个提交，一个提交只讲一件事。宁可十个各有主题的小提交，不要一个什么都有的大提交。
- **遵循 Conventional Commits**：`type(scope): 摘要`。type 用 `feat` / `fix` / `chore` / `docs` / `test` / `refactor` 等；scope 可选，取模块或页面名（如 `theme`、`posts`、`deps`）。
- **首行写业务结果**：写「用户 / 项目得到了什么」，不写实现手段。
  - ✅ `feat(content): 文章代码块有了随主题切换的语法高亮`
  - ❌ `feat(content): content.ts 接入 shiki 并 async 化`
- **正文分点、不堆技术细节**：每条写一个用户可感知的结果；实现细节留在代码注释或 PR 描述里，不进 commit message。
