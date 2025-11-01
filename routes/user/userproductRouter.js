import { Router } from "express";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import subcategorymodel from "../../model/subcategorymodel.js";
import mongoose from "mongoose";
import productmodel from "../../model/productmodel.js";

const userproductRouter = Router();

userproductRouter.get("/:subcategoryid", getallproductHandler);

export default userproductRouter;

// async function getallproductHandler(req, res) {
//   try {
//     const { subcategoryid } = req.params;

//     if (!subcategoryid) {
//       return errorResponse(res, 400, "subcategoryid is missing");
//     }
//     if (!mongoose.Types.ObjectId.isValid(subcategoryid)) {
//       return errorResponse(res, 400, "Invalid subcategory ID format");
//     }

//     const subcategory = await subcategorymodel.findById(subcategoryid);
//     if (!subcategory) {
//       return errorResponse(res, 404, "Subcategory not found");
//     }

//     const products = await productmodel
//       .find({ subcategoryid })
//       .populate("categoryid", "categoryname categoryslug _id")
//       .populate("subcategoryid", "subcategoryname subcategoryslug _id");

//     if (!products.length) {
//       return errorResponse(res, 404, "No products found for this subcategory");
//     }

//     return successResponse(res, "Products fetched successfully", products);
//   } catch (error) {
//     console.log("error", error);
//     errorResponse(res, 500, "internal server error");
//   }
// }

async function getallproductHandler(req, res) {
  try {
    const { _id } = req.body;

    // Step 1: Basic checks
    if (!_id) {
      return errorResponse(res, 400, "subcategoryid is missing");
    }

    const subcategory = await subcategorymodel.findById(_id);
    if (!subcategory) {
      return errorResponse(res, 404, "Subcategory not found");
    }
  } catch (error) {
    console.log("error", error);
    return errorResponse(res, 500, "internal server error");
  }
}
