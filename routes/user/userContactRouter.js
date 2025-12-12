import { Router } from "express";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import contactmodel from "../../model/contactmodel.js";

const usercontactRouter = Router();

usercontactRouter.post("/create", createcontactHandler);

export default usercontactRouter;

async function createcontactHandler(req, res) {
  try {
    const { fullname, email, message, country, mobile, company } = req.body;
    if (!fullname || !email || !message || !country || !mobile) {
      return errorResponse(res, 400, "some params are missing");
    }
    const params = { fullname, email, message, country, mobile, company };
    const contact = await contactmodel.create(params);
    successResponse(res, "contact created successfully", contact);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
