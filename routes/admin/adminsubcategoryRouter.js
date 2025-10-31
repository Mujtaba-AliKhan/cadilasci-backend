import { Router } from "express";
import subcategorymodel from "../../model/subcategorymodel.js";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";

const adminsubcategoryRouter = Router();

adminsubcategoryRouter.get("/", getallsubcategoryHandler);
adminsubcategoryRouter.post("/create", createsubcategoryHandler);
adminsubcategoryRouter.put("/update", updatesubcategoryHandler);
adminsubcategoryRouter.delete("/delete", deletesubcategoryHandler);

export default adminsubcategoryRouter;

async function getallsubcategoryHandler(req, res) {
  try {
    const subcategories = await subcategorymodel
      .find({})
      .populate("categoryid", "categoryname")
      .sort({ createdAt: -1 }); // show category info
    successResponse(res, "success", subcategories);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function createsubcategoryHandler(req, res) {
  try {
    const { subcategoryname, categoryid, subcategoryslug, description } =
      req.body;
    if (!subcategoryname || !categoryid || !subcategoryslug) {
      return errorResponse(res, 400, "some params are missing");
    }

    const exists = await subcategorymodel.findOne({
      subcategoryname,
      categoryid,
    });
    if (exists) {
      return errorResponse(
        res,
        404,
        "Subcategory already exists in this category"
      );
    }

    const params = {
      subcategoryname,
      categoryid,
      subcategoryslug,
      description,
    };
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
      !updatedData.categoryid ||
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
