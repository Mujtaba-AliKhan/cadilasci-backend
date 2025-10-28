import { Router } from "express";
import {
  comparePassword,
  generateAccessToken,
} from "../../helper/helperFunction.js";
import { errorResponse, successResponse } from "../../helper/serverResponse.js";

import usermodel from "../../model/usermodel.js";

const authRouter = Router();

authRouter.post("/signin", signinHandler);

export default authRouter;

//signin
async function signinHandler(req, res) {
  try {
    const email = req.body.email;
    const password = req.body.password;
    const users = await usermodel.findOne({ email });

    if (!users) {
      return errorResponse(res, 404, "Email does not exist");
    }
    const comparepassword = comparePassword(password, users.password);

    if (!comparepassword) {
      return errorResponse(res, 404, "Invalid Password");
    }

    const userid = users._id.toString();

    const { encoded_token, public_token } = generateAccessToken(
      userid,
      users.email,
      users.role
    );

    successResponse(res, "SignIn successfully", {
      encoded_token,
      public_token,
    });
  } catch (error) {
    console.log(error);
    errorResponse(res, 500, "Internal server error");
  }
}
