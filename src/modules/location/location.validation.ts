import { z } from "zod";

const floorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Floor name is required")
    .max(100, "Floor name must be at most 100 characters"),
  rooms: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Room name cannot be empty")
        .max(100, "Room name must be at most 100 characters")
    )
    .default([])
    .superRefine((rooms, ctx) => {
      const seen = new Set<string>();
      for (const room of rooms) {
        const key = room.toLowerCase();
        if (seen.has(key)) {
          ctx.addIssue({
            code: "custom",
            message: `Duplicate room name "${room}" on the same floor`,
          });
          return;
        }
        seen.add(key);
      }
    }),
});

const buildingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Building name is required")
    .max(100, "Building name must be at most 100 characters"),
  floors: z
    .array(floorSchema)
    .default([])
    .superRefine((floors, ctx) => {
      const seen = new Set<string>();
      for (const floor of floors) {
        const key = floor.name.toLowerCase();
        if (seen.has(key)) {
          ctx.addIssue({
            code: "custom",
            message: `Duplicate floor name "${floor.name}" in the same building`,
          });
          return;
        }
        seen.add(key);
      }
    }),
});

const buildingsArraySchema = z
  .array(buildingSchema)
  .default([])
  .superRefine((buildings, ctx) => {
    const seen = new Set<string>();
    for (const building of buildings) {
      const key = building.name.toLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate building name "${building.name}"`,
        });
        return;
      }
      seen.add(key);
    }
  });

export const createLocationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Area/Campus name must be at least 2 characters")
    .max(100, "Area/Campus name must be at most 100 characters"),
  code: z
    .string()
    .trim()
    .min(1, "Location code is required")
    .max(50, "Location code must be at most 50 characters"),
  address: z
    .string()
    .trim()
    .max(500, "Address must be at most 500 characters")
    .optional(),
  isActive: z.boolean().default(true),
  buildings: buildingsArraySchema,
  contactName: z
    .string()
    .trim()
    .min(2, "Contact person name must be at least 2 characters")
    .max(100, "Contact person name must be at most 100 characters")
    .optional(),
  contactPhone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Phone number must be exactly 10 digits")
    .optional(),
  contactEmail: z
    .string()
    .trim()
    .email("Enter a valid contact email address")
    .optional(),
});

export const updateLocationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Area/Campus name must be at least 2 characters")
    .max(100, "Area/Campus name must be at most 100 characters")
    .optional(),
  code: z
    .string()
    .trim()
    .min(1, "Location code is required")
    .max(50, "Location code must be at most 50 characters")
    .optional(),
  address: z
    .string()
    .trim()
    .max(500, "Address must be at most 500 characters")
    .nullable()
    .optional(),
  isActive: z.boolean().optional(),
  buildings: buildingsArraySchema.optional(),
  contactName: z
    .string()
    .trim()
    .min(2, "Contact person name must be at least 2 characters")
    .max(100, "Contact person name must be at most 100 characters")
    .nullable()
    .optional(),
  contactPhone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Phone number must be exactly 10 digits")
    .nullable()
    .optional(),
  contactEmail: z
    .string()
    .trim()
    .email("Enter a valid contact email address")
    .nullable()
    .optional(),
});

export const toggleLocationStatusSchema = z.object({
  isActive: z.boolean(),
});

export const locationIdParamSchema = z.object({
  id: z.string().uuid("Invalid location ID"),
});

export const listLocationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export type LocationBuilding = z.infer<typeof buildingSchema>;
export type CreateLocationInput = z.infer<typeof createLocationSchema>;
export type UpdateLocationInput = z.infer<typeof updateLocationSchema>;
export type ToggleLocationStatusInput = z.infer<typeof toggleLocationStatusSchema>;
export type ListLocationsQuery = z.infer<typeof listLocationsQuerySchema>;
