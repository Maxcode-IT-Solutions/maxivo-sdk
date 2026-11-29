---
"@maxivo/sdk": patch
---

- Add Help Center questions: `askChat`, `getChatAnswer`, `getChatConfig`, `listChatSuggestions` and `submitChatFeedback` on `createMaxivoClient`, with full TypeScript types (`ChatReply`, `ChatAnswer`, `ChatChoice`, `ChatConfig`, `ChatSuggestion`, `ChatSuggestionList`, `ChatImage`, `ChatVideo`).
- Answers come from published Help Center articles: the matching section's text with a short lead-in, its images, its YouTube video or uploaded clip, and a link that opens the article at that section. When Maxivo is not sure, `related` carries "did you mean" choices.
- Help Center question requests are never cached, and `askChat` is not retried, so a question is never logged twice.
