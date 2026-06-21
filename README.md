# 习惯打卡

一个简洁的习惯打卡网页，支持每日打卡、累计次数统计、30天打卡日历。

## 本地运行

```bash
npm install
npm start
```

打开 http://localhost:3000

## 部署到 Zeabur

1. 在 [Zeabur](https://zeabur.com) 注册账号
2. 创建 GitHub 仓库，将代码推送上去
3. 在 Zeabur 控制台新建项目，选择从 GitHub 导入仓库
4. 自动检测为 Node.js 应用，无需额外配置
5. 如需数据持久化，在 Zeabur 中添加「存储」服务，挂载到 `/data`
   - 然后在环境变量中设置 `DATA_DIR=/data`

## 技术栈

后端：Node.js + Express + better-sqlite3
前端：纯 HTML/CSS/JS（无框架）
