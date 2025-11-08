import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import validator from "validator";
import database from "../config/database";
import config from "../config";
import { User } from "../types";

export class AuthController {
  /**
   * Register new user
   */
  async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      // Validation
      if (!email || !password) {
        res.status(400).json({ error: "Email and password are required" });
        return;
      }

      if (!validator.isEmail(email)) {
        res.status(400).json({ error: "Invalid email format" });
        return;
      }

      if (password.length < 8) {
        res
          .status(400)
          .json({ error: "Password must be at least 8 characters long" });
        return;
      }

      const db = database.getDb();

      // Check if user already exists
      const existingUser = await db
        .collection<User>("users")
        .findOne({ email: email.toLowerCase() });

      if (existingUser) {
        res.status(400).json({ error: "User already exists" });
        return;
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Create user
      const newUser: User = {
        email: email.toLowerCase(),
        passwordHash,
        createdAt: new Date(),
      };

      const result = await db.collection<User>("users").insertOne(newUser);

      // Generate JWT
      const token = jwt.sign(
        { userId: result.insertedId.toString() },
        config.jwt.secret,
        { expiresIn: config.jwt.expiresIn } as any
      );

      res.status(201).json({
        message: "User registered successfully",
        token,
        user: {
          id: result.insertedId,
          email: newUser.email,
        },
      });
    } catch (error: any) {
      console.error("Register error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Login user
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      // Validation
      if (!email || !password) {
        res.status(400).json({ error: "Email and password are required" });
        return;
      }

      const db = database.getDb();

      // Find user
      const user = await db
        .collection<User>("users")
        .findOne({ email: email.toLowerCase() });

      if (!user) {
        res.status(401).json({ error: "Invalid credentials" });
        return;
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

      if (!isPasswordValid) {
        res.status(401).json({ error: "Invalid credentials" });
        return;
      }

      // Generate JWT
      const token = jwt.sign(
        { userId: user._id!.toString() },
        config.jwt.secret,
        { expiresIn: config.jwt.expiresIn } as any
      );

      res.json({
        message: "Login successful",
        token,
        user: {
          id: user._id,
          email: user.email,
        },
      });
    } catch (error: any) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Get current user profile
   */
  async getProfile(req: any, res: Response): Promise<void> {
    try {
      const db = database.getDb();
      const user = await db
        .collection<User>("users")
        .findOne({ _id: req.userId }, { projection: { passwordHash: 0 } });

      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      res.json({
        user: {
          id: user._id,
          email: user.email,
          createdAt: user.createdAt,
        },
      });
    } catch (error: any) {
      console.error("Get profile error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
}

export const authController = new AuthController();
