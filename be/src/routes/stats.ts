import { Hono } from "hono";
import { adminGuard, authGuard } from "../middlewares/auth";
import { getAdminStats, getPatronStats } from "../services/stats";

export const statsRoutes = new Hono()

  .get("/patron", authGuard(), async (c) => {
    const user = c.get("currentUser");
    const stats = await getPatronStats(user.id);
    return c.json(stats);
  })

  .get("/admin", adminGuard(), async (c) => {
    const stats = await getAdminStats();
    return c.json(stats);
  });
