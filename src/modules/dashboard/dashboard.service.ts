import prisma from "../../config/prisma";
import { calculateBookValue } from "../asset/asset.service";

export const getDashboardSummary = async () => {
  const [
    assets,
    issuedAssignments,
    categoriesCount,
    subcategoriesCount,
    locationsCount,
    departmentsCount,
    employeesCount,
    vendorsCount,
  ] = await Promise.all([
    prisma.asset.findMany({
      select: {
        id: true,
        quantity: true,
        status: true,
        isActive: true,
        purchaseCost: true,
        depreciationRate: true,
        purchaseDate: true,
        depreciationMethod: true,
        currentBookValue: true,
      },
    }),
    prisma.assetAssignment.findMany({
      where: { status: "ISSUED" },
      select: { assetId: true, quantity: true },
    }),
    prisma.category.count(),
    prisma.subcategory.count(),
    prisma.location.count(),
    prisma.department.count(),
    prisma.employee.count(),
    prisma.vendor.count(),
  ]);

  const issuedByAsset = new Map<string, number>();
  let totalAssignedQty = 0;
  for (const row of issuedAssignments) {
    const qty = Number(row.quantity) || 0;
    totalAssignedQty += qty;
    issuedByAsset.set(row.assetId, (issuedByAsset.get(row.assetId) || 0) + qty);
  }

  let totalAssets = 0;
  let activeAssets = 0;
  let availableAssets = 0;
  let underMaintenance = 0;
  let damagedAssets = 0;
  let lostAssets = 0;
  let retiredAssets = 0;
  let totalPortfolioValue = 0;
  let totalPurchaseValue = 0;

  for (const asset of assets) {
    const qty = Number(asset.quantity) || 0;
    const issued = issuedByAsset.get(asset.id) || 0;
    const avail = Math.max(0, qty - issued);

    totalAssets += qty;
    if (asset.isActive) activeAssets += qty;

    if (asset.status === "UNDER_MAINTENANCE") underMaintenance += qty;
    else if (asset.status === "DAMAGED") damagedAssets += qty;
    else if (asset.status === "LOST" || asset.status === "STOLEN") lostAssets += qty;
    else if (asset.status === "RETIRED" || asset.status === "DISPOSED") retiredAssets += qty;
    else if (asset.isActive) availableAssets += avail;

    const cost =
      asset.purchaseCost !== null && asset.purchaseCost !== undefined
        ? Number(asset.purchaseCost)
        : 0;
    totalPurchaseValue += cost;

    const liveBook = calculateBookValue(
      asset.purchaseCost !== null && asset.purchaseCost !== undefined
        ? Number(asset.purchaseCost)
        : null,
      asset.depreciationRate !== null && asset.depreciationRate !== undefined
        ? Number(asset.depreciationRate)
        : null,
      asset.purchaseDate,
      asset.depreciationMethod
    );

    const fallbackBook =
      asset.currentBookValue !== null && asset.currentBookValue !== undefined
        ? Number(asset.currentBookValue)
        : cost;

    totalPortfolioValue += liveBook !== null ? liveBook : fallbackBook;
  }

  return {
    totalAssets,
    registeredItems: assets.length,
    activeAssets,
    availableAssets,
    assignedAssets: totalAssignedQty,
    underMaintenance,
    damagedAssets,
    lostAssets,
    retiredAssets,
    totalPortfolioValue: Number(totalPortfolioValue.toFixed(2)),
    totalPurchaseValue: Number(totalPurchaseValue.toFixed(2)),
    masterCounts: {
      categories: categoriesCount,
      subcategories: subcategoriesCount,
      locations: locationsCount,
      departments: departmentsCount,
      employees: employeesCount,
      vendors: vendorsCount,
    },
  };
};
