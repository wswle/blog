import assert from "node:assert/strict";
import { test } from "node:test";
import { extractPublishedPostMeta } from "./site-assets.mjs";

test("多行标题、行内注释、带引号的标签只保留实际显示的文字", () => {
    const post = `---
title: >-
  从手机
  到桌面
tags:
  - "前端" # 标签注释
  - "甲: 乙"
description: 摘要不使用手写字体
shareTitle: 分享卡片
---
正文
---
title: 正文里的例子`;
    assert.equal(extractPublishedPostMeta(post), "从手机 到桌面\n前端\n甲: 乙");
});

test("支持行内标签、可选标签和 Windows 换行", () => {
    assert.equal(extractPublishedPostMeta("---\r\ntitle: 简记\r\ntags: [思考, AI]\r\n---\r\n"), "简记\n思考\nAI");
    assert.equal(extractPublishedPostMeta("---\ntitle: 随笔\n---\n"), "随笔");
});

test("不从草稿或无元数据的正文提取字形", () => {
    assert.equal(extractPublishedPostMeta("---\ntitle: 草稿\ndraft: true\ntags: [笔记]\n---\n"), "");
    assert.equal(extractPublishedPostMeta("正文\n---\ntitle: 示例\n---\n"), "");
});
