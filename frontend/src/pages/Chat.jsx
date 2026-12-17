
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";

import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import api from "../services/api";

function Chat() {
    const navigate = useNavigate();

    const [currentUser, setCurrentUser] = useState(null);
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const socketRef = useRef(null);
    const selectedUserRef = useRef(null);

    useEffect(() => {
        selectedUserRef.current = selectedUser;
    }, [selectedUser]);

    // Load current user and recent conversations
    useEffect(() => {
        const loadChat = async () => {
            try {
                const [userResponse, recentResponse] = await Promise.all([
                    api.get("/auth/me"),
                    api.get("/users/recent")
                ]);

                setCurrentUser(userResponse.data.user);
                setUsers(recentResponse.data.users);

            } catch (error) {
                navigate("/login");
            } finally {
                setLoading(false);
            }
        };

        loadChat();
    }, [navigate]);

    // Search users
    useEffect(() => {
        const timer = setTimeout(async () => {
            if (search.trim().length < 2) {
                if (!search.trim()) {
                    try {
                        const response = await api.get("/users/recent");
                        setUsers(response.data.users);
                    } catch {
                        setUsers([]);
                    }
                } else {
                    setUsers([]);
                }

                return;
            }

            try {
                const response = await api.get("/users/search", {
                    params: { q: search }
                });

                setUsers(response.data.users);
            } catch (error) {
                console.error("Search error:", error);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [search]);

    // Load messages for selected user
    useEffect(() => {
        if (!selectedUser) {
            setMessages([]);
            return;
        }

        const loadMessages = async () => {
            try {
                const response = await api.get(
                    `/messages/conversations/${selectedUser._id}`
                );

                setMessages(response.data.messages);
            } catch (error) {
                setError("Unable to load conversation");
            }
        };

        loadMessages();
    }, [selectedUser]);

    // Socket.IO connection
    useEffect(() => {
        const socket = io(import.meta.env.VITE_SOCKET_URL, {
            withCredentials: true
        });

        socketRef.current = socket;

        socket.on("connect_error", (error) => {
            console.error("Socket connection error:", error.message);
        });

        socket.on("receive_message", (message) => {
            const activeUser = selectedUserRef.current;

            if (
                activeUser &&
                (
                    String(message.sender) === String(activeUser._id) ||
                    String(message.recipient) === String(activeUser._id)
                )
            ) {
                setMessages((previous) => {
                    if (previous.some((item) =>
                        String(item._id) === String(message._id)
                    )) {
                        return previous;
                    }

                    return [...previous, message];
                });
            }
        });

        return () => {
            socket.disconnect();
            socketRef.current = null;
        };
    }, []);

    // Send text message
    const sendMessage = (text) => {
        if (!socketRef.current?.connected || !selectedUser) {
            setError("Chat server is not connected. Please try again.");
            return;
        }

        setError("");

        socketRef.current.emit(
            "send_message",
            {
                recipientId: selectedUser._id,
                text
            },
            (response) => {
                if (!response?.success) {
                    setError(response?.message || "Message could not be sent");
                }
            }
        );
    };

    // Upload image or file
    const uploadFile = async (file, text) => {
        if (!selectedUser) return;

        try {
            setError("");

            const formData = new FormData();

            formData.append("file", file);
            formData.append("recipient", selectedUser._id);
            formData.append("text", text || "");

            await api.post("/messages/upload", formData);

        } catch (error) {
            console.error("File upload error:", error);

            setError(
                error.response?.data?.message ||
                "Unable to upload file"
            );

            throw error;
        }
    };

    const handleLogout = async () => {
        try {
            await api.post("/auth/logout");
        } finally {
            navigate("/login");
        }
    };

    if (loading) {
        return <div className="loading-screen">Loading your chats...</div>;
    }

    return (
        <div className="chat-app">
            <Sidebar
                currentUser={currentUser}
                users={users}
                selectedUser={selectedUser}
                onSelect={setSelectedUser}
                search={search}
                setSearch={setSearch}
                onLogout={handleLogout}
            />

            <div className="chat-main">
                {error && <div className="chat-error">{error}</div>}

                <ChatWindow
                    currentUser={currentUser}
                    selectedUser={selectedUser}
                    messages={messages}
                    onSend={sendMessage}
                    onUpload={uploadFile}
                />
            </div>
        </div>
    );
}

export default Chat;
