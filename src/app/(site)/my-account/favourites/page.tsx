"use client";

import { Heart, Wand2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AccountHeading, Panel } from "@/components/account/account-shell";
import { EmptyState } from "@/components/site/empty-state";
import { useExperience } from "@/components/layout/experience-provider";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useBuilder, useFavourites } from "@/lib/stores";

export default function FavouritesPage() {
  const router = useRouter();
  const { items, toggle } = useFavourites();
  const { saved, load, remove } = useBuilder();
  const { notify } = useExperience();
  return (
    <>
      <AccountHeading title="Favourites" description="Packages and stays you've saved, plus custom packages in progress." />
      <h2 className="mb-3 text-lg font-bold">Saved packages and stays</h2>
      {items.length === 0 ? (
        <EmptyState icon={Heart} title="Nothing saved yet" action={<Button variant="outline" asChild><Link href="/holidays">Browse holidays</Link></Button>}>Tap the heart on any package or stay to save it here.</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.kind + item.slug} className="flex overflow-hidden rounded-lg bg-canvas shadow-card">
              <div className="relative w-28 shrink-0"><Image src={item.image} alt="" fill sizes="112px" className="object-cover" /></div>
              <div className="flex min-w-0 flex-1 flex-col p-4">
                <span className="text-xs font-semibold capitalize text-brand">{item.kind}</span>
                <Link href={item.href} className="truncate font-bold hover:text-brand">{item.title}</Link>
                <button type="button" onClick={() => toggle(item).catch((failure) => notify(errorMessage(failure)))} className="mt-auto self-start pt-2 text-xs font-semibold text-ink-muted hover:text-danger">Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <h2 className="mb-3 mt-10 text-lg font-bold">Custom packages</h2>
      {saved.length === 0 ? (
        <EmptyState icon={Wand2} title="No saved custom packages" action={<Button variant="outline" asChild><Link href="/custom-holiday-package">Build a package</Link></Button>} />
      ) : (
        <ul className="space-y-3">
          {saved.map((draft) => (
            <li key={draft.id}>
              <Panel className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold">{draft.destinations.join(", ") || "Untitled package"}</p>
                  <p className="text-xs text-ink-muted">{draft.startDate ? `${formatDate(draft.startDate)} · ` : ""}{draft.adults} adults, {draft.children} children · saved {formatDate(draft.updatedAt)}</p>
                </div>
                <div className="flex gap-2"><Button size="sm" onClick={() => { load(draft.id); router.push("/custom-holiday-package"); }}>Resume</Button><Button size="sm" variant="ghost" onClick={() => remove(draft.id).catch((failure) => notify(errorMessage(failure)))}>Delete</Button></div>
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
