import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { fileURLToPath } from "url";
import { dirname ,join } from "path";


const app = express();
const server = createServer(app);
const io = new Server(server);
const port = 5100;
const allusers = {};

app.use(express.static("public"));

const __dirname = dirname(fileURLToPath(import.meta.url));

app.get("/", (req, res) => {
    console.log("GET Request /");
    res.sendFile(join(__dirname + "/app/index.html"));
});

io.on("connection", (socket) => {
    console.log(`Someone Connected socket user id is ${socket.id}`);
    
    socket.on("join-user", (username) => {
        console.log(`${username} is added in meeting.`);
        allusers[username] = { username, id : socket.id};
        io.emit("joined", allusers);
    });

    socket.on("offer", ({from, to, offer}) => {
        io.to(allusers[to].id).emit("offer", {from, to, offer});
    });

    socket.on("answer", ({from, to, answer}) => {
        io.to(allusers[from].id).emit("answer", {from, to, answer});
    });

    // Mute Btn
    socket.on('toggle-mute', (data) => {
        socket.broadcast.emit('peer-toggle-mute', data);
    });

    // Camera Exccess Event 
    socket.on('toggle-camera', (data) => {
        socket.broadcast.emit('peer-toggle-camera', data);
    });

    // Call Btn
    socket.on("callbtn", ({from, to}) => {
        io.emit("callbtn", {from, to});
    });

    // Call End Btn
    socket.on("end-call", caller => {
        const [from, to] = caller;
        io.to(allusers[from].id).emit("end-call", caller);
        io.to(allusers[to].id).emit("end-call", caller);
    });

    // socket.on("clickEndshowCall", caller => {
    //     const [from, to] = caller;
    //     io.to(allusers[from].id).emit("clickEndshowCall", caller);
    //     io.to(allusers[to].id).emit("clickEndshowCall", caller);
    // });

    socket.on("callDisconnect", ({from, to}) => {
        io.to(allusers[from].id).emit("callDisconnect", {from, to});
    });

    socket.on("icecandidate", (candidate) => {
        console.log(`candidate`);
        socket.broadcast.emit("icecandidate", candidate);
    });

});

server.listen(port, '0.0.0.0', () => {
    console.log(`server listen on port ${port}`);
});