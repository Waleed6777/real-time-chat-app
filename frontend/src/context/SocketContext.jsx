import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { BACKEND_URL } from "../lib/api";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const listenersRef = useRef(new Set());

  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [typingByRoom, setTypingByRoom] = useState({});

  const addMessageListener = useCallback((callback) => {
    listenersRef.current.add(callback);
    return () => listenersRef.current.delete(callback);
  }, []);

  useEffect(() => {
    if (!user || !user.id) return;

    const token = localStorage.getItem("token");
    if (!token || !BACKEND_URL) return;

    const socket = io(BACKEND_URL, {
      query: { token },
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        next.add(user.id);
        return next;
      });
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("presence:snapshot", (data) => {
      setOnlineUsers(new Set(data.user_ids || []));
    });

    socket.on("presence:update", (data) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        if (data.online) next.add(data.user_id);
        else next.delete(data.user_id);
        return next;
      });
    });

    socket.on("message:new", (message) => {
      listenersRef.current.forEach((callback) => callback(message));
    });

    socket.on("typing:update", (data) => {
      const roomKey = data.room_key || data.room_id;
      if (!roomKey || data.user_id === user.id) return;

      setTypingByRoom((prev) => {
        const next = { ...prev };
        const roomMap = { ...(next[roomKey] || {}) };

        if (data.typing === false) {
          delete roomMap[data.user_id];
        } else {
          roomMap[data.user_id] = {
            name: data.user_name || "Someone",
            at: Date.now(),
          };
        }

        next[roomKey] = roomMap;
        return next;
      });
    });

    const cleaner = setInterval(() => {
      setTypingByRoom((prev) => {
        const now = Date.now();
        const next = {};
        let changed = false;

        for (const [roomId, users] of Object.entries(prev)) {
          const fresh = {};

          for (const [userId, info] of Object.entries(users)) {
            if (now - info.at < 4000) fresh[userId] = info;
            else changed = true;
          }

          next[roomId] = fresh;
        }

        return changed ? next : prev;
      });
    }, 1500);

    return () => {
      clearInterval(cleaner);
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [user]);

  const sendMessage = useCallback((room, currentUser, body) => {
    const socket = socketRef.current;
    if (!socket || !socket.connected || !room || !currentUser) return false;

    const payload = {
      sender_id: currentUser.id,
      sender_name: currentUser.name,
      body,
    };

    if (room.type === "dm") {
      payload.receiver_id = room.peer_id;
    } else {
      payload.room_id = room.id;
    }

    socket.emit("message:send", payload);
    return true;
  }, []);

  const sendTyping = useCallback((room, currentUser, typing) => {
    const socket = socketRef.current;
    if (!socket || !socket.connected || !room || !currentUser) return;

    socket.emit(typing ? "typing:start" : "typing:stop", {
      room_id: room.id,
      room_key: room.id,
      user_id: currentUser.id,
      user_name: currentUser.name,
      typing,
    });
  }, []);

  return (
    <SocketContext.Provider
      value={{
        connected,
        onlineUsers,
        typingByRoom,
        sendMessage,
        sendTyping,
        addMessageListener,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
