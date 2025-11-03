import { Router } from "express";
import { successResponse, errorResponse } from "../../helper/serverResponse.js";
import enquiryformmodel from "../../model/enquiryformmodel.js";

const adminenquiryformRouter = Router();

adminenquiryformRouter.post("/", getallenquiryformaHandler);
adminenquiryformRouter.post("/create", createenquiryformaHandler);
adminenquiryformRouter.put("/update", updateenquiryformaHandler);
adminenquiryformRouter.delete("/delete", deleteenquiryformaHandler);

export default adminenquiryformRouter;

async function getallenquiryformaHandler(req, res) {
  try {
    const { pageno = 0, filterBy = {}, sortby = {}, search = "" } = req.body;
    const limit = 10;
    const skip = pageno * limit;

    let query = {};
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function createenquiryformaHandler(req, res) {
  try {
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function updateenquiryformaHandler(req, res) {
  try {
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}

async function deleteenquiryformaHandler(req, res) {
  try {
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
