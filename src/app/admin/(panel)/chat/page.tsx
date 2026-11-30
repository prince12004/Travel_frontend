"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Send, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";
import { RequirePermission } from "@/components/admin/shell";
import { Badge, ErrorState, PageHeader, Spinner, Tabs, useAdmin, when } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, API_URL, useAdminSession } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

interface Row { id: string; status: string; createdAt: string; lead: { id: string; reference: string; name: string; mobile: string } | null; assignee: { id: string; name: string } | null; last: { sender: string; body: string; createdAt: string } | null }
interface Message { id: string; sender: "visitor" | "bot" | "staff" | "system"; body: string; createdAt: string; staffName?: string | null }
interface Detail { id: string; status: string; lead: { id: string; reference: string; name: string; mobile: string; email: string | null; topic: string | null } | null; assignee: { id: string; name: string } | null; messages: Message[] }
type Ack<T> = { ok: boolean; error?: string; data?: T };

/** Staff socket, authenticated with the admin access token (refreshed when it expires). */
function useStaffSocket(onEvent: (event: string, payload: unknown) => void) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [state, setState] = useState<"connecting" | "online" | "denied">("connecting");
  const handler = useRef(onEvent);
  useEffect(() => { handler.current = onEvent; }, [onEvent]);
  useEffect(() => {
    let retried = false;
    const connection = io(`${API_URL}/chat`, { auth: (callback) => callback({ accessToken: useAdminSession.getState().session?.accessToken }), transports: ["websocket", "polling"] });
    connection.on("connect", () => setState("online"));
    connection.on("unauthorized", async () => {
      // The access token may simply have expired: refresh it (any admin call does) and try once more.
      if (retried) return setState("denied");
      retried = true;
      try { await adminApi("/admin/me"); connection.connect(); } catch { setState("denied"); }
    });
    connection.onAny((event, payload) => handler.current(event, payload));
    setSocket(connection);
    return () => { connection.disconnect(); };
  }, []);
  const emit = useCallback(<T,>(event: string, payload: unknown) => new Promise<T>((resolve, reject) => {
    if (!socket?.connected) return reject(new Error("Not connected to live chat."));
    socket.timeout(8000).emit(event, payload, (timeout: Error | null, result: Ack<T>) => {
      if (timeout) return reject(new Error("No response. Please try again."));
      if (!result.ok) return reject(new Error(result.error ?? "That didn't work."));
      resolve(result.data as T);
    });
  }), [socket]);
  return { state, emit };
}

function LiveChat() {
  const router = useRouter();
  const params = useSearchParams();
  const client = useQueryClient();
  const { me, can, toast } = useAdmin();
  const [tab, setTab] = useState<"open" | "mine" | "closed">("open");
  const selected = params.get("c");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const query = tab === "closed" ? "?status=CLOSED" : tab === "mine" ? "?mine=true" : "";
  const list = useQuery({ queryKey: ["admin-chat", tab], queryFn: () => adminApi<Row[]>(`/admin/chat${query}`), refetchInterval: 30_000 });

  const onEvent = useCallback((event: string, payload: unknown) => {
    if (event === "queue") {
      void client.invalidateQueries({ queryKey: ["admin-chat"] });
      if ((payload as { isNew?: boolean }).isNew) toast("New live chat waiting");
    }
    if (event === "message") {
      const { conversationId, message, status } = payload as { conversationId: string; message: Message; status?: string };
      setDetail((current) => (current && current.id === conversationId ? { ...current, status: status ?? current.status, messages: current.messages.some((item) => item.id === message.id) ? current.messages : [...current.messages, message] } : current));
    }
  }, [client, toast]);
  const live = useStaffSocket(onEvent);

  // Open the selected conversation (joins its room for live messages).
  useEffect(() => {
    if (!selected) { setDetail(null); return; }
    if (live.state === "online") live.emit<Detail>("staff:open", { conversationId: selected }).then(setDetail).catch((failure) => toast(failure.message, "error"));
    else adminApi<Detail>(`/admin/chat/${selected}`).then(setDetail).catch((failure) => toast(failure.message, "error"));
  }, [selected, live, toast]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [detail?.messages.length]);

  const act = async (event: string, success?: string) => {
    if (!detail) return;
    setBusy(true);
    try {
      setDetail(await live.emit<Detail>(event, { conversationId: detail.id }));
      if (success) toast(success);
      void client.invalidateQueries({ queryKey: ["admin-chat"] });
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "That didn't work", "error");
    } finally {
      setBusy(false);
    }
  };
  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!detail || !reply.trim()) return;
    setBusy(true);
    try {
      const message = await live.emit<Message>("staff:message", { conversationId: detail.id, body: reply });
      setDetail((current) => (current && !current.messages.some((item) => item.id === message.id) ? { ...current, messages: [...current.messages, message] } : current));
      setReply("");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't send", "error");
    } finally {
      setBusy(false);
    }
  };

  const mine = detail?.assignee?.id === me.id;
  const writable = can("leads.write") && live.state === "online";
  return (
    <>
      <PageHeader title="Live chat" description={<span className="flex items-center gap-2">Visitors who asked to chat after sending an enquiry. <Badge tone={live.state === "online" ? "good" : live.state === "denied" ? "bad" : "warn"}>{live.state === "online" ? "YOU'RE ONLINE" : live.state === "denied" ? "READ ONLY" : "CONNECTING"}</Badge></span>} />
      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <div className="min-w-0">
          <Tabs value={tab} onChange={setTab} tabs={[{ value: "open", label: "Open" }, { value: "mine", label: "Mine" }, { value: "closed", label: "Closed" }]} />
          {list.error ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : !list.data ? <Spinner /> : !list.data.length ? <p className="rounded-lg bg-canvas p-6 text-center text-sm text-ink-muted shadow-card">No conversations here.</p> : (
            <ul className="space-y-2">
              {list.data.map((row) => (
                <li key={row.id}>
                  <button type="button" onClick={() => router.replace(`/admin/chat?c=${row.id}`)} aria-current={row.id === selected ? "true" : undefined} className={cn("w-full rounded-lg bg-canvas p-3 text-left shadow-card transition-colors hover:ring-1 hover:ring-brand", row.id === selected && "ring-2 ring-brand")}>
                    <span className="flex items-center justify-between gap-2"><span className="truncate font-semibold">{row.lead?.name ?? "Visitor"}</span><Badge tone={row.status === "WAITING" ? "warn" : row.status === "ASSIGNED" ? "info" : "neutral"}>{row.status === "WAITING" ? "WAITING" : row.status === "ASSIGNED" ? (row.assignee?.id === me.id ? "YOURS" : row.assignee?.name.toUpperCase() ?? "ASSIGNED") : "CLOSED"}</Badge></span>
                    {row.last && <span className="mt-1 block truncate text-sm text-ink-muted">{row.last.sender === "staff" ? "You: " : ""}{row.last.body}</span>}
                    <span className="mt-1 block text-xs text-ink-muted">{when(row.last?.createdAt ?? row.createdAt, true)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <section className="flex min-h-[520px] min-w-0 flex-col rounded-lg bg-canvas shadow-card" aria-label="Conversation">
          {!detail ? <p className="m-auto p-8 text-center text-sm text-ink-muted">Choose a conversation.</p> : (
            <>
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
                <div className="min-w-0">
                  <p className="font-semibold">{detail.lead?.name ?? "Visitor"}</p>
                  {detail.lead && <p className="text-sm text-ink-muted">{detail.lead.mobile}{detail.lead.email ? ` · ${detail.lead.email}` : ""} · <Link href={`/admin/leads/${detail.lead.id}`} className="font-semibold text-brand hover:underline">Enquiry {detail.lead.reference}</Link></p>}
                </div>
                {writable && detail.status !== "CLOSED" && (
                  <div className="flex gap-2">
                    {!mine && <Button size="sm" disabled={busy} onClick={() => act("staff:takeover", "You're now chatting")}>{detail.assignee ? `Take over from ${detail.assignee.name}` : "Take over"}</Button>}
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => { if (window.confirm("End this chat? The enquiry stays open.")) void act("staff:close", "Chat ended"); }}>End chat</Button>
                  </div>
                )}
              </header>
              <div className="max-h-[60vh] flex-1 space-y-2.5 overflow-y-auto bg-surface p-4" aria-live="polite">
                {detail.messages.map((message) => message.sender === "system"
                  ? <p key={message.id} className="text-center text-xs text-ink-muted">{message.body} · {when(message.createdAt, true)}</p>
                  : (
                    <div key={message.id} className={cn("max-w-[80%]", message.sender === "staff" && "ml-auto")}>
                      <p className="mb-0.5 flex items-center gap-1 text-xs text-ink-muted">{message.sender === "staff" ? <><UserRound className="size-3" aria-hidden />{message.staffName}</> : message.sender === "bot" ? "Chat assistant" : detail.lead?.name ?? "Visitor"} · {when(message.createdAt, true)}</p>
                      <p className={cn("whitespace-pre-line rounded-lg px-3 py-2 text-sm", message.sender === "staff" ? "bg-brand text-on-dark" : message.sender === "bot" ? "bg-canvas text-ink-muted shadow-card" : "bg-canvas shadow-card")}>{message.body}</p>
                    </div>
                  ))}
                <div ref={endRef} />
              </div>
              {detail.status === "CLOSED" ? <p className="border-t border-line p-4 text-sm text-ink-muted">This chat has ended.</p> : mine && writable ? (
                <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
                  <textarea value={reply} onChange={(event) => setReply(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(event); } }} rows={2} maxLength={2000} aria-label="Reply" placeholder="Reply… (Enter to send, Shift+Enter for a new line)" className="min-w-0 flex-1 resize-none rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-brand" />
                  <Button type="submit" disabled={busy || !reply.trim()} aria-label="Send">{busy ? <Loader2 className="animate-spin" /> : <Send />}</Button>
                </form>
              ) : <p className="border-t border-line p-4 text-sm text-ink-muted">{writable ? "Take over the chat to reply." : live.state === "denied" ? "You can read chats but not reply." : "Connecting to live chat…"}</p>}
            </>
          )}
        </section>
      </div>
    </>
  );
}

export default function ChatPage() {
  return <RequirePermission permission="leads.read"><Suspense><LiveChat /></Suspense></RequirePermission>;
}
