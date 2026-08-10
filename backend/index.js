import mongoose from "mongoose";
import express from "express";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";
import connectDB from "./src/db/index.js";
import app from "./app.js";
import { initializeSocket } from "./src/socket.js";

dotenv.config({
    path:"./.env"
})

connectDB()
.then(() => {
    const server = http.createServer(app);
    const io = new Server(server, {
        cors: {
            origin: process.env.CLIENT_URL ? [process.env.CLIENT_URL, "http://localhost:5173", "http://localhost:5174", "http://localhost:5175"] : ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175"],
            credentials: true,
            methods: ["GET", "POST"]
        }
    });

    initializeSocket(io);

    server.listen(process.env.PORT || 8000 , () => {
        console.log(`SERVER RUNNING AT PORT ${process.env.PORT || 8000}`);
    });
})
.catch((err)=>{
    console.log("mongodb connection failed" , err);
})
