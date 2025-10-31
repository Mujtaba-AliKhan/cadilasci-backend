import { Router } from "express";
import categorymodel from "../../model/categorymodel.js";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import admincategoryuploadRouter from "./adminuploadcategoryRouter.js";
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const admincategoryRouter = Router();

admincategoryRouter.post("/", getallcategoryHandler);
admincategoryRouter.post("/create", createcategoryHandler);
admincategoryRouter.put("/update", updatecategoryHandler);
admincategoryRouter.delete("/delete", deletecategoryHandler);
admincategoryRouter.delete("/image/delete", deleteimagecategoryHandler);
admincategoryRouter.use("/upload", admincategoryuploadRouter);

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
    const { _id, ...updatedData } = req.body;
    const options = { new: true };
    if (
      !updatedData.categoryname ||
      !updatedData.categoryslug ||
      !updatedData.description
    ) {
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

async function deletecategoryHandler(req, res) {
  try {
    const { _id } = req.body;
    if (!_id) {
      return errorResponse(res, 400, "category ID (_id) is required");
    }

    // Find property before deletion (to access images)
    const category = await categorymodel.findById(_id);
    if (!category) {
      return errorResponse(res, 404, "category not found");
    }

    // Delete all images from S3
    const s3Key = category.categoryimage?.split(".amazonaws.com/")[1];

    if (s3Key) {
      await s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: s3Key,
        })
      );
    }

    // Delete category from DB
    await categorymodel.findByIdAndDelete(_id);

    return successResponse(res, "category and associated images deleted");
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function deleteimagecategoryHandler(req, res) {
  try {
    const { _id } = req.body;
    if (!_id) {
      return errorResponse(res, 400, "category ID (_id) is required");
    }

    const category = await categorymodel.findById(_id);
    if (!category) {
      return errorResponse(res, 404, "Category not found");
    }

    const imageUrl = category.categoryimage;
    const s3Key = imageUrl?.split(".amazonaws.com/")[1];

    if (s3Key) {
      const deleteCommand = new DeleteObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: s3Key,
      });
      await s3.send(deleteCommand);
    }

    category.categoryimage = ""; // Clear image reference from DB
    await category.save();

    return successResponse(
      res,
      "category image deleted successfully",
      category
    );
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
