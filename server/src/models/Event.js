import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
      minlength: 3,
      maxlength: 100
    },
    description: {
      type: String,
      required: [true, "Event description is required"],
      trim: true,
      maxlength: 2000
    },
    category: {
      type: String,
      required: true,
      enum: ["Technology", "Cultural", "Sports", "Workshop", "Academic", "Other"]
    },
    date: {
      type: Date,
      required: true
    },
    time: {
      type: String,
      required: true
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    capacity: {
      type: Number,
      required: true,
      min: 1
    },
    registrations: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    status: {
      type: String,
      enum: ["upcoming", "completed", "cancelled"],
      default: "upcoming"
    }
  },
  { timestamps: true }
);

eventSchema.index({ date: 1, status: 1 });
eventSchema.index({ title: "text", description: "text", location: "text" });

const Event = mongoose.model("Event", eventSchema);

export default Event;
