import mongoose, { Schema, model } from "mongoose";

const productSchema = new Schema(
  {
    categoryid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "category",
    },
    subcategoryid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "subcategory",
    },
    title: String,
    description: String,
    specification: String,
    productimage: {
      type: String,
      default: "",
    },
  },
  { timestamps: true, versionKey: false }
);

function currentLocalTimePlusOffset() {
  const now = new Date();
  const offset = 5.5 * 60 * 60 * 1000;
  return new Date(now.getTime() + offset);
}

productSchema.pre("save", function (next) {
  const currentTime = currentLocalTimePlusOffset();
  this.createdAt = currentTime;
  this.updatedAt = currentTime;
  next();
});

productSchema.pre("findOneAndUpdate", function (next) {
  this.updatedAt = currentLocalTimePlusOffset();
  next();
});

const productmodel = model("product", productSchema);
export default productmodel;
