const dotenv = require("dotenv");
dotenv.config();
const express = require("express");
const app = express();
const connect = require("./db/db");
connect();
const userRoutes = require("./routes/user.routes");
const cookieParser = require("cookie-parser");
const rabbitMq = require("./service/rabbit");

rabbitMq
  .connect()
  .catch((err) =>
    console.error("RabbitMQ initial connect error:", err.message),
  );

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/", userRoutes);

module.exports = app;
