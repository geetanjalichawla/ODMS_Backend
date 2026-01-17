
const { Schema, model } = require('mongoose');

const UserSchema = new Schema({
  id: { type: String, required: true, unique: true }, // UUID
  email: { type: String, required: true, unique: true, index: true },
  full_name: { type: String, required: true },
  role: { type: String, enum: ['donor', 'hospital', 'admin'], required: true },
  verified_status: {type: String, enum: [ 'pending', 'verified', 'rejected'], default: 'pending' },
  created_at: { type: String, required: true },
  auth_local: {
    password_hash: { type: String, required: true }
  }
}, { versionKey: false });

UserSchema.methods.toClient = function () {
  const obj = this.toObject();
  const { auth_local, _id, __v, ...rest } = obj;
  return rest;
};

const User = model('users', UserSchema);
module.exports = { User };
