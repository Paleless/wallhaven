#!/bin/bash

echo "🚀 Wallhaven 收藏管理 - 本地启动脚本"
echo "========================================"

if ! command -v node &> /dev/null; then
    echo "❌ 未检测到 Node.js，请先安装 Node.js 18+"
    echo "   下载地址: https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d. -f1 | sed 's/v//')
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "⚠️  Node.js 版本过低 (当前: $(node -v))，建议使用 18+"
fi

echo "📦 安装依赖..."
npm run install:all 2>&1 | tail -5

echo "🏗️  构建前端..."
npm run build 2>&1 | tail -5

echo ""
echo "✅ 准备就绪！"
echo "📂 数据文件位置: $(pwd)/server/data/"
echo "🌐 访问地址: http://localhost:3001"
echo ""
echo "按 Ctrl+C 停止服务"
echo ""

npm start
