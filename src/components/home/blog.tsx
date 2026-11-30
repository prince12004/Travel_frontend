"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import type { BlogPost } from "@travel/types";

function ReadMore({ post }: { post: BlogPost }) {
  return (
    <Link
      href={`/blogs/${post.slug}`}
      aria-label={`Read more: ${post.title}`}
      className="group/cta mt-3 inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold text-brand hover:underline hover:underline-offset-4"
    >
      Read More <ArrowRight className="size-4 transition-transform duration-200 group-hover/cta:translate-x-1" aria-hidden />
    </Link>
  );
}

function Meta({ post }: { post: BlogPost }) {
  return <p className="text-xs font-semibold text-brand">{post.category} <span className="font-normal text-ink-muted">· {post.readingTime}</span></p>;
}

export function Blog({ posts, heading }: { posts: BlogPost[]; heading?: { title: string; description: string } }) {
  const [featured, ...rest] = posts;
  return (
    <section id="stories" className="py-16 md:py-24">
      <div className="container-page">
        <Reveal><SectionHeading title={heading?.title ?? ""} description={heading?.description || undefined} action={<Link href="/blogs" className="text-sm font-semibold text-brand hover:underline">View all stories →</Link>} /></Reveal>
        <div className="grid gap-8 lg:grid-cols-[6fr_6fr] lg:gap-10">
          <Reveal>
            <article className="group">
              <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-surface"><Image src={featured.image} alt="" fill sizes="(max-width: 1024px) 100vw, 610px" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" /></div>
              <div className="mt-5">
                <Meta post={featured} />
                <h3 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink">{featured.title}</h3>
                <p className="mt-2 max-w-xl text-base leading-relaxed text-ink-muted">{featured.excerpt}</p>
                <ReadMore post={featured} />
              </div>
            </article>
          </Reveal>
          <div className="divide-y divide-line">
            {rest.map((post, index) => (
              <Reveal key={post.id} delay={index * 0.05} className="py-5 first:pt-0 last:pb-0">
                <article className="group grid grid-cols-[112px_1fr] gap-4 sm:grid-cols-[176px_1fr] sm:gap-5">
                  <div className="relative aspect-[4/3] self-start overflow-hidden rounded-md bg-surface"><Image src={post.image} alt="" fill sizes="176px" className="object-cover transition-transform duration-700 group-hover:scale-105" /></div>
                  <div className="min-w-0">
                    <Meta post={post} />
                    <h3 className="mt-1 text-base font-bold leading-snug text-ink sm:text-lg">{post.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-muted">{post.excerpt}</p>
                    <ReadMore post={post} />
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
