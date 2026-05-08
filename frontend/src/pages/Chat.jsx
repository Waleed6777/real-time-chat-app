import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import api from "../lib/api";
import { toast } from "sonner";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import EmptyState from "../components/EmptyState";

export default function Chat() {
  const { user } = useAuth();
  const { addMessageListener } = useSocket();

  const [myRooms, setMyRooms] = useState([]);
  const [allRooms, setAllRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [messagesByRoom, setMessagesByRoom] = useState({});

  const refreshRooms = useCallback(async () => {
    const mineRes = await api.get("/rooms/mine");
    const allRes = await api.get("/rooms");

    const mine = (mineRes.data.rooms || []).map((room) => ({
      ...room,
      type: "group",
    }));

    const all = (allRes.data.rooms || []).map((room) => ({
      ...room,
      type: "group",
    }));

    setMyRooms(mine);
    setAllRooms(all);

    return mine;
  }, []);

  const refreshUsers = useCallback(async () => {
    const res = await api.get("/users");
    setUsers(res.data.users || []);
  }, []);

  useEffect(() => {
    refreshRooms().catch(() => toast.error("Failed to load rooms"));
    refreshUsers().catch(() => toast.error("Failed to load users"));
  }, [refreshRooms, refreshUsers]);

  const loadMessages = useCallback(
    async (roomId) => {
      const activeRoom = myRooms.find((room) => room.id === roomId);

      if (!activeRoom) return;

      let res;

      if (activeRoom.type === "dm") {
        res = await api.get(`/messages?user_id=${activeRoom.peer_id}`);
      } else {
        res = await api.get(`/messages?room_id=${roomId}`);
      }

      setMessagesByRoom((prev) => ({
        ...prev,
        [roomId]: res.data.messages || [],
      }));
    },
    [myRooms]
  );

  const selectRoom = useCallback(
    async (roomId) => {
      setActiveRoomId(roomId);

      try {
        await loadMessages(roomId);
      } catch {
        toast.error("Failed to load messages");
      }
    },
    [loadMessages]
  );

  useEffect(() => {
    const off = addMessageListener((msg) => {
      const key =
        msg.room_id || `dm-${msg.sender_id === user.id ? msg.receiver_id : msg.sender_id}`;

      setMessagesByRoom((prev) => {
        const current = prev[key] || [];
        if (current.find((m) => m.id === msg.id)) return prev;

        return {
          ...prev,
          [key]: [...current, msg],
        };
      });
    });

    return off;
  }, [addMessageListener, user.id]);

  const createRoom = useCallback(
    async (name) => {
      try {
        const res = await api.post("/rooms", { name });

        const room = {
          ...res.data.room,
          type: "group",
        };

        await refreshRooms();
        setActiveRoomId(room.id);
        toast.success(`Room #${room.name} created`);
      } catch (e) {
        toast.error(e.response?.data?.error || "Failed to create room");
      }
    },
    [refreshRooms]
  );

  const joinRoom = useCallback(
    async (roomId) => {
      try {
        await api.post(`/rooms/${roomId}/join`);
        await refreshRooms();
        setActiveRoomId(roomId);
        toast.success("Joined room");
      } catch {
        toast.error("Failed to join room");
      }
    },
    [refreshRooms]
  );

  const openDM = useCallback(
    async (otherUserId) => {
      const otherUser = users.find((u) => u.id === otherUserId);
      if (!otherUser) return;

      const dmRoom = {
        id: `dm-${otherUserId}`,
        type: "dm",
        name: otherUser.name,
        peer_id: otherUserId,
        dm_peer: otherUser,
      };

      setMyRooms((prev) => {
        if (prev.find((room) => room.id === dmRoom.id)) return prev;
        return [...prev, dmRoom];
      });

      setActiveRoomId(dmRoom.id);

      try {
        const res = await api.get(`/messages?user_id=${otherUserId}`);

        setMessagesByRoom((prev) => ({
          ...prev,
          [dmRoom.id]: res.data.messages || [],
        }));
      } catch {
        toast.error("Failed to open DM");
      }
    },
    [users]
  );

  const activeRoom = useMemo(
    () => myRooms.find((room) => room.id === activeRoomId) || null,
    [myRooms, activeRoomId]
  );

  const activeMessages = messagesByRoom[activeRoomId] || [];

  return (
    <div className="h-screen w-full flex overflow-hidden bg-zinc-950" >
      <Sidebar
        user={user}
        myRooms={myRooms}
        allRooms={allRooms}
        users={users}
        activeRoomId={activeRoomId}
        onSelectRoom={selectRoom}
        onCreateRoom={createRoom}
        onJoinRoom={joinRoom}
        onOpenDM={openDM}
        onRefreshUsers={refreshUsers}
      />

      <main className="flex-1 flex flex-col min-w-0 bg-zinc-950 relative" >
        {activeRoom ? (
          <ChatWindow
            key={activeRoom.id}
            room={activeRoom}
            messages={activeMessages}
            currentUser={user}
          />
        ) : (
          <EmptyState />
        )}
      </main>
    </div>
  );
}