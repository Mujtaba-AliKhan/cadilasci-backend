import { Router } from "express";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import manufacturesmodel from "../../model/manufacturesmodel.js";
import adminuploadmanufactureRouter from "./adminuploadmanufactureRouter.js";
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});
const adminmanufactureRouter = Router();

adminmanufactureRouter.post("/", getallmanufactureHandler);
adminmanufactureRouter.post("/create", createmanufactureHandler);
adminmanufactureRouter.put("/update", updatemanufactureHandler);
adminmanufactureRouter.delete("/delete", deletemanufactureHandler);
adminmanufactureRouter.delete("/image/delete", deleteimagemanufactureHandler);
adminmanufactureRouter.use("/upload", adminuploadmanufactureRouter);

export default adminmanufactureRouter;

async function getallmanufactureHandler(req, res) {
  try {
    const { pageno = 0, filterBy = {}, sortby = {}, search = "" } = req.body;

    const limit = 10; // Number of items per page
    const skip = pageno * limit;

    // Base query for jobs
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
      const searchFields = ["title", "description"]; // Adjust based on job schema fields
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
    const totalCount = await manufacturesmodel.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limit);

    // Fetch paginated jobs
    const manufacture = await manufacturesmodel
      .find(query)
      .sort(sortBy)
      .skip(skip)
      .limit(limit);

    successResponse(res, "Success", { manufacture, totalPages });
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function createmanufactureHandler(req, res) {
  try {
    const { title, description } = req.body;
    if (!title) {
      return errorResponse(res, 400, "some params are missing");
    }
    const params = { title, description };
    const manufacture = await manufacturesmodel.create(params);
    successResponse(res, "manufacture created successfully", manufacture);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function updatemanufactureHandler(req, res) {
  try {
    const { _id, ...updatedData } = req.body;
    const options = { new: true };
    if (!updatedData.title || !updatedData.descripton) {
      return errorResponse(res, 404, "Some params are missing");
    }
    const updated = await manufacturesmodel.findByIdAndUpdate(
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

async function deletemanufactureHandler(req, res) {
  try {
    const { _id } = req.body;
    if (!_id) {
      return errorResponse(res, 400, "Manufacture ID (_id) is required");
    }

    // Find property before deletion (to access images)
    const manufactures = await manufacturesmodel.findById(_id);
    if (!manufactures) {
      return errorResponse(res, 404, "manufactures not found");
    }

    // Delete all images from S3
    const s3Key = manufactures.image?.split(".amazonaws.com/")[1];

    if (s3Key) {
      await s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: s3Key,
        })
      );
    }

    // Delete blog from DB
    await manufactures.findByIdAndDelete(_id);

    return successResponse(res, "manufacture images deleted");
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function deleteimagemanufactureHandler(req, res) {
  try {
    const { _id } = req.body;
    if (!_id) {
      return errorResponse(res, 400, "Manufacture ID (_id) is required");
    }

    const manufactures = await manufacturesmodel.findById(_id);
    if (!manufactures) {
      return errorResponse(res, 404, "Blog not found");
    }

    const imageUrl = manufactures.image;
    const s3Key = imageUrl?.split(".amazonaws.com/")[1];

    if (s3Key) {
      const deleteCommand = new DeleteObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: s3Key,
      });
      await s3.send(deleteCommand);
    }

    manufactures.image = ""; // Clear image reference from DB
    await manufactures.save();

    return successResponse(
      res,
      "Blog image deleted successfully",
      manufactures
    );
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
