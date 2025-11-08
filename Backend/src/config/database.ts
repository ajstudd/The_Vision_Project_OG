import { MongoClient, Db, GridFSBucket } from "mongodb";
import config from "../config";

class Database {
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private gridFSBucket: GridFSBucket | null = null;

  async connect(): Promise<void> {
    try {
      console.log("🔌 Connecting to MongoDB...");

      this.client = new MongoClient(config.mongodb.uri);
      await this.client.connect();

      this.db = this.client.db("Vision");
      this.gridFSBucket = new GridFSBucket(this.db, {
        bucketName: "images",
      });

      // Create indexes
      await this.createIndexes();

      console.log("✅ Connected to MongoDB successfully");
    } catch (error) {
      console.error("❌ MongoDB connection error:", error);
      process.exit(1);
    }
  }

  private async createIndexes(): Promise<void> {
    if (!this.db) return;

    try {
      // Users collection indexes
      await this.db
        .collection("users")
        .createIndex({ email: 1 }, { unique: true });

      // Synapses collection indexes
      await this.db.collection("synapses").createIndex({ userId: 1 });
      await this.db.collection("synapses").createIndex({ createdAt: -1 });
      await this.db.collection("synapses").createIndex({ type: 1 });
      await this.db
        .collection("synapses")
        .createIndex({ userId: 1, createdAt: -1 });

      // Domain and site type indexes for filtering
      await this.db
        .collection("synapses")
        .createIndex({ "metadata.domain": 1 });
      await this.db
        .collection("synapses")
        .createIndex({ "metadata.siteType": 1 });
      await this.db.collection("synapses").createIndex({ userId: 1, type: 1 });

      // Text search index for keywords and headings
      await this.db.collection("synapses").createIndex(
        {
          title: "text",
          content: "text",
          "metadata.keywords": "text",
          "metadata.headings": "text",
          "metadata.userContext": "text",
        },
        { name: "synapse_text_search" }
      );

      console.log("✅ Database indexes created");
    } catch (error) {
      console.error("⚠️  Error creating indexes:", error);
    }
  }

  getDb(): Db {
    if (!this.db) {
      throw new Error("Database not initialized. Call connect() first.");
    }
    return this.db;
  }

  getGridFSBucket(): GridFSBucket {
    if (!this.gridFSBucket) {
      throw new Error("GridFSBucket not initialized. Call connect() first.");
    }
    return this.gridFSBucket;
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      console.log("👋 Disconnected from MongoDB");
    }
  }
}

export const database = new Database();
export default database;
