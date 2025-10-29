import { Router } from "express";
import admincontactRouter from "./admincontactRouter.js";

const adminRouter = Router();

adminRouter.use("/contact", admincontactRouter);

export default adminRouter;
