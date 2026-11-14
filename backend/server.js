import dotenv from "dotenv";

const envResult = dotenv.config();

console.log("ENV ERROR:", envResult.error?.message || "No error");

console.log("BREVO_API_KEY loaded:", Boolean(process.env.BREVO_API_KEY));
console.log(
  "BREVO_SENDER_EMAIL loaded:",
  Boolean(process.env.BREVO_SENDER_EMAIL),
);

const [
  expressModule,
  corsModule,
  postRoutesModule,
  userRoutesModule,
  dbModule,
] = await Promise.all([
  import("express"),
  import("cors"),
  import("./routes/posts.routes.js"),
  import("./routes/user.routes.js"),
  import("./config/db.js"),
]);

const express = expressModule.default;
const cors = corsModule.default;
const postRoutes = postRoutesModule.default;
const userRoutes = userRoutesModule.default;
const { connectDB } = dbModule;

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

app.use(postRoutes);
app.use(userRoutes);
app.use(express.static("uploads"));

const start = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
};

start();
