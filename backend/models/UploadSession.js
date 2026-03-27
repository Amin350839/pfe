const mongoose = require('mongoose');

const uploadWarningSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ['MISSING_DAYS', 'DUPLICATE_DAYS', 'OVERLAP_WITH_EXISTING', 'UNKNOWN_PRODUCT', 'AUTO_CREATED_PRODUCTS'],
        },
        message: String,
        dates: [String],
        products: [String],
    },
    { _id: false }
);

const uploadErrorSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ['INVALID_FORMAT', 'EMPTY_FILE', 'PROCESSING_ERROR'],
        },
        message: String,
    },
    { _id: false }
);

const uploadSessionSchema = new mongoose.Schema(
    {
        filename: { type: String, required: true },
        fileHash: { type: String, default: '' },
        dateRangeStart: { type: String, default: '' },
        dateRangeEnd: { type: String, default: '' },
        totalRecords: { type: Number, default: 0 },
        status: {
            type: String,
            enum: ['pending', 'processing', 'completed', 'error'],
            default: 'pending',
        },
        warnings: [uploadWarningSchema],
        errors: [uploadErrorSchema],
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
    },
    { timestamps: true, suppressReservedKeysWarning: true }
);

uploadSessionSchema.methods.toJSON = function () {
    const obj = this.toObject();
    obj.id = obj._id;
    return obj;
};

module.exports = mongoose.model('UploadSession', uploadSessionSchema);
