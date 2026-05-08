import { useMemo, useState } from "react";
import { Hash, Plus, LogOut, Radio, Users, MessageSquare, Search } from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "./ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { ScrollArea } from "./ui/scroll-area";

function initials(name) {
  if (!name) return "??";
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

function PresenceDot({ online, className = "" }) {
  return (
    <span
      className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-zinc-950 ${online ? "bg-green-500" : "bg-zinc-600"
        } ${className}`}
    />
  );
}

function Avatar({ name, online, size = 9 }) {
  return (
    <div className="relative flex-shrink-0">
      <div
        className={`h-${size} w-${size} rounded-full bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center text-xs font-semibold text-white`}
      >
        {initials(name)}
      </div>
      {online !== undefined && <PresenceDot online={online} />}
    </div>
  );
}

export default function Sidebar({
  user,
  myRooms,
  allRooms,
  users,
  activeRoomId,
  onSelectRoom,
  onCreateRoom,
  onJoinRoom,
  onOpenDM,
  onRefreshUsers,
}) {
  const { logout } = useAuth();
  const { connected, onlineUsers } = useSocket();
  const [createOpen, setCreateOpen] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [dmOpen, setDmOpen] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomDesc, setNewRoomDesc] = useState("");
  const [searchUsers, setSearchUsers] = useState("");

  const groupRooms = useMemo(
    () => myRooms.filter((r) => r.type === "group"),
    [myRooms]
  );
  const dmRooms = useMemo(
    () => myRooms.filter((r) => r.type === "dm"),
    [myRooms]
  );

  const joinableRooms = useMemo(
    () => allRooms.filter((r) => !myRooms.find((m) => m.id === r.id)),
    [allRooms, myRooms]
  );

  const filteredUsers = useMemo(() => {
    const q = searchUsers.trim().toLowerCase();
    const enriched = users.map((u) => ({ ...u, online: onlineUsers.has(u.id) }));
    if (!q) return enriched;
    return enriched.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [users, searchUsers, onlineUsers]);

  const submitCreate = (e) => {
    e.preventDefault();
    const name = newRoomName.trim().toLowerCase().replace(/\s+/g, "-");
    if (!name) return;
    onCreateRoom(name, newRoomDesc.trim());
    setNewRoomName("");
    setNewRoomDesc("");
    setCreateOpen(false);
  };

  return (
    <aside
      className="w-72 flex-shrink-0 border-r border-zinc-800 flex flex-col bg-zinc-900/40"
    >
      <div className="h-16 flex items-center justify-between px-5 border-b border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Radio className="h-4 w-4 text-white" />
          </div>
          <div>
            <div className="font-heading font-black text-lg tracking-tighter text-zinc-50 leading-none">
              Flow
            </div>
            <div className="flex items-center gap-1 text-[10px] font-medium text-zinc-500 mt-0.5">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${connected ? "bg-green-500" : "bg-amber-500 animate-Flow"
                  }`}
              />
              {connected ? "connected" : "connecting..."}
            </div>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="relative outline-none"
              aria-label="Open user menu"
            >
              <Avatar name={user?.name} online={true} size={9} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="bg-zinc-900 border-zinc-800 text-zinc-100 w-56"
          >
            <DropdownMenuLabel className="text-zinc-400 font-normal">
              <div className="text-sm text-zinc-100 font-medium truncate">{user?.name}</div>
              <div className="text-xs truncate">{user?.email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-zinc-800" />
            <DropdownMenuItem
              className="focus:bg-zinc-800 focus:text-white cursor-pointer"
              onClick={logout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-6">
          <section>
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                Rooms
              </span>
              <div className="flex items-center gap-1">
                <Dialog open={browseOpen} onOpenChange={setBrowseOpen}>
                  <DialogTrigger asChild>
                    <button
                      className="h-6 w-6 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
                      title="Browse rooms"
                    >
                      <Search className="h-3.5 w-3.5" />
                    </button>
                  </DialogTrigger>
                  <DialogContent className="bg-zinc-900/95 border-zinc-800 text-zinc-100 backdrop-blur-2xl">
                    <DialogHeader>
                      <DialogTitle className="font-heading">Browse rooms</DialogTitle>
                      <DialogDescription className="text-zinc-400">
                        Join any public room to start chatting.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-1 max-h-96 overflow-y-auto">
                      {joinableRooms.length === 0 && (
                        <div className="text-sm text-zinc-500 py-6 text-center">
                          No new rooms to join.
                        </div>
                      )}
                      {joinableRooms.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between p-3 rounded-md hover:bg-zinc-800/60 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Hash className="h-4 w-4 text-zinc-500 flex-shrink-0" />
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-zinc-100 truncate">
                                {r.name}
                              </div>
                              {r.description && (
                                <div className="text-xs text-zinc-500 truncate">
                                  {r.description}
                                </div>
                              )}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                            onClick={() => {
                              onJoinRoom(r.id);
                              setBrowseOpen(false);
                            }}
                          >
                            Join
                          </Button>
                        </div>
                      ))}
                    </div>
                  </DialogContent>
                </Dialog>

                <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                  <DialogTrigger asChild>
                    <button
                      className="h-6 w-6 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
                      title="Create room"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </DialogTrigger>
                  <DialogContent className="bg-zinc-900/95 border-zinc-800 text-zinc-100 backdrop-blur-2xl">
                    <DialogHeader>
                      <DialogTitle className="font-heading">Create a room</DialogTitle>
                      <DialogDescription className="text-zinc-400">
                        Rooms are public by default. Anyone can browse and join.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitCreate} className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                          Name
                        </Label>
                        <Input
                          value={newRoomName}
                          onChange={(e) => setNewRoomName(e.target.value)}
                          placeholder="e.g. product-launch"
                          required
                          className="bg-zinc-950 border-zinc-800 text-zinc-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                          Description (optional)
                        </Label>
                        <Input
                          value={newRoomDesc}
                          onChange={(e) => setNewRoomDesc(e.target.value)}
                          placeholder="What's this room about?"
                          className="bg-zinc-950 border-zinc-800 text-zinc-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <DialogFooter>
                        <Button
                          type="submit"
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          Create room
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <div className="space-y-0.5">
              {groupRooms.length === 0 && (
                <div className="text-xs text-zinc-500 px-2 py-3">
                  No rooms yet. Browse or create one.
                </div>
              )}
              {groupRooms.map((r) => (
                <RoomRow
                  key={r.id}
                  active={activeRoomId === r.id}
                  onClick={() => onSelectRoom(r.id)}
                  testId={`room-item-${r.name}`}
                >
                  <Hash className="h-4 w-4 text-zinc-500 flex-shrink-0" />
                  <span className="truncate">{r.name}</span>
                </RoomRow>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                Direct Messages
              </span>
              <Dialog open={dmOpen} onOpenChange={setDmOpen}>
                <DialogTrigger asChild>
                  <button
                    className="h-6 w-6 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
                    title="Start DM"
                    onClick={() => onRefreshUsers && onRefreshUsers()}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </DialogTrigger>
                <DialogContent className="bg-zinc-900/95 border-zinc-800 text-zinc-100 backdrop-blur-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-heading">Start a conversation</DialogTitle>
                    <DialogDescription className="text-zinc-400">
                      Pick someone to start a direct message with.
                    </DialogDescription>
                  </DialogHeader>
                  <Tabs defaultValue="all">
                    <TabsList className="bg-zinc-950 border border-zinc-800">
                      <TabsTrigger value="all">
                        <Users className="h-3.5 w-3.5 mr-1.5" /> All
                      </TabsTrigger>
                      <TabsTrigger value="online" >
                        Online only
                      </TabsTrigger>
                    </TabsList>
                    <div className="mt-3">
                      <Input
                        placeholder="Search by name or email"
                        value={searchUsers}
                        onChange={(e) => setSearchUsers(e.target.value)}
                        className="bg-zinc-950 border-zinc-800 text-zinc-100"
                      />
                    </div>
                    <TabsContent value="all" className="mt-3">
                      <UserPickerList
                        users={filteredUsers}
                        onPick={(id) => {
                          onOpenDM(id);
                          setDmOpen(false);
                        }}
                      />
                    </TabsContent>
                    <TabsContent value="online" className="mt-3">
                      <UserPickerList
                        users={filteredUsers.filter((u) => u.online)}
                        onPick={(id) => {
                          onOpenDM(id);
                          setDmOpen(false);
                        }}
                      />
                    </TabsContent>
                  </Tabs>
                </DialogContent>
              </Dialog>
            </div>

            <div className="space-y-0.5" >
              {dmRooms.length === 0 && (
                <div className="text-xs text-zinc-500 px-2 py-3">
                  No direct messages yet.
                </div>
              )}
              {dmRooms.map((r) => {
                const peer = r.dm_peer;
                const online = peer ? onlineUsers.has(peer.id) : false;
                return (
                  <RoomRow
                    key={r.id}
                    active={activeRoomId === r.id}
                    onClick={() => onSelectRoom(r.id)}
                    testId={`dm-item-${peer?.id || r.id}`}
                  >
                    <Avatar name={peer?.name || r.name} online={online} size={6} />
                    <span className="truncate">{peer?.name || r.name}</span>
                  </RoomRow>
                );
              })}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                People ({users.length})
              </span>
            </div>
            <div className="space-y-0.5" >
              {users.slice(0, 20).map((u) => {
                const online = onlineUsers.has(u.id);
                return (
                  <button
                    key={u.id}
                    onClick={() => onOpenDM(u.id)}
                    className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-zinc-800/50 text-left group transition-colors"
                  >
                    <Avatar name={u.name} online={online} size={6} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-zinc-200 group-hover:text-white truncate">
                        {u.name}
                      </div>
                    </div>
                    <MessageSquare className="h-3.5 w-3.5 text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </ScrollArea>
    </aside>
  );
}

function RoomRow({ active, onClick, children, testId }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md transition-colors text-sm ${active
          ? "bg-blue-600/15 text-white border-l-2 border-blue-500"
          : "text-zinc-300 hover:bg-zinc-800/50 hover:text-white border-l-2 border-transparent"
        }`}
    >
      {children}
    </button>
  );
}

function UserPickerList({ users, onPick }) {
  if (users.length === 0) {
    return (
      <div className="text-sm text-zinc-500 py-6 text-center">No users found.</div>
    );
  }
  return (
    <div className="max-h-80 overflow-y-auto space-y-1">
      {users.map((u) => (
        <button
          key={u.id}
          onClick={() => onPick(u.id)}
          className="w-full flex items-center gap-3 p-2.5 rounded-md hover:bg-zinc-800/60 transition-colors text-left"
        >
          <Avatar name={u.name} online={u.online} size={9} />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-zinc-100 truncate">{u.name}</div>
            <div className="text-xs text-zinc-500 truncate">{u.email}</div>
          </div>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider ${u.online ? "text-green-500" : "text-zinc-500"
              }`}
          >
            {u.online ? "Online" : "Offline"}
          </span>
        </button>
      ))}
    </div>
  );
}
