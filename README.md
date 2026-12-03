# SheerID 认证链接提取器

在 Google One 学生优惠页面直接读取页面数据里的 SheerID 认证链接，**不点击、不跳转**，浮层里一键复制。

![预览](docs/preview.png)

## 原理

`one.google.com/ai-student` 页面在初始化数据里（内联脚本 `AF_initDataCallback`）已经包含了「获取学生优惠」弹窗中「继续」按钮指向的 SheerID 链接：

```
https://services.sheerid.com/verify/<programId>/?verificationId=<id>&redirectUrl=<...>
```

页面在脚本里用 `\/`、`\u003d`、`\u0026` 转义存放，扩展扫描脚本与链接后还原转义、按 `verificationId` 去重，再渲染到右下角浮层。

## 安装

### Chrome / Edge / Chromium

1. 打开 `chrome://extensions`
2. 右上角开启「开发者模式」
3. 点击「加载已解压的扩展程序」，选择本目录
4. 打开 <https://one.google.com/ai-student>，右下角出现「SheerID 认证链接」浮层

### GeekEZ Browser

同样在地址栏进入 `chrome://extensions`，开启开发者模式后加载本目录。

## 使用

- 浮层显示当前页面提取到的 SheerID 链接数量，点「复制」拿到完整链接
- 多个链接时可用「复制全部」（换行分隔）
- 「重新扫描」会在页面数据更新后重新提取
- 「↗」可直接在新标签页打开（不需要时忽略即可）
- 按住浮层顶部标题栏拖动可避开页面元素；点标题栏折叠/展开

链接可直接粘贴到其他浏览器使用，账号登录态由 SheerID 认证流程自行处理。

## 说明

- 只在 `https://one.google.com/*` 生效（`manifest.json` 中的 `matches`）
- 仅读取页面已有的数据，不发起任何网络请求，不修改页面业务逻辑
- 页面启用 Trusted Types，扩展 UI 全部通过 DOM API 构建，不使用 `innerHTML`
- 未登录或账号不符合资格时页面数据中没有链接，浮层会提示重新扫描

## 开源协议

[MIT](LICENSE)
