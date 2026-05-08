import { useEffect, useMemo, useRef, useState } from "react";
import { Hash, Send, Users } from "lucide-react";
import { useSocket } from "../context/SocketContext";

function initials(name) {
  if (!name) return "??";
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

function formatTime(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function formatDateLabel(iso) {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yest.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

export default function ChatWindow({ room, messages, currentUser }) {
  const { sendMessage, sendTyping, typingByRoom, onlineUsers, connected } = useSocket();
  const [draft, setDraft] = useState("");
  const scrollerRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const lastTypingSentRef = useRef(0);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, room.id]);

  const typingUsers = useMemo(() => {
    const map = typingByRoom[room.id] || {};
    return Object.entries(map)
      .filter(([uid]) => uid !== currentUser.id)
      .map(([, info]) => info.name);
  }, [typingByRoom, room.id, currentUser.id]);

  const peerOnline =
    room.type === "dm" && room.dm_peer ? onlineUsers.has(room.dm_peer.id) : null;

  const send = (e) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content) return;
    const ok = sendMessage(room, currentUser, content);
    if (ok) {
      setDraft("");
      sendTyping(room.id, currentUser, false);
      lastTypingSentRef.current = 0;
    }
  };

  const onChange = (e) => {
    setDraft(e.target.value);
    const now = Date.now();
    if (now - lastTypingSentRef.current > 1500) {
      sendTyping(room.id, currentUser, true);
      lastTypingSentRef.current = now;
    }
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(room.id, false);
      lastTypingSentRef.current = 0;
    }, 2000);
  };

  const grouped = useMemo(() => {
    const groups = [];
    let current = null;
    for (const m of messages) {
      const label = formatDateLabel(m.created_at);
      if (!current || current.label !== label) {
        current = { label, items: [] };
        groups.push(current);
      }
      current.items.push(m);
    }
    return groups;
  }, [messages]);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <header
        className="h-16 border-b border-zinc-800 flex items-center px-6 flex-shrink-0 bg-zinc-950/80 backdrop-blur-xl z-10"
      >
        {room.type === "group" ? (
          <div className="flex items-center gap-3 min-w-0">
            <Hash className="h-5 w-5 text-zinc-500" />
            <div className="min-w-0">
              <div className="font-heading font-bold text-lg text-zinc-50 truncate">
                {room.name}
              </div>
              {room.description && (
                <div className="text-xs text-zinc-500 truncate -mt-0.5">
                  {room.description}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex-shrink-0">
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center text-xs font-semibold text-white">
                {initials(room.dm_peer?.name || room.name)}
              </div>
              <span
                className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-zinc-950 ${
                  peerOnline ? "bg-green-500" : "bg-zinc-600"
                }`}
              />
            </div>
            <div className="min-w-0">
              <div className="font-heading font-bold text-lg text-zinc-50 truncate">
                {room.dm_peer?.name || room.name}
              </div>
              <div
                className={`text-xs truncate -mt-0.5 ${
                  peerOnline ? "text-green-500" : "text-zinc-500"
                }`}
              >
                {peerOnline ? "Online" : "Offline"}
              </div>
            </div>
          </div>
        )}

        <div className="ml-auto flex items-center gap-4">
          {room.type === "group" && room.members && (
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-zinc-400">
              <Users className="h-3.5 w-3.5" />
              {room.members.length} members
            </div>
          )}
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${
                connected ? "bg-green-500" : "bg-amber-500 animate-pulse"
              }`}
            />
            {connected ? "Live" : "Reconnecting"}
          </div>
        </div>
      </header>

      <div
        ref={scrollerRef}
        className="flex-1 overflow-y-auto px-4 sm:px-8 py-6"
      >
        {grouped.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="h-14 w-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4">
              {room.type === "group" ? (
                <Hash className="h-6 w-6 text-zinc-500" />
              ) : (
                <span className="text-sm font-bold text-zinc-400">
                  {initials(room.dm_peer?.name || room.name)}
                </span>
              )}
            </div>
            <h3 className="font-heading text-xl font-bold text-zinc-100">
              {room.type === "group"
                ? `Welcome to #${room.name}`
                : `This is the start of your conversation with ${room.dm_peer?.name || room.name}`}
            </h3>
            <p className="text-sm text-zinc-500 mt-1 max-w-sm">
              Say something to get things started.
            </p>
          </div>
        ) : (
          <div className="space-y-6 max-w-3xl mx-auto">
            {grouped.map((group) => (
              <div key={group.label} className="space-y-2">
                <div className="flex items-center gap-3 my-4">
                  <div className="flex-1 h-px bg-zinc-800" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                    {group.label}
                  </span>
                  <div className="flex-1 h-px bg-zinc-800" />
                </div>
                <MessageGroup items={group.items} currentUser={currentUser} />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="px-6 h-6 flex items-center text-xs text-blue-400">
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <span className="typing-dot inline-block h-1.5 w-1.5 rounded-full bg-blue-400" />
              <span className="typing-dot inline-block h-1.5 w-1.5 rounded-full bg-blue-400" />
              <span className="typing-dot inline-block h-1.5 w-1.5 rounded-full bg-blue-400" />
            </div>
            <span>
              {typingUsers.length === 1
                ? `${typingUsers[0]} is typing...`
                : `${typingUsers.slice(0, 2).join(", ")} are typing...`}
            </span>
          </div>
        )}
      </div>

      <form
        onSubmit={send}
        className="p-4 pt-0"
      >
        <div className="max-w-3xl mx-auto flex items-end gap-2 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-2.5 focus-within:border-blue-500/60 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
          <input
            value={draft}
            onChange={onChange}
            placeholder={
              room.type === "group"
                ? `Message #${room.name}`
                : `Message ${room.dm_peer?.name || room.name}`
            }
            className="flex-1 bg-transparent outline-none text-zinc-100 placeholder:text-zinc-500 text-sm py-1.5"
            data-testi="message-input"
            autoFocus
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="h-9 w-9 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-800 disabled:text-zinc-600 flex items-center justify-center text-white transition-colors"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

function MessageGroup({ items, currentUser }) {
  const rendered = [];
  let lastSender = null;
  let lastTime = 0;

  items.forEach((m, idx) => {
    const t = new Date(m.created_at).getTime();
    const sameSender = m.sender_id === lastSender && t - lastTime < 5 * 60 * 1000;
    rendered.push(
      <MessageRow
        key={m.id}
        msg={m}
        isMine={m.sender_id === currentUser.id}
        compact={sameSender}
      />
    );
    lastSender = m.sender_id;
    lastTime = t;
  });

  return <div className="space-y-1">{rendered}</div>;
}

function MessageRow({ msg, isMine, compact }) {
  return (
    <div
      className={`msg-in flex gap-3 group ${isMine ? "justify-end" : "justify-start"}`}
    >
      {!isMine && !compact ? (
        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-zinc-700 to-zinc-900 flex items-center justify-center text-[10px] font-semibold text-white flex-shrink-0 mt-0.5">
          {initials(msg.sender_name)}
        </div>
      ) : !isMine ? (
        <div className="w-8 flex-shrink-0" />
      ) : null}

      <div className={`flex flex-col max-w-[72%] ${isMine ? "items-end" : "items-start"}`}>
        {!compact && (
          <div
            className={`flex items-baseline gap-2 mb-0.5 text-xs ${
              isMine ? "flex-row-reverse" : ""
            }`}
          >
            <span className="font-semibold text-zinc-200">
              {isMine ? "You" : msg.sender_name}
            </span>
            <span className="text-zinc-500">{formatTime(msg.created_at)}</span>
          </div>
        )}
        <div
          className={
            isMine
              ? "rounded-2xl rounded-tr-sm bg-blue-600 text-white px-4 py-2 text-sm leading-relaxed break-words"
              : "rounded-2xl rounded-tl-sm bg-zinc-900 border border-zinc-800 text-zinc-100 px-4 py-2 text-sm leading-relaxed break-words"
          }
        >
          {msg.body || msg.content}
        </div>
      </div>
    </div>
  );
}
