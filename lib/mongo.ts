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
  var tareeqiMongoConnectPromise: Promise<unknown> | undefined
  var tareeqiMongooseConnectPromise: Promise<unknown> | undefined
}

export const mongoClient = globalThis.tareeqiMongoClient ?? new MongoClient(uri, { maxPoolSize: 10 })
export const mongoDb = mongoClient.db()
globalThis.tareeqiMongoClient = mongoClient

export async function connectMongo() {
  globalThis.tareeqiMongoConnectPromise ??= mongoClient.connect()
  globalThis.tareeqiMongooseConnectPromise ??= mongoose.connect(uri, { maxPoolSize: 10 })
  await Promise.all([
    globalThis.tareeqiMongoConnectPromise,
    globalThis.tareeqiMongooseConnectPromise,
  ])
  return mongoose
}
