const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

const SECRET_PASSWORD = "mzu_hostel_2026"; 
let activeUsers = {};

io.on('connection', (socket) => {
    socket.on('join_room', (data) => {
        if (data.password === SECRET_PASSWORD) {
            socket.join("private_group");
            socket.username = data.username;
            activeUsers[socket.id] = data.username;
            
            socket.emit('login_success');
            io.to("private_group").emit('update_user_list', Object.values(activeUsers));
        } else {
            socket.emit('login_error', 'Wrong password!');
        }
    });

    socket.on('send_msg', (text) => {
        if (socket.rooms.has("private_group")) {
            const cleanText = text.trim().toLowerCase();
            
            if (cleanText === "/clear") {
                io.to("private_group").emit('clear_chat');
                return;
            } 

            const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            io.to("private_group").emit('receive_msg', {
                user: socket.username,
                text: text,
                time: time
            });
        }
    });

    socket.on('disconnect', () => {
        delete activeUsers[socket.id];
        io.to("private_group").emit('update_user_list', Object.values(activeUsers));
    });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));