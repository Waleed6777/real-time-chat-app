import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { MessageSquare, Zap, Users, Radio } from "lucide-react";
import { toast } from "sonner";

export default function Auth() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res =
      mode === "login"
        ? await login(email.trim(), password)
        : await register(name.trim(), email.trim(), password);
    setLoading(false);
    if (!res.ok) toast.error(res.error || "Authentication failed");
  };

  return (
    <div className="min-h-screen flex" >
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-zinc-950 border-r border-zinc-800">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "url(https://images.unsplash.com/photo-1759159347914-88541fa4bd14?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwyfHxkYXJrJTIwYWJzdHJhY3QlMjBnZW9tZXRyaWMlMjBkZXNrdG9wfGVufDB8fHx8MTc3ODA5MjMzNHww&ixlib=rb-4.1.0&q=85)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-950 via-zinc-950/70 to-blue-950/40" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center">
              <Radio className="h-5 w-5 text-white" />
            </div>
            <span className="font-heading font-black text-2xl tracking-tighter text-zinc-50">
              Flow
            </span>
          </div>

          <div className="space-y-6">
            <h1 className="font-heading text-5xl xl:text-6xl font-black tracking-tighter text-zinc-50 leading-[0.95]">
              Real-time chat.
              <br />
              <span className="text-blue-500">Zero latency.</span>
            </h1>
            <p className="text-lg text-zinc-400 max-w-md leading-relaxed">
              A real-time chat app with direct messages, group rooms, online presence,
              and typing indicators.  
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Feature icon={<Zap className="h-3.5 w-3.5" />} label="Instant delivery" />
              <Feature icon={<Users className="h-3.5 w-3.5" />} label="Group rooms" />
              <Feature icon={<MessageSquare className="h-3.5 w-3.5" />} label="Direct messages" />
            </div>
          </div>

          <p className="text-xs font-bold uppercase tracking-[0.3em] text-zinc-600">
            React · Flask-SocketIO · SQLite
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 bg-zinc-950">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center">
              <Radio className="h-5 w-5 text-white" />
            </div>
            <span className="font-heading font-black text-2xl tracking-tighter text-zinc-50">
              Flow
            </span>
          </div>

          <div className="mb-8">
            <h2 className="font-heading text-3xl font-bold tracking-tight text-zinc-50">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="text-sm text-zinc-400 mt-2">
              {mode === "login"
                ? "Sign in to jump back into the conversation."
                : "Join the conversation in less than a minute."}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4" >
            {mode === "register" && (
              <div className="space-y-2">
                <Label htmlFor="name" className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                  Name
                </Label>
                <Input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-zinc-900 border-zinc-800 text-zinc-50 h-11 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  placeholder="Jane Doe"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-zinc-900 border-zinc-800 text-zinc-50 h-11 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                placeholder="you@company.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-zinc-900 border-zinc-800 text-zinc-50 h-11 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                placeholder="••••••••"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              {loading ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-zinc-400">
            {mode === "login" ? (
              <>
                Don't have an account?{" "}
                <button
                  onClick={() => setMode("register")}
                  className="text-blue-500 hover:text-blue-400 font-medium"
                >
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  onClick={() => setMode("login")}
                  className="text-blue-500 hover:text-blue-400 font-medium"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({ icon, label }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 bg-zinc-900/60 border border-zinc-800 rounded-full px-3 py-1.5">
      {icon}
      {label}
    </span>
  );
}
