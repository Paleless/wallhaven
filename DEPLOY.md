# 部署指南

Wallhaven 收藏管理支持多种部署方式，选择适合你的即可。

---

## 方式一：Docker 部署（推荐）

最简单，一条命令启动，数据持久化。

### 前置要求
- 已安装 Docker 和 Docker Compose

### 步骤

```bash
# 1. 克隆或下载项目
cd wallhaven-favorites

# 2. 启动服务
docker-compose up -d

# 3. 访问
# 浏览器打开 http://localhost:3000
```

### 常用命令

```bash
# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down

# 重启服务
docker-compose restart

# 更新版本（重新构建）
docker-compose build --no-cache
docker-compose up -d
```

### 数据持久化

收藏数据存在 `./data/` 目录下（通过 volume 挂载），删除容器不会丢失数据。

---

## 方式二：Node.js 直接部署

适合有 VPS 或自己电脑长期运行的场景。

### 前置要求
- Node.js >= 18

### 步骤

```bash
# 1. 安装依赖
npm run install:all

# 2. 构建前端
npm run build

# 3. 启动服务
npm start

# 4. 访问
# 浏览器打开 http://localhost:3001
```

### 使用 PM2 后台运行（推荐）

```bash
# 安装 PM2
npm install -g pm2

# 启动
pm2 start server/src/index.js --name wallhaven-favorites

# 查看状态
pm2 status

# 查看日志
pm2 logs wallhaven-favorites

# 开机自启
pm2 startup
pm2 save
```

### 配置 Nginx 反向代理

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 方式三：Render 部署

适合不想自己维护服务器的用户，Render 提供免费额度。

### 步骤

1. 把项目推送到 GitHub
2. 登录 [render.com](https://render.com)
3. 点击「New +」→「Web Service」
4. 选择你的仓库
5. 配置：
   - **Build Command**: `npm run install:all && npm run build`
   - **Start Command**: `npm start`
   - **Environment**: Node
6. 点击「Create Web Service」

> ⚠️ 注意：Render 的免费实例会休眠，且本地文件存储在重新部署后会丢失。建议搭配定期导出 JSON 备份使用。

---

## 方式四：Railway 部署

类似 Render，使用更简单。

1. 登录 [railway.app](https://railway.app)
2. 「New Project」→「Deploy from GitHub repo」
3. 选择仓库，自动识别 Node.js
4. 设置启动命令：`npm start`
5. 部署完成后分配域名即可访问

---

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | `3001` | 服务监听端口 |
| `NODE_ENV` | - | 设为 `production` 启用生产模式 |

---

## 数据备份

收藏数据存在 `server/data/favorites.json`，设置存在 `server/data/settings.json`。

定期备份这两个文件即可。也可以在网页内通过「⚙️ → 导出 JSON」手动备份。

---

## 常见问题

### 导入失败 / 连不上 Wallhaven？
- 确保部署环境能正常访问 wallhaven.cc
- 检查 API Key 是否正确
- 检查用户名是否正确

### 端口被占用？
修改 `docker-compose.yml` 或环境变量 `PORT` 换个端口。

### 数据丢失了？
- Docker 部署：检查 `./data/` 目录是否存在
- 其他平台：平台文件系统可能不持久化，定期导出备份
