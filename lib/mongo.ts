import mongoose from "mongoose"
import { MongoClient } from "mongodb"

function getMongoUri(): string {
  const value = process.env.MONGODB_URI
  if (!value) throw new Error("MONGODB_URI is required to connect to Tareeqi data.")
  return value
}

const uri = getMongoUri()

declare global {
  var tareeqiMongoClient: MongoClient | undefined
  var tareeqiMongoConnectPromise: Promise<MongoClient> | undefined
}

export const mongoClient = globalThis.tareeqiMongoClient ?? new MongoClient(uri, { maxPoolSize: 10 })
export const mongoDb = mongoClient.db()
globalThis.tareeqiMongoClient = mongoClient

export async function connectMongo() {
  globalThis.tareeqiMongoConnectPromise ??= mongoClient.connect()
  await globalThis.tareeqiMongoConnectPromise
  if (mongoose.connection.readyState === 0) mongoose.connection.setClient(mongoClient)
  return mongoose
}
