import Link from "next/link";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export async function BlogCategoryNav({ active }: { active?: string }) {
  const categories = await api.blogs.categories();
  const links = [{ href: "/blogs", label: "All stories", current: !active }, ...categories.map((category) => ({ href: `/blogs/category/${category.slug}`, label: category.name, current: active === category.slug }))];
  return (
    <nav aria-label="Blog categories" className="mb-8">
      <ul className="flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} aria-current={link.current ? "page" : undefined} className={cn("inline-flex h-10 items-center rounded-md border px-4 text-sm font-semibold transition-colors", link.current ? "border-brand bg-brand text-on-dark" : "border-line hover:border-brand hover:text-brand")}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
