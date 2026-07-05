# Wallhaven 收藏管理

一个功能完整的 Wallhaven 壁纸收藏管理工具，支持标签分类、筛选过滤、统计分析等扩展功能。

## 功能特性

### 核心功能
- 🖼️ **收藏展示** - 瀑布流网格布局，支持响应式/移动端适配
- ⬇️ **一键导入** - 支持官方 API（推荐）或爬虫两种方式导入 Wallhaven 收藏
- 🗑️ **删除管理** - 单张删除 / 批量选择删除
- 🔍 **详情查看** - 双击或点击查看大图、完整信息、标签

### 标签与分类
- 🏷️ **自动标签** - 从 Wallhaven API 获取官方标签
- ✏️ **自定义标签** - 手动添加/删除自定义标签
- 🔎 **标签筛选** - 按标签过滤，支持多标签组合
- 📂 **分类筛选** - General / Anime / People 分类

### 筛选与排序
- 🔍 **关键词搜索** - 搜索标签、壁纸 ID
- 📶 **多种排序** - 收藏时间、分辨率、浏览量
- ↕️ **升降序切换**

### 扩展功能
- 🎲 **随机壁纸** - 从收藏中随机抽取
- 📊 **统计仪表盘** - 收藏数、分类分布、分辨率分布、标签云
- 📤 **导出备份** - JSON 格式导出全部数据
- 📥 **导入恢复** - 从 JSON 文件恢复收藏

## 技术栈

- **前端**: React 18 + Vite + TailwindCSS + Zustand
- **后端**: Node.js + Express + axios + cheerio
- **存储**: 本地 JSON 文件

## 快速开始

### 安装依赖
```bash
npm run install:all
```

### 开发模式
```bash
npm run dev
```
- 前端: http://localhost:5173
- 后端: http://localhost:3001

### 生产构建
```bash
npm run build
npm start
```
访问 http://localhost:3001

## 使用说明

1. **导入收藏**: 点击右上角"导入"按钮，输入 Wallhaven 用户名
2. **查看详情**: 双击壁纸卡片，或悬浮后点击 🔍 按钮
3. **选择/取消**: 单击卡片进行选择，支持批量操作
4. **筛选过滤**: 使用左侧边栏（桌面端）或顶部筛选按钮（移动端）
5. **管理标签**: 在详情页可以添加/删除自定义标签

## 项目结构

```
├── client/              # 前端 React 应用
│   ├── src/
│   │   ├── components/  # UI 组件
│   │   ├── store/       # Zustand 状态管理
│   │   ├── api/         # API 封装
│   │   └── App.jsx
│   └── ...
├── server/              # 后端 Express 服务
│   ├── src/
│   │   ├── index.js     # 服务入口
│   │   ├── crawler.js   # Wallhaven 爬虫
│   │   └── store.js     # JSON 数据存储
│   └── data/
│       └── favorites.json
└── package.json
```

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/settings` | 获取设置（用户名、是否有 API Key） |
| PUT | `/api/settings` | 更新设置（API Key、用户名） |
| GET | `/api/favorites` | 获取全部收藏 |
| GET | `/api/favorites/:id` | 获取单张详情 |
| POST | `/api/favorites` | 添加收藏 |
| POST | `/api/favorites/batch` | 批量添加 |
| DELETE | `/api/favorites/:id` | 删除收藏 |
| DELETE | `/api/favorites/batch` | 批量删除 |
| PATCH | `/api/favorites/:id/tags` | 更新自定义标签 |
| GET | `/api/tags` | 获取所有标签及数量 |
| GET | `/api/stats` | 获取统计数据 |
| GET | `/api/random` | 随机一张壁纸 |
| POST | `/api/collections/check` | 检查用户收藏夹（API 方式） |
| POST | `/api/import/check` | 检查用户（爬虫方式） |
| POST | `/api/import/start` | 开始导入任务 |
| GET | `/api/import/status/:id` | 查询导入进度 |
| GET | `/api/wallpaper/:id` | 获取壁纸详情（优先 API，失败用爬虫） |
| GET | `/api/export` | 导出 JSON |
| POST | `/api/import/json` | 从 JSON 导入 |

## License

MIT
