import cors from "cors";
import express from "express";
import dotenv from "dotenv";

const mongoose = require("mongoose");
const app = express();
dotenv.config();

app.use(express.json());

app.use(cors({ origin: "http://localhost:5173" }));

mongoose
  .connect(
    `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.5lka3.mongodb.net/libraryDB?retryWrites=true&w=majority`
  )
  .then(() => console.log("✅ MongoDB Connected via Mongoose"))
  .catch((err: any) => console.error("❌ MongoDB Connection Error:", err));

const libSchema = new mongoose.Schema({
  title: String,
  author: String,
  genre: String,
  ISBN: String,
  description: String,
  copies: String,
  isAvailable: Boolean,
});

const Library = mongoose.model("Library", libSchema);

app.post("/create-book", async (req, res) => {
  try {
    const newBook = new Library(req.body);
    const savedBook = await newBook.save();
    res.status(201).json(savedBook);
  } catch (error) {
    res.status(500).json({ message: "Error adding book", error });
  }
});

app.get("/books", async (req, res) => {
  try {
    const books = await Library.find();
    res.status(200).json(books);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch books" });
  }
});

app.get("/books/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const book = await Library.findById(id);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }
    res.status(200).json(book);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching book", error: err });
  }
});
app.get("/", (req, res) => {
  res.send("Server is running with MongoDB & Mongoose!");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
