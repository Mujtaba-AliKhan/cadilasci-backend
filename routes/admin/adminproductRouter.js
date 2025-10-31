import { Router } from "express";
import productmodel from "../../model/productmodel.js";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import adminproductuploadRouter from "./adminuploadproductRouter.js";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const adminproductRouter = Router();

adminproductRouter.post("/", getallproductHandler);
adminproductRouter.post("/create", createproductHandler);
adminproductRouter.put("/update", updateproductHandler);
adminproductRouter.delete("/delete", deleteproductHandler);
adminproductRouter.delete("/image/delete", deleteproductimageHandler);
adminproductRouter.use("/upload", adminproductuploadRouter);

export default adminproductRouter;

async function getallproductHandler(req, res) {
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
      const searchFields = ["title", "description"];
      const searchConditions = searchFields.map((field) => ({
        [field]: { $regex: searchRegex },
      }));

      query = { $and: [{ $or: searchConditions }] };
    }

    // Apply sorting
    const sortBy =
      Object.keys(sortby).length !== 0
        ? Object.keys(sortby).reduce((acc, key) => {
            acc[key] = sortby[key] === "asc" ? 1 : -1;
            return acc;
          }, {})
        : { createdAt: -1 };

    const totalCount = await productmodel.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limit);

    const products = await productmodel
      .find(query)
      .sort(sortBy)
      .skip(skip)
      .limit(limit)
      .populate("categoryid subcategoryid"); // Optional: auto-fetch category/subcategory details

    successResponse(res, "Success", { products, totalPages });
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function createproductHandler(req, res) {
  try {
    const { categoryid, subcategoryid, title, description } = req.body;
    if (!categoryid || !subcategoryid || !title || !description) {
      return errorResponse(res, 400, "some params are missing");
    }

    const product = await productmodel.create({
      categoryid,
      subcategoryid,
      title,
      description,
    });

    successResponse(res, "Product created successfully", product);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function updateproductHandler(req, res) {
  try {
    const { _id, ...updatedData } = req.body;
    const options = { new: true };

    if (
      !updatedData.categoryid ||
      !updatedData.subcategoryid ||
      !updatedData.title ||
      !updatedData.description
    ) {
      return errorResponse(res, 400, "Some params are missing");
    }

    const updated = await productmodel.findByIdAndUpdate(
      _id,
      updatedData,
      options
    );

    successResponse(res, "Product updated successfully", updated);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function deleteproductHandler(req, res) {
  try {
    const { _id } = req.body;
    if (!_id) {
      return errorResponse(res, 400, "Product ID (_id) is required");
    }

    const product = await productmodel.findById(_id);
    if (!product) {
      return errorResponse(res, 404, "Product not found");
    }

    // Delete image from S3
    const s3Key = product.productimage?.split(".amazonaws.com/")[1];
    if (s3Key) {
      await s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: s3Key,
        })
      );
    }

    await productmodel.findByIdAndDelete(_id);
    successResponse(res, "Product and associated image deleted successfully");
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function deleteproductimageHandler(req, res) {
  try {
    const { _id } = req.body;
    if (!_id) {
      return errorResponse(res, 400, "Product ID (_id) is required");
    }

    const product = await productmodel.findById(_id);
    if (!product) {
      return errorResponse(res, 404, "Product not found");
    }

    const imageUrl = product.productimage;
    const s3Key = imageUrl?.split(".amazonaws.com/")[1];

    if (s3Key) {
      await s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: s3Key,
        })
      );
    }

    product.productimage = "";
    await product.save();

    successResponse(res, "Product image deleted successfully", product);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
