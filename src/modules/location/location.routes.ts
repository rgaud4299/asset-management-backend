import { Router } from "express";
import * as LocationController from "./location.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import {
  createLocationSchema,
  listLocationsQuerySchema,
  locationIdParamSchema,
  toggleLocationStatusSchema,
  updateLocationSchema,
} from "./location.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.post(
  "/",
  validate(createLocationSchema),
  LocationController.createLocation
);
router.get(
  "/",
  validate(listLocationsQuerySchema, "query"),
  LocationController.listLocations
);
router.get(
  "/:id",
  validate(locationIdParamSchema, "params"),
  LocationController.getLocationById
);
router.patch(
  "/:id",
  validate(locationIdParamSchema, "params"),
  validate(updateLocationSchema),
  LocationController.updateLocation
);
router.patch(
  "/:id/status",
  validate(locationIdParamSchema, "params"),
  validate(toggleLocationStatusSchema),
  LocationController.toggleLocationStatus
);
router.delete(
  "/:id",
  validate(locationIdParamSchema, "params"),
  LocationController.deleteLocation
);

export default router;
