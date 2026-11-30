"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { uploadImage, type MediaAsset } from "@/components/admin/fields";
import { RequirePermission } from "@/components/admin/shell";
import { ActionDialog, ErrorState, PageHeader, Pagination, SearchBox, Spinner, Toolbar, useAdmin, useListState, when } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, qs, type Paged } from "@/lib/admin-api";

function Media() {
  const { can, toast } = useAdmin();
  const client = useQueryClient();
  const list = useListState();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [alt, setAlt] = useState("");
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["media", list.params], queryFn: () => adminApi<Paged<MediaAsset>>(`/admin/media${qs({ ...list.params, pageSize: 40 })}`) });
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files)) await uploadImage(file);
      toast(`${files.length} image${files.length > 1 ? "s" : ""} uploaded`);
      await client.invalidateQueries({ queryKey: ["media"] });
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Upload failed", "error");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  const saveAlt = async () => {
    if (!selected) return;
    await adminApi(`/admin/media/${selected.id}`, { method: "PATCH", body: { alt } });
    toast("Alt text saved");
    setSelected(null);
    await client.invalidateQueries({ queryKey: ["media"] });
  };
  const remove = async () => {
    if (!selected) return;
    await adminApi(`/admin/media/${selected.id}`, { method: "DELETE" });
    toast("Image deleted");
    setSelected(null);
    await client.invalidateQueries({ queryKey: ["media"] });
  };
  return (
    <>
      <PageHeader title="Media library" description="JPG, PNG or WebP up to 8 MB. Files are checked by content, not just their name." actions={can("media.write") && <Button onClick={() => input.current?.click()} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Upload />}Upload images</Button>} />
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => upload(event.target.files)} aria-label="Upload images" />
      <Toolbar><SearchBox value={list.input} onChange={list.setInput} placeholder="Search file name or alt text" /></Toolbar>
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> : isLoading || !data ? <Spinner /> : data.items.length === 0 ? <p className="rounded-lg bg-canvas p-12 text-center text-sm text-ink-muted shadow-card">No images yet. Uploads from any form also land here.</p> : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {data.items.map((asset) => (
            <li key={asset.id}>
              <button type="button" onClick={() => { setSelected(asset); setAlt(asset.alt); }} className="block w-full overflow-hidden rounded-lg bg-canvas text-left shadow-card hover:ring-1 hover:ring-brand">
                {/* eslint-disable-next-line @next/next/no-img-element -- served by the API host */}
                <img src={asset.url} alt={asset.alt || asset.fileName} className="aspect-[4/3] w-full object-cover" />
                <span className="block truncate px-2 py-1.5 text-xs">{asset.fileName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
      <ActionDialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)} title={selected?.fileName ?? ""} description={selected ? `${Math.round(selected.sizeBytes / 1024)} KB · uploaded ${when(selected.createdAt)}` : ""}>
        {selected && (
          <div className="space-y-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- served by the API host */}
            <img src={selected.url} alt="" className="max-h-64 w-full rounded-md object-contain" />
            <div className="flex gap-2"><input readOnly value={selected.url} className="h-10 flex-1 rounded-md border border-line bg-surface px-3 text-xs" aria-label="Image URL" /><Button variant="outline" size="sm" className="h-10" onClick={() => { void navigator.clipboard.writeText(selected.url); toast("URL copied"); }}><Copy /> Copy</Button></div>
            <label className="block text-sm font-medium">Alt text (describe the image for screen readers)<input value={alt} onChange={(event) => setAlt(event.target.value)} disabled={!can("media.write")} className="mt-1.5 h-10 w-full rounded-md border border-line px-3 text-sm" /></label>
            {can("media.write") && <div className="flex justify-between gap-2"><Button variant="ghost" className="text-danger" onClick={remove}><Trash2 /> Delete</Button><Button onClick={saveAlt}>Save alt text</Button></div>}
          </div>
        )}
      </ActionDialog>
    </>
  );
}

export default function MediaPage() {
  return <RequirePermission permission="cms.read"><Media /></RequirePermission>;
}
