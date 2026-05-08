import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import Auth from "./pages/Auth";
import Chat from "./pages/Chat";
import { Toaster } from "sonner";

function Gate() {
  const { user, booted } = useAuth();
  if (!booted || user === null) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-zinc-950 text-zinc-500 text-sm">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
          Loading...
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return (
    <SocketProvider>
      <Chat />
    </SocketProvider>
  );
}

function LoginGate() {
  const { user, booted } = useAuth();
  if (!booted) return null;
  if (user) return <Navigate to="/" replace />;
  return <Auth />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginGate />} />
          <Route path="/" element={<Gate />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster
          theme="dark"
          position="top-right"
          toastOptions={{
            style: {
              background: "rgba(24, 24, 27, 0.95)",
              border: "1px solid rgb(39, 39, 42)",
              color: "rgb(244, 244, 245)",
            },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  );
}
