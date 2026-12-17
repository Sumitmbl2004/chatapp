
import User from "../models/user.modal.js";
import Message from "../models/message.modal.js";

export const searchUsers = async (req, res) => {
    try {
        const query = (req.query.q || "").trim();

        if (query.length < 2) {
            return res.status(200).json({
                success: true,
                users: []
            });
        }

        const users = await User.find({
            _id: { $ne: req.userId },
            $or: [
                { name: { $regex: query, $options: "i" } },
                { email: { $regex: query, $options: "i" } }
            ]
        })
            .select("name email profilePicture")
            .limit(20);

        return res.status(200).json({
            success: true,
            users
        });

    } catch (error) {
        console.error("Search users error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to search users"
        });
    }
};


export const getRecentUsers = async (req, res) => {
    try {
        const messages = await Message.find({
            $or: [
                { sender: req.userId },
                { recipient: req.userId }
            ]
        })
            .sort({ createdAt: -1 })
            .limit(100)
            .select("sender recipient");

        const userIds = [];

        for (const message of messages) {
            const otherId =
                message.sender.toString() === req.userId.toString()
                    ? message.recipient
                    : message.sender;

            if (!userIds.some(id => id.toString() === otherId.toString())) {
                userIds.push(otherId);
            }
        }

        const users = await User.find({
            _id: { $in: userIds }
        }).select("name email profilePicture");

        const userMap = new Map(
            users.map(user => [user._id.toString(), user])
        );

        const orderedUsers = userIds
            .map(id => userMap.get(id.toString()))
            .filter(Boolean);

        return res.status(200).json({
            success: true,
            users: orderedUsers
        });

    } catch (error) {
        console.error("Recent users error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to load conversations"
        });
    }
};
