import prisma from "../../config/prisma";
import {
  AssetAssignedReportQuery,
  LocationWiseReportQuery,
  ReviewAuditReportQuery,
} from "./report.validation";

const getTodayStart = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

// ─── 1. Asset Assigned Report ────────────────────────────────────────────────
export const getAssetAssignedReport = async (
  query: AssetAssignedReportQuery
) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const todayStart = getTodayStart();

  const baseWhere: any = {};
  if (query.employeeId) baseWhere.employeeId = query.employeeId;
  if (query.departmentId) baseWhere.departmentId = query.departmentId;
  if (query.locationId) baseWhere.locationId = query.locationId;
  if (query.search) {
    baseWhere.OR = [
      { employee: { name: { contains: query.search, mode: "insensitive" } } },
      { employee: { email: { contains: query.search, mode: "insensitive" } } },
      { asset: { name: { contains: query.search, mode: "insensitive" } } },
      { asset: { assetCode: { contains: query.search, mode: "insensitive" } } },
      { asset: { assetTag: { contains: query.search, mode: "insensitive" } } },
      { department: { name: { contains: query.search, mode: "insensitive" } } },
    ];
  }

  const allRecords = await prisma.assetAssignment.findMany({
    where: baseWhere,
    orderBy: { assignedDate: "desc" },
    include: {
      asset: {
        select: {
          id: true,
          name: true,
          assetCode: true,
          assetTag: true,
          status: true,
          photoUrl: true,
        },
      },
      employee: {
        select: {
          id: true,
          name: true,
          designation: true,
          phone: true,
          email: true,
        },
      },
      department: { select: { id: true, name: true, code: true } },
      location: { select: { id: true, name: true, code: true } },
    },
  });

  const enriched = allRecords.map((rec) => {
    const isOverdue =
      rec.status === "ISSUED" &&
      rec.dueDate !== null &&
      new Date(rec.dueDate) < todayStart;
    return {
      ...rec,
      isOverdue,
      reportStatus: isOverdue ? "OVERDUE" : rec.status,
    };
  });

  const total = enriched.length;
  const issued = enriched.filter((r) => r.status === "ISSUED").length;
  const overdue = enriched.filter((r) => r.isOverdue).length;
  const returned = enriched.filter((r) => r.status === "RETURNED").length;

  let filtered = enriched;
  if (query.status === "ISSUED") {
    filtered = enriched.filter((r) => r.status === "ISSUED");
  } else if (query.status === "OVERDUE") {
    filtered = enriched.filter((r) => r.isOverdue);
  } else if (query.status === "RETURNED") {
    filtered = enriched.filter((r) => r.status === "RETURNED");
  }

  // Group by employee
  const employeeMap = new Map<
    string,
    {
      employee: any;
      department: any;
      totalAssets: number;
      currentlyIssued: number;
      overdue: number;
      returned: number;
      assignments: any[];
    }
  >();

  for (const rec of filtered) {
    const key = rec.employeeId;
    if (!employeeMap.has(key)) {
      employeeMap.set(key, {
        employee: rec.employee,
        department: rec.department,
        totalAssets: 0,
        currentlyIssued: 0,
        overdue: 0,
        returned: 0,
        assignments: [],
      });
    }
    const bucket = employeeMap.get(key)!;
    bucket.totalAssets += rec.quantity;
    if (rec.status === "ISSUED") bucket.currentlyIssued += rec.quantity;
    if (rec.isOverdue) bucket.overdue += rec.quantity;
    if (rec.status === "RETURNED") bucket.returned += rec.quantity;
    bucket.assignments.push(rec);
  }

  const allEmployeeGroups = [...employeeMap.values()].sort(
    (a, b) => b.currentlyIssued - a.currentlyIssued
  );

  const summary = {
    total,
    issued,
    overdue,
    returned,
    totalAssignmentsCount: enriched.length,
    employeesCount: new Set(enriched.map((r) => r.employeeId)).size,
  };

  const skip = (page - 1) * pageSize;

  if (query.view === "by-employee") {
    const totalItems = allEmployeeGroups.length;
    return {
      view: "by-employee" as const,
      data: allEmployeeGroups.slice(skip, skip + pageSize),
      summary,
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
      },
    };
  }

  const totalItems = filtered.length;
  return {
    view: "all" as const,
    data: filtered.slice(skip, skip + pageSize),
    summary,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
    },
  };
};

// ─── 2. Location-wise Asset Report ───────────────────────────────────────────
export const getLocationWiseReport = async (query: LocationWiseReportQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 50;

  const locationWhere: any = {};
  if (query.search) {
    locationWhere.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { code: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const assetWhere: any = {};
  if (query.status) assetWhere.status = query.status;
  if (query.categoryId) assetWhere.categoryId = query.categoryId;

  const locations = await prisma.location.findMany({
    where: locationWhere,
    orderBy: { name: "asc" },
    include: {
      assets: {
        where: assetWhere,
        select: {
          id: true,
          quantity: true,
          status: true,
          assignments: {
            where: { status: "ISSUED" },
            select: { quantity: true },
          },
        },
      },
    },
  });

  const rows = locations.map((loc) => {
    let total = 0;
    let assigned = 0;
    let available = 0;
    let maintenance = 0;

    for (const asset of loc.assets) {
      const qty = asset.quantity || 1;
      total += qty;

      const issuedQty = asset.assignments.reduce(
        (sum, a) => sum + (a.quantity || 0),
        0
      );

      if (asset.status === "UNDER_MAINTENANCE") {
        maintenance += qty;
      } else {
        const clampedAssigned = Math.min(qty, issuedQty);
        assigned += clampedAssigned;
        if (asset.status === "AVAILABLE" || asset.status === "ASSIGNED") {
          available += Math.max(0, qty - clampedAssigned);
        }
      }
    }

    return {
      locationId: loc.id,
      name: loc.name,
      code: loc.code,
      isActive: loc.isActive,
      assetCount: loc.assets.length,
      total,
      assigned,
      available,
      maintenance,
    };
  });

  const totalStock = rows.reduce((s, r) => s + r.total, 0);
  const assignedTotal = rows.reduce((s, r) => s + r.assigned, 0);
  const availableTotal = rows.reduce((s, r) => s + r.available, 0);
  const maintenanceTotal = rows.reduce((s, r) => s + r.maintenance, 0);

  const pct = (part: number) =>
    totalStock > 0 ? Number(((part / totalStock) * 100).toFixed(1)) : 0;

  const grandSummary = {
    totalStock,
    hubsTracked: rows.length,
    assigned: assignedTotal,
    available: availableTotal,
    maintenance: maintenanceTotal,
    assignedPercent: pct(assignedTotal),
    availablePercent: pct(availableTotal),
    maintenancePercent: pct(maintenanceTotal),
  };

  const skip = (page - 1) * pageSize;
  const totalItems = rows.length;

  return {
    locations: rows.slice(skip, skip + pageSize),
    grandSummary,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
    },
  };
};

// ─── 3. Asset Review & Audit Report ──────────────────────────────────────────
export const getReviewAuditReport = async (query: ReviewAuditReportQuery) => {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 20;
  const skip = (page - 1) * pageSize;

  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.reviewType) where.reviewType = query.reviewType;
  if (query.auditOutcome) where.auditOutcome = query.auditOutcome;
  if (query.locationId) where.locationId = query.locationId;
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.startDate || query.endDate) {
    where.startDate = {};
    if (query.startDate) where.startDate.gte = new Date(query.startDate);
    if (query.endDate) where.startDate.lte = new Date(query.endDate);
  }
  if (query.search) {
    where.OR = [
      { reviewCode: { contains: query.search, mode: "insensitive" } },
      { title: { contains: query.search, mode: "insensitive" } },
      { auditorName: { contains: query.search, mode: "insensitive" } },
      { asset: { name: { contains: query.search, mode: "insensitive" } } },
      { asset: { assetTag: { contains: query.search, mode: "insensitive" } } },
      { location: { name: { contains: query.search, mode: "insensitive" } } },
    ];
  }

  const [audits, totalItems, allForSummary] = await Promise.all([
    prisma.assetReviewSchedule.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ completedAt: "desc" }, { startDate: "desc" }, { createdAt: "desc" }],
      include: {
        category: { select: { id: true, name: true, code: true } },
        subcategory: { select: { id: true, name: true, code: true } },
        asset: {
          select: {
            id: true,
            name: true,
            assetCode: true,
            assetTag: true,
            status: true,
          },
        },
        location: { select: { id: true, name: true, code: true } },
        reviewer: { select: { id: true, name: true, designation: true } },
        createdBy: { select: { id: true, fullName: true } },
      },
    }),
    prisma.assetReviewSchedule.count({ where }),
    prisma.assetReviewSchedule.findMany({
      where,
      select: {
        status: true,
        auditOutcome: true,
        asset: { select: { status: true } },
      },
    }),
  ]);

  const summary = {
    totalAudits: allForSummary.length,
    completed: allForSummary.filter((r) => r.status === "COMPLETED").length,
    pending: allForSummary.filter(
      (r) => r.status === "SCHEDULED" || r.status === "IN_PROGRESS"
    ).length,
    maintenance: allForSummary.filter(
      (r) =>
        r.auditOutcome === "NEEDS_MAINTENANCE" ||
        r.asset?.status === "UNDER_MAINTENANCE"
    ).length,
  };

  return {
    audits,
    summary,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
    },
  };
};
