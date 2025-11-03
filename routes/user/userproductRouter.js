import { Router } from "express";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import subcategorymodel from "../../model/subcategorymodel.js";

import productmodel from "../../model/productmodel.js";

const userproductRouter = Router();

userproductRouter.post("/subcategory", getallproductHandler);
userproductRouter.get("/singleproduct/:id", singleproductHandler);

export default userproductRouter;

// async function getallproductHandler(req, res) {
//   try {
//     const { _id } = req.body; // subcategoryid from frontend

//     if (!_id) {
//       return errorResponse(res, 400, "subcategoryid is missing");
//     }

//     const subcategory = await subcategorymodel.findById(_id);
//     if (!subcategory) {
//       return errorResponse(res, 404, "Subcategory not found");
//     }

//     const products = await productmodel.aggregate([
//       {
//         $match: {
//           subcategoryid: subcategory._id,
//         },
//       },
//       {
//         $lookup: {
//           from: "categories",
//           localField: "categoryid",
//           foreignField: "_id",
//           as: "category",
//         },
//       },
//       {
//         $unwind: "$category",
//       },
//       {
//         $lookup: {
//           from: "subcategories",
//           localField: "subcategoryid",
//           foreignField: "_id",
//           as: "subcategory",
//         },
//       },
//       {
//         $unwind: "$subcategory",
//       },
//       {
//         $project: {
//           _id: 1,
//           title: 1,
//           description: 1,
//           specification: 1,
//           productimage: 1,
//           createdAt: 1,
//           updatedAt: 1,
//           "category._id": 1,
//           "category.categoryname": 1,
//           "subcategory._id": 1,
//           "subcategory.subcategoryname": 1,
//         },
//       },
//     ]);
//     return successResponse(res, "Products fetched successfully", products);
//   } catch (error) {
//     console.log("error", error);
//     return errorResponse(res, 500, "internal server error");
//   }
// }

async function singleproductHandler(req, res) {
  try {
    const { id } = req.params;

    if (!id) {
      return errorResponse(res, 400, "Product ID is required");
    }

    // Fetch article with relations
    const product = await productmodel
      .findById(id)
      .populate("categoryid", "categoryname ")
      .populate("subcategoryid", "subcategoryname ");

    if (!product) {
      return errorResponse(res, 404, "Product not found");
    }
    return successResponse(res, "success", product);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function getallproductHandler(req, res) {
  try {
    const {
      pageno = 0,
      filterBy = {},
      sortby = {},
      search = "",
      _id, // subcategoryid
    } = req.body;

    const limit = 20;
    const skip = pageno * limit;

    if (!_id) {
      return errorResponse(res, 400, "subcategoryid is missing");
    }

    const subcategory = await subcategorymodel.findById(_id);
    if (!subcategory) {
      return errorResponse(res, 404, "Subcategory not found");
    }

    // Build match query
    let matchQuery = { subcategoryid: subcategory._id };

    // Apply filters dynamically
    if (filterBy && Object.keys(filterBy).length > 0) {
      Object.keys(filterBy).forEach((key) => {
        if (filterBy[key] !== undefined && filterBy[key] !== "") {
          matchQuery[key] = filterBy[key];
        }
      });
    }

    // Apply search
    if (search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");
      matchQuery.$or = [
        { title: { $regex: searchRegex } },
        { description: { $regex: searchRegex } },
      ];
    }

    // Sorting
    const sortBy =
      Object.keys(sortby).length !== 0
        ? Object.keys(sortby).reduce((acc, key) => {
            acc[key] = sortby[key] === "asc" ? 1 : -1;
            return acc;
          }, {})
        : { createdAt: -1 };

    // Total count for pagination
    const totalCount = await productmodel.countDocuments(matchQuery);
    const totalPages = Math.ceil(totalCount / limit);

    // Aggregation pipeline with pagination
    const products = await productmodel.aggregate([
      { $match: matchQuery },
      {
        $lookup: {
          from: "categories",
          localField: "categoryid",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: "$category" },
      {
        $lookup: {
          from: "subcategories",
          localField: "subcategoryid",
          foreignField: "_id",
          as: "subcategory",
        },
      },
      { $unwind: "$subcategory" },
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
      { $sort: sortBy },
      { $skip: skip },
      { $limit: limit },
    ]);

    return successResponse(res, "Products fetched successfully", {
      products,
      totalPages,
    });
  } catch (error) {
    console.error("error", error);
    return errorResponse(res, 500, "internal server error");
  }
}
