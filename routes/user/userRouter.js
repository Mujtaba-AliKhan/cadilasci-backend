import { Router } from "express";
import usercontactRouter from "./userContactRouter.js";
import usermanufacturesRouter from "./usermanufactureRouter.js";
import usercategoryRouter from "./usercategoryRouter.js";
import usersubcategoryRouter from "./usersubcategoryRouter.js";
import userproductRouter from "./userproductRouter.js";
import usertermandconditionRouter from "./usertermandconditionmodel.js";
import userprivacypolicyRouter from "./userprivacyRouter.js";

const userRouter = Router();

userRouter.use("/contact", usercontactRouter);
userRouter.use("/manufacture", usermanufacturesRouter);
userRouter.use("/category", usercategoryRouter);
userRouter.use("/subcategory", usersubcategoryRouter);
userRouter.use("/product", userproductRouter);
userRouter.use("/termandcondition", usertermandconditionRouter);
userRouter.use("/privacypolicy", userprivacypolicyRouter);

export default userRouter;
