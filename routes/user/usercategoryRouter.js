import { Router } from "express";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import categorymodel from "../../model/categorymodel.js";

const usercategoryRouter = Router();

usercategoryRouter.get("/", getcategoryHnadler);

export default usercategoryRouter;

async function getcategoryHnadler(req, res) {
  try {
    const category = await categorymodel.find().sort({ createdAt: -1 });
    successResponse(res, "Success", category);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
