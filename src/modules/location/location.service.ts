import prisma from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { statusCode } from "../../utils/constants";
import {
  CreateLocationInput,
  ListLocationsQuery,
  LocationBuilding,
  ToggleLocationStatusInput,
  UpdateLocationInput,
} from "./location.validation";

const computeCounts = (rawBuildings: unknown) => {
  const buildings = Array.isArray(rawBuildings)
    ? (rawBuildings as LocationBuilding[])
    : [];
  let floors = 0;
  let rooms = 0;

  for (const building of buildings) {
    const bFloors = Array.isArray(building?.floors) ? building.floors : [];
    floors += bFloors.length;
    for (const floor of bFloors) {
      rooms += Array.isArray(floor?.rooms) ? floor.rooms.length : 0;
    }
  }

  return {
    buildings: buildings.length,
    floors,
    rooms,
  };
};

const formatLocation = (location: any) => ({
  ...location,
  buildings: Array.isArray(location.buildings) ? location.buildings : [],
  counts: computeCounts(location.buildings),
});

export const createLocation = async (body: CreateLocationInput) => {
  const existingName = await prisma.location.findUnique({
    where: { name: body.name },
  });
  if (existingName) {
    throw new AppError(statusCode.conflict, "Location name already exists");
  }

  const existingCode = await prisma.location.findUnique({
    where: { code: body.code },
  });
  if (existingCode) {
    throw new AppError(statusCode.conflict, "Location code already exists");
  }

  const created = await prisma.location.create({
    data: {
      name: body.name,
      code: body.code,
      address: body.address,
      isActive: body.isActive ?? true,
      buildings: body.buildings ?? [],
      contactName: body.contactName,
      contactPhone: body.contactPhone,
      contactEmail: body.contactEmail,
    },
  });

  return formatLocation(created);
};

export const listLocations = async (query: ListLocationsQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.isActive !== undefined) {
    where.isActive =
      typeof query.isActive === "boolean"
        ? query.isActive
        : String(query.isActive) === "true";
  }
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { code: { contains: query.search, mode: "insensitive" } },
      { contactName: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const [locations, totalItems] = await Promise.all([
    prisma.location.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
    }),
    prisma.location.count({ where }),
  ]);

  return {
    locations: locations.map(formatLocation),
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
};

export const getLocationById = async (id: string) => {
  const location = await prisma.location.findUnique({ where: { id } });
  if (!location) {
    throw new AppError(statusCode.notFound, "Location not found");
  }
  return formatLocation(location);
};

export const updateLocation = async (id: string, body: UpdateLocationInput) => {
  const existing = await prisma.location.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Location not found");
  }

  if (body.name && body.name !== existing.name) {
    const duplicateName = await prisma.location.findUnique({
      where: { name: body.name },
    });
    if (duplicateName) {
      throw new AppError(statusCode.conflict, "Location name already exists");
    }
  }

  if (body.code && body.code !== existing.code) {
    const duplicateCode = await prisma.location.findUnique({
      where: { code: body.code },
    });
    if (duplicateCode) {
      throw new AppError(statusCode.conflict, "Location code already exists");
    }
  }

  const updated = await prisma.location.update({
    where: { id },
    data: body,
  });

  return formatLocation(updated);
};

export const toggleLocationStatus = async (
  id: string,
  body: ToggleLocationStatusInput
) => {
  const existing = await prisma.location.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Location not found");
  }

  const updated = await prisma.location.update({
    where: { id },
    data: { isActive: body.isActive },
  });

  return formatLocation(updated);
};

export const deleteLocation = async (id: string) => {
  const existing = await prisma.location.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(statusCode.notFound, "Location not found");
  }

  await prisma.location.delete({ where: { id } });
  return { deleted: true };
};
