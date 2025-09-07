const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");
const bodyParser = require("body-parser");
const app = express();
const PORT = 5000;
app.use(bodyParser.json());
app.use(cors());
app.use(express.json());

mongoose.connect("mongodb+srv://kowshikaravind4:kowshik@cluster1.1gi9e50.mongodb.net/?retryWrites=true&w=majority&appName=Cluster1", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("Error connecting to MongoDB:", err));

const userSchema = new mongoose.Schema({
  user: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  streak: { type: Number, default: 0 },
  lastPlayed: { type: Date, default: null }
});

const User = mongoose.model("User", userSchema);

app.post("/register", async (req, res) => {
  try {
    const { user, email, password } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.json({ success: false, message: "Email already registered" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ user, email, password: hashedPassword });
    await newUser.save();
    res.json({
      success: true,
      message: "User registered successfully",
      user: { user: newUser.user, email: newUser.email },
    });
  } catch (err) {
    res.json({ success: false, message: "Error registering user" });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res
        .json({ success: false, message: "Invalid email or password" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .json({ success: false, message: "Invalid email or password" });
    }
    res.json({
      success: true,
      message: "Login successful",
      user: { user: user.user, email: user.email },
    });
  } catch (err) {
    res.json({ success: false, message: "Error logging in" });
  }
});



app.post("/update-streak", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.json({ success: false, message: "Email is required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    const today = new Date().toISOString().split("T")[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
    const lastPlayed = user.lastPlayed ? user.lastPlayed.toISOString().split("T")[0] : null;

    if (lastPlayed === today) {
      return res.json({
        success: true,
        message: "Already completed today's challenge",
        streak: user.streak,
      });
    } else if (lastPlayed === yesterday) {
      user.streak += 1;
    } else {
      user.streak = 1;
    }

    user.lastPlayed = new Date();
    await user.save();

    return res.json({
      success: true,
      message: "Streak updated successfully",
      streak: user.streak,
    });
  } catch (err) {
    return res.json({
      success: false,
      message: "Error updating streak",
      error: err.message,
    });
  }
});

app.get("/get-streak", async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) {
      return res.json({ success: false, message: "Email is required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    res.json({
      success: true,
      streak: user.streak || 0,
      lastPlayed: user.lastPlayed ? user.lastPlayed.toISOString().split("T")[0] : null
    });
  } catch (err) {
    res.json({
      success: false,
      message: "Error fetching streak",
      error: err.message,
    });
  }
});




app.get("/users", async (req, res) => {
  try {
    const users = await User.find({}, { password: 0 });
    res.json({ success: true, data: users });
  } catch (err) {
    res.json({ success: false, message: "Error fetching users" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
