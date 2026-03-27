const mongoose = require('mongoose');

const subCategorySchema = new mongoose.Schema(
    {
        categoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category',
            required: true,
        },
        name: { type: String, required: true, trim: true },
        code: { type: String, required: true, trim: true },
        keywords: [{ type: String, trim: true, lowercase: true }],
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

subCategorySchema.methods.toJSON = function () {
    const obj = this.toObject();
    obj.id = obj._id;
    return obj;
};

module.exports = mongoose.model('SubCategory', subCategorySchema);
