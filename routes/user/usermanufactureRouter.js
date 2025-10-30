import { Router } from "express";
import manufacturesmodel from "../../model/manufacturesmodel.js";
import { successResponse, errorResponse } from "../../helper/serverResponse.js";

const usermanufacturesRouter = Router();

usermanufacturesRouter.get("/", getallmanufacturesHandler);

export default usermanufacturesRouter;

async function getallmanufacturesHandler(req, res) {
  try {
    const manufactures = await manufacturesmodel.find().sort({ createdAt: -1 });
    successResponse(res, "Success", manufactures);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
