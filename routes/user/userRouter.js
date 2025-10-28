import { Router } from "express";
import usercontactRouter from "./userContactRouter.js";

const userRouter = Router();

userRouter.use("/contact", usercontactRouter);

export default userRouter;
