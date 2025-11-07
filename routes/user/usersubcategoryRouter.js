import { Router } from "express";
import { successResponse, errorResponse } from "../../helper/serverResponse.js";
import subcategorymodel from "../../model/subcategorymodel.js";

const usersubcategoryRouter = Router();

export default usersubcategoryRouter;

usersubcategoryRouter.get("/:categoryid", getallsubcategoryHandler);

async function getallsubcategoryHandler(req, res) {
  try {
    const { categoryid } = req.params;
    const subcategory = await subcategorymodel.find({ categoryid }).sort({
      createdAt: 1,
    });
    if (!subcategory.length) {
      return errorResponse(res, 404, "subcategories not found in the category");
    }
    successResponse(res, "success", subcategory);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
