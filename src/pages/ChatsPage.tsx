import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import AccountLayout from "@/components/account/AccountLayout";
import Loading from "@/components/account/Loading";
import FirstListing from "@/components/FirstListing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { getAdPath } from "@/lib/ad-links";
import { priceLabel } from "@/lib/distinct-ads";
import { toast } from "sonner";

type Message = Tables<"messages">;
type ChatAd = Pick<Tables<"ads">, "id" | "slug" | "title" | "price" | "images">;
interface Chat { id: string; updated_at: string | null; other: string; ad: ChatAd | null; last?: string; unread: boolean }

const time = (d: string | null) => (d ? new Date(d).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" }) : "");
const day = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "short" }) : "");

const ChatsPage = () => {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const openId = params.get("c");
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const thread = useRef<HTMLDivElement>(null);
  const me = user?.id;
  const current = chats.find((c) => c.id === openId);

  useEffect(() => {
    if (!me) return;
    const load = async () => {
      const { data: rows, error } = await supabase
        .from("conversations")
        .select("id,buyer_id,seller_id,updated_at,ads(id,slug,title,price,images)")
        .or(`buyer_id.eq.${me},seller_id.eq.${me}`)
        .order("updated_at", { ascending: false });
      if (error) { toast.error("Your chats could not load. Please refresh."); setLoading(false); return; }
      const list = await Promise.all((rows || []).map(async (row): Promise<Chat> => {
        const [person, last] = await Promise.all([
          supabase.from("profiles").select("full_name").eq("id", row.buyer_id === me ? row.seller_id : row.buyer_id).maybeSingle(),
          supabase.from("messages").select("content,is_read,sender_id").eq("conversation_id", row.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
        ]);
        return {
          id: row.id,
          updated_at: row.updated_at,
          other: person.data?.full_name || "KenyaAdvert user",
          ad: row.ads as unknown as ChatAd | null,
          last: last.data?.content,
          unread: Boolean(last.data && last.data.sender_id !== me && !last.data.is_read),
        };
      }));
      setChats(list);
      setLoading(false);
    };
    load();
  }, [me]);

  useEffect(() => {
    setMessages([]);
    if (!openId || !me) return;
    let live = true;
    const add = (m: Message) => setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]));
    const markRead = () => supabase.from("messages").update({ is_read: true }).eq("conversation_id", openId).neq("sender_id", me).eq("is_read", false).then(() => undefined);

    supabase.from("messages").select("*").eq("conversation_id", openId).order("created_at").then(({ data }) => {
      if (!live) return;
      setMessages(data || []);
      setChats((list) => list.map((c) => (c.id === openId ? { ...c, unread: false } : c)));
      markRead();
    });

    const channel = supabase
      .channel(`chat-${openId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${openId}` }, ({ new: row }) => {
        add(row as Message);
        if ((row as Message).sender_id !== me) markRead();
      })
      .subscribe();
    return () => { live = false; supabase.removeChannel(channel); };
  }, [openId, me]);

  // Scroll the messages only, never the whole page.
  useEffect(() => { thread.current?.scrollTo({ top: thread.current.scrollHeight }); }, [messages]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || !openId || !me || sending) return;
    setSending(true);
    const { data, error } = await supabase.from("messages").insert({ conversation_id: openId, sender_id: me, content }).select().single();
    setSending(false);
    if (error) { toast.error("Your message was not sent. Try again."); return; }
    setText("");
    setMessages((list) => (list.some((x) => x.id === data.id) ? list : [...list, data]));
    setChats((list) => list.map((c) => (c.id === openId ? { ...c, last: content, updated_at: data.created_at } : c)));
    await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", openId);
  };

  const days = useMemo(() => {
    const groups: { date: string; items: Message[] }[] = [];
    for (const m of messages) {
      const date = day(m.created_at);
      if (groups[groups.length - 1]?.date === date) groups[groups.length - 1].items.push(m);
      else groups.push({ date, items: [m] });
    }
    return groups;
  }, [messages]);

  return (
    <AccountLayout title="Chats">
      {loading ? <Loading /> : chats.length === 0 ? (
        <FirstListing
          title="No chats yet"
          line="Open any ad and press Chat to ask the seller a question. Replies come back here."
          action={{ to: "/search", label: "Browse ads" }}
          points={["Your phone number is not shared in a chat", "Meet in a public place and pay after you have seen the item"]}
        />
      ) : (
        <div className="grid h-[calc(100dvh-270px)] min-h-[440px] overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-[300px_minmax(0,1fr)]">
          <ul className={`divide-y divide-border overflow-y-auto border-border md:block md:border-r ${openId ? "hidden" : ""}`}>
            {chats.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => setParams({ c: c.id })} aria-current={c.id === openId || undefined} className={`flex w-full items-center gap-3 p-3.5 text-left transition-colors ${c.id === openId ? "bg-primary/10" : "hover:bg-muted/60"}`}>
                  <img src={c.ad?.images?.[0] || "/placeholder.svg"} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-muted object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-semibold text-foreground">{c.other}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{day(c.updated_at)}</span>
                    </span>
                    <span className="block truncate text-sm text-muted-foreground">{c.ad?.title || "Ad removed"}</span>
                    <span className={`block truncate text-sm ${c.unread ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{c.last || "No messages yet"}</span>
                  </span>
                  {c.unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary"><span className="sr-only">New message</span></span>}
                </button>
              </li>
            ))}
          </ul>

          {current ? (
            <section aria-label={`Chat with ${current.other}`} className="flex min-h-0 min-w-0 flex-col">
              <header className="flex items-center gap-3 border-b border-border p-3">
                <button type="button" onClick={() => setParams({})} aria-label="All chats" className="flex h-11 w-9 items-center justify-center md:hidden"><ArrowLeft className="h-5 w-5" /></button>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-semibold text-foreground">{current.other}</h2>
                  {current.ad && (
                    <Link to={getAdPath({ id: current.ad.id, title: current.ad.title, slug: current.ad.slug || undefined })} className="block truncate text-sm text-primary hover:underline">
                      {current.ad.title}, {priceLabel(current.ad.price)}
                    </Link>
                  )}
                </div>
              </header>
              <div ref={thread} className="flex-1 overflow-y-auto bg-background px-4 py-4" aria-live="polite">
                {messages.length === 0 && <p className="py-10 text-center text-[15px] text-muted-foreground">Say hello. Ask if it is still available and where you can see it.</p>}
                {days.map((g) => (
                  <div key={g.date}>
                    <p className="my-3 text-center text-sm text-muted-foreground">{g.date}</p>
                    {g.items.map((m) => {
                      const mine = m.sender_id === me;
                      return (
                        <div key={m.id} className={`mb-2 flex ${mine ? "justify-end" : ""}`}>
                          <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-[15px] leading-relaxed ${mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted text-foreground"}`}>
                            <p className="whitespace-pre-wrap break-words">{m.content}</p>
                            <p className={`text-right text-xs ${mine ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{time(m.created_at)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              <form onSubmit={send} className="flex gap-2 border-t border-border p-3">
                <Input aria-label="Message" placeholder="Write a message" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} className="h-12 text-base" />
                <Button type="submit" size="icon" aria-label="Send" disabled={sending || !text.trim()} className="h-12 w-12 shrink-0">
                  {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                </Button>
              </form>
            </section>
          ) : (
            <p className={`place-content-center text-center text-base text-muted-foreground md:grid ${openId ? "grid" : "hidden"}`}>{openId ? "This chat is no longer here." : "Pick a chat to read it."}</p>
          )}
        </div>
      )}
    </AccountLayout>
  );
};

export default ChatsPage;
