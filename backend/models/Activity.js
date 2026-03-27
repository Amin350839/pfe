const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ['upload', 'update', 'alert', 'login', 'create', 'delete'],
            required: true,
        },
        message: { type: String, required: true },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
    },
    { timestamps: true }
);

activitySchema.methods.toJSON = function () {
    const obj = this.toObject();
    obj.id = obj._id;
    // Map createdAt to timestamp for frontend compatibility
    obj.timestamp = obj.createdAt;
    return obj;
};

module.exports = mongoose.model('Activity', activitySchema);
