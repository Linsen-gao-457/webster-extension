# 划词查词 (Merriam-Webster API)

[English](README.md)

双击或划选英文单词，弹窗显示 Merriam-Webster Collegiate 词典的释义、音标，点击喇叭听发音。

## 安装

1. 在 [dictionaryapi.com](https://dictionaryapi.com/register/index) 免费注册，选择 **Collegiate Dictionary**，拿到 API key。
2. 打开 `chrome://extensions`，开启“开发者模式”，点“加载已解压的扩展程序”，选择本目录。
3. 在自动打开的设置页粘贴 key，点 **Verify and save**。之后点工具栏图标可再次打开设置。
4. 刷新已打开的网页。

## 使用

- 双击单词，或划选最多 3 个词的短语。
- 点击弹窗外部、按 Esc 或滚动页面即可关闭。
- 输入框和可编辑区域内不触发。

## 隐私

选中的单词会发送到 Merriam-Webster 的 API。key 只保存在本机的 `chrome.storage.local`。

## 限制

- 不支持 Chrome 内置 PDF 阅读器、Google Docs 正文和 `chrome://` 页面。
- 每个词条最多显示 3 条简短释义；例句和词源请点**View full entry**。
- 免费 API 仅限非商业用途，每个 key 每天 1,000 次查询。公开发布前请核对 Merriam-Webster 的条款。

## 测试

```
npm test
```

## 许可证

代码采用 [MIT License](LICENSE)，不包括 `icons/` 中的 Merriam-Webster logo 和 API 返回的内容。
