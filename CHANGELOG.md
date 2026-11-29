# @maxivo/sdk

## 0.2.1

### Patch Changes

- 39cc4b5: - Add Help Center questions: `askChat`, `getChatAnswer`, `getChatConfig`, `listChatSuggestions` and `submitChatFeedback` on `createMaxivoClient`, with full TypeScript types (`ChatReply`, `ChatAnswer`, `ChatChoice`, `ChatConfig`, `ChatSuggestion`, `ChatSuggestionList`, `ChatImage`, `ChatVideo`).
  - Answers come from published Help Center articles: the matching section's text with a short lead-in, its images, its YouTube video or uploaded clip, and a link that opens the article at that section. When Maxivo is not sure, `related` carries "did you mean" choices.
  - Help Center question requests are never cached, and `askChat` is not retried, so a question is never logged twice.

## 0.1.1

### Patch Changes

- a796f0d: Publish with npm provenance (the source repo is now public) and link the new documentation site.

## 0.1.0

### Minor Changes

- First release: `createMaxivoClient` (listBlogs, getBlog, listCategories, sitemap) with timeouts, retries and typed errors; `createRevalidateHandler` for Next.js 14+ with HMAC-SHA256 signed webhooks (Node and Edge runtimes); `hreflangAlternates` and `sitemapEntries` SEO helpers. Requires Node 20+.
