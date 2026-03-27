const mongoose = require('mongoose');

const objectiveSchema = new mongoose.Schema(
    {
        categoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category',
            required: true,
        },
        objectiveType: {
            type: String,
            enum: ['monthly', 'yearly'],
            required: true,
        },
        year: { type: Number, required: true },
        month: { type: Number, default: null }, // null for yearly
        targetValue: { type: Number, required: true },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
    },
    { timestamps: true }
);

// Compound index to prevent duplicate objectives for same category/type/period
objectiveSchema.index(
    { categoryId: 1, objectiveType: 1, year: 1, month: 1 },
    { unique: true }
);

objectiveSchema.methods.toJSON = function () {
    const obj = this.toObject();
    obj.id = obj._id;
    return obj;
};

module.exports = mongoose.model('Objective', objectiveSchema);
