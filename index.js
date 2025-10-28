import express from "express";
import config from "./config.js";
import dbConnect from "./db.js";
import { Admin } from "./helper/helperFunction.js";

const app = express();
const port = config.PORT;

dbConnect()
  .then(() => {
    Admin();
    app.listen(port, () => {
      console.log(`server is listening at ${port}`);
    });
  })
  .catch((error) => {
    console.log("unable to connected to database", error);
  });
