
import { useEffect, useRef, useState } from "react";
import api from "../services/api";

function ChatWindow({ currentUser, selectedUser, messages, onSend, onUpload }) {
    const [text, setText] = useState("");
    const [selectedFile, setSelectedFile] = useState(null);
    const [preview, setPreview] = useState("");
    const [uploading, setUploading] = useState(false);
    const [attachmentUrls, setAttachmentUrls] = useState({});
    const [failedAttachments, setFailedAttachments] = useState({});

    const bottomRef = useRef(null);
    const fileInputRef = useRef(null);

    // Scroll to the latest message
    useEffect(() => {
        bottomRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    // Create local image preview
    useEffect(() => {
        if (!selectedFile || !selectedFile.type.startsWith("image/")) {
            setPreview("");
            return;
        }

        const url = URL.createObjectURL(selectedFile);
        setPreview(url);

        return () => URL.revokeObjectURL(url);
    }, [selectedFile]);

    // Load secure Cloudinary URLs only for actual attachments
    useEffect(() => {
        let cancelled = false;

        const loadAttachmentUrls = async () => {
            const attachments = messages.filter(
                (message) =>
                    message.attachment?.publicId &&
                    !attachmentUrls[message._id] &&
                    !failedAttachments[message._id]
            );

            if (!attachments.length) return;

            const results = await Promise.allSettled(
                attachments.map(async (message) => {
                    const response = await api.get(
                        `/messages/attachments/${message._id}`
                    );

                    return {
                        id: message._id,
                        url: response.data.url
                    };
                })
            );

            if (cancelled) return;

            const newUrls = {};
            const newFailures = {};

            results.forEach((result, index) => {
                const messageId = attachments[index]._id;

                if (result.status === "fulfilled") {
                    newUrls[result.value.id] = result.value.url;
                } else {
                    console.error(
                        "Unable to load attachment:",
                        result.reason
                    );

                    newFailures[messageId] = true;
                }
            });

            setAttachmentUrls((previous) => ({
                ...previous,
                ...newUrls
            }));

            setFailedAttachments((previous) => ({
                ...previous,
                ...newFailures
            }));
        };

        loadAttachmentUrls();

        return () => {
            cancelled = true;
        };
    }, [messages, attachmentUrls, failedAttachments]);

    const submitMessage = (e) => {
        e.preventDefault();

        if (!text.trim()) return;

        onSend(text);
        setText("");
    };

    const handleFileSelect = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (file.size > 10 * 1024 * 1024) {
            alert("File size must be less than 10 MB.");
            e.target.value = "";
            return;
        }

        setSelectedFile(file);
    };

    const handleUpload = async (e) => {
        e.preventDefault();

        if (!selectedFile || uploading) return;

        try {
            setUploading(true);

            await onUpload(selectedFile, text);

            setSelectedFile(null);
            setText("");

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        } catch (error) {
            console.error("Upload failed:", error);
            alert("Unable to upload file. Please try again.");
        } finally {
            setUploading(false);
        }
    };

    const removeSelectedFile = () => {
        setSelectedFile(null);
        setPreview("");

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    if (!selectedUser) {
        return (
            <main className="chat-empty">
                <div className="empty-icon">C</div>
                <h2>Welcome to Connect</h2>
                <p>
                    Select a conversation or search for someone to start chatting.
                </p>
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

                    const attachment = message.attachment;
                    const hasAttachment = Boolean(attachment?.publicId);
                    const attachmentUrl = attachmentUrls[message._id];
                    const attachmentFailed = failedAttachments[message._id];

                    return (
                        <div
                            key={message._id}
                            className={`message-row ${isMine ? "mine" : "theirs"}`}
                        >
                            <div className="message-bubble">

                                {message.text && (
                                    <p>{message.text}</p>
                                )}

                                {hasAttachment && (
                                    <div className="message-attachment">
                                        {!attachmentUrl && !attachmentFailed ? (
                                            <p>Loading attachment...</p>
                                        ) : attachmentFailed ? (
                                            <p>Unable to load attachment.</p>
                                        ) : attachment.type === "image" ? (
                                            <a
                                                href={attachmentUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <img
                                                    src={attachmentUrl}
                                                    alt={attachment.filename}
                                                    style={{
                                                        maxWidth: "220px",
                                                        maxHeight: "220px",
                                                        borderRadius: "8px",
                                                        objectFit: "contain"
                                                    }}
                                                />
                                            </a>
                                        ) : (
                                            <a
                                                href={attachmentUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                📎 {attachment.filename}
                                            </a>
                                        )}
                                    </div>
                                )}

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

            <form
                className="message-form"
                onSubmit={selectedFile ? handleUpload : submitMessage}
            >
                <input
                    type="file"
                    ref={fileInputRef}
                    hidden
                    accept="image/*,.pdf,.doc,.docx,.txt"
                    onChange={handleFileSelect}
                />

                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    title="Attach a file"
                >
                    📎
                </button>

                <input
                    type="text"
                    placeholder="Type a message..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                />

                <button
                    type="submit"
                    disabled={uploading || (!text.trim() && !selectedFile)}
                >
                    {uploading
                        ? "Uploading..."
                        : selectedFile
                            ? "Send file"
                            : "Send"}
                </button>
            </form>

            {selectedFile && (
                <div style={{ padding: "10px" }}>
                    {preview && (
                        <img
                            src={preview}
                            alt="Preview"
                            style={{
                                maxWidth: "120px",
                                borderRadius: "8px"
                            }}
                        />
                    )}

                    <p>{selectedFile.name}</p>

                    <button
                        type="button"
                        onClick={removeSelectedFile}
                        disabled={uploading}
                    >
                        Remove
                    </button>
                </div>
            )}
        </main>
    );
}

export default ChatWindow;
