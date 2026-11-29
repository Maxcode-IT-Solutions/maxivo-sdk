---
title: Help Center
---

# Help Center

Show your Maxivo Help Center on your site, and answer your users' questions from it.

All calls use the same client, project key and API token as blogs. Call them from your server only: the token must never reach the browser.

```ts
import { createMaxivoClient } from "@maxivo/sdk"

const maxivo = createMaxivoClient({
  baseUrl: process.env.MAXIVO_URL!,
  projectKey: process.env.MAXIVO_PROJECT_KEY!,
  token: process.env.MAXIVO_TOKEN!,
})
```

## Articles and categories

```ts
const { items: categories } = await maxivo.listHelpCategories({ lang: "en" })
const { items: articles } = await maxivo.listHelpArticles({ lang: "en", category: "billing" })
const article = await maxivo.getHelpArticle("ai-credits", { lang: "en" }) // null when not published
await maxivo.submitHelpFeedback("ai-credits", { lang: "en", helpful: true })
```

## Answer questions from your articles

When an article is published, Maxivo cuts it into sections and indexes them. When a user asks a question, Maxivo finds the section that answers it and returns that section's text, its image and video, and a link to the article. Answers are always your own Help Center text. Nothing is generated.

### Ask a question

```ts
const reply = await maxivo.askChat({ question: "how do I buy more credits?", page: "/dashboard/billing" })

if (reply.answer) {
  // reply.answer.intro   "Here's what I found in AI credits › Buy more credits:"
  // reply.answer.text    The first paragraphs of the matching section
  // reply.answer.images  Images from that section
  // reply.answer.videos  The section's video, or the article's overview video
  // reply.answer.article.url  Opens the article at that section
  // reply.related        More questions from the same article
} else if (reply.related.length) {
  // Maxivo is not sure: show reply.related as "Did you mean…?" buttons.
} else {
  // Nothing matched: show reply.message and a link to support.
}
```

Send only the page **path** as `page` (for example `/dashboard/billing`), never a full URL with query strings. Maxivo uses it to prefer answers about the page the user is on.

### When the user clicks a question

Suggestions and "Did you mean…?" buttons carry an `id`. Fetch that exact answer:

```ts
const reply = await maxivo.getChatAnswer(id)
// null when the answer no longer exists, for example because its article was unpublished
```

### Starter questions and autocomplete

```ts
const config = await maxivo.getChatConfig()
// config.enabled is false when questions are switched off for the project: hide the chat.
// config.starterQuestions, config.welcomeTitle, config.fallbackMessage, config.supportHref

const { suggestions } = await maxivo.listChatSuggestions()
// Every article title and FAQ question, for autocomplete. Filter it in the browser as the user types.
```

### Helpful or not helpful

```ts
await maxivo.submitChatFeedback({ queryId: reply.queryId, chunkId: reply.answer.id, helpful: true })
```

### Good to know

- Question requests are never cached, even when the client is created with `next` caching for blogs.
- `askChat` is not retried, so a question is never logged twice. The `get…` calls retry like the rest of the client.
- Errors are `MaxivoError`s, like every other call. `chatbot_disabled` (403) means questions are switched off for the project.
- How well questions are answered depends on the articles. Give each article one heading per task, put the key answer in the first paragraphs of each section, and add a quick-answer box and FAQ items.
