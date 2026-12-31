
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const app = express();

// Check JWT secret
if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from environment variables");
}

// CORS configuration
const allowedOrigins = [
    "http://localhost:5173",
    process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// Temporary user storage
const users = [];

// Temporary student storage
const students = [];
let nextStudentId = 1;

// Check server
app.get("/", (req, res) => {
    res.json({
        message: "JWT Student App Backend is running!"
    });
});

// Register API
app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        const normalizedEmail = email.toLowerCase();

        const existingUser = users.find(
            user => user.email === normalizedEmail
        );

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = {
            id: Date.now().toString(),
            name,
            email: normalizedEmail,
            password: hashedPassword
        };

        users.push(newUser);

        res.status(201).json({
            message: "Registration successful"
        });

    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            message: "Registration failed"
        });
    }
});

// Login API
app.post("/api/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: "Username and password are required"
            });
        }

        // Demo credentials
        if (username !== "admin" || password !== "admin123") {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        const token = jwt.sign(
            { username: "admin" },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful",
            token
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Login failed"
        });
    }
});

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Access denied. Token required."
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, decoded) => {
        if (error) {
            return res.status(403).json({
                message: "Invalid or expired token"
            });
        }

        req.user = decoded;
        next();
    });
};

// Protected Dashboard API
app.get("/api/dashboard", authenticateToken, (req, res) => {
    res.json({
        message: "Welcome to your dashboard!",
        user: {
            username: req.user.username
        }
    });
});

// GET all students
app.get("/api/students", authenticateToken, (req, res) => {
    res.json({
        students
    });
});
app.put("/api/test-update", (req, res) => {
    res.json({
        message: "PUT route is working!"
    });
});

// ADD student
// ADD STUDENT - with duplicate prevention
app.post("/api/students", authenticateToken, (req, res) => {
    const name = req.body.name?.trim();
    const course = req.body.course?.trim();

    if (!name || !course) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    const duplicate = students.some(student =>
        student.name.toLowerCase() === name.toLowerCase() &&
        student.course.toLowerCase() === course.toLowerCase()
    );

    if (duplicate) {
        return res.status(409).json({
            message: "This student already exists in this course!"
        });
    }

    const student = {
        id: nextStudentId++,
        name,
        course
    };

    students.push(student);

    res.status(201).json({
        message: "Student added successfully",
        student
    });
});

// EDIT STUDENT
// EDIT STUDENT
app.put("/api/students/:id", authenticateToken, (req, res) => {
    const id = Number(req.params.id);
    const name = req.body.name?.trim();
    const course = req.body.course?.trim();

    if (!name || !course) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    const student = students.find(s => Number(s.id) === id);

    if (!student) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    const duplicate = students.some(s =>
        Number(s.id) !== id &&
        s.name.toLowerCase() === name.toLowerCase() &&
        s.course.toLowerCase() === course.toLowerCase()
    );

    if (duplicate) {
        return res.status(409).json({
            message: "This student record already exists"
        });
    }

    student.name = name;
    student.course = course;

    res.json({
        message: "Student updated successfully",
        student
    });
});
// DELETE student
app.delete("/api/students/:id", authenticateToken, (req, res) => {
    const studentId = Number(req.params.id);

    const index = students.findIndex(
        student => student.id === studentId
    );

    if (index === -1) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    students.splice(index, 1);

    res.json({
        message: "Student deleted successfully"
    });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
