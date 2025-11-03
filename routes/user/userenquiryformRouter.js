import { Router } from "express";
import { successResponse, errorResponse } from "../../helper/serverResponse.js";
import enquiryformmodel from "../../model/enquiryformmodel.js";
import productmodel from "../../model/productmodel.js";

const userenquiryformRouter = Router();

userenquiryformRouter.post("/create", createenquiryformHandler);

export default userenquiryformRouter;

async function createenquiryformHandler(req, res) {
  try {
    const { productid, name, email, mobile, message } = req.body;
    if (!productid || !name || !email || !mobile || !message) {
      return errorResponse(res, 400, "some params are missing");
    }
    const existingProduct = await productmodel.findById({ _id: productid });
    if (!existingProduct) {
      return errorResponse(res, 404, "Product not found");
    }

    const params = { productid, name, email, mobile, message };
    const enquiryform = await enquiryformmodel.create(params);

    successResponse(res, "enquiry form created successfully", enquiryform);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
