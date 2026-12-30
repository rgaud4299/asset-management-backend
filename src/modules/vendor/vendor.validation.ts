import { z } from "zod";

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export const createVendorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Vendor / company name must be at least 2 characters")
    .max(150, "Vendor / company name must be at most 150 characters"),
  code: z
    .string()
    .trim()
    .min(1, "Vendor code cannot be empty")
    .max(50, "Vendor code must be at most 50 characters")
    .optional(),
  vendorType: z
    .string()
    .trim()
    .min(2, "Vendor type / category is required")
    .max(100, "Vendor type must be at most 100 characters"),
  contactPerson: z
    .string()
    .trim()
    .min(2, "Contact person name must be at least 2 characters")
    .max(100, "Contact person name must be at most 100 characters"),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Mobile number must be exactly 10 digits"),
  email: z.string().trim().email("Enter a valid email address"),
  city: z
    .string()
    .trim()
    .min(2, "City / district is required")
    .max(100, "City / district must be at most 100 characters"),
  state: z
    .string()
    .trim()
    .min(2, "State is required")
    .max(100, "State must be at most 100 characters"),
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "PIN code must be exactly 6 digits"),
  streetAddress: z
    .string()
    .trim()
    .min(2, "Street address is required")
    .max(500, "Street address must be at most 500 characters"),
  gstNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GST_REGEX, "Enter a valid 15-character GSTIN")
    .optional(),
  panNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(PAN_REGEX, "Enter a valid 10-character PAN number"),
  accountHolderName: z
    .string()
    .trim()
    .min(2, "Account holder name is required")
    .max(150, "Account holder name must be at most 150 characters"),
  bankAccountNumber: z
    .string()
    .trim()
    .regex(/^\d{9,18}$/, "Bank account number must be 9 to 18 digits"),
  ifscCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(IFSC_REGEX, "Enter a valid 11-character IFSC code"),
  remarks: z
    .string()
    .trim()
    .max(500, "Remarks must be at most 500 characters")
    .optional(),
  isActive: z.boolean().default(true),
});

export const updateVendorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Vendor / company name must be at least 2 characters")
    .max(150, "Vendor / company name must be at most 150 characters")
    .optional(),
  code: z
    .string()
    .trim()
    .min(1, "Vendor code cannot be empty")
    .max(50, "Vendor code must be at most 50 characters")
    .optional(),
  vendorType: z
    .string()
    .trim()
    .min(2, "Vendor type / category is required")
    .max(100, "Vendor type must be at most 100 characters")
    .optional(),
  contactPerson: z
    .string()
    .trim()
    .min(2, "Contact person name must be at least 2 characters")
    .max(100, "Contact person name must be at most 100 characters")
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Mobile number must be exactly 10 digits")
    .optional(),
  email: z.string().trim().email("Enter a valid email address").optional(),
  city: z
    .string()
    .trim()
    .min(2, "City / district is required")
    .max(100, "City / district must be at most 100 characters")
    .optional(),
  state: z
    .string()
    .trim()
    .min(2, "State is required")
    .max(100, "State must be at most 100 characters")
    .optional(),
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "PIN code must be exactly 6 digits")
    .optional(),
  streetAddress: z
    .string()
    .trim()
    .min(2, "Street address is required")
    .max(500, "Street address must be at most 500 characters")
    .optional(),
  gstNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GST_REGEX, "Enter a valid 15-character GSTIN")
    .nullable()
    .optional(),
  panNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(PAN_REGEX, "Enter a valid 10-character PAN number")
    .optional(),
  accountHolderName: z
    .string()
    .trim()
    .min(2, "Account holder name is required")
    .max(150, "Account holder name must be at most 150 characters")
    .optional(),
  bankAccountNumber: z
    .string()
    .trim()
    .regex(/^\d{9,18}$/, "Bank account number must be 9 to 18 digits")
    .optional(),
  ifscCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(IFSC_REGEX, "Enter a valid 11-character IFSC code")
    .optional(),
  remarks: z
    .string()
    .trim()
    .max(500, "Remarks must be at most 500 characters")
    .nullable()
    .optional(),
  isActive: z.boolean().optional(),
});

export const toggleVendorStatusSchema = z.object({
  isActive: z.boolean(),
});

export const vendorIdParamSchema = z.object({
  id: z.string().uuid("Invalid vendor ID"),
});

export const listVendorsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  vendorType: z.string().trim().optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export type CreateVendorInput = z.infer<typeof createVendorSchema>;
export type UpdateVendorInput = z.infer<typeof updateVendorSchema>;
export type ToggleVendorStatusInput = z.infer<typeof toggleVendorStatusSchema>;
export type ListVendorsQuery = z.infer<typeof listVendorsQuerySchema>;
