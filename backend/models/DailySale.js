const mongoose = require('mongoose');

const dailySaleSchema = new mongoose.Schema(
    {
        saleDate: { type: String, required: true }, // YYYY-MM-DD
        subCategoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'SubCategory',
            required: true,
        },
        quantitySold: { type: Number, required: true, default: 0 },
        uploadSessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'UploadSession',
        },
    },
    { timestamps: true }
);

// Unique constraint: one sale per date per subcategory
dailySaleSchema.index({ saleDate: 1, subCategoryId: 1 }, { unique: true });

// Index for fast month queries
dailySaleSchema.index({ saleDate: 1 });

dailySaleSchema.methods.toJSON = function () {
    const obj = this.toObject();
    obj.id = obj._id;
    return obj;
};

module.exports = mongoose.model('DailySale', dailySaleSchema);
