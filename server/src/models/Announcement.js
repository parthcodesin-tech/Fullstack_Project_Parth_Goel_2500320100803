import mongoose from "mongoose";

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 2000
    },
    category: {
      type: String,
      enum: ["general", "academic", "events", "placement", "urgent"],
      default: "general"
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

announcementSchema.index({ createdAt: -1 });

export default mongoose.model("Announcement", announcementSchema);
