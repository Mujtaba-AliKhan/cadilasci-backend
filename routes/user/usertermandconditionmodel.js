import { Router } from "express";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import termandconditionmodel from "../../model/termandconditionmodel.js";

const usertermandconditionRouter = Router();

usertermandconditionRouter.get("/", gettermandconditionHandler);

export default usertermandconditionRouter;

async function gettermandconditionHandler(req, res) {
  try {
    const termandcondition = await termandconditionmodel.find();
    successResponse(res, "success", termandcondition);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
