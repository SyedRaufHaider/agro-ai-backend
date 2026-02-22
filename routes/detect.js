const express = require("express");
const router = express.Router();
const Detection = require("../models/Detection");
const { protect } = require("../middleware/auth");
const { upload } = require("../config/cloudinary");

// @route   POST /api/v1/detect
// @desc    Upload image for disease detection
// @access  Private
router.post("/", protect, upload.single("image"), async (req, res, next) => {
    try {
        if (!req.file) {
            return res
                .status(400)
                .json({ success: false, message: "Please upload an image" });
        }

        // TODO: Forward image to AI model for prediction
        // For now, create a placeholder detection record
        const detection = await Detection.create({
            userId: req.user._id,
            imageUrl: req.file.path, // Cloudinary URL
            status: "unknown",
            platform: req.body.platform || "web",
            location: req.body.latitude
                ? { latitude: req.body.latitude, longitude: req.body.longitude }
                : undefined,
        });

        res.status(201).json({
            success: true,
            data: detection,
            message:
                "Image uploaded successfully. AI prediction will be integrated soon.",
        });
    } catch (error) {
        next(error);
    }
});

// @route   GET /api/v1/detect/history
// @desc    Get current user's scan history
// @access  Private
router.get("/history", protect, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const skip = (page - 1) * limit;

        const detections = await Detection.find({ userId: req.user._id })
            .populate("predictedDisease", "name severity")
            .populate("cropId", "name")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Detection.countDocuments({ userId: req.user._id });

        res.json({
            success: true,
            count: detections.length,
            total,
            page,
            pages: Math.ceil(total / limit),
            data: detections,
        });
    } catch (error) {
        next(error);
    }
});

// @route   GET /api/v1/detect/:id
// @desc    Get a specific detection result
// @access  Private
router.get("/:id", protect, async (req, res, next) => {
    try {
        const detection = await Detection.findById(req.params.id)
            .populate("predictedDisease")
            .populate("cropId", "name image");

        if (!detection) {
            return res
                .status(404)
                .json({ success: false, message: "Detection not found" });
        }

        // Ensure user can only view their own detections
        if (detection.userId.toString() !== req.user._id.toString()) {
            return res
                .status(403)
                .json({ success: false, message: "Not authorized" });
        }

        res.json({ success: true, data: detection });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
