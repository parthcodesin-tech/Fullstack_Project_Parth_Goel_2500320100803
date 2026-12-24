import mongoose from "mongoose";

const communitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Community name is required"],
      trim: true,
      minlength: 3,
      maxlength: 80
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1000
    },
    category: {
      type: String,
      required: true,
      enum: [
        "Technology",
        "Cultural",
        "Sports",
        "Academic",
        "Gaming",
        "Career",
        "Other"
      ]
    },
    imageUrl: {
      type: String,
      default: ""
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    members: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }],
    admins: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }],
    isPrivate: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

communitySchema.index({ name: "text", description: "text" });
communitySchema.index({ category: 1, createdAt: -1 });

const Community = mongoose.model("Community", communitySchema);

export default Community;
