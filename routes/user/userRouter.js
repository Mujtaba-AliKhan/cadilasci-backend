import { Router } from "express";
import usercontactRouter from "./userContactRouter.js";
import usermanufacturesRouter from "./usermanufactureRouter.js";
import usercategoryRouter from "./usercategoryRouter.js";

const userRouter = Router();

userRouter.use("/contact", usercontactRouter);
userRouter.use("/manufacture", usermanufacturesRouter);
userRouter.use("/category", usercategoryRouter);

export default userRouter;
