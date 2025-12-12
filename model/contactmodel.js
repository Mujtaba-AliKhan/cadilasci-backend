import { Schema, model } from "mongoose";

const contactSchema = new Schema(
  {
    fullname: String,
    email: String,
    message: String,
    country: String,
    company: {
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

contactSchema.pre("save", function (next) {
  const currentTime = currentLocalTimePlusOffset();
  this.createdAt = currentTime;
  this.updatedAt = currentTime;
  next();
});

contactSchema.pre("findOneAndUpdate", function (next) {
  this.updatedAt = currentLocalTimePlusOffset();
  next();
});

const contactmodel = model("contact", contactSchema);
export default contactmodel;
