import { z } from "zod"

/** Languages Maxivo supports. English is always the source language. */
export const SUPPORTED_LANGUAGES = ["en", "hi", "es", "zh", "ar", "fr", "pt", "de", "ja", "ko"] as const
export const LanguageSchema = z.enum(SUPPORTED_LANGUAGES)
export type Language = z.infer<typeof LanguageSchema>

/** Languages written right to left. Render these with `dir="rtl"`. */
export const RTL_LANGUAGES: readonly Language[] = ["ar"]

export const PublicBlogSummarySchema = z.object({
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  coverUrl: z.string().url().nullable(),
  coverAlt: z.string().nullable(),
  category: z.object({ slug: z.string(), name: z.string() }).nullable(),
  author: z.object({ name: z.string() }).nullable(),
  publishedAt: z.string(),
})
export type PublicBlogSummary = z.infer<typeof PublicBlogSummarySchema>

export const PublicBlogListSchema = z.object({
  items: z.array(PublicBlogSummarySchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
})
export type PublicBlogList = z.infer<typeof PublicBlogListSchema>

export const PublicBlogSchema = PublicBlogSummarySchema.extend({
  lang: LanguageSchema,
  seoTitle: z.string(),
  seoDescription: z.string(),
  /** Sanitised HTML. Render it inside an element with class `cms-content`. */
  html: z.string(),
  alternates: z.array(z.object({ lang: LanguageSchema, url: z.string().url() })),
})
export type PublicBlog = z.infer<typeof PublicBlogSchema>

export const PublicCategoryListSchema = z.object({
  items: z.array(z.object({ slug: z.string(), name: z.string(), count: z.number() })),
})
export type PublicCategoryList = z.infer<typeof PublicCategoryListSchema>

export const PublicSitemapSchema = z.object({
  items: z.array(z.object({ slug: z.string(), langs: z.array(LanguageSchema), updatedAt: z.string() })),
})
export type PublicSitemap = z.infer<typeof PublicSitemapSchema>

export const PublicHelpSubcategorySchema = z.object({ slug: z.string(), name: z.string(), count: z.number() })
export type PublicHelpSubcategory = z.infer<typeof PublicHelpSubcategorySchema>

/** A top-level help category. `subcategories` is empty for projects that don't use them. */
export const PublicHelpCategorySchema = PublicHelpSubcategorySchema.extend({
  subcategories: z.array(PublicHelpSubcategorySchema),
})
export type PublicHelpCategory = z.infer<typeof PublicHelpCategorySchema>

export const PublicHelpCategoryListSchema = z.object({
  items: z.array(PublicHelpCategorySchema),
})
export type PublicHelpCategoryList = z.infer<typeof PublicHelpCategoryListSchema>

export const PublicHelpArticleSummarySchema = z.object({
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  coverUrl: z.string().url().nullable(),
  coverAlt: z.string().nullable(),
  category: z.object({ slug: z.string(), name: z.string() }).nullable(),
  author: z.object({ name: z.string() }).nullable(),
  publishedAt: z.string(),
})
export type PublicHelpArticleSummary = z.infer<typeof PublicHelpArticleSummarySchema>

export const PublicHelpArticleListSchema = z.object({
  items: z.array(PublicHelpArticleSummarySchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
})
export type PublicHelpArticleList = z.infer<typeof PublicHelpArticleListSchema>

export const PublicHelpArticleSchema = PublicHelpArticleSummarySchema.extend({
  lang: LanguageSchema,
  seoTitle: z.string(),
  seoDescription: z.string(),
  /** Sanitised HTML. Render it inside an element with class `cms-content`. */
  html: z.string(),
  alternates: z.array(z.object({ lang: LanguageSchema, url: z.string().url() })),
})
export type PublicHelpArticle = z.infer<typeof PublicHelpArticleSchema>

// ---------------------------------------------------------------------------
// Help Center questions. Answers are always the team's own Help Center text; Maxivo picks the
// section that matches the question best.
// ---------------------------------------------------------------------------

/** How sure Maxivo is: `high` answers, `medium` offers choices (or one soft answer), `low` gives up. */
export const ChatBandSchema = z.enum(["high", "medium", "low"])
export type ChatBand = z.infer<typeof ChatBandSchema>

export const ChatImageSchema = z.object({
  url: z.string(),
  alt: z.string().default(""),
  caption: z.string().default(""),
  width: z.number().nullable().optional(),
  height: z.number().nullable().optional(),
})
export type ChatImage = z.infer<typeof ChatImageSchema>

export const ChatVideoSchema = z.discriminatedUnion("provider", [
  z.object({
    provider: z.literal("youtube"),
    videoId: z.string(),
    url: z.string(),
    thumbnail: z.string(),
    title: z.string().default(""),
  }),
  z.object({ provider: z.literal("clip"), url: z.string(), caption: z.string().default("") }),
])
export type ChatVideo = z.infer<typeof ChatVideoSchema>

/** The answer card to show: a lead-in, the matched section's text, its image and video, and a link. */
export const ChatAnswerSchema = z.object({
  /** Pass to `getChatAnswer` and `submitChatFeedback`. */
  id: z.string(),
  /** What the answer came from: `section`, `faq`, `quick_answer`, `summary`, … */
  kind: z.string(),
  title: z.string(),
  heading: z.string().nullable(),
  /** Short line to show above the text, e.g. "Here's what I found in AI credits › Buy more credits:". */
  intro: z.string().nullable().default(null),
  /** Plain text. Blank lines split paragraphs; lines starting with "- " are bullets. */
  text: z.string(),
  /** The help article the answer comes from; `url` opens it at the matching section. */
  article: z.object({ slug: z.string(), title: z.string(), url: z.string() }).nullable(),
  images: z.array(ChatImageSchema),
  videos: z.array(ChatVideoSchema),
  links: z.array(z.object({ text: z.string(), url: z.string() })),
})
export type ChatAnswer = z.infer<typeof ChatAnswerSchema>

/** A question the user can click; pass its `id` to `getChatAnswer`. */
export const ChatChoiceSchema = z.object({ id: z.string(), title: z.string() })
export type ChatChoice = z.infer<typeof ChatChoiceSchema>

export const ChatReplySchema = z.object({
  /** Pass to `submitChatFeedback`. */
  queryId: z.string(),
  band: ChatBandSchema,
  /** `null` when Maxivo is not sure enough: show `related` as choices, or `message`. */
  answer: ChatAnswerSchema.nullable(),
  /** With an answer: more questions from the same article. Without: "did you mean" choices. */
  related: z.array(ChatChoiceSchema),
  /** The project's fallback text when nothing matched. */
  message: z.string().nullable(),
})
export type ChatReply = z.infer<typeof ChatReplySchema>

export const ChatSuggestionSchema = z.object({
  id: z.string(),
  title: z.string(),
  kind: z.string(),
  /** Pages the article belongs to, e.g. `["/dashboard/billing"]`: list these first on that page. */
  screens: z.array(z.string()).optional(),
})
export type ChatSuggestion = z.infer<typeof ChatSuggestionSchema>

export const ChatSuggestionListSchema = z.object({ suggestions: z.array(ChatSuggestionSchema) })
export type ChatSuggestionList = z.infer<typeof ChatSuggestionListSchema>

export const ChatConfigSchema = z.object({
  /** `false` means the project switched Help Center questions off: hide the chat. */
  enabled: z.boolean(),
  welcomeTitle: z.string(),
  fallbackMessage: z.string(),
  supportHref: z.string(),
  starterQuestions: z.array(z.string()),
})
export type ChatConfig = z.infer<typeof ChatConfigSchema>

export const WebhookEventSchema = z.enum([
  "blog.published",
  "blog.unpublished",
  "help_article.published",
  "help_article.unpublished",
  "ping",
])
export type WebhookEvent = z.infer<typeof WebhookEventSchema>

export const RevalidatePayloadSchema = z.object({
  event: WebhookEventSchema,
  projectKey: z.string(),
  slug: z.string().optional(),
  langs: z.array(LanguageSchema).default([]),
  at: z.string(),
})
export type RevalidatePayload = z.infer<typeof RevalidatePayloadSchema>

/** Header that carries `t=<unix seconds>,v1=<hex HMAC-SHA256 of "t.body">`. */
export const SIGNATURE_HEADER = "x-maxivo-signature"
/** Signed requests older than this are rejected. */
export const SIGNATURE_TOLERANCE_SECONDS = 300
