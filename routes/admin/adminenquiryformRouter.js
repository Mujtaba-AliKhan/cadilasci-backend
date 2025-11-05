import { Router } from "express";
import { successResponse, errorResponse } from "../../helper/serverResponse.js";
import enquiryformmodel from "../../model/enquiryformmodel.js";

const adminenquiryformRouter = Router();

adminenquiryformRouter.post("/", getallenquiryformaHandler);
adminenquiryformRouter.delete("/delete", deleteenquiryformaHandler);

export default adminenquiryformRouter;

async function getallenquiryformaHandler(req, res) {
  try {
    const { pageno = 0, filterBy = {}, sortby = {}, search = "" } = req.body;
    const limit = 10;
    const skip = pageno * limit;

    let matchQuery = {};

    // Filters
    if (filterBy && Object.keys(filterBy).length > 0) {
      Object.keys(filterBy).forEach((key) => {
        if (filterBy[key] !== undefined && filterBy[key] !== "") {
          matchQuery[key] = filterBy[key];
        }
      });
    }

    // Search
    if (search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");
      matchQuery.$or = [
        { name: { $regex: searchRegex } },
        { email: { $regex: searchRegex } },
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

    // Count total documents
    const totalCount = await enquiryformmodel.countDocuments(matchQuery);
    const totalPages = Math.ceil(totalCount / limit);

    // Aggregation pipeline
    const enquireform = await enquiryformmodel.aggregate([
      { $match: matchQuery },

      {
        $lookup: {
          from: "products",
          localField: "productid",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: "categories",
          localField: "product.categoryid", // categoryid in product
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: "subcategories",
          localField: "product.subcategoryid", // subcategoryid in product
          foreignField: "_id",
          as: "subcategory",
        },
      },
      { $unwind: { path: "$subcategory", preserveNullAndEmptyArrays: true } },

      {
        $project: {
          _id: 1,
          name: 1,
          email: 1,
          message: 1,
          mobile: 1,
          createdAt: 1,
          updatedAt: 1,
          "product._id": 1,
          "product.title": 1,
          "category.categoryname": 1,
          "subcategory.subcategoryname": 1,
        },
      },

      { $sort: sortBy },
      { $skip: skip },
      { $limit: limit },
    ]);

    successResponse(res, "Success", { enquireform, totalPages });
  } catch (error) {
    console.error("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function deleteenquiryformaHandler(req, res) {
  try {
    const { _id } = req.body;
    if (!_id) {
      return errorResponse(res, 400, "some params are missing");
    }
    const enquireform = await enquiryformmodel.findByIdAndDelete({ _id: _id });
    if (!enquireform) {
      return errorResponse(res, 404, "enquiry form id not found");
    }
    successResponse(res, "Success");
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
