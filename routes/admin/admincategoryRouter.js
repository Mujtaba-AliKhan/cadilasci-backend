import { Router } from "express";
import categorymodel from "../../model/categorymodel.js";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";

const admincategoryRouter = Router();

admincategoryRouter.post("/", getallcategoryHandler);
admincategoryRouter.post("/create", createcategoryHandler);
admincategoryRouter.put("/update", updatecategoryHandler);
admincategoryRouter.delete("/delete", deletecategoryHandler);
admincategoryRouter.delete("/image/delete", deleteimagecategoryHandler);

export default admincategoryRouter;

async function getallcategoryHandler(req, res) {
  try {
    const { pageno = 0, filterBy = {}, sortby = {}, search = "" } = req.body;
    const limit = 10;
    const skip = pageno * limit;

    let query = {};

    // Apply filters
    if (filterBy) {
      Object.keys(filterBy).forEach((key) => {
        if (filterBy[key] !== undefined) {
          query[key] = filterBy[key];
        }
      });
    }

    // Apply search
    if (search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");
      const searchFields = ["categoryname", "categoryslug"]; // Adjust based on job schema fields
      const searchConditions = searchFields.map((field) => ({
        [field]: { $regex: searchRegex },
      }));

      query = {
        $and: [{ $or: searchConditions }],
      };
    }

    // Apply sorting
    const sortBy =
      Object.keys(sortby).length !== 0
        ? Object.keys(sortby).reduce((acc, key) => {
            acc[key] = sortby[key] === "asc" ? 1 : -1;
            return acc;
          }, {})
        : { createdAt: -1 }; // Default sorting by most recent jobs

    // Fetch total count for pagination
    const totalCount = await categorymodel.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limit);

    // Fetch paginated jobs
    const category = await categorymodel
      .find(query)
      .sort(sortBy)
      .skip(skip)
      .limit(limit);

    successResponse(res, "Success", { category, totalPages });
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function createcategoryHandler(req, res) {
  try {
    const { categoryname, categoryslug, description } = req.body;
    if (!categoryname || !categoryslug || !description) {
      return errorResponse(res, 400, "some params are missing");
    }
    const params = { categoryname, categoryslug, description };
    const category = await categorymodel.create(params);
    successResponse(res, "category created successfully", category);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function updatecategoryHandler(req, res) {
  try {
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function deletecategoryHandler(req, res) {
  try {
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function deleteimagecategoryHandler(req, res) {
  try {
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
