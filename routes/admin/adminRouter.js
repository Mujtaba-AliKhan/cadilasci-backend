import { Router } from "express";
import admincontactRouter from "./admincontactRouter.js";
import adminmanufactureRouter from "./adminmanufactureRouter.js";
import admincategoryRouter from "./admincategoryRouter.js";

const adminRouter = Router();

adminRouter.use("/contact", admincontactRouter);
adminRouter.use("/manufacture", adminmanufactureRouter);
adminRouter.use("/category", admincategoryRouter);

export default adminRouter;
