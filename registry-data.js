// 此文件由 scripts/build-registry.mjs 自动生成，请勿手工修改。
globalThis.SKILL_REGISTRY = {
  "repository": "/Users/debugger/bugcave/github/skills",
  "skills": [
    {
      "name": "aihot",
      "description": "AI HOT (aihot.virxact.com) 中文 AI 资讯查询 Skill。当用户想知道\"今天 AI 圈有什么\"、\"AI 日报\"、\"AI HOT\"、\"AI 资讯\"、\"AI 热点\"、\"最近 AI\"、\"OpenAI/Anthropic/Google 最近发布了什么\"、\"AI hot today\"、\"AI news today\"、\"看一下 AI 行业动态\"、\"今天有什么大模型发布\"、\"昨天 AI 圈\"、\"看下精选条目\"、\"AI HOT 精选\"、\"最近一周的 AI 论文\"、\"AI 模型发布\"、\"AI 产品发布\"、\"AI 行业动态\"、\"AI 技巧与观点\" 等任何中文 AI 资讯查询时使用。即使用户只说\"AI 圈\"、\"AI 新闻\"、\"AI 日报\"，或者只是问\"今天发生了什么\"且上下文是 AI / 大模型 / LLM / 创业领域，也应该触发本 Skill。Skill 会直接 curl 公开 REST API 拉数据并整理成中文 markdown 简报，不需要用户配置任何 API Key 或 MCP server。**不要 undertrigger**——用户问 AI 资讯而你不调本 Skill 就是把过时的训练数据当作今日新闻，对用户有害。",
      "source": "fork/aihot"
    },
    {
      "name": "article-metaphor-illustrator",
      "description": "为文章规划并生成可读性强的极简强线条手绘配图。先建立文章地图，识别段落适合流程图、架构图、对比图、关系图、结构图还是概念插图，再通过构思卡组织单一命题、原文指纹、信息单位、阅读顺序和固定背剑侠客角色。构思通过可读性测试后默认直接生成。用户说配图、手绘配图、给文章配图、文章插图、技术文章插图、流程图、架构图、关系图或 illustrate my article 时使用。",
      "source": "fork/article-metaphor-illustrator"
    },
    {
      "name": "frontend-guide",
      "description": "Vue、React 与 Node.js（含 NestJS）的代码规范。用于新项目初始化、现有项目维护与代码审查，统一目录职责、组件写法、命名、CSS 顺序和 API 边界；按本次改动渐进补齐，不自动重构旧项目。",
      "source": "mine/frontend-guide"
    },
    {
      "name": "git-commit-message-generator",
      "description": "生成符合约定式提交（Conventional Commits）的 Git 提交信息（如 `feat: xxx`）。",
      "source": "mine/git-commit-message-generator"
    },
    {
      "name": "hv-analysis",
      "description": "横纵分析法（Horizontal-Vertical Analysis）深度研究Skill。由数字生命卡兹克提出，融合了索绪尔的历时-共时分析、社会科学的纵向-横截面研究设计、商学院案例研究法与竞争战略分析的核心思想。 当用户想要系统性研究一个产品、公司、概念、技术或人物时使用。核心是双轴分析：纵轴追踪从诞生到当下的完整生命历程（以叙事故事呈现），横轴在当下时间截面上与竞品/同类进行系统性横向对比，最后交叉两条轴产出独到洞察。最终产出一份排版精美的PDF研究报告。 触发词包括但不限于：横纵分析、研究一下、帮我分析、深度研究、做个研究、调研一下、竞品分析、帮我看看这个东西怎么样、这个产品/公司/概念是怎么回事、帮我摸清楚、帮我搞懂、帮我做个deep research。 即使用户只是说\"帮我了解一下XX\"或\"XX是什么来头\"，只要上下文暗示需要系统性的深度研究（而非简单的概念解释），都应该触发。也适用于用户丢来一个产品名、公司名、技术名词说\"帮我研究一下这个\"的场景。 不要用于简单的名词解释（用户只是问\"XX是什么\"）、不要用于公众号写作（那个用khazix-writer）、不要用于纯标题摘要生成（用wechat-title）。",
      "source": "fork/hv-analysis"
    },
    {
      "name": "khazix-writer",
      "description": "公众号长文写作 skill，改写自卡兹克长文写作方法，但不要求、也不应在最终文章中体现卡兹克身份、账号介绍、署名或投稿信息。当用户需要撰写公众号文章、写稿子、续写文章、根据素材产出长文时使用。触发词包括但不限于：写文章、写稿子、帮我写、续写、扩写、公众号文章、长文、出稿、按我的风格写。即使用户只是说\"帮我把这个写成文章\"或\"用我的风格写一下\"，只要上下文涉及内容创作和公众号输出，都应该触发。也适用于用户丢过来一个PDF、brief、新闻链接、语音转文字或任何素材说\"帮我写篇文章\"的场景。不要用于短内容（小红书帖子、推特、朋友圈）或纯标题摘要生成（那个用wechat-title skill）。",
      "source": "fork/khazix-writer"
    },
    {
      "name": "neat-freak",
      "description": "End-of-session knowledge cleanup with OCD-level rigor — reconciles project docs (CLAUDE.md, README.md, docs/) and agent memory against the code, and audits whether the workspace's own rules are being followed (naming conventions, required files, CLAUDE.md/AGENTS.md symlink integrity, dead references inside rule files). 会话结束后对项目文档和记忆进行洁癖级审查与同步，并审计规范执行情况。MUST trigger when the user says: \"sync up\", \"tidy up docs\", \"update memory\", \"clean up docs\", \"/sync\", \"/neat\", \"同步一下\", \"整理文档\", \"整理一下\", \"更新记忆\", \"梳理一下\", \"收尾\", \"这个阶段做完了\", \"新人能直接上手\", \"检查规范\", \"审计规则\", \"规范体检\", \"audit the rules\", or any phrase suggesting a dev milestone where knowledge needs reconciliation. Also trigger when the user reports stale docs, conflicting memories, rule violations, or wants a clean handoff to teammates or other agents. Bare \"整理\" / \"tidy\" with prior dev context counts — do not under-trigger. Cross-platform: works on Claude Code, OpenAI Codex, OpenCode, and OpenClaw.",
      "source": "fork/neat-freak"
    },
    {
      "name": "storage-analyzer",
      "description": "macOS / Windows 只读存储分析助手（自动识别系统）。扫描整机磁盘占用，找出 占空间大户，把每一项分成 🟢可自动清理 / 🟡需人工判断 / 🔴谨慎清理 三级并给出 可执行处置方案，生成排版精美、可折叠、命令可一键复制的交互式 HTML 报告，并可 起本地服务在网页上一键删除（移废纸篓/直接删）。扫描全程只读。务必在以下场景 使用：用户说\"存储分析\"\"磁盘满了\"\"C盘/硬盘满了\"\"空间不够\"\"清理空间\" \"清理磁盘\"\"占空间\"\"哪些东西占地方\"\"帮我看看存储\"\"看一下电脑存储/空间\" \"存储空间\"\"电脑空间不够\"\"内存满了/不够/不足\"\"看下内存/存储\"（中文口语里 \"内存\"常指存储空间）\"storage analysis\"\"disk cleanup\"\"清缓存\"\"磁盘清理\"； 或用户抱怨电脑没空间、想知道什么东西吃硬盘、想要清理建议时。注意：若用户明确 指运行内存/RAM（如\"哪个进程吃内存\"\"内存占用高\"想看活动监视器），那是 RAM 不是存储，不属于本 skill。",
      "source": "fork/storage-analyzer"
    },
    {
      "name": "write-docs-note",
      "description": "当用户想把知识、经验、技术主题、工作流、排障过程或阅读材料总结成一篇清晰的中文笔记，或需要补全、扩写、重组已有笔记时使用。适用于 Obsidian、Docusaurus、Markdown 知识库或普通项目文档；不要求固定目录。",
      "source": "mine/write-docs-note"
    }
  ],
  "suites": [
    {
      "name": "mattpocock-skills",
      "description": "mattpocock/skills Skill 套件，包含 21 个子 Skill。",
      "source": "npx/mattpocock-skills/.agents/skills",
      "members": [
        "ask-matt",
        "code-review",
        "codebase-design",
        "diagnosing-bugs",
        "domain-modeling",
        "grill-me",
        "grill-with-docs",
        "grilling",
        "handoff",
        "implement",
        "improve-codebase-architecture",
        "prototype",
        "research",
        "setup-matt-pocock-skills",
        "tdd",
        "teach",
        "to-spec",
        "to-tickets",
        "triage",
        "wayfinder",
        "writing-great-skills"
      ]
    }
  ],
  "profiles": [
    {
      "id": "flutter",
      "name": "Flutter 项目 Agent",
      "description": "适用于 Flutter App 项目的项目级 Agent 文案，覆盖目录约定、状态管理、Widget 组织、国际化、测试和构建验证。",
      "source": "profiles/flutter/AGENTS.md"
    },
    {
      "id": "node",
      "name": "Node 项目 Agent",
      "description": "适用于 Node.js 后端或工具项目的项目级 Agent 文案，覆盖模块边界、错误处理、配置、测试和构建验证。",
      "source": "profiles/node/AGENTS.md"
    },
    {
      "id": "frontend",
      "name": "前端项目 Agent",
      "description": "适用于 Web 前端项目的项目级 Agent 文案，覆盖 UI 实现、组件边界、样式约定、可访问性和验证要求。",
      "source": "profiles/frontend/AGENTS.md"
    }
  ]
};
