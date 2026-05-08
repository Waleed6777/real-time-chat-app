import { MessageSquare, Hash, Zap } from "lucide-react";

export default function EmptyState() {
  return (
    <div
      className="flex-1 flex flex-col items-center justify-center relative overflow-hidden"
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "url(https://images.unsplash.com/photo-1759159347914-88541fa4bd14?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwyfHxkYXJrJTIwYWJzdHJhY3QlMjBnZW9tZXRyaWMlMjBkZXNrdG9wfGVufDB8fHx8MTc3ODA5MjMzNHww&ixlib=rb-4.1.0&q=85)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/60 via-zinc-950/80 to-zinc-950" />

      <div className="relative z-10 max-w-md text-center px-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-zinc-800 bg-zinc-900/60 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-6">
          <Zap className="h-3 w-3 text-blue-500" />
          Real-time · WebSocket
        </div>
        <h1 className="font-heading text-4xl sm:text-5xl font-black tracking-tighter text-zinc-50 mb-3 leading-[0.95]">
          Pick up where you <span className="text-blue-500">left off.</span>
        </h1>
        <p className="text-zinc-400 text-base mb-8 leading-relaxed">
          Select a room from the sidebar, start a direct message, or create a
          new room to begin a conversation.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Hint icon={<Hash className="h-3.5 w-3.5" />} text="Open a room" />
          <Hint icon={<MessageSquare className="h-3.5 w-3.5" />} text="Start a DM" />
        </div>
      </div>
    </div>
  );
}

function Hint({ icon, text }) {
  return (
    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-800 bg-zinc-900/60 text-sm text-zinc-300">
      {icon}
      {text}
    </div>
  );
}
