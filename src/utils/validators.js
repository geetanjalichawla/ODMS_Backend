
const { z } = require('zod');

const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1),
  role: z.enum(['donor','hospital'])
});

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

const donorUpsertSchema = z.object({
  age: z.number().int().min(0),
  gender: z.enum(['male','female','other']),
  blood_group: z.enum(['A+','A-','B+','B-','AB+','AB-','O+','O-']),
  organs_available: z.array(z.string()).default([]),
  location: z.string(),
  contact: z.string()
});

const hospitalProfileSchema = z.object({
  hospital_name: z.string().min(2).max(200),
  registration_id: z.string().min(3).max(100),
  location: z.string().min(5).max(400),
  contact: z.string().regex(/^[\+\-\s\d]{7,20}$/)
});


module.exports = {
  signUpSchema,
  signInSchema,
  donorUpsertSchema,
  hospitalProfileSchema
};
