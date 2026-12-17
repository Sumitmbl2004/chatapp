
function Sidebar({
    currentUser,
    users,
    selectedUser,
    onSelect,
    search,
    setSearch,
    onLogout
}) {
    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <div className="brand">
                    <div className="brand-icon">C</div>
                    <h2>Connect</h2>
                </div>

                <button className="logout-button" onClick={onLogout}>
                    Logout
                </button>
            </div>

            <div className="current-user">
                <div className="avatar">
                    {currentUser?.name?.charAt(0).toUpperCase()}
                </div>

                <div>
                    <strong>{currentUser?.name}</strong>
                    <p>{currentUser?.email}</p>
                </div>
            </div>

            <div className="search-area">
                <input
                    type="text"
                    placeholder="Search people..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            <div className="contact-heading">
                {search ? "Search results" : "Recent conversations"}
            </div>

            <div className="contacts-list">
                {users.length === 0 && (
                    <p className="empty-contacts">
                        {search
                            ? "No users found."
                            : "No conversations yet. Search for someone to start chatting."}
                    </p>
                )}

                {users.map((user) => (
                    <button
                        className={`contact ${
                            selectedUser?._id === user._id ? "active" : ""
                        }`}
                        key={user._id}
                        onClick={() => onSelect(user)}
                    >
                        <div className="avatar">
                            {user.name?.charAt(0).toUpperCase()}
                        </div>

                        <div className="contact-info">
                            <strong>{user.name}</strong>
                            <p>{user.email}</p>
                        </div>
                    </button>
                ))}
            </div>
        </aside>
    );
}

export default Sidebar;
