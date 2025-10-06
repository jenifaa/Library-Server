"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const dotenv_1 = __importDefault(require("dotenv"));
const mongoose = require("mongoose");
const app = (0, express_1.default)();
dotenv_1.default.config();
app.use(express_1.default.json());
app.use((0, cors_1.default)({
    origin: [
        "http://localhost:5173",
        "https://library-management-kappa-fawn.vercel.app",
    ],
    credentials: true,
}));
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});
mongoose
    .connect(`mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.5lka3.mongodb.net/libraryDB?retryWrites=true&w=majority`)
    .then(() => console.log("✅ MongoDB Connected via Mongoose"))
    .catch((err) => console.error("❌ MongoDB Connection Error:", err));
const libSchema = new mongoose.Schema({
    title: String,
    author: String,
    genre: String,
    ISBN: String,
    description: String,
    copies: Number,
    isAvailable: Boolean,
});
const borrowSchema = new mongoose.Schema({
    bookId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Library",
        required: true,
    },
    bookTitle: {
        type: String,
        required: true,
    },
    borrowerName: {
        type: String,
        required: true,
    },
    borrowerEmail: {
        type: String,
        required: true,
    },
    borrowerId: {
        type: String,
        required: true,
    },
    borrowDate: {
        type: Date,
        default: Date.now,
    },
    dueDate: {
        type: Date,
        required: true,
    },
    quantity: {
        type: Number,
        default: 1,
    },
    status: {
        type: String,
        enum: ["borrowed", "returned", "overdue"],
        default: "borrowed",
    },
    fineAmount: {
        type: Number,
        default: 0,
    },
});
const Library = mongoose.model("Library", libSchema);
const BorrowBook = mongoose.model("BorrowBook", borrowSchema);
app.post("/create-book", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const newBook = new Library(req.body);
        const savedBook = yield newBook.save();
        res.status(201).json(savedBook);
    }
    catch (error) {
        res.status(500).json({ message: "Error adding book", error });
    }
}));
app.get("/books", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const page = parseInt(String(req.query.page)) || 1;
        const limit = parseInt(String(req.query.limit)) || 7;
        const skip = (page - 1) * limit;
        const books = yield Library.find()
            .skip(skip)
            .limit(limit)
            .sort({ title: 1 });
        const totalBooks = yield Library.countDocuments();
        const totalPages = Math.ceil(totalBooks / limit);
        res.status(200).json({
            books,
            pagination: {
                currentPage: page,
                totalPages,
                totalBooks,
                hasNext: page < totalPages,
                hasPrev: page > 1,
                limit,
            },
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch books" });
    }
}));
app.get("/all-books", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const books = yield Library.find();
        res.status(200).json(books);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch books" });
    }
}));
app.get("/books/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid book ID format" });
        }
        const book = yield Library.findById(id);
        if (!book) {
            return res.status(404).json({ message: "Book not found" });
        }
        res.status(200).json(book);
    }
    catch (err) {
        res.status(500).json({ message: "Error fetching book", error: err });
    }
}));
app.put("/edit-book/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const updatedBook = yield Library.findByIdAndUpdate(id, req.body, {
            new: true,
        });
        if (!updatedBook)
            return res.status(404).json({ message: "Book not found" });
        res.status(200).json(updatedBook);
    }
    catch (err) {
        res.status(500).json({ message: "Error updating book", error: err });
    }
}));
app.delete("/books/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const deletedBook = yield Library.findByIdAndDelete(id);
        if (!deletedBook)
            return res.status(404).json({ message: "Book not found" });
        res.status(200).json({ message: "Book deleted successfully" });
    }
    catch (err) {
        res.status(500).json({ message: "Error deleting book", error: err });
    }
}));
app.post("/borrow-book", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { bookId, bookTitle, borrowerName, borrowerEmail, borrowerId, dueDate, quantity = 1, } = req.body;
        if (!bookId ||
            !bookTitle ||
            !borrowerName ||
            !borrowerEmail ||
            !borrowerId ||
            !dueDate) {
            return res.status(400).json({
                message: "All fields are required: bookId, bookTitle, borrowerName, borrowerEmail, borrowerId, dueDate",
            });
        }
        if (quantity < 1) {
            return res.status(400).json({ message: "Quantity must be at least 1" });
        }
        const book = yield Library.findById(bookId);
        if (!book) {
            return res.status(404).json({ message: "Book not found" });
        }
        if (!book.isAvailable || book.copies < quantity) {
            return res.status(400).json({
                message: `Not enough copies available. Only ${book.copies} copy(s) left.`,
            });
        }
        const existingBorrow = yield BorrowBook.findOne({
            bookId,
            borrowerId,
            status: "borrowed",
        });
        if (existingBorrow) {
            return res
                .status(400)
                .json({ message: "You have already borrowed this book" });
        }
        const newBorrow = new BorrowBook({
            bookId,
            bookTitle,
            borrowerName,
            borrowerEmail,
            borrowerId,
            dueDate: new Date(dueDate),
            quantity: quantity,
        });
        const savedBorrow = yield newBorrow.save();
        const updatedCopies = book.copies - quantity;
        yield Library.findByIdAndUpdate(bookId, {
            copies: updatedCopies,
            isAvailable: updatedCopies > 0,
        });
        res.status(201).json({
            message: `Book borrowed successfully! ${quantity} copy(s) of "${bookTitle}"`,
            borrowRecord: savedBorrow,
        });
    }
    catch (error) {
        console.error("Error borrowing book:", error);
        res.status(500).json({
            message: "Error borrowing book",
        });
    }
}));
app.get("/borrow-summary", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const borrowRecords = yield BorrowBook.find()
            .populate("bookId")
            .sort({ borrowDate: -1 });
        res.status(200).json(borrowRecords);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch borrow records" });
    }
}));
app.get("/", (req, res) => {
    res.send("Server is running with MongoDB & Mongoose!");
});
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
