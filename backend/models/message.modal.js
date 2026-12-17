
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    text: {
        type: String,
        trim: true,
        maxlength: 5000,
        default: ""
    },
    attachment: {
        url: {
            type: String,
            default: null
        },
        publicId: {
            type: String,
            default: null
        },
        resourceType: {
            type: String,
            default: null
        },
        format: {
            type: String,
            default: null
        },
        type: {
            type: String,
            enum: ["image", "file"],
            default: null
        },
        filename: {
            type: String,
            default: null
        },
        size: {
            type: Number,
            default: null
        },
        mimetype: {
            type: String,
            default: null
        }
    }
}, { timestamps: true });

messageSchema.index({
    sender: 1,
    recipient: 1,
    createdAt: 1
});

const Message = mongoose.model("Message", messageSchema);

export default Message;
