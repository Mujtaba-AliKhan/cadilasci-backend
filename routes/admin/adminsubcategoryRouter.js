import { Router } from "express";
import subcategorymodel from "../../model/subcategorymodel.js";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import adminsubcategoryuploadRouter from "./adminuploadsubcategoryRouter.js";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const adminsubcategoryRouter = Router();

adminsubcategoryRouter.post("/", getallsubcategoryHandler);
adminsubcategoryRouter.post("/create", createsubcategoryHandler);
adminsubcategoryRouter.put("/update", updatesubcategoryHandler);
adminsubcategoryRouter.delete("/delete", deletesubcategoryHandler);
adminsubcategoryRouter.delete("/image/delete", deleteimagesubcategoryHandler);
adminsubcategoryRouter.use("/upload", adminsubcategoryuploadRouter);

export default adminsubcategoryRouter;

async function getallsubcategoryHandler(req, res) {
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
      const searchFields = ["subcategoryname", "subcategoryslug"];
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
        : { createdAt: -1 };

    // Fetch total count for pagination
    const totalCount = await subcategorymodel.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limit);

    // Fetch paginated subcategories
    const subcategory = await subcategorymodel
      .find(query)
      .sort(sortBy)
      .skip(skip)
      .limit(limit);

    successResponse(res, "Success", { subcategory, totalPages });
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function createsubcategoryHandler(req, res) {
  try {
    const { subcategoryname, subcategoryslug, description } = req.body;
    if (!subcategoryname || !subcategoryslug || !description) {
      return errorResponse(res, 400, "some params are missing");
    }
    const params = { subcategoryname, subcategoryslug, description };
    const subcategory = await subcategorymodel.create(params);
    successResponse(res, "subcategory created successfully", subcategory);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function updatesubcategoryHandler(req, res) {
  try {
    const { _id, ...updatedData } = req.body;
    const options = { new: true };
    if (
      !updatedData.subcategoryname ||
      !updatedData.subcategoryslug ||
      !updatedData.description
    ) {
      return errorResponse(res, 404, "Some params are missing");
    }
    const updated = await subcategorymodel.findByIdAndUpdate(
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

async function deletesubcategoryHandler(req, res) {
  try {
    const { _id } = req.body;
    if (!_id) {
      return errorResponse(res, 400, "subcategory ID (_id) is required");
    }

    // Find property before deletion (to access images)
    const subcategory = await subcategorymodel.findById(_id);
    if (!subcategory) {
      return errorResponse(res, 404, "subcategory not found");
    }

    // Delete all images from S3
    const s3Key = subcategory.subcategoryimage?.split(".amazonaws.com/")[1];

    if (s3Key) {
      await s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: s3Key,
        })
      );
    }

    // Delete subcategory from DB
    await subcategorymodel.findByIdAndDelete(_id);

    return successResponse(res, "subcategory and associated images deleted");
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function deleteimagesubcategoryHandler(req, res) {
  try {
    const { _id } = req.body;
    if (!_id) {
      return errorResponse(res, 400, "subcategory ID (_id) is required");
    }

    const subcategory = await subcategorymodel.findById(_id);
    if (!subcategory) {
      return errorResponse(res, 404, "subcategory not found");
    }

    const imageUrl = subcategory.subcategoryimage;
    const s3Key = imageUrl?.split(".amazonaws.com/")[1];

    if (s3Key) {
      const deleteCommand = new DeleteObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: s3Key,
      });
      await s3.send(deleteCommand);
    }

    subcategory.subcategoryimage = ""; // Clear image reference from DB
    await subcategory.save();

    return successResponse(
      res,
      "subcategory image deleted successfully",
      subcategory
    );
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
