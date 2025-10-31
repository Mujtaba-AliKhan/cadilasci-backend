import { Router } from "express";
import categorymodel from "../../model/categorymodel.js";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import subcategorymodel from "../../model/subcategorymodel.js";

const admincategoryRouter = Router();

admincategoryRouter.get("/", getallcategoryHandler);
admincategoryRouter.post("/create", createcategoryHandler);
admincategoryRouter.put("/update", updatecategoryHandler);
admincategoryRouter.delete("/delete", deletecategoryHandler);

export default admincategoryRouter;

// async function getallcategoryHandler(req, res) {
//   try {
//     const { pageno = 0, filterBy = {}, sortby = {}, search = "" } = req.body;
//     const limit = 10;
//     const skip = pageno * limit;

//     let query = {};

//     // Apply filters
//     if (filterBy) {
//       Object.keys(filterBy).forEach((key) => {
//         if (filterBy[key] !== undefined) {
//           query[key] = filterBy[key];
//         }
//       });
//     }

//     // Apply search
//     if (search.trim()) {
//       const searchRegex = new RegExp(search.trim(), "i");
//       const searchFields = ["categoryname", "categoryslug"]; // Adjust based on job schema fields
//       const searchConditions = searchFields.map((field) => ({
//         [field]: { $regex: searchRegex },
//       }));

//       query = {
//         $and: [{ $or: searchConditions }],
//       };
//     }

//     // Apply sorting
//     const sortBy =
//       Object.keys(sortby).length !== 0
//         ? Object.keys(sortby).reduce((acc, key) => {
//             acc[key] = sortby[key] === "asc" ? 1 : -1;
//             return acc;
//           }, {})
//         : { createdAt: -1 }; // Default sorting by most recent jobs

//     // Fetch total count for pagination
//     const totalCount = await categorymodel.countDocuments(query);
//     const totalPages = Math.ceil(totalCount / limit);

//     // Fetch paginated jobs
//     const category = await categorymodel
//       .find(query)
//       .sort(sortBy)
//       .skip(skip)
//       .limit(limit);

//     successResponse(res, "Success", { category, totalPages });
//   } catch (error) {
//     console.log("error", error);
//     errorResponse(res, 500, "internal server error");
//   }
// }
async function getallcategoryHandler(req, res) {
  try {
    const category = await categorymodel.find({}).sort({ createdAt: -1 });
    successResponse(res, "success", category);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
async function createcategoryHandler(req, res) {
  try {
    const { categoryname, categoryslug } = req.body;
    if (!categoryname || !categoryslug) {
      return errorResponse(res, 400, "some params are missing");
    }
    const params = { categoryname, categoryslug };
    const category = await categorymodel.create(params);
    successResponse(res, "category created successfully", category);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function updatecategoryHandler(req, res) {
  try {
    const { _id, ...updatedData } = req.body;
    const options = { new: true };
    if (!updatedData.categoryname || !updatedData.categoryslug) {
      return errorResponse(res, 404, "Some params are missing");
    }
    const updated = await categorymodel.findByIdAndUpdate(
      _id,
      updatedData,
      options
    );
    successResponse(res, "success", updated);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

export async function deletecategoryHandler(req, res) {
  try {
    const { _id } = req.body;
    if (!_id) {
      return errorResponse(res, 400, "category ID (_id) is required");
    }

    // Step 1: Find category
    const category = await categorymodel.findById(_id);
    if (!category) {
      return errorResponse(res, 404, "category not found");
    }

    // Step 2: Delete category image from S3
    const categoryImageKey =
      category.categoryimage?.split(".amazonaws.com/")[1];
    if (categoryImageKey) {
      try {
        await s3.send(
          new DeleteObjectCommand({
            Bucket: process.env.AWS_BUCKET_NAME,
            Key: categoryImageKey,
          })
        );
      } catch (err) {
        console.warn("Error deleting category image from S3:", err.message);
      }
    }

    // Step 3: Find subcategories linked to this category
    const subcategories = await subcategorymodel.find({ categoryid: _id });

    // Step 4: Delete all subcategory images from S3
    for (const sub of subcategories) {
      const subImageKey = sub.subcategoryimage?.split(".amazonaws.com/")[1];
      if (subImageKey) {
        try {
          await s3.send(
            new DeleteObjectCommand({
              Bucket: process.env.AWS_BUCKET_NAME,
              Key: subImageKey,
            })
          );
        } catch (err) {
          console.warn(
            `Error deleting subcategory image for ${sub._id}:`,
            err.message
          );
        }
      }
    }

    // Step 5: Delete subcategories from DB
    await subcategorymodel.deleteMany({ categoryid: _id });

    // Step 6: Delete category from DB
    await categorymodel.findByIdAndDelete(_id);

    // Step 7: Success response
    return successResponse(
      res,
      "Category, subcategories, and all associated images deleted successfully"
    );
  } catch (error) {
    console.error("Delete category error:", error);
    return errorResponse(res, 500, "Internal server error");
  }
}
