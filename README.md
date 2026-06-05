# 烟草专卖询问笔录系统

基于国家烟草专卖局2023版标准格式的询问笔录管理系统。

## 功能特性

- ✅ **案件管理**
  - 新增、编辑、删除案件
  - 本地 SQLite 数据持久化
  - 案件列表展示与搜索

- ✅ **笔录编辑**
  - 国家局2023版标准格式
  - 执法程序告知（标准模板）
  - 案件事实询问（问答格式）

- ✅ **案由与询问要点**
  - 5种预设案由
  - 智能询问要点（七何要素
  - 自定义案由关键词匹配

- ✅ **内容加工**
  - 口语化转书面化
  - 自动整理问答格式
  - 补充标点符号

- ✅ **导出功能**
  - Word 文档导出（DOCX格式）
  - 标准打印功能

## 技术栈

- **前端**：React 18 + TypeScript + Vite + TailwindCSS + Zustand
- **后端**：Express.js + SQLite (sql.js)
- **文档导出**：docx

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式（前后端同时运行）
npm run dev

# 生产构建
npm run build
npm start
```

## 项目结构

```
tobacco-inquiry-system/
├── src/          # 前端代码
│   ├── pages/       # 页面组件
│   ├── stores/      # 状态管理
│   ├── api/        # API 调用
│   └── types/      # TypeScript 类型定义
├── server/       # 后端代码
│   ├── routes/     # API 路由
│   └── database/   # 数据库层
└── data/         # 数据目录
```
