
import { useEffect, useRef, useState } from "react";

function ChatWindow({ currentUser, selectedUser, messages, onSend }) {
    const [text, setText] = useState("");
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    const submitMessage = (e) => {
        e.preventDefault();

        if (!text.trim()) return;

        onSend(text);
        setText("");
    };

    if (!selectedUser) {
        return (
            <main className="chat-empty">
                <div className="empty-icon">C</div>
                <h2>Welcome to Connect</h2>
                <p>Select a conversation or search for someone to start chatting.</p>
            </main>
        );
    }

    return (
        <main className="chat-window">
            <header className="chat-header">
                <div className="avatar">
                    {selectedUser.name?.charAt(0).toUpperCase()}
                </div>

                <div>
                    <strong>{selectedUser.name}</strong>
                    <p>{selectedUser.email}</p>
                </div>
            </header>

            <div className="messages-area">
                {messages.map((message) => {
                    const isMine =
                        String(message.sender) === String(currentUser._id);

                    return (
                        <div
                            key={message._id}
                            className={`message-row ${
                                isMine ? "mine" : "theirs"
                            }`}
                        >
                            <div className="message-bubble">
                                <p>{message.text}</p>

                                <span>
                                    {new Date(message.createdAt).toLocaleTimeString(
                                        [],
                                        {
                                            hour: "2-digit",
                                            minute: "2-digit"
                                        }
                                    )}
                                </span>
                            </div>
                        </div>
                    );
                })}

                <div ref={bottomRef} />
            </div>

            <form className="message-form" onSubmit={submitMessage}>
                <input
                    type="text"
                    placeholder="Type a message..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                />

                <button type="submit" disabled={!text.trim()}>
                    Send
                </button>
            </form>
        </main>
    );
}

export default ChatWindow;
