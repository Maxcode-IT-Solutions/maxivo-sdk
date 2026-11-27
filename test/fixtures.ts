export const blog = {
  slug: "how-to-choose-a-domain",
  lang: "hi",
  title: "t",
  description: "d",
  seoTitle: "t",
  seoDescription: "d",
  html: "<p>x</p>",
  coverUrl: null,
  coverAlt: null,
  category: null,
  author: null,
  publishedAt: "2026-10-01T00:00:00.000Z",
  alternates: [{ lang: "en", url: "https://nexiify.com/blog/how-to-choose-a-domain" }],
}

export const helpArticle = {
  slug: "setting-a-custom-dns-record",
  lang: "en",
  title: "t",
  description: "d",
  seoTitle: "t",
  seoDescription: "d",
  html: "<p>x</p>",
  coverUrl: null,
  coverAlt: null,
  category: null,
  author: null,
  publishedAt: "2026-10-01T00:00:00.000Z",
  alternates: [{ lang: "en", url: "https://nexiify.com/help/setting-a-custom-dns-record" }],
}

export const chatReply = {
  queryId: "q_1",
  band: "high",
  answer: {
    id: "chk_1",
    kind: "section",
    title: "Buy more credits",
    heading: "Buy more credits",
    intro: "Here's what I found in AI credits › Buy more credits:",
    text: "Open Billing and click Buy credits.",
    article: { slug: "ai-credits", title: "AI credits", url: "https://nexiify.com/help/ai-credits#buy-more-credits" },
    images: [{ url: "https://cdn.test/buy.png", alt: "Buy credits dialog", caption: "" }],
    videos: [
      {
        provider: "youtube",
        videoId: "abc123",
        url: "https://www.youtube.com/watch?v=abc123",
        thumbnail: "https://i.ytimg.com/vi/abc123/hqdefault.jpg",
        title: "How to buy credits",
      },
    ],
    links: [],
  },
  related: [{ id: "chk_2", title: "What uses credits" }],
  message: null,
}

export function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } })
}
