"use client";

import { emailField, mobileField, nameField } from "@travel/validations";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, MessageCircle, RotateCcw, Send, UserRound, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { z } from "zod";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { api, errorMessage } from "@/lib/api";
import { API_URL } from "@/lib/config";
import { cn } from "@/lib/utils";

interface Step {
  key: string;
  ask: string;
  options?: string[];
  input?: "text" | "tel" | "email" | "month" | "number";
  validate?: z.ZodType;
  optional?: boolean;
}

const steps: Step[] = [
  { key: "interest", ask: "Hi! I can help you plan a trip. What are you looking for?", options: ["Holiday package", "Make my own package", "Flights or hotels", "Visa or forex", "Something else"] },
  { key: "destination", ask: "Where would you like to go?", input: "text" },
  { key: "travelDate", ask: "When are you planning to travel?", input: "month" },
  { key: "duration", ask: "How long is the trip?", options: ["2–4 nights", "5–7 nights", "8–10 nights", "More than 10 nights", "Not sure yet"] },
  { key: "adults", ask: "How many adults are travelling?", options: ["1", "2", "3", "4", "5+"] },
  { key: "children", ask: "And children under 12?", options: ["0", "1", "2", "3+"] },
  { key: "name", ask: "Great. What's your name?", input: "text", validate: nameField },
  { key: "mobile", ask: "Your mobile number, so a consultant can call you?", input: "tel", validate: mobileField },
  { key: "email", ask: "And your email for the itinerary?", input: "email", validate: emailField },
  { key: "requirements", ask: "Anything else we should know? Hotel style, budget, special occasions…", input: "text", optional: true },
];

interface Message {
  from: "bot" | "you";
  text: string;
}

interface LiveMessage { id: string; sender: "visitor" | "bot" | "staff" | "system"; body: string; staffName?: string | null }

interface ChatState {
  messages: Message[];
  answers: Record<string, string>;
  step: number;
  done: boolean;
  /** The enquiry the bot created, which a live chat attaches to. */
  leadReference?: string;
  /** Live conversation with a travel expert: only this browser holds the token. */
  live?: { conversationId: string; token: string };
  set: (patch: Partial<Omit<ChatState, "set" | "reset">>) => void;
  reset: () => void;
}

const fresh = () => ({ messages: [{ from: "bot" as const, text: steps[0].ask }], answers: {}, step: 0, done: false, leadReference: undefined, live: undefined });


/** Socket connection for a live conversation: transcript, new messages, and status. */
function useLiveChat(live: { conversationId: string; token: string } | undefined, onLost: () => void) {
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [status, setStatus] = useState<string>("WAITING");
  const [staffOnline, setStaffOnline] = useState(false);
  const [connected, setConnected] = useState(false);
  const socket = useRef<Socket | null>(null);
  useEffect(() => {
    if (!live) return;
    const connection = io(`${API_URL}/chat`, { auth: live, transports: ["websocket", "polling"] });
    socket.current = connection;
    connection.on("connect", () => setConnected(true));
    connection.on("disconnect", () => setConnected(false));
    connection.on("unauthorized", onLost);
    connection.on("history", (data: { status: string; messages: LiveMessage[]; staffOnline: number }) => { setMessages(data.messages); setStatus(data.status); setStaffOnline(data.staffOnline > 0); });
    connection.on("message", (data: { message: LiveMessage; status?: string }) => { setMessages((current) => (current.some((item) => item.id === data.message.id) ? current : [...current, data.message])); if (data.status) setStatus(data.status); });
    connection.on("presence", (data: { staffOnline: number }) => setStaffOnline(data.staffOnline > 0));
    return () => { connection.disconnect(); socket.current = null; };
  }, [live, onLost]);
  const send = (body: string) => new Promise<void>((resolve, reject) => {
    if (!socket.current?.connected) return reject(new Error("Reconnecting… try again in a moment."));
    socket.current.timeout(8000).emit("visitor:message", { body }, (timeout: Error | null, result?: { ok: boolean; error?: string; data?: LiveMessage }) => {
      if (timeout) return reject(new Error("The message didn't go through. Please try again."));
      if (!result?.ok) return reject(new Error(result?.error ?? "The message didn't go through."));
      if (result.data) setMessages((current) => (current.some((item) => item.id === result.data!.id) ? current : [...current, result.data!]));
      resolve();
    });
  });
  return { messages, status, staffOnline, connected, send };
}

const useChat = create<ChatState>()(persist((set) => ({ ...fresh(), set: (patch) => set(patch), reset: () => set(fresh()) }), { name: "mt.chat", storage: createJSONStorage(() => localStorage) }));

const HIDDEN_ON = ["/booking", "/login", "/register", "/forgot-password", "/reset-password", "/verify-otp"];

/** Guided enquiry chat; afterwards the visitor can chat live with a travel expert (Socket.IO). */
export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const { messages, answers, step, done, leadReference, live, set, reset } = useChat();
  const endRef = useRef<HTMLDivElement>(null);
  const [lost] = useState(() => () => useChat.getState().set({ live: undefined }));
  const chat = useLiveChat(live, lost);
  const [expertsOnline, setExpertsOnline] = useState<boolean | null>(null);

  // After the enquiry, see whether an expert can chat now.
  useEffect(() => {
    if (!done || live || !open) return;
    fetch(`${API_URL}/api/v1/chat/status`).then((response) => response.json()).then((data: { staffOnline: boolean }) => setExpertsOnline(data.staffOnline)).catch(() => setExpertsOnline(false));
  }, [done, live, open]);

  const startLive = async () => {
    if (!leadReference) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/v1/chat/conversations`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ leadReference, transcript: messages.map((message) => ({ from: message.from, text: message.text })) }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message ?? "Couldn't start the chat.");
      set({ live: { conversationId: body.id, token: body.token } });
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSending(false);
    }
  };

  const sendLive = async (event: FormEvent) => {
    event.preventDefault();
    const text = value.trim();
    if (!text) return;
    setSending(true);
    setError("");
    try {
      await chat.send(text);
      setValue("");
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSending(false);
    }
  };

  // Braces matter: newer browsers return a Promise from scrollIntoView, which React would treat as a cleanup function.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, chat.messages, open]);

  if (HIDDEN_ON.some((path) => pathname.startsWith(path))) return null;

  const current = steps[step];

  const answer = async (raw: string) => {
    const text = raw.trim();
    if (!current || done) return;
    if (!text && !current.optional) return setError("Please answer to continue.");
    if (current.validate && text) {
      const parsed = current.validate.safeParse(text);
      if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "That doesn't look right.");
    }
    setError("");
    setValue("");
    const nextAnswers = { ...answers, [current.key]: text || "—" };
    const nextMessages: Message[] = [...messages, { from: "you", text: text || "Nothing else" }];
    const nextStep = step + 1;

    if (nextStep < steps.length) {
      set({ answers: nextAnswers, step: nextStep, messages: [...nextMessages, { from: "bot", text: steps[nextStep].ask }] });
      return;
    }

    set({ answers: nextAnswers, messages: nextMessages });
    setSending(true);
    try {
      const { name, mobile, email, requirements, ...details } = nextAnswers;
      const lead = await api.leads.create({ type: "chat", source: `chat:${pathname}`, name, mobile, email, message: requirements === "—" ? undefined : requirements, topic: details.interest, details });
      set({
        done: true,
        step: nextStep,
        leadReference: lead.reference,
        messages: [...nextMessages, { from: "bot", text: `Thanks, ${name.split(" ")[0]}! Your enquiry reference is ${lead.reference}. A travel expert will call you on ${mobile} within one working day.` }],
      });
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSending(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void answer(value);
  };

  return (
    <div className="print:hidden">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
            aria-label="Chat with a travel expert"
            className="fixed inset-x-3 bottom-20 z-[55] flex max-h-[min(560px,calc(100dvh-110px))] flex-col overflow-hidden rounded-lg bg-canvas shadow-panel sm:inset-x-auto sm:right-6 sm:w-[370px]"
          >
            <header className="flex items-center justify-between gap-3 bg-brand-deep px-4 py-3 text-on-dark">
              <div>
                <h2 className="text-sm font-bold">Plan with a travel expert</h2>
                <p className="text-xs text-on-dark-muted">{live ? (chat.status === "CLOSED" ? "Chat ended" : chat.status === "ASSIGNED" ? "Chatting with a travel expert" : chat.staffOnline ? "An expert will join shortly" : "Experts are offline: leave a message") : "Answer a few questions and we'll call you"}</p>
              </div>
              <div className="flex">
                <button type="button" onClick={() => { reset(); setError(""); }} aria-label="Start over" className="grid size-9 place-items-center rounded-md hover:bg-white/10"><RotateCcw className="size-4" /></button>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="grid size-9 place-items-center rounded-md hover:bg-white/10"><X className="size-5" /></button>
              </div>
            </header>
            <div className="flex-1 space-y-2.5 overflow-y-auto bg-surface p-4" aria-live="polite">
              {live ? chat.messages.map((message) => (
                message.sender === "system"
                  ? <p key={message.id} className="text-center text-xs text-ink-muted">{message.body}</p>
                  : <div key={message.id} className={cn("max-w-[85%]", message.sender === "visitor" && "ml-auto")}>
                      {message.sender === "staff" && <p className="mb-0.5 flex items-center gap-1 text-xs font-semibold text-brand"><UserRound className="size-3" aria-hidden />{message.staffName ?? "Travel expert"}</p>}
                      <p className={cn("whitespace-pre-line rounded-lg px-3 py-2 text-sm leading-relaxed", message.sender === "visitor" ? "bg-brand text-on-dark" : "bg-canvas text-ink shadow-card")}>{message.body}</p>
                    </div>
              )) : messages.map((message, index) => (
                <p key={index} className={cn("max-w-[85%] rounded-lg px-3 py-2 text-sm leading-relaxed", message.from === "bot" ? "bg-canvas text-ink shadow-card" : "ml-auto bg-brand text-on-dark")}>{message.text}</p>
              ))}
              {sending && <p className="flex items-center gap-2 text-xs text-ink-muted"><Loader2 className="size-3.5 animate-spin" /> Sending your enquiry…</p>}
              <div ref={endRef} />
            </div>
            {done && !live && leadReference && (
              <div className="border-t border-line bg-canvas p-3">
                <button type="button" onClick={() => void startLive()} disabled={sending} className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-accent text-sm font-semibold text-accent-ink hover:bg-accent-hover">{sending && <Loader2 className="size-4 animate-spin" />}{expertsOnline ? "Chat with an expert now" : "Leave a message for an expert"}</button>
                <p className="mt-2 text-center text-xs text-ink-muted">{expertsOnline === null ? " " : expertsOnline ? "An expert is online and will join the chat." : "Our experts are offline. Leave a message here and we'll reply, or call you."}</p>
                {error && <p role="alert" className="mt-2 text-xs font-medium text-danger">{error}</p>}
              </div>
            )}
            {live && chat.status !== "CLOSED" && (
              <div className="border-t border-line bg-canvas p-3">
                <form onSubmit={sendLive} className="flex gap-2">
                  <input value={value} onChange={(event) => { setValue(event.target.value); setError(""); }} maxLength={2000} aria-label="Message" placeholder={chat.connected ? "Type a message" : "Connecting…"} className="h-11 min-w-0 flex-1 rounded-md border border-line px-3 text-base outline-none focus:border-brand sm:text-sm" />
                  <button type="submit" aria-label="Send" disabled={sending || !chat.connected} className="grid size-11 shrink-0 place-items-center rounded-md bg-accent text-accent-ink hover:bg-accent-hover disabled:opacity-60"><Send className="size-4" /></button>
                </form>
                {error && <p role="alert" className="mt-2 text-xs font-medium text-danger">{error}</p>}
              </div>
            )}
            {!done && current && (
              <div className="border-t border-line bg-canvas p-3">
                {current.options ? (
                  <div className="flex flex-wrap gap-2">
                    {current.options.map((option) => (
                      <button key={option} type="button" onClick={() => void answer(option)} className="rounded-md border border-brand px-3 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-on-dark">{option}</button>
                    ))}
                  </div>
                ) : (
                  <form onSubmit={submit} className="flex gap-2">
                    <input
                      autoFocus
                      type={current.input === "month" ? "month" : current.input === "tel" ? "tel" : current.input === "email" ? "email" : "text"}
                      value={value}
                      onChange={(event) => { setValue(event.target.value); setError(""); }}
                      aria-label={current.ask}
                      placeholder={current.optional ? "Type, or send to skip" : "Type your answer"}
                      className="h-11 min-w-0 flex-1 rounded-md border border-line px-3 text-base outline-none focus:border-brand sm:text-sm"
                    />
                    <button type="submit" aria-label="Send" disabled={sending} className="grid size-11 shrink-0 place-items-center rounded-md bg-accent text-accent-ink hover:bg-accent-hover"><Send className="size-4" /></button>
                  </form>
                )}
                {error && <p role="alert" className="mt-2 text-xs font-medium text-danger">{error}</p>}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Close chat" : "Chat with a travel expert"}
        className="fixed bottom-5 right-4 z-[55] flex h-12 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-on-dark shadow-panel transition-colors hover:bg-brand-hover sm:right-6"
      >
        {open ? <X className="size-5" /> : <MessageCircle className="size-5" />}
        <span className="hidden sm:inline">{open ? "Close" : "Plan my trip"}</span>
      </button>
    </div>
  );
}
