import { Router } from "express";
import productmodel from "../../model/productmodel.js";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import adminproductuploadRouter from "./adminuploadproductRouter.js";
import categorymodel from "../../model/categorymodel.js";
import subcategorymodel from "../../model/subcategorymodel.js";
import mongoose from "mongoose";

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
    const {
      pageno = 0,
      filterBy = {},
      sortby = {},
      search = "",
      categoryid = "",
      subcategoryid = "",
    } = req.body;

    const limit = 20;
    const skip = pageno * limit;
    let query = {};

    if (search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");

      // 🔹 Step 1: find category IDs and subcategory IDs matching search
      const matchedCategories = await categorymodel
        .find({ categoryname: { $regex: searchRegex } })
        .select("_id");
      const matchedSubcategories = await subcategorymodel
        .find({ subcategoryname: { $regex: searchRegex } })
        .select("_id");

      const categoryIds = matchedCategories.map((c) => c._id);
      const subcategoryIds = matchedSubcategories.map((s) => s._id);

      // 🔹 Step 2: build $or condition
      query.$or = [
        { title: { $regex: searchRegex } },
        { description: { $regex: searchRegex } },
        { specification: { $regex: searchRegex } },
        { categoryid: { $in: categoryIds } },
        { subcategoryid: { $in: subcategoryIds } },
      ];

      // Optional: allow direct _id search
      if (mongoose.Types.ObjectId.isValid(search.trim())) {
        query.$or.push({ _id: new mongoose.Types.ObjectId(search.trim()) });
      }
    }

    // 🔹 Apply filters
    if (categoryid) query.categoryid = categoryid;
    if (subcategoryid) query.subcategoryid = subcategoryid;

    if (filterBy && Object.keys(filterBy).length > 0) {
      query = { ...query, ...filterBy };
    }

    // 🔹 Sorting logic
    const sortBy =
      Object.keys(sortby).length !== 0
        ? Object.keys(sortby).reduce((acc, key) => {
            acc[key] = sortby[key] === "asc" ? 1 : -1;
            return acc;
          }, {})
        : { createdAt: -1 };

    // 🔹 Fetch paginated products
    const product = await productmodel
      .find(query)
      .populate("categoryid", "categoryname")
      .populate("subcategoryid", "subcategoryname")
      .sort(sortBy)
      .skip(skip)
      .limit(limit);

    const totalCount = await productmodel.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limit);

    successResponse(res, "successfully", { product, totalPages });
  } catch (error) {
    console.error("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function createproductHandler(req, res) {
  try {
    const { categoryid, subcategoryid, title, description } = req.body;
    if (!categoryid || !subcategoryid || !title || !description) {
      return errorResponse(res, 400, "some params are missing");
    }

    const category = await categorymodel.findById(categoryid);
    if (!category) {
      return errorResponse(res, 404, "Category not found");
    }

    // Check if subcategory exists
    const subcategory = await subcategorymodel.findById(subcategoryid);
    if (!subcategory) {
      return errorResponse(res, 404, "Subcategory not found");
    }
    const product = await productmodel.create({
      categoryid,
      subcategoryid,
      title,
      description,
    });

    await product.populate("categoryid", "categoryname categoryslug _id");
    await product.populate(
      "subcategoryid",
      "subcategoryname subcategoryslug  _id"
    );

    return successResponse(res, "Product created successfully", product);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function updateproductHandler(req, res) {
  try {
    const { _id, ...updatedData } = req.body;
    if (!_id) {
      return errorResponse(res, 400, "Product (_id) is required");
    }

    const options = { new: true };

    if (
      !updatedData.categoryid ||
      !updatedData.subcategoryid ||
      !updatedData.title ||
      !updatedData.description
    ) {
      return errorResponse(res, 400, "Some params are missing");
    }

    const updated = await productmodel
      .findByIdAndUpdate(_id, updatedData, { new: true })
      .populate("categoryid", "categoryname categoryslug _id")
      .populate(
        "subcategoryid",
        "subcategoryname subcategoryslug description _id"
      );

    if (!updated) {
      return errorResponse(res, 404, "Product not found");
    }

    return successResponse(res, "successfully updated", updated);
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
