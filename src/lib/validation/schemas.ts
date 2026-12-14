import { z } from "zod";

const nigerianPhone = z
  .string()
  .trim()
  .min(7, "Enter a valid phone number")
  .regex(/^[+]?[0-9\s\-()]{7,20}$/, "Enter a valid phone number");

export const compatibilityRequestSchema = z.object({
  make: z.string().trim().min(2, "Select or enter the vehicle make"),
  model: z.string().trim().min(1, "Select or enter the model"),
  year: z
    .string()
    .trim()
    .regex(/^(19[89][0-9]|20[0-4][0-9])?$/, "Enter a valid year")
    .optional()
    .or(z.literal("")),
  engine: z.string().trim().max(120).optional(),
  partRequired: z.string().trim().min(3, "Tell us which part you need"),
  existingPartNumber: z.string().trim().max(80).optional(),
  contactName: z.string().trim().min(2, "Enter your name"),
  phone: nigerianPhone,
  email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional(),
});

export type CompatibilityRequestForm = z.infer<typeof compatibilityRequestSchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  phone: nigerianPhone,
  email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  subject: z.string().trim().min(3, "Enter a subject"),
  message: z.string().trim().min(10, "Tell us a little more (10+ characters)"),
});

export type ContactForm = z.infer<typeof contactSchema>;

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the recipient's full name"),
  phone: nigerianPhone,
  email: z.string().trim().email("Enter a valid email"),
  address: z.string().trim().min(6, "Enter a delivery address"),
  state: z.string().trim().min(2, "Select a state"),
  city: z.string().trim().min(2, "Enter a city or area"),
  deliveryOption: z.enum(["pickup", "delivery"], {
    errorMap: () => ({ message: "Select a delivery option" }),
  }),
  paymentMethod: z.enum(["paystack", "bank_transfer", "confirm_first"], {
    errorMap: () => ({ message: "Select a payment method" }),
  }),
  notes: z.string().trim().max(1000).optional(),
});

export type CheckoutForm = z.infer<typeof checkoutSchema>;

export const newsletterSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
});

export type NewsletterForm = z.infer<typeof newsletterSchema>;
