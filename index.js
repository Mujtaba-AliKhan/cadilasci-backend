import express from "express";
import config from "./config.js";
import dbConnect from "./db.js";

const app = express();
const port = config.PORT;

dbConnect()
  .then(() => {
    app.listen(port, () => {
      console.log(`server is listening at ${port}`);
    });
  })
  .catch((error) => {
    console.log("unable to connected to database", error);
  });
