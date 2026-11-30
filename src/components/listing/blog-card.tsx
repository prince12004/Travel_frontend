import type { BlogPost } from "@travel/types";
import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/lib/format";

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg bg-canvas shadow-card">
      <div className="relative aspect-[16/10] overflow-hidden bg-surface"><Image src={post.image} alt="" fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover transition-transform duration-700 group-hover:scale-105" /></div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold text-brand">{post.category} <span className="font-normal text-ink-muted">· {post.readingTime}</span></p>
        <h3 className="mt-1.5 text-lg font-bold leading-snug"><Link href={`/blogs/${post.slug}`} className="after:absolute after:inset-0 after:content-[''] group-hover:text-brand">{post.title}</Link></h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{post.excerpt}</p>
        <p className="mt-4 text-xs text-ink-muted">{formatDate(post.publishedAt)}</p>
      </div>
    </article>
  );
}
