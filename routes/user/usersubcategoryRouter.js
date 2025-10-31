import { Router } from "express";
import { successResponse, errorResponse } from "../../helper/serverResponse.js";
import subcategorymodel from "../../model/subcategorymodel";

const usersubcategoryRouter = Router();

export default usersubcategoryRouter;

usersubcategoryRouter.get("/subcategory/:categoryid", getallsubcategoryHandler);

async function getallsubcategoryHandler(req, res) {
  try {
    const { categoryid } = req.params;
    const subcategory = await subcategorymodel.find({ categoryid });
    if (!subcategory.length) {
      return errorResponse(res, 404, "subcategories not found in the category");
    }
    successResponse(res, "success", subcategory);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
