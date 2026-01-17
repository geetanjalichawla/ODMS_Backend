const { Schema, model } = require('mongoose');

const AdminLogSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    admin_id: { type: String, required: true },
    action_type: { type: String, required: true },
    target_user_id: { type: String, default: null },
    details: { type: Schema.Types.Mixed, default: {} },
    created_at: { type: String, required: true }
  },
  { versionKey: false }
);

// Helpful indexes
AdminLogSchema.index({ admin_id: 1 });
AdminLogSchema.index({ action_type: 1 });

const AdminLog = model('admin_logs', AdminLogSchema);
module.exports = { AdminLog };
