import { Router } from "express";
import admincontactRouter from "./admincontactRouter.js";
import adminmanufactureRouter from "./adminmanufactureRouter.js";

const adminRouter = Router();

adminRouter.use("/contact", admincontactRouter);
adminRouter.use("/manufacture", adminmanufactureRouter);

export default adminRouter;
