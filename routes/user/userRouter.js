import { Router } from "express";
import usercontactRouter from "./userContactRouter.js";
import usermanufacturesRouter from "./usermanufactureRouter.js";

const userRouter = Router();

userRouter.use("/contact", usercontactRouter);
userRouter.use("/manufacture", usermanufacturesRouter);

export default userRouter;
