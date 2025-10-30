import { Router } from "express";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";
import contactmodel from "../../model/contactmodel.js";

const usercontactRouter = Router();

usercontactRouter.post("/create", createcontactHandler);

export default usercontactRouter;

async function createcontactHandler(req, res) {
  try {
    const { firstname, lastname, email, message, country, mobile } = req.body;
    if (!firstname || !lastname || !email || !message || !country || !mobile) {
      return errorResponse(res, 400, "some params are missing");
    }
    const params = { firstname, lastname, email, message, country, mobile };
    const contact = await contactmodel.create(params);
    successResponse(res, "contact created successfully", contact);
  } catch (error) {
    console.log("error", error);
    errorResponse(res, 500, "internal server error");
  }
}
