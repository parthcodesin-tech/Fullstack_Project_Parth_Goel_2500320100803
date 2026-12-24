import { z } from "zod";
import Event from "../models/Event.js";

const eventSchema = z.object({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().min(1).max(2000),
  category: z.enum(["Technology", "Cultural", "Sports", "Workshop", "Academic", "Other"]),
  date: z.coerce.date().refine((date) => date > new Date(), {
    message: "Event date must be in the future"
  }),
  time: z.string().trim().min(1).max(30),
  location: z.string().trim().min(2).max(150),
  capacity: z.coerce.number().int().min(1).max(100000)
});

const isValidId = (id) => /^[a-f\d]{24}$/i.test(String(id));

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const handleError = (res, error) => {
  if (error instanceof z.ZodError) {
    return res.status(400).json({
      success: false,
      message: "Invalid event details",
      errors: error.issues
    });
  }

  console.error("Event API error:", error.message);
  return res.status(500).json({
    success: false,
    message: "Something went wrong while processing the event"
  });
};

export const createEvent = async (req, res) => {
  try {
    const data = eventSchema.parse(req.body);

    const event = await Event.create({
      ...data,
      createdBy: req.user.id
    });

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      event
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getEvents = async (req, res) => {
  try {
    const { search, category, status = "upcoming", page = "1", limit = "10" } = req.query;

    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 10));

    const filter = {};
    if (status !== "all") filter.status = status;
    if (category) filter.category = category;

    if (typeof search === "string" && search.trim()) {
      filter.$or = [
        { title: { $regex: escapeRegex(search.trim()), $options: "i" } },
        { description: { $regex: escapeRegex(search.trim()), $options: "i" } },
        { location: { $regex: escapeRegex(search.trim()), $options: "i" } }
      ];
    }

    const [events, total] = await Promise.all([
      Event.find(filter)
        .populate("createdBy", "name")
        .sort({ date: 1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),
      Event.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      events,
      pagination: {
        total,
        page: pageNumber,
        pages: Math.ceil(total / pageSize),
        limit: pageSize
      }
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getEventById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid event ID" });
    }
    const event = await Event.findById(req.params.id)
      .populate("createdBy", "name")
      .populate("registrations", "name department");

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    return res.status(200).json({ success: true, event });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid event ID" });
    }
    return handleError(res, error);
  }
};

export const updateEvent = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid event ID" });
    }
    const data = eventSchema.partial().parse(req.body);
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ success: false, message: "Provide at least one field to update" });
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    Object.assign(event, data);
    await event.save();

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      event
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid event ID" });
    }
    return handleError(res, error);
  }
};

export const deleteEvent = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid event ID" });
    }
    const event = await Event.findByIdAndDelete(req.params.id);

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully"
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid event ID" });
    }
    return handleError(res, error);
  }
};

export const registerForEvent = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid event ID" });
    }
    const event = await Event.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "upcoming",
        date: { $gt: new Date() },
        registrations: { $ne: req.user.id },
        $expr: { $lt: [{ $size: "$registrations" }, "$capacity"] }
      },
      { $addToSet: { registrations: req.user.id } },
      { new: true, runValidators: true }
    );

    if (event) {
      return res.status(200).json({
        success: true,
        message: "Registration successful",
        event
      });
    }

    const existing = await Event.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }
    if (existing.registrations.some((id) => id.equals(req.user.id))) {
      return res.status(409).json({ success: false, message: "You are already registered" });
    }
    if (existing.status !== "upcoming" || existing.date <= new Date()) {
      return res.status(400).json({ success: false, message: "This event is not open for registration" });
    }
    if (existing.registrations.length >= existing.capacity) {
      return res.status(409).json({ success: false, message: "Event is full" });
    }

    return res.status(400).json({ success: false, message: "Unable to register for this event" });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid event ID" });
    }
    return handleError(res, error);
  }
};

export const cancelEventRegistration = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid event ID" });
    }
    const event = await Event.findOneAndUpdate(
      { _id: req.params.id, registrations: req.user.id },
      { $pull: { registrations: req.user.id } },
      { new: true }
    );

    if (!event) {
      const exists = await Event.exists({ _id: req.params.id });
      return res.status(exists ? 404 : 404).json({
        success: false,
        message: exists ? "You are not registered for this event" : "Event not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Registration cancelled successfully",
      event
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid event ID" });
    }
    return handleError(res, error);
  }
};

