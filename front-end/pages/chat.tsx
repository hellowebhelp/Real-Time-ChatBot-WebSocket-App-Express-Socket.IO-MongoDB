import { useEffect, useRef, useState, useCallback } from "react";

interface Message {
  id: string;
  user: string;
  text: string;
  time: number;
}

type TypingPayload = {
  user: string;
  isTyping: boolean;
};

export default function ChatPage() {
  const ws = useRef<WebSocket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [username, setUsername] = useState("");
  const [joined, setJoined] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [connected, setConnected] = useState(false);
  const [input, setInput] = useState("");

  useEffect(() => {
    if (!joined || !username.trim()) return;

    const socket = new WebSocket("ws://localhost:5000");
    ws.current = socket;

    socket.onopen = () => {
      setConnected(true);
      socket.send(JSON.stringify({ type: "join", data: { user: username } }));
    };

    socket.onmessage = (e) => {
      const payload = JSON.parse(e.data);

      if (payload.type === "message") {
        setMessages((prev) => [...prev, payload.data]);
      }

      if (payload.type === "users") {
        setOnlineUsers(Array.isArray(payload.data) ? payload.data : []);
      }

      if (payload.type === "typing") {
        const data = payload.data as TypingPayload;

        setTypingUsers((prev) => {
          if (data.isTyping) {
            if (data.user === username) return prev;
            return prev.includes(data.user) ? prev : [...prev, data.user];
          }
          return prev.filter((u) => u !== data.user);
        });
      }
    };

    socket.onclose = () => setConnected(false);
    socket.onerror = () => setConnected(false);

    return () => socket.close();
  }, [joined, username]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(() => {
    if (!input.trim() || !ws.current || !connected) return;

    ws.current.send(
      JSON.stringify({
        type: "message",
        data: {
          id: crypto.randomUUID(),
          user: username,
          text: input.trim(),
          time: Date.now(),
        },
      })
    );

    setInput("");

    ws.current.send(
      JSON.stringify({
        type: "typing",
        data: { user: username, isTyping: false },
      })
    );
  }, [input, username, connected]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);

    if (!ws.current || !connected) return;

    ws.current.send(
      JSON.stringify({
        type: "typing",
        data: { user: username, isTyping: true },
      })
    );

    if (typingTimer.current) clearTimeout(typingTimer.current);

    typingTimer.current = setTimeout(() => {
      ws.current?.send(
        JSON.stringify({
          type: "typing",
          data: { user: username, isTyping: false },
        })
      );
    }, 1500);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

  const othersTyping = typingUsers.filter((u) => u !== username);

  if (!joined) {
    return (
      <div className="join-screen">
        <div className="join-card">
          <div className="join-icon">💬</div>
          <h1 className="join-title">Chat playground</h1>
          <p className="join-text">Enter your name to join the room</p>

          <input
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && username.trim()) setJoined(true);
            }}
            placeholder="Your name..."
            className="text-input"
          />

          <button
            className="primary-btn"
            onClick={() => username.trim() && setJoined(true)}
          >
            Join room
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-page">
      <aside className="sidebar">
        <p className="sidebar-title">ONLINE · {onlineUsers.length}</p>

        {onlineUsers.map((user) => (
          <div key={user} className="user-item">
            <div className="user-dot" />
            <span className={`user-name ${user === username ? "me" : ""}`}>
              {user}
              {user === username ? " (you)" : ""}
            </span>
          </div>
        ))}
      </aside>

      <main className="chat-main">
        <div className="chat-header">
          <div className={`status-dot ${connected ? "online" : "offline"}`} />
          <span className="chat-title">Chat playground</span>
          <span className="chat-status">
            {connected ? "Connected" : "Reconnecting..."}
          </span>
        </div>

        <div className="messages">
          {messages.length === 0 && (
            <div className="empty-state">No messages yet. Say hi!</div>
          )}

          {messages.map((msg) => {
            const isMe = msg.user === username;

            return (
              <div key={msg.id} className={`message-row ${isMe ? "me" : "other"}`}>
                {!isMe && <span className="message-user">{msg.user}</span>}

                <div className={`message-bubble ${isMe ? "me" : "other"}`}>
                  {msg.text}
                </div>

                <span className="message-time">{formatTime(msg.time)}</span>
              </div>
            );
          })}

          {othersTyping.length > 0 && (
            <div className="typing-text">
              {othersTyping.join(", ")}{" "}
              {othersTyping.length === 1 ? "is" : "are"} typing...
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <div className="input-bar">
          <input
            autoFocus
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Type a message... (Enter to send)"
            disabled={!connected}
            className="message-input"
          />

          <button
            onClick={sendMessage}
            disabled={!connected || !input.trim()}
            className="send-btn"
          >
            Send
          </button>
        </div>
      </main>
    </div>
  );
}