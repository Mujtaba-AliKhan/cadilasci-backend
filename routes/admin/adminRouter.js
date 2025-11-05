import { Router } from "express";
import admincontactRouter from "./admincontactRouter.js";
import admincategoryRouter from "./admincategoryRouter.js";
import adminsubcategoryRouter from "./adminsubcategoryRouter.js";
import adminproductRouter from "./adminproductRouter.js";
import admintermsandconditionRouter from "./admintermandconditionRouter.js";
import adminprivacypolicyRouter from "./adminprivacypolicyRouter.js";
import adminenquiryformRouter from "./adminenquiryformRouter.js";
import adminblogRouter from "./adminblogRouter.js";
import admincommentRouter from "./admincommentRouter.js";

const adminRouter = Router();

adminRouter.use("/contact", admincontactRouter);
adminRouter.use("/category", admincategoryRouter);
adminRouter.use("/subcategory", adminsubcategoryRouter);
adminRouter.use("/product", adminproductRouter);
adminRouter.use("/termsandcondition", admintermsandconditionRouter);
adminRouter.use("/privacypolicy", adminprivacypolicyRouter);
adminRouter.use("/enquiryform", adminenquiryformRouter);
adminRouter.use("/blogs", adminblogRouter);
adminRouter.use("/comment", admincommentRouter);

export default adminRouter;
