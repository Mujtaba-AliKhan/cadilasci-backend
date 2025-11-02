import { Router } from "express";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import subcategorymodel from "../../model/subcategorymodel.js";

import productmodel from "../../model/productmodel.js";

const userproductRouter = Router();

userproductRouter.post("/subcategory", getallproductHandler);
userproductRouter.get("/singleproduct/:id", singleproductHandler);

export default userproductRouter;

async function getallproductHandler(req, res) {
  try {
    const { _id } = req.body; // subcategoryid from frontend

    if (!_id) {
      return errorResponse(res, 400, "subcategoryid is missing");
    }

    const subcategory = await subcategorymodel.findById(_id);
    if (!subcategory) {
      return errorResponse(res, 404, "Subcategory not found");
    }

    const products = await productmodel.aggregate([
      {
        $match: {
          subcategoryid: subcategory._id,
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "categoryid",
          foreignField: "_id",
          as: "category",
        },
      },
      {
        $unwind: "$category",
      },
      {
        $lookup: {
          from: "subcategories",
          localField: "subcategoryid",
          foreignField: "_id",
          as: "subcategory",
        },
      },
      {
        $unwind: "$subcategory",
      },
      {
        $project: {
          _id: 1,
          title: 1,
          description: 1,
          specification: 1,
          productimage: 1,
          createdAt: 1,
          updatedAt: 1,
          "category._id": 1,
          "category.categoryname": 1,
          "subcategory._id": 1,
          "subcategory.subcategoryname": 1,
        },
      },
    ]);
    return successResponse(res, "Products fetched successfully", products);
  } catch (error) {
    console.log("error", error);
    return errorResponse(res, 500, "internal server error");
  }
}

async function singleproductHandler(req, res) {
  try {
    const { id } = req.params;

    if (!id) {
      return errorResponse(res, 400, "Product ID is required");
    }

    // Fetch article with relations
    const product = await productmodel
      .findById(id)
      .populate("categoryid", "categoryname categoryslug ")
      .populate("subcategoryid", "subcategoryname subcategoryslug");

    if (!product) {
      return errorResponse(res, 404, "Product not found");
    }
    return successResponse(res, "success", product);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
