import { savePost } from "@/lib/actions";
import { ThumbnailField } from "./ThumbnailField";
import { Panel } from "./Dash";
import { LiveScore } from "./LiveScore";
import type { ScoreCtx } from "@/lib/score";
import type { posts, categories } from "@/db/schema";

type Post = typeof posts.$inferSelect;
export function PostForm({ post, cats, tagNames, ctx }: { post?: Post; cats: (typeof categories.$inferSelect)[]; tagNames?: string; ctx: ScoreCtx }) {
  const L = ({ t, children, h }: { t: string; children: React.ReactNode; h?: string }) => <label className="block text-sm font-medium">{t}{children}{h && <span className="block text-xs font-normal text-muted">{h}</span>}</label>;
  return (
    <form id="post-form" action={savePost.bind(null, post?.id ?? null)} className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-4">
        <Panel className="space-y-4 p-5">
          <L t="Title"><input name="title" required defaultValue={post?.title} className="field mt-1 !text-lg" /></L>
          <L t="Content (Markdown; use ## and ### for the table of contents)"><textarea name="content" required rows={22} defaultValue={post?.content} className="field mt-1 font-mono" /></L>
          <L t="Excerpt" h="Shown on cards and as the default meta description."><textarea name="excerpt" rows={2} defaultValue={post?.excerpt ?? ""} className="field mt-1" /></L>
        </Panel>
        <Panel className="space-y-4 p-5">
          <p className="font-medium">SEO, GEO and AI citation</p>
          <L t="Focus keyword" h="Unlocks keyword checks in the score."><input name="focusKeyword" defaultValue={post?.focusKeyword ?? ""} className="field mt-1" /></L>
          <L t="Meta title"><input name="metaTitle" maxLength={70} defaultValue={post?.metaTitle ?? ""} className="field mt-1" /></L>
          <L t="Meta description"><textarea name="metaDescription" maxLength={170} rows={2} defaultValue={post?.metaDescription ?? ""} className="field mt-1" /></L>
          <L t="Key takeaways" h="One per line. Rendered in a box AI answer engines can quote."><textarea name="keyTakeaways" rows={4} defaultValue={post?.keyTakeaways ?? ""} className="field mt-1" /></L>
          <L t="FAQ" h="One per line as: Question | Answer. Outputs FAQPage schema."><textarea name="faq" rows={4} defaultValue={post?.faq ?? ""} className="field mt-1" /></L>
        </Panel>
      </div>
      <div className="space-y-4">
        <LiveScore ctx={ctx} updatedAt={post?.updatedAt.toISOString()} />
        <Panel className="space-y-4 p-5">
          <L t="Status"><select name="status" defaultValue={post?.status ?? "draft"} className="field mt-1"><option value="draft">Draft</option><option value="published">Published</option></select></L>
          <L t="Publish date" h="Leave empty for now. A future date schedules the post."><input type="datetime-local" name="publishedAt" className="field mt-1" /></L>
          <button className="btn w-full justify-center">Save</button>
        </Panel>
        <Panel className="space-y-4 p-5">
          <L t="Type"><select name="type" defaultValue={post?.type ?? "post"} className="field mt-1"><option value="post">Article</option><option value="review">Review</option></select></L>
          <L t="Article schema type"><select name="articleType" defaultValue={post?.articleType ?? "BlogPosting"} className="field mt-1">{["BlogPosting", "Article", "NewsArticle", "TechArticle", "HowTo"].map((t) => <option key={t}>{t}</option>)}</select></L>
          <L t="Reviewed item"><input name="itemName" defaultValue={post?.itemName ?? ""} className="field mt-1" /></L>
          <L t="Reviewed item type" h="schema.org type used in Review markup."><select name="itemType" defaultValue={post?.itemType ?? "Product"} className="field mt-1">{["Product", "SoftwareApplication", "Book", "Movie", "Course", "VideoGame", "LocalBusiness", "Thing"].map((t) => <option key={t}>{t}</option>)}</select></L>
          <L t="Pros" h="One per line (positiveNotes)."><textarea name="pros" rows={3} defaultValue={post?.pros ?? ""} className="field mt-1" /></L>
          <L t="Cons" h="One per line (negativeNotes)."><textarea name="cons" rows={3} defaultValue={post?.cons ?? ""} className="field mt-1" /></L>
          <L t="Rating (1–5)"><input name="rating" type="number" min={1} max={5} defaultValue={post?.rating ?? ""} className="field mt-1" /></L>
          <L t="Category"><select name="categoryId" defaultValue={post?.categoryId ?? ""} className="field mt-1"><option value="">None</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></L>
          <L t="Tags" h="Comma separated"><input name="tags" defaultValue={tagNames} className="field mt-1" /></L>
          <L t="URL slug"><input name="slug" defaultValue={post?.slug} className="field mt-1" /></L>
        </Panel>
        <Panel className="p-5"><p className="mb-2 text-sm font-medium">Thumbnail</p><ThumbnailField defaultValue={post?.thumbnail ?? ""} /></Panel>
      </div>
    </form>
  );
}
